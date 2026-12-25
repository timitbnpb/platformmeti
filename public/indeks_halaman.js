/* /indeks: Indeks kesiapan provinsi, kesehatan proyek, dan keyakinan bisnis. Modul tiap tab dimuat saat tabnya pertama dibuka; alamat lama dialihkan 301 ke ?tab= (src/worker.js). */
import { mulaiHalaman } from "/inti/kepala.js";
import { tabHalaman, pasangSekali } from "/inti/tab_halaman.js";

await mulaiHalaman();
tabHalaman("tabHal", { label: "gab.aria", tab: [
  { k: "indeks", ikon: "medali", teks: "gab.indeks", panel: "pnUtama", muat: pasangSekali("/indeks.js", "pnUtama") },
  { k: "keyakinan", ikon: "survei", teks: "gab.keyakinan", panel: "pnKeyakinan", muat: pasangSekali("/indeks-keyakinan.js", "pnKeyakinan") },
] });
