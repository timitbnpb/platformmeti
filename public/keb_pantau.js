/* /kebijakan: "Pantau resmi" (satu umpan bertab menurut sumber pemerintah, grafik per bulan dan per triwulan AMDAL) dan matriks program x teknologi. Hitungan di keb_pantau_hitung.js.
   INP: tab dan saringan menyalakan chrome seketika, daftar menyusul lewat nanti(); data dimuat sekali saat bagian mendekati layar. */
import { esc, ikon, nanti, debounce, hantuHtml, galatHtml } from "/inti/umum.js";
import { cariHtml, pilihHtml } from "/inti/komponen.js";
import { paginasiHtml, sorotHalaman } from "/inti/paginasi.js";
import { pilTek } from "/inti/ikon_tek.js";
import { muatData } from "/analisis.js";
import { kolom } from "/grafik.js";
import { bahasaData } from "/i18n.js";
import { tt, L, num, tgl, url, tautan, seksi, catatan, sumber } from "/info_kerangka.js";
import { SET, TEK, saring, matriks, kelompok, perBulan, perTriwulan } from "/keb_pantau_hitung.js";

const PER = 10;
const S = { set: "regulasi", q: "", tek: "", hal: 1 };
const cache = new Map();
let tampil = []; // baris tersaring tab aktif, untuk CSV (CustomEvent csv sinkron)
const muat = (berkas) => {
  if (!cache.has(berkas)) cache.set(berkas, muatData(berkas).catch((e) => { cache.delete(berkas); throw e; }));
  return cache.get(berkas);
};
const tanggalTeks = (s) => (!s ? "-" : String(s).length === 10 ? tgl(s) : String(s));
const namaTek = (k) => tt("tek." + k);
const tabHtml = (k) => `<button type="button" role="tab" data-set="${esc(k)}" aria-selected="${esc(S.set === k)}" tabindex="${esc(S.set === k ? 0 : -1)}"><span>${esc(tt("pn.set." + k))}</span></button>`;
const metaHtml = (r) => [...r.tek.map(pilTek), url(r.sumber) ? tautan(r.sumber, tt("pn.sumber")) : ""].join(" ");
const barisHtml = (r) => {
  const judulHtml = () => (r.ke ? `<a href="${esc(r.ke)}">${esc(r.judul)}</a>` : tautan(r.sumber, r.judul));
  return `<li><b>${judulHtml()}</b><span>${esc([tanggalTeks(r.tanggal), ...r.ket.filter(Boolean)].join(", "))}</span><span class="kp-meta">${metaHtml(r)}</span></li>`;
};

/** kebijakan.html tidak memuat gaya grafik bersama: ditambahkan sekali. */
export function gayaGrafik() {
  if (!document.querySelector('link[href="/grafik.css"]')) document.head.insertAdjacentHTML("beforeend", '<link rel="stylesheet" href="/grafik.css">');
}
/** Lebar grafik dibatasi supaya huruf SVG tidak membesar di layar lebar (CSSOM, tanpa atribut style). */
export const batasiGrafik = (akar) => { for (const g of akar.querySelectorAll("svg.jm-gf")) g.style.maxWidth = "760px"; };

