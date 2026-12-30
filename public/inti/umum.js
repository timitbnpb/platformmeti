/* Pembantu bersama layar: esc, nanti, debounce, api, keadaan komponen (DS §6.0). */
import { t, ada, angka, bulat } from "/i18n.js";

/* en/em dash dari data JSON dinormalkan jadi "-" di satu tempat (pemilik 8 Nov 2026) */
export const esc = (s) => String(s ?? "").replace(/[\u2013\u2014]/g, "-").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

/** Foto berita lewat Worker (tanpa host luar di CSP): peta = berita_foto.json, kosong bila id tak punya foto. */
export const fotoBerita = (peta, id) => (peta && peta[id] ? "/api/foto-berita/" + encodeURIComponent(id) : "");

/** Serahkan kerja berat SESUDAH satu bingkai tercat (dua rAF; setTimeout jaring untuk tab tersembunyi). INP.md kelas kelima. */
export function nanti(fn) {
  let sudah = false;
  const jalan = () => { if (!sudah) { sudah = true; fn(); } };
  requestAnimationFrame(() => requestAnimationFrame(jalan));
  setTimeout(jalan, 120);
}

/** Jalankan fn sekali saat el mendekati layar. Selagi isi di atasnya belum tergambar halaman masih pendek dan kakinya tampak "dekat",
    jadi jaraknya diperiksa lagi sesudah jeda; bila sudah terdorong jauh, tunggu pembaca menggulir. */
export function saatDekat(el, fn, { jarak = 600, jeda = 1200 } = {}) {
  let h;
  const o = new IntersectionObserver((a) => {
    if (h || !a.some((x) => x.isIntersecting)) return;
    h = setTimeout(() => {
      h = 0;
      if (!el.isConnected) return o.disconnect();
      const r = el.getBoundingClientRect();
      if (r.top > innerHeight + jarak || r.bottom < -jarak) return;
      o.disconnect(); fn();
    }, scrollY > 0 ? 0 : jeda);
  }, { rootMargin: `${jarak}px 0px` });
  o.observe(el);
}

/** Debounce ketik 120 ms (DS §6.0). */
export function debounce(fn, ms = 120) {
  let h;
  return (...a) => { clearTimeout(h); h = setTimeout(() => fn(...a), ms); };
}

export const ikon = (nama, ukuran = 20) => `<svg class="jm-ik" width="${ukuran}" height="${ukuran}" aria-hidden="true" focusable="false"><use href="/img/ikon.svg?v=2#i-${nama}"/></svg>`;

/** Hanya jalur relatif di situs sendiri (cegah pengalihan terbuka, KPV §4). */
export function amanKe(ke) {
  return typeof ke === "string" && /^\/(?![/\\])/.test(ke) && !/[\u0000-\u001f]/.test(ke) ? ke : "/";
}

/** Tujuan sesudah masuk: bagian halaman (#konsultasi) ikut bila parameter ke belum memuatnya. Fragmen tiket TOTP tidak pernah ikut. Tetap hanya jalur dalam situs. */
export function tujuanKe(ke, hash = "") {
  const u = amanKe(ke);
  return u !== "/" && !u.includes("#") && /^#(?!totp=)[^\s\\]+$/.test(hash) ? u + hash : u;
}

/* ---------- API (DT §4.3) ---------- */

export class GalatApi extends Error {
  constructor(kode, status) { super(kode); this.kode = kode; this.status = status; }
}
const KODE_STATUS = { 401: "belum-masuk", 403: "dilarang", 404: "tidak-ada", 405: "metode", 409: "konflik", 413: "terlalu-besar", 422: "salah-masukan", 429: "terlalu-sering", 502: "layanan", 503: "fitur_belum_aktif" };

