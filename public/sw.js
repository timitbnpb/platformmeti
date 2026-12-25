/* Service worker Jaringan METI (G45-1602, DT gelombang-4 §7). Cache hanya cadangan saat offline: semua permintaan jaringan dulu,
   jadi tidak ada kode basi sesudah rilis. Yang boleh disimpan hanya kerangka statis (DAFTAR_AWAL dan pola KERANGKA).
   /api/* tidak pernah disentuh, dan halaman (navigasi) tidak pernah disimpan, termasuk halaman bertoken /daftar/lacak, /kta/v, /sertifikat.
   Gerbang: tests/gerbang-pwa-cache.test.mjs menjalankan berkas ini dan merah bila ada simpanan di luar daftar. */
const VERSI_SW = "2";
const CACHE = "jm-kerangka-" + VERSI_SW;
const OFFLINE = "/offline";   // tanpa .html: aset Cloudflare mengalihkan /offline.html ke /offline, dan jawaban alihan tidak boleh disimpan
const DAFTAR_AWAL = [OFFLINE, "/offline.js", "/kta_dompet.js", "/tema.js", "/i18n.js", "/inti/tema.css", "/inti/gaya.css", "/inti/jm.css", "/inti/kh.css", "/inti/offline.css",
  "/img/ikon.svg", "/img/logo-meti-tanda.png", "/fonts/inter-400.woff2", "/fonts/inter-700.woff2"];
const KERANGKA = /^\/(inti|i18n|fonts)\/[^?#]+$|^\/img\/ikon[^/]*$/;

const bolehSimpan = (url) => url.origin === self.location.origin && !url.pathname.startsWith("/api/") && (DAFTAR_AWAL.includes(url.pathname) || KERANGKA.test(url.pathname));
/* 302 ke /masuk (sesi habis, D19) tidak boleh tersimpan sebagai isi berkas: hanya 200 asli dari asal sendiri */
const layakSimpan = (r) => r && r.ok && !r.redirected && r.type === "basic";

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => Promise.all(DAFTAR_AWAL.map(async (jalur) => {
    const r = await fetch(jalur, { credentials: "same-origin", cache: "no-cache" });
    if (!layakSimpan(r)) throw new Error("awal " + jalur);
    await c.put(jalur, r);
  }))));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((n) => n.startsWith("jm-") && n !== CACHE).map((n) => caches.delete(n)))).then(() => self.clients.claim()));
});

/* halaman meminta versi baru dipakai sekarang (tombol Muat ulang pada pemberitahuan) */
self.addEventListener("message", (e) => { if (e.data === "lewati") self.skipWaiting(); });

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin || url.pathname.startsWith("/api/")) return;
  if (req.mode === "navigate") {
    e.respondWith(fetch(req).catch(() => caches.match(OFFLINE).then((r) => r || Response.error())));
    return;
  }
  if (!bolehSimpan(url)) return;
  e.respondWith(fetch(req).then((r) => {
    // cache yang sudah dihapus saat keluar akun tidak dibuat lagi oleh unduhan yang masih jalan
    if (layakSimpan(r)) { const salin = r.clone(); e.waitUntil(caches.has(CACHE).then((ada) => ada && caches.open(CACHE).then((c) => c.put(url.pathname, salin)))); }
    return r;
  }, () => caches.match(url.pathname).then((r) => r || Response.error())));
});
