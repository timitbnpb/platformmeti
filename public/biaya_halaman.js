/* Tab Biaya di /investasi (dimuat malas oleh investasi_halaman.js): empat subtab: Biaya listrik (biaya_listrik.js), Harga komponen (harga_komponen.js),
   Biaya per MW (uang_biaya.js), dan Tangga harga (uang_tangga.js).
   Alamat lama /biaya-listrik dialihkan ke #biaya dan /harga-komponen ke #harga-komponen. */
import { tabHalaman } from "/inti/tab_halaman.js";

tabHalaman("tabBiaya", {
  label: "ivh.sub.biaya",
  tab: [
    { k: "biaya-listrik", hash: "biaya", ikon: "kalkulator", teks: "ivh.sub.listrik", panel: "panelBiayaListrik", cocok: (h) => !/^#(harga-komponen|biaya-per-mw|tangga-harga)$/.test(h), muat: () => import("/biaya_listrik.js") },
    { k: "harga-komponen", ikon: "tag", teks: "ivh.sub.komponen", panel: "panelHargaKomponen", muat: () => import("/harga_komponen.js") },
    { k: "biaya-per-mw", ikon: "analisis", teks: "ivh.sub.permw", panel: "panelBiayaMw", muat: () => import("/uang_biaya.js") },
    { k: "tangga-harga", ikon: "grafik", teks: "ivh.sub.tangga", panel: "panelTanggaHarga", muat: () => import("/uang_tangga.js") },
  ],
});
