/* Pantauan peramban (B71, B72, B76), hidup sendiri begitu diimpor kepala.js.
   Galat: pesan tersaring, berkas:baris, jalur tanpa query, versi, jenis peramban kasar; dicuplik, maksimal 5 per tab.
   Kecepatan: LCP, INP, CLS dari 10 persen pemuatan. Keduanya hanya untuk pengguna yang masuk, lewat fetch keepalive
   (bukan sendBeacon, yang tidak bisa memasang x-pb: penjaga CSRF tidak perlu dikecualikan).
   B76: berkas /a/ versi lama sudah tidak ada sesudah rilis = muat ulang sekali per versi; bila ada isian, tanya dulu. */
import { t } from "/i18n.js";
import { esc } from "/inti/umum.js";
import { bersihkanPesan, rapikanJalur } from "/inti/pantau_rumus.js";

const CUPLIK_GALAT = 0.5, MAKS_GALAT = 5, CUPLIK_CEPAT = 0.1;
const simpan = (k, v) => { try { sessionStorage.setItem(k, v); } catch (e) { /* penyimpanan dilarang */ } };
const baca = (k) => { try { return sessionStorage.getItem(k); } catch (e) { return null; } };
const masuk = () => !!baca("jm-saya");                                   // disimpan kepala.js hanya untuk yang masuk
const kirim = (isi) => { if (masuk()) fetch("/api/pantau", { method: "POST", keepalive: true, headers: { "content-type": "application/json", "x-pb": "1" }, body: JSON.stringify(isi) }).catch(() => {}); };
const aset = () => [...document.querySelectorAll('script[src^="/a/"],link[rel=modulepreload][href^="/a/"]')].map((e) => e.getAttribute("src") || e.getAttribute("href"));
const versi = () => aset().join(" ").match(/\/a\/h_[\w-]+-([0-9a-f]{10})\.js/)?.[1] || "dev";
function peramban() {
  const u = navigator.userAgent;
  const j = /Edg\//.test(u) ? "edge" : /Firefox\/|FxiOS/.test(u) ? "firefox" : /Chrome\/|CriOS/.test(u) ? "chrome" : /Safari\//.test(u) ? "safari" : "lain";
  return /Mobi|Android/.test(u) ? j + "-hp" : j;
}

/* ---------- galat ---------- */
const pernah = new Set();
const ikut = Math.random() < CUPLIK_GALAT;
function lapor(pesan, url, baris) {
  if (!ikut || !masuk() || /^ResizeObserver loop/.test(pesan)) return;   // peringatan peramban, bukan galat
  let berkas = "";
  if (url) {
    let u; try { u = new URL(url, location.href); } catch (e) { return; }
    if (u.origin !== location.origin) return;                           // skrip ekstensi atau pihak lain bukan urusan kita
    berkas = u.pathname;
  }
  const p = bersihkanPesan(pesan), kunci = `${p}|${berkas}|${baris}`, n = Number(baca("jm-galat-n")) || 0;
  if (!p || pernah.has(kunci) || n >= MAKS_GALAT) return;
  pernah.add(kunci); simpan("jm-galat-n", String(n + 1));
  kirim({ j: "galat", pesan: p, berkas, baris: baris || 0, halaman: rapikanJalur(location.pathname), versi: versi(), peramban: peramban() });
}

