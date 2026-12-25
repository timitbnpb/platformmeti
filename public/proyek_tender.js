/* Tab halaman /proyek. Dipanggil proyek.js sesudah mulaiHalaman(). Tender dan lelang ada di /lelang. */
import { tabHalaman } from "/inti/tab_halaman.js";

export function pasangTender() {
  if (location.hash === "#tender") return location.replace("/lelang#putaran"); // tab lama pindah ke /lelang
  if (!document.getElementById("pjTab")) return;
  tabHalaman("pjTab", { label: "pj.tab.label", tab: [
    { k: "proyek", ikon: "peta", teks: "pj.tab.proyek", panel: "pnProyek", muat: async () => {} },
    { k: "terpadu", ikon: "petir", teks: "pj.tab.terpadu", panel: "pnTerpadu", muat: () => import("/pelacak-proyek.js") },
    { k: "besar", ikon: "analisis", teks: "pj.tab.besar", panel: "pnBesar", muat: () => import("/proyek_besar.js") },
    { k: "henti", ikon: "blokir", teks: "pj.tab.henti", panel: "pnHenti", muat: () => import("/proyek_henti.js") },
    { k: "peringatan", ikon: "peringatan", teks: "pj.tab.peringatan", panel: "pnMacet", muat: () => import("/macet.js").then((m) => m.pasang()) },
  ] });
}
