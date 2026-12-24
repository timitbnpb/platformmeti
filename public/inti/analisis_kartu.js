/* Kartu analisis yang bisa ditanam di halaman mana pun:
     import { kartuAnalisis } from "/inti/analisis_kartu.js";
     kartuAnalisis("potensi-terpakai", el, { provinsi: "32", ringkas: true });
   Katalog /data/ruang_analisis.json, fungsi hitung murni /analisis/<grup>.js. Berkas data dimuat sekali per halaman.
   param: nilai pilihan analisis, plus ringkas (grafik dipotong + tautan buka penuh) dan onUbah(param). */
import { t, angka, tanggal } from "/i18n.js";
import { esc, ikon, nanti, debounce, galatHtml, hantuHtml } from "/inti/umum.js";
import { exHtml, pilihHtml, sumberHtml } from "/inti/komponen.js";
import { buktiHtml } from "/inti/bukti.js";
import { unduhCsv, unduhPng, kabar } from "/inti/aksi_ex.js";
import { SEMUA, kodeHal } from "/inti/peta_situs.js";
import { grafikHtml, tabelData, L } from "/inti/analisis_grafik.js";
import { jelaskan } from "/inti/analisis_jelas.js";
import { PROV, TEK } from "/analisis/alat.js";

for (const href of ["/grafik.css", "/analisis/kartu.css"]) if (!document.querySelector(`link[href="${href}"]`)) document.head.append(Object.assign(document.createElement("link"), { rel: "stylesheet", href }));

const simpanan = new Map();
const muat = (url) => {
  if (!simpanan.has(url)) simpanan.set(url, fetch(url).then((r) => { if (!r.ok) throw new Error(`${r.status} ${url}`); return r.json(); }).catch((e) => { simpanan.delete(url); throw e; }));
  return simpanan.get(url);
};
/* Satu berkas per paket; paket menambah namanya di sini. Entri boleh menyebut modul hitungnya (bawaan: grup). */
const KATALOG = ["ruang_analisis", "ruang_analisis_ekosistem", "ruang_analisis_daerah", "ruang_analisis_investor"];
export const katalog = () => Promise.all(KATALOG.map((f) => muat(`/data/${f}.json`))).then((d) => d.flatMap((x) => x.baris));
export const ikonGrup = (g) => ({ teknologi: "petir", wilayah: "peta", proyek: "proyek", kebijakan: "palu", pelaku: "direktori", data: "analisis", kabar: "berita", meti: "perisai" })[g] || "grafik";

export async function hitungAnalisis(a, param) {
  const [modul, ...isi] = await Promise.all([import(`/analisis/${a.modul || a.grup}.js`), ...a.sumber.map((f) => muat(`/data/${f}`))]);
  return modul.hitung[a.id](Object.fromEntries(a.sumber.map((f, i) => [f, isi[i]])), { kini: new Date(Date.now() + 7 * 36e5).toISOString().slice(0, 10), ...param }); // hari ini WIB
}

export const PAPAN_KUNCI = "jm-papan-analisis";
export const papan = () => { try { const x = JSON.parse(localStorage.getItem(PAPAN_KUNCI)); return Array.isArray(x) ? x : []; } catch { return []; } };
export function sematkan(id) {
  const kini = papan(), baru = kini.includes(id) ? kini.filter((x) => x !== id) : [...kini, id];
  try { localStorage.setItem(PAPAN_KUNCI, JSON.stringify(baru)); } catch { /* penyimpanan diblokir: papan tidak bertahan */ }
  document.dispatchEvent(new CustomEvent("jm:papan", { detail: { id, ada: baru.includes(id) } }));
  return baru.includes(id);
}

/** Alamat analisis penuh, lengkap dengan pilihannya. */
export const tautanAnalisis = (a, param = {}) => `/ruang-analisis?${new URLSearchParams([["a", a.id], ...(a.pilihan || []).filter((p) => param[p.k]).map((p) => [p.k, param[p.k]])])}`;

const opsi = (p) => (p.opsi === "provinsi"
  ? [["", t("ra.semua_prov")], ...Object.entries(PROV).toSorted((a, z) => a[1].localeCompare(z[1]))]
  : p.opsi.map(([v, l]) => [v, l ? L(l) : L(TEK[v] ?? v)]));
