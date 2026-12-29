/* Kartu analisis yang bisa ditanam di halaman mana pun:
     import { kartuAnalisis } from "/inti/analisis_kartu.js";
     kartuAnalisis("potensi-terpakai", el, { provinsi: "32", ringkas: true });
   Katalog /data/ruang_analisis*.json, fungsi hitung murni /analisis/<grup>.js. Berkas data dimuat sekali per halaman.
   param: nilai pilihan analisis, plus ringkas (grafik dipotong + tautan buka penuh) dan onUbah(param). */
import { t, angka, tanggal, bahasa } from "/i18n.js";
import { kanonik } from "/inti/agregat_proyek.js";
import { esc, ikon, nanti, debounce, galatHtml, hantuHtml } from "/inti/umum.js";
import { exHtml, pilihHtml, sumberHtml } from "/inti/komponen.js";
import { buktiHtml } from "/inti/bukti.js";
import { aksiHtml as menuAksiHtml, kabar } from "/inti/aksi_ex.js";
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
/* Satu berkas per paket. Daftarnya dibaca dari indeks (scripts/pipa/indeks_analisis.mjs), jadi paket baru cukup menambah berkasnya. */
const indeks = () => muat("/data/indeks_grafik.json");
/** Daftar ringan semua analisis (judul dalam bahasa aktif; grup, tema, bentuk, bukti, sumber). Katalog penuh tidak ikut. */
export const daftarAnalisis = async () => { const d = await muat(`/data/analisis_indeks_${bahasa()}.json`); return { ...d, baris: d.baris.map((a) => ({ ...a, sumber: a.sumber.map((i) => d.berkas[i]) })) }; };
/** Tanya dan inti tiap analisis untuk pencarian; dimuat saat orang mulai mencari. */
export const teksAnalisis = async () => (await muat(`/data/analisis_teks_${bahasa()}.json`)).teks;
export const katalog = async () => (await daftarAnalisis()).baris;
/** Entri penuh satu analisis: hanya katalog paketnya yang dimuat. */
export async function analisisPenuh(id) {
  const x = await indeks(), f = x.berkas[x.id[id]];
  return f && (await muat(`/data/${f}.json`)).baris.find((b) => b.id === id);
}
export const ikonGrup = (g) => ({ teknologi: "petir", wilayah: "peta", proyek: "proyek", kebijakan: "palu", pelaku: "direktori", data: "analisis", kabar: "berita", meti: "perisai" })[g] || "grafik";