const namaBulan = (b) => new Intl.DateTimeFormat(bahasaData() === "en" ? "en-GB" : "id-ID", { month: "short", year: "2-digit", timeZone: "UTC" }).format(new Date(b + "-01T00:00:00Z"));
const judulG = (teks) => `<h3 class="jm-bantu">${esc(teks)}</h3>`;
const daftarHitung = (m, nama) => Object.entries(m).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${nama(k)} ${num(n)}`).join(", ");

/** Grafik per bulan mengikuti tab, teknologi, dan kata cari. */
function grafikBulan(semua, a, k) {
  const { bulan, tanpa } = perBulan(a, 12, semua), n = bulan.reduce((s, x) => s + x.n, 0);
  if (!n) return "";
  const p = bulan.reduce((m, x) => (x.n > m.n ? x : m));
  const judul = tt("pn.bln.judul", { n: num(n), m: num(bulan.length), bulan: namaBulan(p.bulan), v: num(p.n) });
  const g = kolom(bulan.map((x) => ({ label: namaBulan(x.bulan), v: x.n, tip: tt("pn.bln.tip", { bulan: namaBulan(x.bulan), n: num(x.n) }) })), { label: judul });
  return judulG(judul) + g + catatan(tt("pn.bln.catatan", { n: num(n), m: num(a.length), t: num(tanpa), set: tt("pn.set." + k) }));
}

/** Grafik pengumuman AMDAL dan UKL-UPL per triwulan sejak 2022. */
function grafikTriwulan(a, periksa) {
  const tw = perTriwulan(a, periksa), n = tw.reduce((s, x) => s + x.n, 0);
  if (!n) return "";
  const nama = (x) => tt("pn.tw.label", { q: x.q, th: String(x.th).slice(2) });
  const p = tw.reduce((m, x) => (x.n > m.n ? x : m));
  const judul = tt("pn.tw.judul", { n: num(n), tw: tt("pn.tw.label", { q: p.q, th: p.th }), v: num(p.n) });
  const items = tw.map((x) => ({
    label: nama(x) + (x.berjalan ? "*" : ""), v: x.n, sorot: x.berjalan,
    tip: [tt("pn.tw.tip", { tw: tt("pn.tw.label", { q: x.q, th: x.th }), n: num(x.n) }), daftarHitung(x.tek, namaTek), daftarHitung(x.jenis, (j) => j), x.berjalan ? tt("pn.tw.berjalan", { tanggal: tgl(periksa) }) : ""].filter(Boolean).join(". "),
  }));
  return judulG(judul) + kolom(items, { label: judul }) + catatan(tt("pn.tw.catatan", { n: num(n), m: num(a.length), tanggal: tgl(periksa) }));
}

/** Jalankan fn saat el mendekati layar (atau langsung bila hash menunjuk ke sana). */
function saatTampak(el, hash, fn) {
  if (location.hash === hash) { fn().then(() => el.scrollIntoView()); return; }
  el.innerHTML = hantuHtml(4);
  const o = new IntersectionObserver((e) => { if (e.some((x) => x.isIntersecting)) { o.disconnect(); fn(); } }, { rootMargin: "400px" });
  o.observe(el);
}
const gagal = (el, ulang) => { el.innerHTML = galatHtml("jaringan"); el.querySelector("[data-aksi=ulang]")?.addEventListener("click", ulang); };

/* ---------- pantau resmi ---------- */
let pengamat = false;
export function bagPantau(el) {
  gayaGrafik();
  const bangun = async () => {
    pengamat = true;
    // semua berkas dibaca di sini: tab hanya dirender untuk kelompok yang berisi
    const data = Object.fromEntries(await Promise.all(Object.entries(SET).map(async ([k, s]) => [k, await muat(s.berkas).catch(() => null)])));
    const { isi: ada, kosong } = kelompok(data, L);
    if (!ada.includes(S.set)) S.set = ada[0] || S.set;
    const tanpaHtml = () => (kosong.length ? catatan(tt("pn.tanpa", { daftar: kosong.map((k) => tt("pn.set." + k)).join(", ") })) : "");
    el.innerHTML = seksi({
      id: "pantau", ik: "regulasi", topik: tt("pn.topik"), judul: tt("pn.judul", { n: ada.length }), turunan: false, sub: tt("pn.sub"), csv: true,
      isi: `<div class="jm-tab" role="tablist" aria-label="${esc(tt("pn.tab"))}">${ada.map((k) => tabHtml(k)).join("")}</div>
        ${tanpaHtml()}
        <div class="kp-saring">${cariHtml({ id: "pnQ", label: tt("pn.cari"), placeholder: tt("pn.cari") })}${pilihHtml({ id: "pnTek", ikon: "jenis", label: tt("pn.tek"), opsi: [["", tt("pn.semua_tek")], ...TEK.map((k) => [k, namaTek(k), "tek:" + k])], nilai: S.tek })}</div>
        <div id="pnIsi" role="tabpanel" aria-live="polite"></div>`,
    });
    el.querySelector("#pnQ").value = S.q;
    import("/inti/pilih.js").then((m) => m.pasangPilih()).catch(() => {});
    pasang(el);
    el.querySelector(".jm-ex").addEventListener("jm:csv", (e) => { e.detail.baris = [[tt("tabel.tanggal"), tt("tabel.judul"), tt("tabel.keterangan"), tt("tabel.sumber")], ...tampil.map((r) => [r.tanggal || "", r.judul, r.ket.filter(Boolean).join(", "), r.sumber])]; });
    await isi(el);
  };
  if (pengamat) bangun(); else saatTampak(el, "#pantau", bangun);
}

async function isi(el) {
  const k = S.set, set = SET[k], wadah = el.querySelector("#pnIsi");
  tampil = [];
  if (!cache.has(set.berkas)) wadah.innerHTML = hantuHtml(4);
  let h;
  try { h = set.olah(await muat(set.berkas), L); } catch { if (S.set === k) gagal(wadah, () => isi(el)); return; }
  if (S.set !== k) return;
  const a = tampil = saring(h.baris, S);
  S.hal = Math.min(S.hal, Math.max(1, Math.ceil(a.length / PER)));
  const info = [tt("pn.periksa", { tanggal: tanggalTeks(h.periksa), n: num(h.baris.length) }), h.keluar ? tt("pn.keluar", { n: num(h.keluar) }) : ""].join(" ");
  const ket = [`<p class="jm-bantu">${esc(info)}</p>`, set.rumah ? `<p><a href="${esc(set.rumah)}">${esc(tt("pn.rumah." + k))}</a></p>` : ""];
  const daftar = a.length
    ? [`<ul class="inf-daftar">`, ...a.slice((S.hal - 1) * PER, S.hal * PER).map(barisHtml), `</ul>`, paginasiHtml({ hal: S.hal, total: a.length, per: PER })]
    : [`<div class="jm-kosong">${ikon("info", 24)}<p>${esc(tt(h.baris.length ? "pn.kosong" : "pn.kosong_set"))}</p></div>`];
  const grafik = [k === "amdal" ? grafikTriwulan(a, h.periksa) : "", grafikBulan(h.baris, a, k)].join("");
  const asal = grafik ? sumber([{ sumber: tt("pn.set." + k), url: k === "amdal" ? "https://amdalnet.kemenlh.go.id/" : set.rumah, tanggal: h.periksa }]) : "";
  wadah.innerHTML = [...ket, grafik, asal, ...daftar].join("");
  batasiGrafik(wadah);
}

function pasang(el) {
  if (el.dataset.pn) return;
  el.dataset.pn = "1";
  const susul = () => nanti(() => isi(el));
  const cari = debounce(() => { S.hal = 1; isi(el); });
  el.addEventListener("input", (e) => { if (e.target.id === "pnQ") { S.q = e.target.value; cari(); } });
  el.addEventListener("change", (e) => { if (e.target.id === "pnTek") { S.tek = e.target.value; S.hal = 1; susul(); } });
  el.addEventListener("click", (e) => {
    const t = e.target.closest("[data-set]"), h = e.target.closest("[data-hal]");
    if (t) {
      S.set = t.dataset.set; S.hal = 1;
      for (const b of el.querySelectorAll("[data-set]")) { b.setAttribute("aria-selected", String(b === t)); b.tabIndex = b === t ? 0 : -1; }
      susul();
    } else if (h && !h.disabled) { S.hal = Number(h.dataset.hal); sorotHalaman(h, S.hal); susul(); }
  });
  el.addEventListener("keydown", (e) => {
    const t = e.target.closest("[data-set]"), langkah = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!t || !langkah) return;
    const a = [...el.querySelectorAll("[data-set]")], b = a[(a.indexOf(t) + langkah + a.length) % a.length];
    b.focus(); b.click();
  });
}

/* ---------- matriks program x teknologi ---------- */
let matriksMuat = false;
export function bagMatriks(el, program) {
  const bangun = async () => {
    matriksMuat = true;
    let reg;
    try { reg = await muat("regulasi.json"); } catch { gagal(el, bangun); return; }
    const m = matriks(program, reg.baris);
    const aturan = new Set(m.baris.flatMap((b) => Object.values(b.sel).flat().map((x) => x.id)));
    const kolom = [{ label: tt("tabel.program"), v: (b) => L(b.nama) }, ...m.tek.map((k) => ({ label: namaTek(k), v: (b) => (b.sel[k] || []).map((x) => x.nama).join("; ") }))];
    const selHtml = (b, k) => (b.sel[k]
      ? `<td data-label="${esc(namaTek(k))}" class="kp-ada"><ul>${b.sel[k].map((x) => `<li><a href="/regulasi?id=${encodeURIComponent(x.id)}">${esc(x.nama)}</a></li>`).join("")}</ul></td>`
      : `<td data-label="${esc(namaTek(k))}" class="kp-nol">-</td>`);
    const tabelHtml = () => [`<div class="jm-gulir"><table class="jm-tabel kp-mat" data-urut="tidak" aria-label="${esc(tt("mx.topik"))}"><thead><tr><th scope="col" data-urut="tidak">${esc(tt("tabel.program"))}</th>`,
      ...m.tek.map((k) => `<th scope="col" data-urut="tidak">${esc(namaTek(k))}</th>`), `</tr></thead><tbody>`,
      ...m.baris.map((b) => [`<tr><td data-label="${esc(tt("tabel.program"))}"><b>${esc(L(b.nama))}</b></td>`, ...m.tek.map((k) => selHtml(b, k)), `</tr>`].join("")), `</tbody></table></div>`].join("");
    el.innerHTML = seksi({
      id: "matriks", ik: "tabel", topik: tt("mx.topik"), judul: tt("mx.judul", { n: m.baris.filter((b) => Object.keys(b.sel).length).length, p: m.baris.length, k: aturan.size }), sub: tt("mx.sub"), csv: true,
      isi: [tabelHtml(), catatan(tt("mx.cara")), sumber([{ sumber: tt("sumber.direktori"), url: "/regulasi", tanggal: reg.dibangun_pada, tahun: 2026 }])].join(""),
    });
    el.querySelector(".jm-ex").addEventListener("jm:csv", (e) => { e.detail.baris = [kolom.map((c) => c.label), ...m.baris.map((b) => kolom.map((c) => c.v(b)))]; });
  };
  if (matriksMuat) bangun(); else saatTampak(el, "#matriks", bangun);
}
