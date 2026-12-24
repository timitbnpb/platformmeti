// Halaman 404: hanya kepala dan kaki situs; tombol Masuk hanya untuk yang belum masuk.
import { mulaiHalaman } from "/inti/kepala.js";
const saya = await mulaiHalaman();
if (saya?.masuk) document.querySelector('.jm-404 a[href="/masuk"]')?.remove();
