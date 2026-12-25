/* /surat/v/<kode>: cek keaslian surat keluar METI tanpa login (SURAT-ANGGOTA-UNIT.md §7). Server hanya mengirim nomor, tanggal, perihal
   (kosong untuk surat rahasia), dan status. Memakai tata letak verifikasi KTA (kta.css, kelas ktav-*). Bukan tanda tangan elektronik. */
import { t, tanggal } from "/i18n.js";
import { api, esc, ikon, galatTeks } from "/inti/umum.js";
import { mulaiHalaman } from "/inti/kepala.js";

await mulaiHalaman();
const akar = document.getElementById("ktav");
const kode = location.pathname.split("/").pop();
const NADA = { bernomor: ["ok", "centang"], terkirim: ["ok", "centang"], dijawab: ["ok", "centang"], batal: ["bad", "peringatan"] };
const logoHtml = () => `<img class="ktav-logo" src="/img/logo-meti.png" width="50" height="72" alt="METI">`;
const barisHtml = (label, isi) => `<div><dt>${esc(t(label))}</dt><dd>${esc(isi)}</dd></div>`;
let data = null, galat = "";

function gambar() {
  document.title = t("srv.title");
  if (galat) {
    akar.innerHTML = `<section class="ktav-kartu">${logoHtml()}<span class="ktav-lencana warn">${ikon("peringatan", 32)}</span><h1>${esc(t("srv.gagal"))}</h1><p class="ktav-catatan">${esc(galatTeks(galat))}</p>
      <button type="button" class="jm-tbl" id="srvUlang">${esc(t("jm.galat.ulang"))}</button></section>`;
    document.getElementById("srvUlang").addEventListener("click", muat);
    return;
  }
  if (!data) {
    akar.innerHTML = `<section class="ktav-kartu">${logoHtml()}<span class="ktav-lencana bad">${ikon("silang", 32)}</span><h1>${esc(t("srv.tidak_ada"))}</h1><p class="ktav-catatan">${esc(t("srv.tidak_ada_isi"))}</p></section>`;
    return;
  }
  const [nada, ik] = NADA[data.status] || NADA.batal, batal = nada === "bad";
  akar.innerHTML = `<section class="ktav-kartu" aria-labelledby="vJudul">${logoHtml()}<span class="ktav-lencana ${esc(nada)}">${ikon(ik, 32)}</span>
    <h1 id="vJudul">${esc(t(batal ? "srv.batal" : "srv.sah"))}</h1><p class="ktav-catatan">${esc(t(batal ? "srv.batal_isi" : "srv.sah_isi"))}</p><p class="ktav-nama">${esc(data.nomor)}</p>
    <dl class="ktav-dl">${barisHtml("srv.tanggal", tanggal(data.tanggal, { gaya: "panjang" }))}${barisHtml("srv.perihal", data.perihal || t("srv.perihal_rahasia"))}${barisHtml("srv.status", t("srv.s." + (NADA[data.status] ? data.status : "batal")))}</dl>
    <p class="ktav-catatan">${esc(t("srv.catatan"))}</p></section>`;
}
async function muat() {
  akar.innerHTML = '<div class="jm-hantu" role="status"><i></i><i></i><i></i></div>';
  data = null; galat = "";
  try { data = await api("/api/surat-verifikasi/" + encodeURIComponent(kode)); } catch (e) { if (e.status !== 404) galat = e.kode || "jaringan"; }
  gambar();
}
document.addEventListener("jm:bahasa", gambar);
muat();
