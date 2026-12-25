/* /teknologi: Teknologi energi: modul tiap teknologi dan pelacak. Modul tiap tab dimuat saat tabnya pertama dibuka; alamat lama dialihkan 301 ke ?tab= (src/worker.js). */
import { mulaiHalaman } from "/inti/kepala.js";
import { tabHalaman, pasangSekali } from "/inti/tab_halaman.js";

await mulaiHalaman();
tabHalaman("tabHal", { label: "gab.aria", tab: [
  { k: "teknologi", ikon: "jenis", teks: "gab.teknologi", panel: "pnUtama", muat: pasangSekali("/teknologi.js", "pnUtama") },
  { k: "pelacak", ikon: "tingkat", teks: "gab.pelacak", panel: "pnPelacak", muat: pasangSekali("/pelacak.js", "pnPelacak") },
] });
