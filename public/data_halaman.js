/* /data: Katalog data terbuka, lembar fakta, dan rekonsiliasi angka. Modul tiap tab dimuat saat tabnya pertama dibuka; alamat lama dialihkan 301 ke ?tab= (src/worker.js). */
import { mulaiHalaman } from "/inti/kepala.js";
import { tabHalaman, pasangSekali } from "/inti/tab_halaman.js";
import { ringkasPonsel } from "/inti/ringkas_ponsel.js";

const saya = await mulaiHalaman();
ringkasPonsel({ per: 5 });
/* tautan ke satu besaran (/data#kapasitas-..., /data#pembangkitan-...) membuka tab rekonsiliasi */
if (/^#(kapasitas|pembangkitan)-/.test(location.hash) && !new URLSearchParams(location.search).has("tab")) history.replaceState(null, "", "/data?tab=rekonsiliasi" + location.hash);
tabHalaman("tabHal", { label: "gab.aria", judul: "kdt.judul_halaman", tab: [
  { k: "katalog", ikon: "tabel", teks: "gab.katalog", panel: "pnUtama", muat: pasangSekali("/data.js", "pnUtama") },
  { k: "lembar", ikon: "ringkasan", teks: "gab.lembar", panel: "pnLembar", muat: pasangSekali("/lembar.js", "pnLembar") },
  { k: "rekonsiliasi", ikon: "status", teks: "gab.rekon", panel: "pnRekon", muat: pasangSekali("/rekonsiliasi.js", "pnRekon", saya) },
] });
