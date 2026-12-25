/* Siaran pers: jumlah dibaca, iklan, dan formulir buletin ringkas (KEPUTUSAN-METI E-68). Dipakai halaman daftar dan rinci.
   Semua bagian diam bila datanya tidak ada: tanpa angka 0, tanpa kotak iklan kosong. Galat API tidak pernah mengganggu artikel. */
import { t, angka } from "/i18n.js";
import { api, esc, ikon, galatTeks, pesanHtml } from "/inti/umum.js";

/* ---------- jumlah dibaca ---------- */
const N = new Map();
let siapBaca = null;
/** Peta id artikel ke jumlah dibaca. Artikel yang belum pernah dibaca tidak ada di peta. Gagal dimuat berarti peta kosong. */
export const muatBaca = () => (siapBaca ||= api("/api/baca").then((d) => { for (const [k, v] of Object.entries(d?.n || {})) if (v > 0) N.set(k, v); return N; }, () => N));
export const jumlahBaca = (id) => N.get(id) || 0;
/** "dibaca N kali"; tidak tampil bila belum ada pembacaan. Angka dan bahasa disegarkan segarkanBaca().
    tetap = tempatnya dipesan (tak terlihat, tak dibacakan) supaya baris tidak bergeser saat angka pertama datang. */
export function dibacaHtml(id, tetap = false) {
  const n = jumlahBaca(id);
  return `<span class="sp-dibaca" data-sp-baca="${esc(id)}"${tetap ? " data-tetap" : ""}${n ? "" : tetap ? ' aria-hidden="true"' : " hidden"}>${ikon("buku", 14)}<span>${n || tetap ? esc(t("sp.dibaca", { n: angka(n) })) : ""}</span></span>`;
}
export function segarkanBaca(akar = document) {
  for (const el of akar.querySelectorAll("[data-sp-baca]")) {
    const n = jumlahBaca(el.dataset.spBaca), tetap = "tetap" in el.dataset;
    el.hidden = !n && !tetap;
    el.toggleAttribute("aria-hidden", !n && tetap);
    el.lastElementChild.textContent = n || tetap ? t("sp.dibaca", { n: angka(n) }) : "";
  }
}
/** Lima artikel paling banyak dibaca selain `kecuali`; kosong bila yang pernah dibaca kurang dari tiga. */
export function terpopuler(baris, kecuali) {
  const d = baris.filter((r) => r.id !== kecuali && jumlahBaca(r.id)).sort((a, b) => jumlahBaca(b.id) - jumlahBaca(a.id) || b.tanggal.localeCompare(a.tanggal));
  return d.length >= 3 ? d.slice(0, 5) : [];
}
/** Catat satu pembacaan setelah artikel terlihat `detik` detik (tab tersembunyi tidak dihitung). masih() salah = batal. */
export function catatBaca(id, { detik = 5, masih = () => true } = {}) {
  let sisa = detik * 1000, mulai = 0, tm = 0;
  const kirim = async () => {
    document.removeEventListener("visibilitychange", atur);
    if (!masih()) return;
    try { const d = await api("/api/baca/" + encodeURIComponent(id), { metode: "POST" }); if (d?.n > 0) { N.set(id, d.n); segarkanBaca(); } } catch { /* diam */ }
  };
  function atur() {
    clearTimeout(tm);
    if (document.visibilityState === "visible") { mulai = Date.now(); tm = setTimeout(kirim, sisa); } else if (mulai) { sisa = Math.max(0, sisa - (Date.now() - mulai)); mulai = 0; }
  }
  document.addEventListener("visibilitychange", atur);
  atur();
}

