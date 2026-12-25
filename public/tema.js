/* Dipasang sinkron di <head> sebelum cat pertama (tanpa kedip). localStorage selalu di try/catch. */
try { const t = localStorage.getItem("jm-tema"); if (t === "light" || t === "dark") document.documentElement.dataset.theme = t; } catch (e) {}
/* Hasil terbit: <html data-v> = sidik seluruh data. Data beralamat versi boleh disimpan peramban (src/worker.js), jadi kunjungan berikutnya tanpa unduh ulang. */
{ const v = document.documentElement.dataset.v, asli = v && window.fetch; if (v) window.fetch = (u, o) => asli.call(window, typeof u === "string" && /^\/(data|geo)\/[^?]+$/.test(u) ? u + "?v=" + v : u, o); }
/* GM-13: kontras tinggi dan ukuran huruf, juga sebelum cat pertama. blocking="render": lembar sisipan skrip tetap menahan gambar pertama. */
try {
  const d = document.documentElement, h = localStorage.getItem("jm-huruf");
  if (localStorage.getItem("jm-kontras") === "tinggi") d.dataset.kontras = "tinggi";
  if (h === "besar" || h === "sangat") d.dataset.huruf = h;
} catch (e) {}
if (document.documentElement.dataset.kontras || document.documentElement.dataset.huruf) document.head.insertAdjacentHTML("beforeend", '<link rel="stylesheet" href="/inti/baca.css" blocking="render">'); // semua aturannya bergantung atribut ini; saat tombolnya ditekan dimuat inti/baca.js
