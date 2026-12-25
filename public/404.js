// Halaman 404: kepala, kaki, dan kartu Tahukah Anda (hanya tampil bila data terbuka bagi pengunjung); tombol Masuk hanya untuk yang belum masuk.
import { mulaiHalaman } from "/inti/kepala.js";
import { pasangTahukah } from "/inti/tahukah.js";
const saya = await mulaiHalaman();
if (saya?.masuk) document.querySelector('.jm-404 a[href="/masuk"]')?.remove();
pasangTahukah(document.getElementById("tahukah"));
