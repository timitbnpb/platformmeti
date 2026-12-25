/* /banding: Pembanding provinsi, organisasi, proyek, dan negara ASEAN. Modul tiap tab dimuat saat tabnya pertama dibuka; alamat lama dialihkan 301 ke ?tab= (src/worker.js). */
import { mulaiHalaman } from "/inti/kepala.js";
import { tabHalaman, pasangSekali } from "/inti/tab_halaman.js";

await mulaiHalaman();
tabHalaman("tabHal", { label: "gab.aria", tab: [
  { k: "banding", ikon: "banding", teks: "gab.banding", panel: "pnUtama", muat: pasangSekali("/banding.js", "pnUtama") },
  { k: "asean", ikon: "asean", teks: "gab.asean", panel: "pnAsean", muat: pasangSekali("/asean.js", "pnAsean") },
  { k: "dunia10", ikon: "globe", teks: "gab.dunia10", panel: "pnDunia", muat: pasangSekali("/dunia10.js", "pnDunia") },
] });
