/* "Angka bicara": statistik gaya "3 dari 10 proyek ..." beserta arti, metode, dan data asalnya. Dipasang sekali oleh kepala.js (mulaiHalaman)
   di kaki <main> tiap halaman; halaman tanpa butir tidak mendapat wadah apa pun. Data /data/angka_bicara.json (scripts/pipa/angka_bicara.mjs),
   pecahan dari /inti/pecahan.js. Halaman energi dan /risiko juga mendapat bagian "Risiko dan keberhasilan" (/inti/risiko_sektor.js).
   Malas: data dan gaya baru diminta saat kaki halaman mendekati layar, jadi isi di atasnya tidak bergeser.
   INP: nomor halaman disorot seketika, kartu digambar lewat nanti(). */
import { t, angka, bahasaData } from "/i18n.js";
import { esc, ikon, nanti } from "/inti/umum.js";
import { exHtml } from "/inti/komponen.js";
import { SEKTOR_HAL } from "/inti/sektor_hal.js";

const PER = 3; // paling banyak tiga kartu sekaligus

/** Teks data {id, en}; bahasa Mandarin memakai cabang Inggris. */
export const L = (o) => (o == null ? "" : typeof o === "object" ? o[bahasaData()] ?? o.id ?? "" : String(o));
let janji, css, alat, terpasang = false;
let MIN_SAMPEL, pecahan, paginasiHtml, sorotHalaman; // dimuat bersama data, bukan saat halaman dibuka: muatan awal hanya bertambah satu berkas ini
/** Rumus pecahan dan paginasi; wajib ditunggu sebelum kartuHtml dipakai. */
export const siapAngka = () => (alat ??= Promise.all([import("/inti/pecahan.js"), import("/inti/paginasi.js")]).then(([a, b]) => { pecahan = a.pecahan; MIN_SAMPEL = a.MIN_SAMPEL; paginasiHtml = b.paginasiHtml; sorotHalaman = b.sorotHalaman; }));
/** Satu unduhan untuk kartu dan bagian risiko; gagal = null, pemanggil diam atau menulis "belum tersedia". */
export const muatAngka = () => (janji ??= fetch("/data/angka_bicara.json", { credentials: "same-origin" }).then((r) => (r.ok ? r.json() : null)).catch(() => null));
/** Gaya dimuat sekali dan ditunggu sebelum isi ditaruh, supaya tidak ada kilatan tanpa gaya. */
export const gayaAngka = () => (css ??= new Promise((ok) => {
  const l = document.createElement("link");
  l.rel = "stylesheet"; l.href = "/inti/angka_bicara.css";
  l.addEventListener("load", ok); l.addEventListener("error", ok);
  document.head.append(l);
}));

const persenTeks = (v) => angka(v, { desimal: v < 10 || v > 90 ? 1 : 0 });
/** Deret titik: a dari b terisi. Penyebut di atas 100 tidak digambar (terlalu rapat untuk dibaca), cukup kalimat dan angka aslinya. */
export function titikHtml(p) {
  if (!p || p.b > 100) return "";
  return `<span class="abc-titik abc-titik-${p.b <= 10 ? "besar" : p.b <= 20 ? "sedang" : "kecil"}" role="img" aria-label="${esc(t("abc.titik", { a: angka(p.a), b: angka(p.b) }))}">${Array.from({ length: p.b }).map((_, i) => (i < p.a ? "<i class=\"on\"></i>" : "<i></i>")).join("")}</span>`;
}
const pecahTeks = (p) => t(p.persis ? "abc.p" : "abc.p_sekitar", { a: angka(p.a), b: angka(p.b) });
const kapital = (s) => s.charAt(0).toLocaleUpperCase() + s.slice(1);
/** Kalimat data dengan penanda {p}; pecahan ditebalkan, dan "sekitar" ditulis bila pecahannya pembulatan. */
function kalimatHtml(teks, p) {
  const i = teks.indexOf("{p}");
  if (i < 0 || !p) return esc(teks.replace("{p}", ""));
  const isi = pecahTeks(p);
  return `${esc(teks.slice(0, i))}<b>${esc(i === 0 ? kapital(isi) : isi)}</b>${esc(teks.slice(i + 3))}`;
}
/** Satu kartu. b = { n, dari, kalimat, arti?, metode?, asal?, jenis?, tambahan? (teks), sumberHtml? }. n dan dari kosong: kalimat saja. */
export function kartuHtml(b) {
  const p = Number.isInteger(b.n) && Number.isInteger(b.dari) ? pecahan(b.n, b.dari) : null;
  const asal = (b.asal || []).filter((f) => /^[\w/.-]+\.json$/.test(f));
  const rinciHtml = () => (L(b.metode) || asal.length ? `<details class="abc-metode"><summary>${ikon("info", 16)}<span>${esc(t("abc.metode"))}</span></summary>${L(b.metode) ? `<p>${esc(L(b.metode))}</p>` : ""}${asal.length ? `<p>${esc(t("abc.asal"))}: ${asal.map((f) => `<a href="/data/${esc(f)}" target="_blank" rel="noopener">${esc(f)}</a>`).join(", ")}</p>` : ""}</details>` : "");
  const sumberHtml = () => b.sumberHtml || ""; // sudah dirakit aman oleh pemanggil
  return `<li class="abc-kartu">${b.jenis ? `<span class="abc-jenis">${esc(t("abc.jenis." + b.jenis))}</span>` : ""}${titikHtml(p)}
    <p class="abc-kalimat">${kalimatHtml(L(b.kalimat), p)}${sumberHtml()}</p>
    ${p ? `<p class="abc-asli">${esc(t("abc.asli", { n: angka(p.n), dari: angka(p.N), persen: persenTeks(p.persen) }))}${p.N < MIN_SAMPEL ? ` ${esc(t("abc.kecil"))}` : ""}</p>` : ""}
    ${L(b.arti) ? `<p class="abc-arti"><b>${esc(t("abc.arti"))}</b> ${esc(L(b.arti))}</p>` : ""}${b.tambahan ? `<p class="abc-arti">${esc(b.tambahan)}</p>` : ""}${rinciHtml()}</li>`;
}

