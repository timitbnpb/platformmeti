/* Potongan bersama layar Media: meta tulisan dan kartu. */
import { t, angka, tanggal, tanggalDariUnix, bahasaData } from "/i18n.js";
import { esc } from "/inti/umum.js";
import { PROV } from "/inti/prov_singkat.js";
import { pilTek } from "/inti/ikon_tek.js";

export const TOPIK = ["surya", "bayu", "hidro", "panas-bumi", "bioenergi", "biomassa-sampah", "penyimpanan", "hidrogen", "nuklir"];
export const namaProv = (kode) => PROV[kode]?.[0] || "";
export const tekHtml = (k) => (k ? pilTek(k) : "");
export const tgl = (unix) => (unix ? tanggal(tanggalDariUnix(unix)) : "-");
export const rubrikHtml = (r) => `<span class="jm-pil">${esc(t("med.r." + r))}</span>`;
export const lembagaHtml = (b) => (b.lembaga ? `, ${esc(b.lembaga)}` : "");
export const gambarHtml = (g, malas = true) => (g ? `<img src="${esc(g.src)}" alt="${esc(g.alt)}"${malas ? ' loading="lazy"' : ""}>` : "");

export function kartuHtml(b, utama = false) {
  const g = b.gambar;
  return `<article class="jm-petak med-butir${utama ? " med-utama" : ""}${utama && g ? " med-berfoto" : ""}">${gambarHtml(g, !utama)}
    <div class="med-meta">${rubrikHtml(b.rubrik)}${tekHtml(b.topik)}${b.prov ? `<span>${esc(namaProv(b.prov))}</span>` : ""}</div>
    <h3><a href="/media/${esc(b.slug)}">${esc(b.judul)}</a></h3>
    <p${bahasaData() === "en" ? ' lang="id"' : ""}>${esc(b.ringkasan)}</p>
    ${b.rubrik === "opini" ? `<p class="med-bantu">${esc(t("med.opini"))}</p>` : ""}
    <p class="med-meta"><a href="/media?penulis=${esc(b.penulis_id)}">${esc(b.penulis)}</a><span>${esc(tgl(b.terbit_pada))}</span><span>${esc(t("med.menit", { n: angka(b.menit) }))}</span></p></article>`;
}
