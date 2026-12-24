// Halaman 404: kepala, kaki, dan kartu Tahukah Anda (hanya tampil bila data terbuka bagi pengunjung).
import { mulaiHalaman } from "/inti/kepala.js";
import { pasangTahukah } from "/inti/tahukah.js";
await mulaiHalaman();
pasangTahukah(document.getElementById("tahukah"));
