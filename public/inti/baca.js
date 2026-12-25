/* Kontras tinggi dan tiga ukuran huruf (GM-13). Keadaan: localStorage jm-kontras dan jm-huruf, atribut di <html>.
   Sebelum cat pertama dipasang /tema.js. Lembar /inti/baca.css hanya dimuat bila salah satunya menyala. */
export const UKURAN = ["", "besar", "sangat"];
const ATUR = { kontras: ["jm-kontras", ["", "tinggi"]], huruf: ["jm-huruf", UKURAN] };

/* nilai di luar daftar dianggap bawaan; bawaan = atribut dan simpanan dihapus */
export function atur(akar, jenis, nilai, penyimpan) {
  const [kunci, sah] = ATUR[jenis], v = sah.includes(nilai) ? nilai : "";
  if (v) akar.dataset[jenis] = v; else delete akar.dataset[jenis];
  if (v && akar.ownerDocument && !akar.querySelector('link[href="/inti/baca.css"]')) akar.ownerDocument.head.insertAdjacentHTML("beforeend", '<link rel="stylesheet" href="/inti/baca.css">');
  try { const p = penyimpan || localStorage; if (v) p.setItem(kunci, v); else p.removeItem(kunci); } catch (e) {}
  return v;
}

/* esc lokal: umum.js mengimpor /i18n.js (jalur mutlak), jadi modul ini tak bisa diuji di Node bila mengimpornya */
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

export function bacaHtml(t, akar) {
  const tombolHtml = (jenis, nilai, nyala, kunci, teks, i18n = "") => `<button type="button" data-baca="${esc(jenis)}" data-nilai="${esc(nilai)}" aria-pressed="${nyala ? "true" : "false"}" aria-label="${esc(t(kunci))}" title="${esc(t(kunci))}" data-i18n-attr="aria-label:${esc(kunci)};title:${esc(kunci)}"><span${i18n ? ` data-i18n="${esc(i18n)}"` : ""}>${esc(teks)}</span></button>`;
  return `<div class="jm-baca" role="group" aria-label="${t("bc.grup")}" data-i18n-attr="aria-label:bc.grup">
    ${tombolHtml("kontras", "tinggi", akar.dataset.kontras === "tinggi", "bc.kontras", t("bc.kontras"), "bc.kontras")}
    <span class="jm-baca-huruf" role="group" aria-label="${t("bc.huruf")}" data-i18n-attr="aria-label:bc.huruf">${[["", "bc.h0", "A"], ["besar", "bc.h1", "A+"], ["sangat", "bc.h2", "A++"]].map(([v, k, x]) => tombolHtml("huruf", v, (akar.dataset.huruf || "") === v, k, x)).join("")}</span></div>`;
}

/* chrome tombol berubah seketika; restyle seluruh halaman menyusul lewat tunda() */
export function pasangBaca(kaki, tunda) {
  kaki.addEventListener("click", (e) => {
    const b = e.target.closest("[data-baca]"); if (!b) return;
    const { baca: jenis, nilai } = b.dataset;
    const baru = jenis === "kontras" && b.getAttribute("aria-pressed") === "true" ? "" : nilai;
    if (jenis === "kontras") b.setAttribute("aria-pressed", String(!!baru));
    else for (const x of kaki.querySelectorAll('[data-baca="huruf"]')) x.setAttribute("aria-pressed", String(x === b));
    tunda(() => atur(document.documentElement, jenis, baru));
  });
}