/* Baca (GET) yang gagal karena gangguan sesaat dicoba sekali lagi sesudah 1,2 detik. Tulis tidak pernah diulang sendiri: bisa tercatat dua kali. */
export async function api(jalur, opsi = {}) {
  try { return await sekali(jalur, opsi); } catch (e) {
    const sesaat = e instanceof GalatApi && ((e.kode === "jaringan" && navigator.onLine) || [502, 504].includes(e.status) || (e.status === 503 && e.kode !== "fitur_belum_aktif"));
    if (!sesaat || (opsi.metode ?? "GET") !== "GET") throw e;
    await new Promise((r) => setTimeout(r, 1200));
    return sekali(jalur, opsi);
  }
}
async function sekali(jalur, { metode = "GET", badan, signal } = {}) {
  const opsi = { method: metode, credentials: "same-origin", headers: { "x-pb": "1" }, signal };
  if (badan !== undefined) { opsi.headers["content-type"] = "application/json"; opsi.body = JSON.stringify(badan); }
  let r;
  try { r = await fetch(jalur, opsi); } catch (e) {
    if (e.name === "AbortError") throw e;
    throw new GalatApi("jaringan", 0);
  }
  let d = null;
  try { d = await r.json(); } catch (e) {}
  if (!r.ok) {
    const mentah = d && (typeof d.kode === "string" ? d.kode : typeof d.galat === "string" ? d.galat : "");
    throw new GalatApi(/^[a-z][a-z0-9_-]{1,40}$/.test(mentah) ? mentah : KODE_STATUS[r.status] || "umum", r.status);
  }
  return d;
}

/** Kode galat string -> kalimat dari kamus; tidak pernah pesan mentah server. */
export function galatTeks(kode) {
  const k = "galat." + kode;
  return ada(k) ? t(k) : t("galat.umum");
}

/* ---------- keadaan komponen ---------- */

export const hantuHtml = (baris = 4) => `<div class="jm-hantu" role="status" aria-label="${esc(t("jm.memuat"))}">${"<i></i>".repeat(baris)}</div>`;

export function kosongHtml(kunciPesan, aksi) {
  const tombol = aksi ? `<button type="button" class="jm-tbl" data-aksi="${esc(aksi.data)}">${esc(t(aksi.kunci))}</button>` : "";
  return `<div class="jm-kosong">${ikon("info", 32)}<p>${esc(t(kunciPesan))}</p>${tombol}</div>`;
}

/* Sesi berakhir: "Coba lagi" akan gagal terus, jadi tawarkan Masuk yang kembali ke halaman ini.
   muatUlang: pemanggil tidak memasang pendengar klik sendiri, pendengar di bawah yang memuat ulang halaman. */
export function galatHtml(kode, muatUlang = false) {
  return `<div class="jm-galat" role="alert">${ikon("peringatan", 32)}<p>${esc(galatTeks(kode))}</p>${/^belum[-_]masuk$/.test(kode)
    ? `<a class="jm-tbl jm-tbl-utama" href="/masuk?ke=${encodeURIComponent(location.pathname + location.search + location.hash)}">${esc(t("jm.masuk"))}</a>`
    : `<button type="button" class="jm-tbl" data-aksi="ulang"${muatUlang ? " data-muat-ulang" : ""}>${esc(t("jm.galat.ulang"))}</button>`}</div>`;
}

/** Pesan dalam formulir: jenis "galat" atau "ok". */
export function pesanHtml(jenis, teks) {
  const role = jenis === "galat" ? "alert" : "status";
  return `<div class="jm-pesan jm-pesan-${jenis}" role="${role}">${ikon(jenis === "galat" ? "peringatan" : "centang")}<span>${esc(teks)}</span></div>`;
}

/** Judul berhuruf Kapital Tiap Kata -> huruf kalimat (singkatan <=5 huruf kapital, "Indonesia", dan kata pertama dijaga). Judul yang sudah wajar tidak diubah. */
export function judulHuruf(v) {
  const s = String(v ?? "");
  const kata = s.split(/\s+/).filter((w) => /^[A-Z][a-z]/.test(w));
  if (kata.length < 3 || kata.length < s.split(/\s+/).length * 0.6) return s;
  return s.split(/(\s+)/).map((w, i) => (i === 0 || /^[A-Z0-9]{2,5}\W*$/.test(w) || /^(Indonesia|Republik|Papua|Jawa|Sumatera|Kalimantan|Sulawesi)/.test(w) || !/^[A-Z][a-z]/.test(w) ? w : w[0].toLowerCase() + w.slice(1))).join("");
}

