/* Dipasang sinkron di <head> sebelum cat pertama (tanpa kedip). localStorage selalu di try/catch. */
try { const t = localStorage.getItem("jm-tema"); if (t === "light" || t === "dark") document.documentElement.dataset.theme = t; } catch (e) {}
/* Hasil terbit: <html data-v> = sidik peta /data/versi.json (sidik tiap berkas data); data-vp = sidik berkas publik untuk tamu. Data beralamat
   sidik boleh disimpan peramban (src/worker.js). Peta baru diambil saat halaman pertama kali meminta data; gagal = minta tanpa sidik. */
{ const d = document.documentElement.dataset, v = d.v, asli = v && window.fetch; /* regulasi.json: hanya /regulasi, /transisi-pltu, /direktori, /admin, dan /isi-data yang membaca ringkasan. Diputuskan per halaman, supaya satu halaman tidak pernah mengunduh ringkas dan utuh. */
  const utuh = /^\/(regulasi|transisi-pltu|direktori|admin|isi-data)(?![\w-])/.test(v ? location.pathname : "");
  if (v) {
    const publik = JSON.parse(d.vp || "{}"); let peta;
    const sidik = (j) => publik[j] ? Promise.resolve(publik[j]) : (peta ||= asli.call(window, "/data/versi.json?v=" + v).then((r) => (r.ok ? r.json() : {})).catch(() => ({}))).then((m) => m[j]);
    window.fetch = (u, o) => {
      const j = u === "/data/regulasi.json" && !utuh ? "/data/regulasi.ringkas.json" : typeof u === "string" && /^\/(data|geo)\/[^?]+(\?ringkas)?$/.test(u) ? u.replace(/\.json\?ringkas$/, ".ringkas.json") : null;
      return j ? sidik(j).then((s) => asli.call(window, s ? j + "?v=" + s : j, o)) : asli.call(window, u, o);
    };
  } }
/* Tombol kontras tinggi dan ukuran huruf dihapus (pemilik 25 Des 2026); setelan lama dibersihkan supaya tampilan tidak tertinggal tanpa tombol untuk mematikannya. */
try { localStorage.removeItem("jm-kontras"); localStorage.removeItem("jm-huruf"); } catch (e) {}
/* Tinggi cadangan wadah (data/tinggi_wadah.json) dilepas begitu orang mulai memakai halaman, atau 15 detik sesudah halaman dimuat (5 detik terlalu cepat: di 4G lambat data /jejaring baru tiba di detik ke-9). */
{ const siap = () => document.documentElement.classList.add("jm-tinggi-lepas");
  addEventListener("load", () => setTimeout(siap, 15000)); for (const a of ["pointerdown", "keydown", "wheel", "touchstart"]) addEventListener(a, siap, { once: true, capture: true, passive: true }); }