const jalurInduk = (j) => "/" + (j.split("/").filter(Boolean)[0] || "");
const provKini = () => { const q = new URLSearchParams(location.search), v = q.get("prov") || q.get("p") || location.pathname.match(/^\/[a-z-]+\/(\d{2})$/)?.[1] || ""; return /^\d{2}$/.test(v) ? v : ""; };
/** Butir untuk sebuah halaman: di halaman provinsi hanya butir provinsi itu, selain itu butir tanpa provinsi. */
export function butirHalaman(D, jalur, prov) {
  const a = (D?.butir || []).filter((b) => b.halaman.includes(jalur) && (b.prov || "") === prov);
  const rasio = (b) => /-rasio$/.test(b.id) && (D.rasio || []).find((r) => r.tek === b.tek && (r.prov || "") === (b.prov || "") && r.rentang);
  return a.map((b) => { const r = rasio(b); return r ? { ...b, tambahan: t("abc.rentang", { a: persenTeks(r.rentang[0]), b: persenTeks(r.rentang[1]), n: angka(r.berjalan) }) } : b; });
}

function gambar(el, butir) {
  let hal = 1;
  const daftarHtml = () => butir.slice((hal - 1) * PER, hal * PER).map((b) => kartuHtml(b)).join("");
  const tulis = () => {
    el.innerHTML = exHtml({ id: "abc", ikon: "grafik", topik: t("abc.ey"), judulHtml: esc(t("abc.j")), subHtml: esc(t("abc.sub")), kelas: "abc",
      isiHtml: `<ul class="abc-kisi" id="abcKisi">${daftarHtml()}</ul><div id="abcPag">${paginasiHtml({ hal, total: butir.length, per: PER, satuan: "abc.u" })}</div>` });
  };
  tulis();
  el.addEventListener("click", (e) => {
    const b = e.target.closest("#abcPag [data-hal]"); if (!b || b.disabled) return;
    hal = +b.dataset.hal;
    sorotHalaman(b, hal); // chrome urgent
    nanti(() => { el.querySelector("#abcKisi").innerHTML = daftarHtml(); el.querySelector("#abcPag").innerHTML = paginasiHtml({ hal, total: butir.length, per: PER, satuan: "abc.u" }); el.querySelector(`#abcPag [data-hal="${hal}"]`)?.focus({ preventScroll: true }); });
  });
  document.addEventListener("jm:bahasa", () => nanti(tulis));
}

/** Jalankan fn saat el mendekati layar (sekali). */
const saatDekat = (el, fn) => { const o = new IntersectionObserver((a) => { if (a.some((x) => x.isIntersecting)) { o.disconnect(); fn(); } }, { rootMargin: "600px 0px" }); o.observe(el); };

/** Tautan #rsk: isi di atasnya masih tumbuh sesudah halaman terbuka, jadi sasaran dikejar sampai pembaca bergerak sendiri atau 12 detik berlalu. */
function tahanSasaran(el) {
  const o = new ResizeObserver(() => el.scrollIntoView()), henti = new AbortController();
  const selesai = () => { o.disconnect(); henti.abort(); };
  for (const e of ["wheel", "touchstart", "keydown", "pointerdown"]) addEventListener(e, selesai, { passive: true, signal: henti.signal });
  setTimeout(selesai, 12000);
  o.observe(document.body);
}

export function pasangAngkaBicara(jalurPenuh = location.pathname) {
  const utama = document.querySelector("main"), jalur = jalurInduk(jalurPenuh);
  if (!utama || terpasang) return;
  terpasang = true;
  const rapat = getComputedStyle(utama).display === "grid" ? " abc-rapat" : ""; // main berkisi sudah memberi jarak sendiri
  const taruh = (el) => { const an = document.getElementById("anHal"); an ? an.before(el) : utama.append(el); };
  if (SEKTOR_HAL[jalur] || jalur === "/risiko") {
    /* tempatnya sudah pasti ada, jadi dipesan sejak awal: tautan #rsk langsung punya sasaran dan kaki halaman tidak melompat */
    const rs = document.createElement("div");
    rs.id = "rsk"; rs.className = "rsk-wadah" + rapat;
    taruh(rs);
    const muat = () => Promise.all([import("/inti/risiko_sektor.js"), gayaAngka(), siapAngka()]).then(([m]) => m.pasangRisikoSektor(rs, SEKTOR_HAL[jalur] || "")).catch(() => rs.remove());
    if (location.hash === "#rsk") { tahanSasaran(rs); muat(); } else saatDekat(rs, muat);
  }
  /* yang diamati kaki halaman, bukan wadah kosong: wadah baru dibuat bila halaman ini memang punya butir.
     ponytail: halaman pendek yang kakinya sudah terlihat saat dimuat ikut memuat data setelah jeda ini; pecah angka_bicara.json per halaman bila itu terasa berat */
  setTimeout(() => saatDekat(document.getElementById("kaki") || utama, async () => {
    const [D] = await Promise.all([muatAngka(), gayaAngka(), siapAngka()]);
    const butir = butirHalaman(D, jalur, provKini());
    if (!butir.length) return;
    const el = document.createElement("div");
    el.className = "abc-wadah" + rapat;
    taruh(el); gambar(el, butir);
  }), 1500);
}
