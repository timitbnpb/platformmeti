/* Dipasang sinkron di <head> sebelum cat pertama (tanpa kedip). localStorage selalu di try/catch. */
try { const t = localStorage.getItem("jm-tema"); if (t === "light" || t === "dark") document.documentElement.dataset.theme = t; } catch (e) {}
/* Hasil terbit: <html data-v> = sidik seluruh data. Data beralamat versi boleh disimpan peramban (src/worker.js), jadi kunjungan berikutnya tanpa unduh ulang. */
{ const v = document.documentElement.dataset.v, asli = window.fetch; if (v) window.fetch = (u, o) => asli.call(window, typeof u === "string" && /^\/(data|geo)\/[^?]+$/.test(u) ? u + "?v=" + v : u, o); }
