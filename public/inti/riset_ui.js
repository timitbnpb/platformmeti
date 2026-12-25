/* Pembantu kecil blok riset (bursa dan pajak karbon, pusat data, kesediaan membayar): sumber per angka, tabel, lipatan, grafik rentang.
   Teks panjang berasal dari data dwibahasa {id,en}; kamus hanya memuat label. */
import { angka, t, bahasaData } from "/i18n.js";
import { esc } from "/inti/umum.js";

export const L = (x) => (x && typeof x === "object" ? x[bahasaData()] ?? x.id ?? "" : String(x ?? ""));
export const N = (v, d = 0) => (Array.isArray(v) ? v.map((x) => N(x, d)).join(" - ") : Number.isFinite(v) ? angka(v, { desimal: d }) : "-");
/** desimal secukupnya: angka bulat tanpa koma */
export const Na = (v) => (Array.isArray(v) ? v.map(Na).join(" - ") : N(v, Number.isInteger(v) ? 0 : 2));
export const srcHtml = (...s) => s.filter(Boolean).map((x) => `<a href="${esc(x.url)}" target="_blank" rel="noopener noreferrer">${esc(x.penerbit)}, ${esc(String(x.tahun))}</a>`).join("; ");
export const ketHtml = (s) => (s ? `<p class="jm-bantu">${esc(s)}</p>` : "");
export const lipatHtml = (judul, isiHtml) => `<details><summary>${esc(judul)}</summary>` + isiHtml + "</details>";
/** angka kosong tampil sebagai "belum ada angka" beserta alasannya, tidak pernah nol */
export const kosongAngkaHtml = (alasan) => `<span class="jm-redup">${esc(t("rs.belum"))}</span>${alasan ? `<small> ${esc(L(alasan))}</small>` : ""}`;
/* isi sel sudah HTML aman dari pemanggil (esc atau pembantu *Html), jadi disambung, bukan disisipkan */
const tdHtml = (isiHtml, label) => `<td data-label="${esc(label)}">` + isiHtml + "</td>";
export const tabelHtml = (kepala, baris) => `<div class="jm-gulir"><table class="jm-tabel"><thead><tr>${kepala.map((k) => `<th>${esc(k)}</th>`).join("")}</tr></thead><tbody>${baris.map((r) => `<tr>${r.map((x, i) => tdHtml(x, kepala[i])).join("")}</tr>`).join("")}</tbody></table></div>`;
export const butirHtml = (arr) => `<ul>${arr.join("")}</ul>`;

export const gayaGrafik = () => { if (!document.querySelector('link[href="/grafik.css"]')) document.head.insertAdjacentHTML("beforeend", '<link rel="stylesheet" href="/grafik.css">'); };
/** grafik rentang (E-35) di el; h.baris = [{label, a, b}], h.ref garis acuan */
export async function gambarRentang(el, h, o) {
  gayaGrafik();
  const { rentang } = await import("/inti/analisis_konsultan.js");
  el.innerHTML = rentang(h, { d: 0, ...o, lebar: Math.max(260, el.clientWidth || 640) });
}