/* ---------- iklan ---------- */
const UKURAN = { samping: [300, 250], sela: [960, 240], popup: [640, 480] }; // sama dengan rasio di siaran-pers.css: ruang dipesan sebelum gambar datang
let siapIklan = null;
/** { samping: [], sela: [], popup: [] }; gagal dimuat atau tidak ada yang aktif berarti semua kosong. */
export const muatIklan = () => (siapIklan ||= api("/api/iklan").then((d) => d?.iklan || [], () => []).then((l) => Object.fromEntries(Object.keys(UKURAN).map((k) => [k, l.filter((x) => x.letak === k)]))));
const gambarHtml = (x) => `<a class="sp-iklan-a" href="${esc(x.buka)}" target="_blank" rel="sponsored noopener noreferrer"><img src="${esc(x.gambar)}" alt="${esc(x.alt)}" width="${Number(UKURAN[x.letak][0])}" height="${Number(UKURAN[x.letak][1])}" loading="lazy" decoding="async"></a>`;
const labelHtml = () => `<span class="sp-iklan-lbl" data-i18n="sp.ik.label">${esc(t("sp.ik.label"))}</span>`;
/** Satu slot iklan berlabel. Tautan "Pasang iklan" menuju formulir minat di /sponsor. */
export const iklanHtml = (x) => `<aside class="sp-iklan sp-iklan-${esc(x.letak)}" data-iklan="${Number(x.id)}" data-i18n-attr="aria-label:sp.ik.label" aria-label="${esc(t("sp.ik.label"))}">
<p class="sp-iklan-atas">${labelHtml()}<a class="sp-iklan-pasang" href="/sponsor" data-i18n="sp.ik.pasang">${esc(t("sp.ik.pasang"))}</a></p>${gambarHtml(x)}</aside>`;

const terkirim = new Set();
let antre = [], tmTayang = 0, pengamat = null;
function tayang(id) {
  if (terkirim.has(id)) return;
  terkirim.add(id); antre.push(id);
  clearTimeout(tmTayang);
  tmTayang = setTimeout(() => { const id = antre.splice(0, 10); api("/api/iklan/tayang", { metode: "POST", badan: { id } }).catch(() => {}); }, 800);
}
/** Hitung tayang hanya untuk iklan yang benar-benar terlihat (separuh luasnya masuk layar), sekali per muat halaman. */
export function pantauTayang(akar = document) {
  pengamat ||= new IntersectionObserver((daftar) => { for (const e of daftar) if (e.isIntersecting) { pengamat.unobserve(e.target); tayang(Number(e.target.dataset.iklan)); } }, { threshold: 0.5 });
  for (const el of akar.querySelectorAll("[data-iklan]")) if (!terkirim.has(Number(el.dataset.iklan))) pengamat.observe(el);
}

const KUNCI_POPUP = "meti.iklan.popup";
const hariIni = () => new Date().toDateString(); // hari menurut jam peramban
const sudahHariIni = () => { try { return localStorage.getItem(KUNCI_POPUP) === hariIni(); } catch { return true; } }; // penyimpanan ditolak: jangan muncul berulang
/** Iklan pop-up: paling banyak sekali sehari per peramban, baru muncul setelah pembaca menggulir atau membaca 8 detik, tidak menimpa dialog lain. */
export function pasangPopup(daftar) {
  if (!daftar.length || sudahHariIni() || typeof HTMLDialogElement !== "function") return;
  const x = daftar[Math.floor(Date.now() / 864e5) % daftar.length];
  let tm = 0;
  const lepas = () => { clearTimeout(tm); removeEventListener("scroll", gulir); };
  const buka = () => {
    lepas();
    if (sudahHariIni() || document.visibilityState !== "visible" || document.querySelector("dialog[open]")) return;
    try { localStorage.setItem(KUNCI_POPUP, hariIni()); } catch { return; }
    const d = document.createElement("dialog");
    d.className = "sp-iklan-dlg"; d.setAttribute("closedby", "any"); d.setAttribute("aria-label", t("sp.ik.label"));
    d.innerHTML = `<form method="dialog" class="sp-iklan-dlg-atas">${labelHtml()}<a class="sp-iklan-pasang" href="/sponsor" data-i18n="sp.ik.pasang">${esc(t("sp.ik.pasang"))}</a>
<button class="iconbtn" autofocus data-i18n-attr="aria-label:sp.ik.tutup;title:sp.ik.tutup" aria-label="${esc(t("sp.ik.tutup"))}" title="${esc(t("sp.ik.tutup"))}">${ikon("tutup", 20)}</button></form>${gambarHtml(x)}`;
    d.addEventListener("close", () => d.remove());
    // closedby belum ada di semua peramban: tekan dan lepas di luar kotak menutup dialog
    if (!("closedBy" in HTMLDialogElement.prototype)) {
      const luar = (e) => { const r = d.getBoundingClientRect(); return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom; };
      let tekanLuar = false;
      d.addEventListener("pointerdown", (e) => { tekanLuar = luar(e); });
      d.addEventListener("pointerup", (e) => { if (tekanLuar && luar(e)) d.close(); });
    }
    document.body.append(d);
    d.showModal();
    tayang(Number(x.id));
  };
  function gulir() { if (scrollY > 400) buka(); }
  addEventListener("scroll", gulir, { passive: true });
  tm = setTimeout(buka, 8000);
}

