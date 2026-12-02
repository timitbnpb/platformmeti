/* FIXTURE JAHAT untuk tests/gerbang-pwa-cache.test.mjs: service worker yang menyimpan semua jawaban GET, termasuk /api/* dan halaman bertoken.
   Bukan kode produk dan tidak pernah disajikan. Gerbang wajib merah untuk berkas ini. */
self.addEventListener("install", (e) => { e.waitUntil(caches.open("jm-jahat").then((c) => c.addAll(["/offline", "/api/saya"]))); });
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  e.respondWith(fetch(e.request).then((r) => { const s = r.clone(); e.waitUntil(caches.open("jm-jahat").then((c) => c.put(e.request, s))); return r; }));
});
