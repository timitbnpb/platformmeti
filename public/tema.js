/* Dipasang sinkron di <head> sebelum cat pertama (tanpa kedip). localStorage selalu di try/catch. */
try { const t = localStorage.getItem("jm-tema"); if (t === "light" || t === "dark") document.documentElement.dataset.theme = t; } catch (e) {}
/* Hasil terbit: <html data-v> = sidik seluruh data. Data beralamat versi boleh disimpan peramban (src/worker.js), jadi kunjungan berikutnya tanpa unduh ulang. */
{ const v = document.documentElement.dataset.v, asli = v && window.fetch; /* regulasi.json: hanya /regulasi, /transisi-pltu, /direktori, /admin, dan /isi-data yang membaca ringkasan. Diputuskan per halaman, supaya satu halaman tidak pernah mengunduh ringkas dan utuh. */
  const utuh = /^\/(regulasi|transisi-pltu|direktori|admin|isi-data)(?![\w-])/.test(v ? location.pathname : "");
  if (v) window.fetch = (u, o) => asli.call(window, u === "/data/regulasi.json" && !utuh ? "/data/regulasi.ringkas.json?v=" + v : typeof u === "string" && /^\/(data|geo)\/[^?]+(\?ringkas)?$/.test(u) ? u.replace(/\.json\?ringkas$/, ".ringkas.json") + "?v=" + v : u, o); }
/* Tombol kontras tinggi dan ukuran huruf dihapus (pemilik 25 Des 2026); setelan lama dibersihkan supaya tampilan tidak tertinggal tanpa tombol untuk mematikannya. */
try { localStorage.removeItem("jm-kontras"); localStorage.removeItem("jm-huruf"); } catch (e) {}
/* Tinggi cadangan wadah (data/tinggi_wadah.json) dilepas begitu orang mulai memakai halaman, atau 15 detik sesudah halaman dimuat (5 detik terlalu cepat: di 4G lambat data /jejaring baru tiba di detik ke-9). */
{ const siap = () => document.documentElement.classList.add("jm-tinggi-lepas");
  addEventListener("load", () => setTimeout(siap, 15000)); for (const a of ["pointerdown", "keydown", "wheel", "touchstart"]) addEventListener(a, siap, { once: true, capture: true, passive: true }); }
