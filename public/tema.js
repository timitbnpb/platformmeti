/* Dipasang sinkron di <head> sebelum cat pertama (tanpa kedip). localStorage selalu di try/catch. */
try { const t = localStorage.getItem("jm-tema"); if (t === "light" || t === "dark") document.documentElement.dataset.theme = t; } catch (e) {}
/* GM-13: kontras tinggi dan ukuran huruf, juga sebelum cat pertama. blocking="render": lembar sisipan skrip tetap menahan gambar pertama. */
try {
  const d = document.documentElement, h = localStorage.getItem("jm-huruf");
  if (localStorage.getItem("jm-kontras") === "tinggi") d.dataset.kontras = "tinggi";
  if (h === "besar" || h === "sangat") d.dataset.huruf = h;
} catch (e) {}
document.head.insertAdjacentHTML("beforeend", '<link rel="stylesheet" href="/inti/baca.css" blocking="render">');
