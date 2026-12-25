/* /sektor: Peta sektor organisasi, kuadran pemain, dan peta pemain per peran. Modul tiap tab dimuat saat tabnya pertama dibuka; alamat lama dialihkan 301 ke ?tab= (src/worker.js). */
import { mulaiHalaman } from "/inti/kepala.js";
import { tabHalaman, pasangSekali } from "/inti/tab_halaman.js";

await mulaiHalaman();
document.getElementById("pnKuadran").insertAdjacentHTML("afterend", '<div id="pnPemain" class="jm-gab jm-an" hidden></div>');
tabHalaman("tabHal", { label: "gab.aria", tab: [
  { k: "sektor", ikon: "topik", teks: "gab.sektor", panel: "pnUtama", muat: pasangSekali("/sektor.js", "pnUtama") },
  { k: "kuadran", ikon: "presentasi", teks: "gab.kuadran", panel: "pnKuadran", muat: pasangSekali("/kuadran.js", "pnKuadran") },
  { k: "pemain", ikon: "sambung", teks: "gab.pemain", panel: "pnPemain", muat: pasangSekali("/peta_pemain.js", "pnPemain") },
  { k: "startup", ikon: "peta", teks: "ps.st.tab", panel: "pnStartup", muat: pasangSekali("/peta_startup.js", "pnStartup") },
] });