const satuanHtml = (s) => (s === "%" ? "%" : ` <small>${esc(s)}</small>`);
const sumberNama = (f) => f.replace(/^.*\//, "").replace(".json", "").replaceAll(/[_-]/g, " ");
const tautanHtml = (j) => { const h = SEMUA.find((x) => x.jalur === j); return h ? `<a class="an-taut" href="${esc(j)}">${ikon(h.ikon, 14)}${esc(t("ps.h." + kodeHal(j)))}</a>` : ""; };

function ringkasHtml(a, h) {
  const r = h.ringkas, dari = /^\d+$/.test(String(r.nama ?? ""));
  return `<p class="an-angka"><b>${esc(angka(r.nilai, { desimal: a.desimal }))}${satuanHtml(L(a.satuan))}</b><span>${esc(L(a.inti))}${r.nama ? ` <em>${esc(dari ? t("ra.dari", { n: angka(+r.nama) }) : L(r.nama))}</em>` : ""}</span></p>`;
}

function kakiHtml(a, h, ringkas, param, per) {
  const sumber = [...a.sumber, ...(h.sumber_tambahan || [])];
  return `<div class="an-kaki">${sumberHtml(`${esc(t("jm.sumber"))}: ${sumber.map((f) => `<a href="/data/${esc(f)}" download>${esc(sumberNama(f))}</a>`).join(", ")}. ${per ? esc(t("ra.per", { tgl: tanggal(per) })) : ""}`)}
    <details class="an-cara"><summary>${ikon("metode", 16)}${esc(t("ra.cara"))}</summary><p>${esc(L(a.metode))}</p></details>
    ${ringkas ? `<a class="jm-tbl jm-tbl-kecil an-buka" href="${esc(tautanAnalisis(a, param))}">${esc(t("ra.buka"))}</a>` : `<nav class="an-terkait-hal" aria-label="${esc(t("ra.halaman"))}">${a.tautan.map((j) => tautanHtml(j)).join("")}</nav>`}</div>`;
}

function aksiHtml(a) {
  const ada = papan().includes(a.id), mid = `an-menu-${a.id}`;
  const butirHtml = (k, ik, teks) => `<button type="button" data-an="${esc(k)}">${ikon(ik, 16)}<span>${esc(t(teks))}</span></button>`;
  return `<button type="button" class="an-ik" data-an="papan" aria-pressed="${ada ? "true" : "false"}" title="${esc(t("ra.sematkan"))}" aria-label="${esc(t("ra.sematkan"))}">${ikon("bintang", 18)}</button>
    <button type="button" class="an-ik an-bagi" popovertarget="${esc(mid)}" title="${esc(t("ra.bagikan"))}" aria-label="${esc(t("ra.bagikan"))}">${ikon("bagikan", 18)}</button>
    <div class="an-menu" id="${esc(mid)}" popover>${butirHtml("csv", "csv", "ra.csv")}${butirHtml("png", "gambar", "ra.png")}${butirHtml("tautan", "tautan", "ra.salin_tautan")}${butirHtml("laporan", "salin", "ra.laporan")}</div>`;
}

async function salinLaporan(a, h, url) {
  const [kepala, ...baris] = tabelData(a.bentuk, h, L(a.satuanNilai || a.satuan));
  const inti = `${angka(h.ringkas.nilai, { desimal: a.desimal })} ${L(a.satuan)}: ${L(a.inti)}`;
  const sumber = `${t("jm.sumber")}: ${a.sumber.map(sumberNama).join(", ")}. ${url}`;
  const teks = [L(a.judul), inti, "", ...[kepala, ...baris].map((r) => r.join("\t")), "", sumber].join("\n");
  const thHtml = () => kepala.map((c) => `<th>${esc(c)}</th>`).join("");
  const tdHtml = (r) => r.map((c) => `<td>${esc(c)}</td>`).join("");
  const html = `<h3>${esc(L(a.judul))}</h3><p>${esc(inti)}</p><table border="1"><tr>${thHtml()}</tr>${baris.map((r) => `<tr>${tdHtml(r)}</tr>`).join("")}</table><p>${esc(sumber)}</p>`;
  try { await navigator.clipboard.write([new ClipboardItem({ "text/html": new Blob([html], { type: "text/html" }), "text/plain": new Blob([teks], { type: "text/plain" }) })]); }
  catch { await navigator.clipboard.writeText(teks); }
}

const hidup = new Set();
document.addEventListener("jm:bahasa", () => { for (const k of hidup) if (k.el.isConnected) k.gambar(); else hidup.delete(k); });

/** Pasang satu kartu analisis ke el. Mengembalikan janji yang selesai setelah grafik tergambar. */
export function kartuAnalisis(id, el, param = {}) {
  const { ringkas = false, onUbah, ...nilai } = param;
  let urut = 0, lebar = 0;
  const k = { el, gambar };
  hidup.add(k);
  el.innerHTML = hantuHtml(3);

  async function gambar() {
    const n = ++urut;
    try {
      const a = (await katalog()).find((x) => x.id === id);
      if (!a) { el.innerHTML = `<div class="jm-kosong" role="status"><p>${esc(t("ra.tak_ada"))}</p></div>`; return; }
      const h = await hitungAnalisis(a, nilai);
      const kosong = !h.baris.length;
      const per = (await muat(`/data/${a.sumber[0]}`)).dibangun_pada?.slice?.(0, 10);
      if (n !== urut) return;
      const pilHtml = () => (a.pilihan || []).map((p) => pilihHtml({ id: `an-${id}-${p.k}`, ikon: p.k === "provinsi" ? "peta" : "jenis", label: L(p.judul), opsi: opsi(p), nilai: nilai[p.k] ?? "" })).join("");
      el.innerHTML = exHtml({ id: `an-${id}`, kelas: `an-kartu${ringkas ? " an-ringkas" : ""}`, ikon: ikonGrup(a.grup), topik: t("ps.g." + a.grup),
        judulHtml: ringkas ? `<a href="${esc(tautanAnalisis(a, nilai))}">${esc(L(a.judul))}</a>` : esc(L(a.judul)),
        subHtml: `${esc(L(a.tanya))} ${buktiHtml(a.bukti, { tag: "span" })}`, aksiHtml: aksiHtml(a),
        isiHtml: `${kosong ? "" : ringkasHtml(a, h)}${a.pilihan ? `<div class="an-pilihan">${pilHtml()}</div>` : ""}<div class="an-grafik">${kosong ? `<div class="jm-kosong" role="status"><p>${esc(t("ra.belum"))}</p></div>` : ""}</div>${kosong ? "" : `<details class="an-cara an-jelas"><summary>${ikon("info", 16)}${esc(t("jls.tombol"))}</summary><p></p></details>`}`,
        kakiHtml: kakiHtml(a, h, ringkas, nilai, per) });
      const ex = el.firstElementChild, wadah = ex.querySelector(".an-grafik"), menu = ex.querySelector(".an-menu");
      const lukis = async () => {
        lebar = wadah.clientWidth || 600;
        if (!kosong) wadah.innerHTML = await grafikHtml(a.bentuk, h, { lebar, judul: L(a.judul), d: a.desimal, satuan: L(a.satuanNilai || a.satuan), ringkas });
      };
      await lukis();
      ex.querySelector(".an-jelas")?.addEventListener("toggle", (e) => {
        const p = e.target.querySelector("p");
        if (!e.target.open || p.textContent) return;
        const kalimat = jelaskan(a.bentuk, h, { L, satuan: L(a.satuanNilai || a.satuan), bukti: a.bukti, fmt: (v) => angka(v, { desimal: a.desimal || (Number.isInteger(v) ? 0 : 1) }) });
        p.textContent = `${kalimat.map(([k, v]) => t(k, v)).join(" ")} ${t("jls.cara")}`;
      });
      new ResizeObserver(debounce(() => { if (wadah.isConnected && wadah.clientWidth && Math.abs(wadah.clientWidth - lebar) > 8) lukis(); }, 150)).observe(wadah);
      ex.addEventListener("jm:csv", (e) => { e.detail.baris = tabelData(a.bentuk, h, L(a.satuanNilai || a.satuan)); });
      ex.addEventListener("change", (e) => {
        const p = (a.pilihan || []).find((x) => e.target.id === `an-${id}-${x.k}`);
        if (!p) return;
        nilai[p.k] = e.target.value;
        onUbah?.({ ...nilai });
        nanti(() => gambar());
      });
      /* posisi menu di bawah tombolnya (anchor positioning belum merata) */
      menu.addEventListener("toggle", (e) => {
        if (e.newState !== "open") return;
        const r = ex.querySelector(".an-bagi").getBoundingClientRect();
        menu.style.top = `${Math.min(r.bottom + 6, innerHeight - menu.offsetHeight - 8)}px`;
        menu.style.left = `${Math.max(8, r.right - menu.offsetWidth)}px`;
      });
      ex.addEventListener("click", async (e) => {
        const b = e.target.closest("[data-an]");
        if (!b) return;
        const aksi = b.dataset.an, url = location.origin + tautanAnalisis(a, nilai);
        if (aksi === "papan") { const ada = sematkan(a.id); b.setAttribute("aria-pressed", String(ada)); kabar(t(ada ? "ra.disematkan" : "ra.dilepas")); return; }
        menu.hidePopover();
        try {
          if (aksi === "csv") unduhCsv(ex);
          else if (aksi === "png") await unduhPng(ex);
          else if (aksi === "tautan") await navigator.clipboard.writeText(url);
          else await salinLaporan(a, h, url);
          kabar(t(aksi === "tautan" ? "ra.tautan_disalin" : aksi === "laporan" ? "ra.laporan_disalin" : "aksi.selesai"));
        } catch { kabar(t("ra.gagal")); }
      });
    } catch (e) {
      console.error(e);
      if (n === urut) el.innerHTML = galatHtml("layanan");
    }
  }
  return gambar();
}
