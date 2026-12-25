/* /sekretariat (docs/perencanaan/SURAT-ANGGOTA-UNIT.md §7): perwakilan rapat, barang dan kartu, laporan triwulan, ringkasan mingguan, akun resmi.
   Admin dan super melihat lima tab; pengurus hanya rapat yang menunjuk dirinya dan laporan triwulan yang sudah ditetapkan.
   Tab aktif ada di hash; "#perwakilan-<id>" (tautan dari kalender gabungan) membuka tab Perwakilan dan menyorot barisnya. */
import { mulaiHalaman } from "/inti/kepala.js";
import { kosongHtml } from "/inti/umum.js";
import { tabHalaman, pasangSekali } from "/inti/tab_halaman.js";

const saya = await mulaiHalaman(), main = document.getElementById("main");
const adm = ["admin", "super"].includes(saya.peran);
if (!saya.masuk) location.replace("/masuk?ke=" + encodeURIComponent(location.pathname + location.search + location.hash));
else if (!["pengurus", "admin", "super"].includes(saya.peran)) { for (const p of main.querySelectorAll(".sek-panel")) p.remove(); main.insertAdjacentHTML("beforeend", kosongHtml("jm.akses.ditolak")); }
else {
  const tab = [
    { k: "perwakilan", ikon: "orang", panel: "panelWakil", muat: pasangSekali("/sekretariat_wakil.js", "panelWakil", saya), cocok: (h) => h === "#perwakilan" || h.startsWith("#perwakilan-") },
    { k: "barang", ikon: "koper", panel: "panelBarang", muat: pasangSekali("/sekretariat_barang.js", "panelBarang", saya), admin: true },
    { k: "laporan", ikon: "ringkasan", panel: "panelLaporan", muat: pasangSekali("/sekretariat_laporan.js", "panelLaporan", saya) },
    { k: "ringkasan", ikon: "whatsapp", panel: "panelRingkasan", muat: pasangSekali("/sekretariat_ringkasan.js", "panelRingkasan", saya), admin: true },
    { k: "akun", ikon: "kunci", panel: "panelAkun", muat: pasangSekali("/sekretariat_akun.js", "panelAkun", saya), admin: true },
  ].filter((d) => adm || !d.admin).map((d) => ({ ...d, teks: "sek.tab." + d.k }));
  tabHalaman("tabHal", { label: "sek.tab", tab, judul: "sek.title" });
}