/* ---------- berkas versi lama (B76) ---------- */
const GAGAL_MODUL = /dynamically imported module|importing a module script failed/i;
let diisi = false, sedang = false;
function versiLama() {
  if (sedang || navigator.onLine === false) return;
  const v = aset().join(" ");
  let sudah; try { sudah = JSON.parse(baca("jm-muat-ulang")) || []; } catch (e) { sudah = []; }
  if (!v || sudah.includes(v)) return;                                   // tanpa catatan yang bisa disimpan, jangan berisiko berputar
  simpan("jm-muat-ulang", JSON.stringify([...sudah, v].slice(-5)));
  if (baca("jm-muat-ulang") === null) return;
  sedang = true;
  if (!diisi) { location.reload(); return; }
  const d = document.createElement("dialog");
  d.className = "jm-dlg"; d.setAttribute("aria-labelledby", "pantauJ");
  d.innerHTML = `<h2 id="pantauJ">${esc(t("pantau.ulang.j"))}</h2><p>${esc(t("pantau.ulang.d"))}</p><form method="dialog"><button class="jm-tbl" value="ulang">${esc(t("pantau.ulang.ya"))}</button> <button class="jm-tbl" value="nanti">${esc(t("pantau.ulang.nanti"))}</button></form>`;
  d.addEventListener("close", () => { if (d.returnValue === "ulang") location.reload(); d.remove(); });
  document.body.append(d); d.showModal();
}

/* ---------- kecepatan ---------- */
function ukurCepat() {
  const bisa = globalThis.PerformanceObserver?.supportedEntryTypes || [];
  if (document.visibilityState !== "visible" || !bisa.length) return;   // tab yang dibuka di latar membuat LCP palsu
  const h = {};
  const amati = (type, fn, opsi) => { if (bisa.includes(type)) new PerformanceObserver((l) => l.getEntries().forEach(fn)).observe({ type, buffered: true, ...opsi }); };
  amati("largest-contentful-paint", (e) => { h.lcp = Math.round(e.startTime); });
  let jendela = 0, awal = 0, akhir = 0;
  if (bisa.includes("layout-shift")) h.cls = 0;
  amati("layout-shift", (e) => {
    if (e.hadRecentInput) return;
    if (jendela && e.startTime - akhir < 1000 && e.startTime - awal < 5000) jendela += e.value; else { jendela = e.value; awal = e.startTime; }
    akhir = e.startTime; h.cls = Math.max(h.cls, Math.round(jendela * 1000) / 1000);
  });
  // ponytail: INP = interaksi terlama (abaikan 1 per 50), tanpa pustaka web-vitals
  const lama = new Map();
  const interaksi = (e) => { if (e.interactionId) lama.set(e.interactionId, Math.max(e.duration, lama.get(e.interactionId) || 0)); };
  amati("event", interaksi, { durationThreshold: 40 });
  amati("first-input", interaksi);
  addEventListener("visibilitychange", function tutup() {
    if (document.visibilityState !== "hidden") return;
    removeEventListener("visibilitychange", tutup);
    const d = [...lama.values()].sort((a, b) => b - a);
    if (d.length) h.inp = d[Math.min(d.length - 1, Math.floor(d.length / 50))];
    if (Object.keys(h).length) kirim({ j: "cepat", halaman: rapikanJalur(location.pathname), ...h });
  });
}

addEventListener("error", (e) => {
  const el = e.target;
  if (el && el !== window) { if (/\/a\/[\w.-]+\.(js|css)$/.test(el.src || el.href || "")) versiLama(); return; }
  if (GAGAL_MODUL.test(e.message)) versiLama();
  lapor(e.message, e.filename, e.lineno);
}, true);
addEventListener("unhandledrejection", (e) => {
  const r = e.reason, pesan = r?.message ? `${r.name}: ${r.message}` : String(r);
  if (GAGAL_MODUL.test(pesan)) versiLama();
  const m = String(r?.stack || "").match(/(https?:\/\/[^\s)]+?):(\d+):\d+/);
  lapor(pesan, m?.[1], Number(m?.[2]) || 0);
});
/* impor dinamis yang galatnya ditelan pemanggil: tetap terlihat sebagai berkas /a/ berstatus 404 */
if (globalThis.PerformanceObserver?.supportedEntryTypes?.includes("resource"))
  new PerformanceObserver((l) => { if (l.getEntries().some((e) => e.responseStatus === 404 && /\/a\/[\w.-]+\.js$/.test(e.name))) versiLama(); }).observe({ type: "resource", buffered: true });
addEventListener("input", (e) => { if (e.isTrusted && e.target.type !== "search") diisi = true; }, true);
if (Math.random() < CUPLIK_CEPAT) ukurCepat();
