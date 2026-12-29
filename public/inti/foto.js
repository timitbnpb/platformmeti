/* Foto beranda berukuran besar punya varian lebar 480 dan 800 (dibuat dengan sharp; kredit sama dengan berkas asal, lihat img/beranda/KREDIT.md).
   Foto tanpa varian keluar sebagai src biasa. */
import { esc } from "/inti/umum.js";

/* nama -> varian 800 ada; karbon asalnya sudah 800 dan lebih kecil daripada hasil kompres ulang */
const VARIAN = { "surya-cirata": true, "bayu-sidrap": true, "bioenergi-sawit": true, "hidro-saguling": true, karbon: false, "panas-bumi-sibayak": true, "pembiayaan-hijau": true };

export function fotoAttrHtml(url, sizes) {
  const nama = /^\/img\/beranda\/([\w-]+)\.webp$/.exec(url)?.[1];
  if (!(nama in VARIAN)) return `src="${esc(url)}"`;
  const d = "/img/beranda/" + nama, b800 = VARIAN[nama] ? d + "-800.webp" : d + ".webp";
  return `src="${esc(b800)}" srcset="${esc(d)}-480.webp 480w, ${esc(b800)} 800w" sizes="${esc(sizes)}"`;
}
