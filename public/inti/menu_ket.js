/* Keterangan satu baris tiap butir menu (kunci ps.k.<halaman>). Dimuat saat menu pertama kali didekati, supaya kamus awal tiap halaman tetap kecil (KAMUS_MALAS di bangun.mjs). */
import { t, kamusMalas } from "/i18n.js";
export async function isiKeterangan(menu) {
  await kamusMalas("/inti/menu_ket.js");
  for (const s of menu.querySelectorAll("small[data-ket]")) { const k = "ps.k." + s.dataset.ket; s.dataset.i18n = k; s.textContent = t(k); }
}