/* ---------- buletin ringkas di bawah artikel ---------- */
const MINAT = ["kebijakan", "proyek", "acara", "kajian", "lowongan"];
/** Formulir satu klik memakai alur /langganan: persetujuan tertulis di atas tombol, konfirmasi sesudah terkirim. Fitur belum aktif berarti bagian ini tidak tampil. */
export async function pasangBuletin(el) {
  let s;
  try { s = await api("/api/langganan/saya"); } catch { return; }
  const txHtml = (k) => `data-i18n="${k}">${esc(t(k))}`;
  const kepalaHtml = () => `<h2 class="sp-sub">${ikon("surel", 18)}<span ${txHtml("lg.judul")}</span></h2>`;
  const aturHtml = () => `<a class="sp-asli" href="/langganan">${ikon("topik", 16)}<span ${txHtml("sp.lg.atur")}</span></a>`;
  const aktif = () => { el.innerHTML = `${kepalaHtml()}<p class="sp-bul-status" role="status">${ikon("centang", 18)}<span ${txHtml("lg.akun.aktif")}</span></p>${aturHtml()}`; };
  el.hidden = false;
  if (s.terdaftar && s.aktif) return aktif();
  el.innerHTML = `${kepalaHtml()}<p class="sp-bul-lead" ${txHtml("lg.lead")}</p>
<form class="sp-bul-form"><div class="sp-bul-pesan" aria-live="polite"></div><p class="jm-bantu sp-bul-pdp">${ikon("perisai", 16)}<span ${txHtml("lg.setuju_klik")}</span></p>
<div class="sp-bul-aksi"><button type="submit" class="jm-tbl jm-tbl-utama">${ikon("surel", 18)}<span ${txHtml("lg.kirim_akun")}</span></button>${aturHtml()}</div></form>`;
  el.querySelector("form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const tombol = e.currentTarget.querySelector("button"), pesan = el.querySelector(".sp-bul-pesan");
    tombol.disabled = true; tombol.setAttribute("aria-busy", "true"); pesan.innerHTML = "";
    try {
      await api("/api/langganan", { metode: "POST", badan: { instansi: s.instansi || "", minat: s.minat?.length ? s.minat : MINAT, setuju: true } });
      el.innerHTML = `${kepalaHtml()}${pesanHtml("ok", t("lg.terima.isi"))}${aturHtml()}`;
      el.querySelector(".jm-pesan span").dataset.i18n = "lg.terima.isi";
    } catch (g) {
      pesan.innerHTML = pesanHtml("galat", galatTeks(g.kode || "umum"));
      tombol.disabled = false; tombol.setAttribute("aria-busy", "false");
    }
  });
}