/* ---------- uang ---------- */

/** Satu pintu format rupiah (teks polos, panggil esc saat disisipkan): rupiah(1234) -> "Rp 1.234", negatif "-Rp 1.234", null/NaN -> "-".
    ringkas: mulai 1 juta jadi "Rp 2,5 miliar" (juta/miliar/triliun, 1 desimal kecuali opsi desimal diisi). */
export function rupiah(n, { ringkas = false, desimal } = {}) {
  if (typeof n !== "number" || !Number.isFinite(n)) return "-";
  const a = Math.abs(n);
  let d = desimal ?? 0, x = a, satuan = "";
  if (ringkas) for (const [b, u] of [[1e12, "triliun"], [1e9, "miliar"], [1e6, "juta"]]) if (a >= b) { x = a / b; d = desimal ?? 1; satuan = " " + t("mk.u." + u); break; }
  return `${n < 0 && bulat(x, d) !== 0 ? "-" : ""}Rp ${angka(x, { desimal: d })}${satuan}`;
}

/* ---------- tab: panah dan roving tabindex untuk SEMUA role="tablist" (satu pendengar, tanpa salinan per layar) ---------- */

if (typeof document !== "undefined") {
  document.addEventListener("click", (e) => { if (e.target.closest?.("[data-muat-ulang]")) location.reload(); });
  const tabDi = (l) => [...l.querySelectorAll('[role="tab"]')].filter((b) => b.closest('[role="tablist"]') === l && !b.disabled && !b.hidden);
  const putar = (l) => { const s = tabDi(l), on = s.find((b) => b.getAttribute("aria-selected") === "true") || s[0]; for (const b of s) b.tabIndex = b === on ? 0 : -1; return on; };
  let tikus = false;
  document.addEventListener("pointerdown", () => { tikus = true; }, true);
  document.addEventListener("keydown", (e) => {
    tikus = false;
    const tb = e.target.closest?.('[role="tab"]'), l = tb?.closest('[role="tablist"]');
    if (!l || e.altKey || e.ctrlKey || e.metaKey || document.activeElement !== tb) return; // fokus sudah pindah = layar itu punya pendengar sendiri
    const s = tabDi(l), i = s.indexOf(tb), tegak = l.getAttribute("aria-orientation") === "vertical";
    const ke = { [tegak ? "ArrowDown" : "ArrowRight"]: i + 1, [tegak ? "ArrowUp" : "ArrowLeft"]: i - 1, Home: 0, End: s.length - 1 }[e.key];
    if (ke === undefined || i < 0) return;
    e.preventDefault();
    const b = s[(ke + s.length) % s.length];
    b.focus(); b.click();
    /* Layar yang menggambar ulang deretan tabnya saat diklik membuang tombol berfokus: kembalikan fokus ke tab terpilih. */
    const pulih = () => {
      const l2 = l.isConnected ? l : l.id && document.getElementById(l.id), on = l2 && putar(l2);
      if (on && !b.isConnected && (!document.activeElement || document.activeElement === document.body)) on.focus();
    };
    pulih(); setTimeout(pulih, 200);
  });
  /* Tab masuk ke deretan: satu perhentian saja, yaitu tab yang terpilih. */
  document.addEventListener("focusin", (e) => {
    const l = e.target.closest?.('[role="tab"]')?.closest('[role="tablist"]');
    if (!l || l.contains(e.relatedTarget)) return;
    const on = putar(l);
    if (!tikus && on && on !== e.target) on.focus();
  });
  document.addEventListener("click", (e) => { const l = e.target.closest?.('[role="tablist"]'); if (l) queueMicrotask(() => l.isConnected && putar(l)); });
}

/** Isian kotak kode: kode polos, atau alamat penuh dari QR tiket (pemindai genggam mengetik seluruh alamatnya). */
export const kodeTiket = (v) => { const s = v.trim(), i = s.indexOf("#"); return (i < 0 ? null : new URLSearchParams(s.slice(i + 1)).get("kode")) ?? s; };
