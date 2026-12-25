/* Garis waktu horizontal berlajur per kategori; zoom = saringan dekade halaman; klik titik membuka pop-up berisi kartu peristiwa. */
import { esc, ikon } from "/inti/umum.js";
import { tt } from "/info_kerangka.js";
import { rentang, susunLajur } from "/sejarah_hitung.js";

const BARIS = 48;
let dlg = null;

function popup(e, label, kartuHtml) {
  if (!dlg) {
    dlg = document.createElement("dialog");
    dlg.className = "jm-dlg sj-dlg";
    dlg.addEventListener("click", (ev) => { if (ev.target === dlg || ev.target.closest(".sj-tutup")) dlg.close(); });
    document.body.append(dlg);
  }
  dlg.setAttribute("aria-label", label);
  dlg.innerHTML = `<button type="button" class="sj-chip sj-tutup">${ikon("tutup", 16)}${esc(tt("tutup"))}</button><ul class="sj-dlg-isi">${kartuHtml(e)}</ul>`;
  dlg.showModal();
}

/** peristiwa sudah tersaring; dekade 0 = seluruh rentang. */
export function gambarLajur(akar, { peristiwa, semua, kategori, dekade, ikonKat, judul, tglTeks, kartuHtml }) {
  const [a, b] = rentang(semua, dekade), ruang = akar.clientWidth || 900;
  const ppt = Math.max((ruang - 50) / (b - a), dekade ? 64 : 14);
  const { lebar, lajur } = susunLajur(peristiwa, kategori, [a, b], ppt);
  const langkah = dekade ? (ppt < 48 ? 2 : 1) : 10;
  const tik = [];
  for (let y = a; y <= b; y += langkah) tik.push(y);
  const lajurHtml = (l) => `<div class="sj-lj sj-k-${esc(l.kat)}"><p class="sj-lj-n">${ikon(ikonKat[l.kat], 16)}${esc(tt("kat." + l.kat))}</p><div class="sj-trek" data-t="${esc(l.baris * BARIS)}">${l.titik.map((p) => `<button type="button" class="sj-titik" data-id="${esc(p.e.id)}" data-x="${p.x.toFixed(1)}" data-y="${esc(p.r * BARIS + 2)}" aria-haspopup="dialog" aria-label="${esc(tglTeks(p.e))}: ${esc(judul(p.e))}" title="${esc(tglTeks(p.e))}: ${esc(judul(p.e))}">${ikon(ikonKat[l.kat], 16)}<span>${esc(p.e.tahun)}</span></button>`).join("")}</div></div>`;
  akar.innerHTML = `<div class="sj-gulir" tabindex="0" role="group" aria-label="${esc(tt("lajur.label"))}"><div class="sj-kanvas"><div class="sj-sumbu" aria-hidden="true">${tik.map((y) => `<span data-x="${esc((24 + (y - a) * ppt).toFixed(1))}">${esc(y)}</span>`).join("")}</div>${lajur.map((l) => lajurHtml(l)).join("")}</div></div><p class="jm-bantu">${esc(tt("lajur.bantu"))}</p>`;
  // posisi lewat CSSOM karena CSP menolak atribut gaya
  akar.querySelector(".sj-kanvas").style.width = lebar + "px";
  for (const el of akar.querySelectorAll("[data-x]")) el.style.left = el.dataset.x + "px";
  for (const el of akar.querySelectorAll("[data-y]")) el.style.top = el.dataset.y + "px";
  for (const el of akar.querySelectorAll("[data-t]")) el.style.height = el.dataset.t + "px";
  akar.querySelector(".sj-kanvas").addEventListener("click", (ev) => {
    const t = ev.target.closest(".sj-titik");
    if (t) { const e = peristiwa.find((x) => x.id === t.dataset.id); popup(e, judul(e), kartuHtml); }
  });
}
