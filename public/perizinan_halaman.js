/* /perizinan: Indeks perizinan provinsi, serta izin dan kontrak listrik. Modul tiap tab dimuat saat tabnya pertama dibuka; alamat lama dialihkan 301 ke ?tab= (src/worker.js). */
import { mulaiHalaman } from "/inti/kepala.js";
import { tabHalaman, pasangSekali } from "/inti/tab_halaman.js";

await mulaiHalaman();
tabHalaman("tabHal", { label: "gab.aria", tab: [
  { k: "perizinan", ikon: "centang", teks: "gab.perizinan", panel: "pnUtama", muat: pasangSekali("/perizinan.js", "pnUtama") },
  { k: "izin", ikon: "kunci", teks: "gab.izin", panel: "pnIzin", muat: pasangSekali("/izin-kontrak.js", "pnIzin") },
] });
