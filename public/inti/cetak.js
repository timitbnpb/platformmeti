/* Cetak satu dokumen (surat tagihan, kuitansi, berita acara): dokumen ditaruh di #cetakDok, hanya itu yang tercetak, lalu dibuang. Dimuat saat tombol cetak ditekan. */
import { esc } from "/inti/umum.js";

let gaya = null;
const muatGaya = () => (gaya ||= new Promise((ok) => {
  const l = document.createElement("link");
  l.rel = "stylesheet"; l.href = "/inti/cetak.css"; l.onload = l.onerror = ok;
  document.head.append(l);
}));
/** isiHtml sudah di-escape pemanggil. */
export async function cetakDokumen(isiHtml) {
  await muatGaya();
  document.getElementById("cetakDok")?.remove();
  const d = document.createElement("article");
  d.id = "cetakDok";
  d.innerHTML = isiHtml;
  document.body.append(d);
  document.documentElement.classList.add("cetak-dok");
  addEventListener("afterprint", () => { d.remove(); document.documentElement.classList.remove("cetak-dok"); }, { once: true });
  print();
}
/** Kolom tanda tangan: nama sengaja dikosongkan untuk diisi tangan. peran = teks biasa. */
export const tandaTanganHtml = (...peran) => `<div class="cd-ttd">${peran.map((p) => `<div><p>${esc(p)}</p><i></i><p>(.............................................)</p></div>`).join("")}</div>`;