export async function hitungAnalisis(a, param) {
  const [modul, ...isi] = await Promise.all([import(`/analisis/${a.modul || a.grup}.js`), ...a.sumber.map((f) => muat(`/data/${f}`))]);
  // dugaan kembar ("ragu") tidak ikut dihitung, sama dengan beranda, /proyek, dan /peta
  const bersih = (f, d) => (f === "proyek_terpadu.json" ? { ...d, baris: kanonik(d) } : d);
  return modul.hitung[a.id](Object.fromEntries(a.sumber.map((f, i) => [f, bersih(f, isi[i])])), { kini: new Date(Date.now() + 7 * 36e5).toISOString().slice(0, 10), ...param }); // hari ini WIB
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
/* nama sumber satu berkas data: dari berkasnya sendiri (meta.sumber atau sumber berjudul); nama berkas internal tidak pernah tampil */
const namaData = (d, i) => { const s = d?.meta?.sumber ?? d?.sumber, n = typeof s === "string" ? s : s?.judul; return typeof n === "string" && n ? n : t("ra.berkas_data", { n: angka(i + 1) }); };
const namaSumber = async (daftar) => Promise.all(daftar.map(async (f, i) => namaData(simpanan.has(`/data/${f}`) ? await muat(`/data/${f}`).catch(() => null) : null, i)));
const tautanHtml = (j) => { const h = SEMUA.find((x) => x.jalur === j); return h ? `<a class="an-taut" href="${esc(j)}">${ikon(h.ikon, 14)}${esc(t("ps.h." + kodeHal(j)))}</a>` : ""; };

function ringkasHtml(a, h) {
  const r = h.ringkas, dari = /^\d+$/.test(String(r.nama ?? ""));
  return `<p class="an-angka"><b>${esc(angka(r.nilai, { desimal: r.d ?? a.desimal }))}${satuanHtml(L(a.satuan))}</b><span>${esc(L(a.inti))}${r.nama && !L(a.inti).toLowerCase().includes(L(r.nama).toLowerCase()) ? ` <em>${esc(dari ? t("ra.dari", { n: angka(+r.nama) }) : L(r.nama))}</em>` : ""}</span></p>`;
}

/* sumber luar (entri katalog `rujukan`): tampil di kaki, ikut unduhan (menu membaca teks .jm-sumber-isi) dan salin laporan */
const rujukanKet = (r) => `${r.lisensi ? `${r.lisensi}, ` : ""}${t("ra.diakses", { tgl: tanggal(r.tanggal) })}, ${r.url}`;
/* penanda data-rj* (lihat inti/jendela.js): jendela bersama (inti/jendela.js) menyusunnya jadi satu butir per sumber dan membuang URL mentah; teksnya di sini tetap utuh */
const rujukanHtml = (a) => (a.rujukan?.length ? `<span data-rj-daftar> <span data-rj-label>${esc(t("ra.rujukan"))}:</span> ${a.rujukan.map((r) => `<span data-rj><a href="${esc(r.url)}" target="_blank" rel="noopener noreferrer">${esc(r.nama)}</a> <span data-rj-ket>(${esc(r.lisensi ? `${r.lisensi}, ` : "")}${esc(t("ra.diakses", { tgl: tanggal(r.tanggal) }))}<span data-rj-lewat>, ${esc(r.url)}</span>)</span></span>`).join("; ")}.</span>` : "");

function kakiHtml(a, h, ringkas, param, per, nama) {
  const sumber = [...a.sumber, ...(h.sumber_tambahan || [])];
  const laporanHtml = () => (a.laporan ? `<a class="an-taut" href="/pustaka?id=${encodeURIComponent(a.laporan)}">${ikon("buku", 14)}${esc(t("ra.laporan_asal", { hlm: angka(a.hlm) }))}</a>` : "");
  return `<div class="an-kaki">${laporanHtml()}${sumberHtml(`${esc(t("jm.sumber"))}: <span data-rj-daftar="${esc(t("ra.data_kartu"))}">${sumber.map((f) => `<span data-rj><a href="/data/${esc(f)}" download>${esc(nama[sumber.indexOf(f)])}</a></span>`).join(", ")}</span>. ${per ? esc(t("ra.per", { tgl: tanggal(per) })) : ""}${rujukanHtml(a)}`)}
    <details class="an-cara" data-jendela><summary>${ikon("metode", 16)}<span>${esc(t("bukti.cara"))}</span></summary><p>${esc(L(a.metode))}</p></details>
    ${ringkas ? `<a class="jm-tbl jm-tbl-kecil an-buka" href="${esc(tautanAnalisis(a, param))}">${esc(t("ra.buka"))}</a>` : `<nav class="an-terkait-hal" aria-label="${esc(t("ra.halaman"))}">${a.tautan.map((j) => tautanHtml(j)).join("")}</nav>`}</div>`;
}

/* bintang (papan) dan salin laporan milik analisis; unduh, gambar, kutip, bagikan, dan sajian memakai menu bersama */
function aksiHtml(a) {
  const ada = papan().includes(a.id);
  const tombolHtml = (k, ik, teks, atributHtml = () => "") => `<button type="button" class="an-ik" data-an="${esc(k)}"${atributHtml()} title="${esc(t(teks))}" aria-label="${esc(t(teks))}">${ikon(ik, 18)}</button>`;
  return tombolHtml("papan", "bintang", "ra.sematkan", () => ` aria-pressed="${ada ? "true" : "false"}"`) + tombolHtml("laporan", "salin", "ra.laporan") + menuAksiHtml({ csv: true });
}

async function salinLaporan(a, h, url, nama) {
  const [kepala, ...baris] = tabelData(a.bentuk, h, L(a.satuanNilai || a.satuan));
  const inti = `${angka(h.ringkas.nilai, { desimal: h.ringkas.d ?? a.desimal })} ${L(a.satuan)}: ${L(a.inti)}`;
  const sumber = [`${t("jm.sumber")}: ${nama.slice(0, a.sumber.length).join(", ")}. ${url}`, ...(a.rujukan || []).map((r) => `${t("ra.rujukan")}: ${r.nama}, ${rujukanKet(r)}`)];
  const teks = [L(a.judul), inti, "", ...[kepala, ...baris].map((r) => r.join("\t")), "", ...sumber].join("\n");
  const thHtml = () => kepala.map((c) => `<th>${esc(c)}</th>`).join("");
  const tdHtml = (r) => r.map((c) => `<td>${esc(c)}</td>`).join("");
  const sumberParaHtml = () => sumber.map((s) => `<p>${esc(s)}</p>`).join("");
  const html = `<h3>${esc(L(a.judul))}</h3><p>${esc(inti)}</p><table border="1"><tr>${thHtml()}</tr>${baris.map((r) => `<tr>${tdHtml(r)}</tr>`).join("")}</table>${sumberParaHtml()}`;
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
      const a = await analisisPenuh(id);
      if (!a) { el.innerHTML = `<div class="jm-kosong" role="status"><p>${esc(t("ra.tak_ada"))}</p></div>`; return; }
      const h = await hitungAnalisis(a, nilai);
      const kosong = !h.baris.length;
      const per = (await muat(`/data/${a.sumber[0]}`)).dibangun_pada?.slice?.(0, 10);
      const nama = await namaSumber([...a.sumber, ...(h.sumber_tambahan || [])]);
      if (n !== urut) return;
      const pilHtml = () => (a.pilihan || []).map((p) => pilihHtml({ id: `an-${id}-${p.k}`, ikon: p.k === "provinsi" ? "peta" : "jenis", label: L(p.judul), opsi: opsi(p), nilai: nilai[p.k] ?? "" })).join("");
      el.innerHTML = exHtml({ id: `an-${id}`, kelas: `an-kartu${ringkas ? " an-ringkas" : ""}`, ikon: ikonGrup(a.grup), topik: t("ps.g." + a.grup),
        judulHtml: ringkas ? `<a href="${esc(tautanAnalisis(a, nilai))}">${esc(L(a.judul))}</a>` : esc(L(a.judul)),
        subHtml: `${esc(L(a.tanya))} ${buktiHtml(a.bukti, { tag: "span" })}`, aksiHtml: aksiHtml(a),
        isiHtml: `${kosong ? "" : ringkasHtml(a, h)}${a.pilihan ? `<div class="an-pilihan">${pilHtml()}</div>` : ""}<div class="an-grafik">${kosong ? `<div class="jm-kosong" role="status"><p>${esc(t("ra.belum"))}</p></div>` : ""}</div>${kosong ? "" : `<details class="an-cara an-jelas"><summary>${ikon("info", 16)}${esc(t("jls.tombol"))}</summary><p></p></details>`}`,
        kakiHtml: kakiHtml(a, h, ringkas, nilai, per, nama) });
      const ex = el.firstElementChild, wadah = ex.querySelector(".an-grafik");
      ex.dataset.tautan = tautanAnalisis(a, nilai); // menu bersama menyalin dan mengutip alamat analisis penuh, bukan halaman tempat kartu ditanam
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
      ex.addEventListener("click", async (e) => {
        const b = e.target.closest("[data-an]");
        if (!b) return;
        const aksi = b.dataset.an, url = location.origin + tautanAnalisis(a, nilai);
        if (aksi === "papan") { const ada = sematkan(a.id); b.setAttribute("aria-pressed", String(ada)); kabar(t(ada ? "ra.disematkan" : "ra.dilepas")); return; }
        try {
          await salinLaporan(a, h, url, nama);
          kabar(t("ra.laporan_disalin"));
        } catch { kabar(t("ra.gagal")); }
      });
    } catch (e) {
      console.error(e);
      if (n === urut) el.innerHTML = galatHtml("layanan", true);
    }
  }
  return gambar();
}
