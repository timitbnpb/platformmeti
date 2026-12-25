/* /meti-wilayah/<kode>/kelola: admin METI Wilayah (docs/perencanaan/ADMIN-WILAYAH.md). Rangka dan panel sama dengan /admin, dibatasi satu provinsi.
   Provinsi dibaca server dari akun; kode di alamat hanya dicocokkan untuk tampilan. Hak ditegakkan di server (/api/wilayah/admin/*).
   INP: penanda tab berubah seketika di handler; isi panel menyusul lewat nanti(). */
import { t, angka, tanggal, tanggalDariUnix, jam } from "/i18n.js";
import { api, esc, ikon, nanti, kosongHtml, galatHtml, hantuHtml } from "/inti/umum.js";
import { mulaiHalaman } from "/inti/kepala.js";
import { siapHtml } from "/inti/siap.js";
import { kepalaTab, ubinKepala, keadaan } from "/admin_umum.js";
import { panelPersetujuan } from "/admin_daftar.js";
import { panelEventUsul } from "/admin_event_usul.js";
import { panelSetoran } from "/admin_setoran.js";
import { panelPengumuman } from "/admin_pengumuman.js";
import { panelData, panelHalaman } from "/wilayah_admin_data.js";
import { DASAR, panelAnggota, panelLowongan, panelTim, panelJejak } from "/wilayah_admin_panel.js";
import { panelLaporan } from "/wilayah_laporan.js";

await mulaiHalaman();
const $ = (id) => document.getElementById(id);
const isi = $("isi");
const kodeUrl = location.pathname.match(/^\/meti-wilayah\/(\d{2})\/kelola\/?$/)?.[1];
/* [kunci, teks, ikon, kelompok] */
const TAB = [["ringkasan", "wa.t.ringkasan", "ringkasan", "ringkasan"], ["data", "wa.t.data", "ubah", "wilayah"], ["halaman", "wa.t.halaman", "beranda", "wilayah"], ["laporan", "wlp.t", "kalender", "wilayah"],
  ["pendaftar", "wa.t.pendaftar", "daftar", "anggota"], ["anggota", "wa.t.anggota", "orang", "anggota"],
  ["acara", "wa.t.acara", "tiket", "antrean"], ["dokumen", "wa.t.dokumen", "unduh", "antrean"], ["lowongan", "wa.t.lowongan", "koper", "antrean"],
  ["pengumuman", "wa.t.pengumuman", "siaran", "kabar"], ["tim", "wa.t.tim", "sambung", "tim"], ["jejak", "wa.t.jejak", "jejak", "tim"]];
const MENU = [["ringkasan", "wa.g.ringkasan", "lonceng"], ["wilayah", "wa.g.wilayah", "wilayah"], ["anggota", "wa.g.anggota", "orang"], ["antrean", "wa.g.antrean", "centang"], ["kabar", "wa.g.kabar", "surel"], ["tim", "wa.g.tim", "perisai"]];
/* [kunci di balasan ringkas, ikon, tab tujuan]: antrean yang diputus di sini, lalu angka provinsi */
const ANTRE = [["pendaftaran", "daftar", "pendaftar"], ["event", "tiket", "acara"], ["setoran", "unduh", "dokumen"], ["kerja", "koper", "lowongan"]];
const ANGKA = [["anggota", "orang", "anggota"], ["kegiatan", "linimasa", "data"], ["menunggu_pusat", "perisai", "data"]];

let R = null, tab = TAB[0][0];
try { R = await api(DASAR + "/ringkas"); }
catch (e) {
  isi.innerHTML = e.kode === "dilarang" ? kosongHtml("wk.bukan_pengurus") : e.kode === "fitur_belum_aktif" ? siapHtml("wk.siap") : galatHtml(e.kode || "umum");
  isi.querySelector("[data-aksi=ulang]")?.addEventListener("click", () => location.reload());
}
if (R && kodeUrl && R.kode !== kodeUrl) isi.innerHTML = kosongHtml("wk.bukan_pengurus");
else if (R) {
  const dariUrl = new URLSearchParams(location.search).get("tab");
  if (TAB.some((x) => x[0] === dariUrl)) tab = dariUrl;
  document.addEventListener("jm:bahasa", () => nanti(rangka));
  rangka();
}

/* Satu navigasi di semua lebar, sama dengan /admin: di layar sempit isinya pindah ke laci <dialog>. */
function sisiHtml() {
  return `<p class="jm-sisi-merek"><img src="/img/logo-meti-tanda.png" alt="" width="32" height="32"><b>${esc(t("wa.merek", { nama: R.nama || R.kode }))}</b></p>` + MENU.map(([m, kunci, ik]) => `<details class="jm-sisi-grup" open><summary class="jm-sisi-j">${ikon(ik, 18)}<span>${esc(t(kunci))}</span></summary>${TAB.filter((x) => x[3] === m).map(([k, kt, ikt]) => `<button type="button" class="jm-sisi-t" id="sk-${esc(k)}" data-sk="${esc(k)}"${k === tab ? ' aria-current="page"' : ""}>${ikon(ikt, 18)}<span>${esc(t(kt))}</span></button>`).join("")}</details>`).join("");
}
function rangka() {
  isi.innerHTML = `<div class="jm-adm-ruang"><nav class="jm-adm-sisi" id="sisi" aria-label="${esc(t("wa.nav"))}"><div id="sisiIsi">${sisiHtml()}</div></nav><div class="jm-adm-badan">
    <button type="button" class="jm-tbl jm-adm-buka" id="sisiBuka" aria-haspopup="dialog" aria-controls="sisiLaci" aria-expanded="false">${ikon("daftar", 18)}<span id="sisiKini"></span></button>
    <dialog class="jm-adm-laci" id="sisiLaci" aria-label="${esc(t("wa.nav"))}"><button type="button" class="jm-tbl jm-tbl-kecil" id="sisiTutup" autofocus>${esc(t("jm.tutup"))}</button></dialog>
    <section id="panel" aria-labelledby="sk-${esc(tab)}"></section></div></div>`;
  // kolom Aksi tabel pendaftar tidak diurutkan: tandai sebelum pengurut global (inti/komponen.js) memasang tombol urut
  const aksiTh = t("pd.c.aksi");
  new MutationObserver(() => { for (const th of $("panel").querySelectorAll("th:not([data-urut])")) if (th.textContent.trim() === aksiTh) th.dataset.urut = "tidak"; }).observe($("panel"), { childList: true, subtree: true });
  const laci = $("sisiLaci"), buka = $("sisiBuka");
  buka.addEventListener("click", () => { laci.append($("sisiIsi")); laci.showModal(); buka.setAttribute("aria-expanded", "true"); $("sk-" + tab).scrollIntoView({ block: "center" }); });
  laci.addEventListener("close", () => { $("sisi").append($("sisiIsi")); buka.setAttribute("aria-expanded", "false"); });
  laci.addEventListener("click", (e) => { if (e.target === laci || e.target.closest("#sisiTutup")) laci.close(); });
  $("sisiIsi").addEventListener("click", (e) => {
    const b = e.target.closest("[data-sk]"); if (!b) return;
    if (b.getAttribute("aria-current") !== "page") pilihTab(b.dataset.sk);
    if (laci.open) { laci.close(); window.scrollTo({ top: 0 }); }
  });
  // kartu ringkasan (data-ke) membuka tab lain tanpa memuat ulang halaman
  $("panel").addEventListener("click", (e) => {
    const a = e.target.closest("[data-ke]");
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
    e.preventDefault(); pilihTab(a.dataset.ke); window.scrollTo({ top: 0 });
  });
  bukaTab(tab);
}

// Chrome urgent: penanda menu berubah seketika; isi panel menyusul lewat nanti().
function pilihTab(k) {
  if (!TAB.some((x) => x[0] === k)) return;
  for (const x of isi.querySelectorAll("[data-sk]")) { if (x.dataset.sk === k) x.setAttribute("aria-current", "page"); else x.removeAttribute("aria-current"); }
  history.replaceState(null, "", `${location.pathname}?tab=${k}`);
  nanti(() => bukaTab(k));
}
// Angka antrean di menu; null (fitur belum aktif) tidak diberi lencana.
function lencana() {
  for (const [k, , ke] of ANTRE) {
    const b = $("sk-" + ke), n = R.antrean?.[k];
    if (!b) continue;
    b.querySelector(".jm-adm-n")?.remove();
    if (n) b.insertAdjacentHTML("beforeend", `<b class="jm-adm-n">${esc(angka(n))}</b>`);
  }
}
function bukaTab(k) {
  tab = k;
  $("panel").setAttribute("aria-labelledby", "sk-" + k);
  $("sisiKini").textContent = t(TAB.find((x) => x[0] === k)[1]);
  // Wadah baru tiap buka tab: pendengar milik tab lama ikut terbuang.
  const P = document.createElement("div");
  P.className = "jm-adm-panel";
  $("panel").replaceChildren(P);
  // Ringkasan diambil ulang tiap pindah tab supaya lencana ikut putusan terakhir.
  const segar = api(DASAR + "/ringkas").then((d) => { R = d; lencana(); return d; });
  segar.catch(() => {});
  const W = { kode: R.kode, nama: R.nama || R.kode };
  if (k === "ringkasan") panelRingkasan(P, segar);
  else if (k === "data") panelData(P, W);
  else if (k === "halaman") panelHalaman(P, W);
  else if (k === "laporan") panelLaporan(P, W);
  else if (k === "pendaftar") panelPersetujuan(P, { dasar: DASAR + "/pendaftaran", wilayah: true });
  else if (k === "anggota") panelAnggota(P);
  else if (k === "acara") panelEventUsul(P, { dasar: DASAR + "/acara", poster: (x) => x.poster && `${DASAR}/acara/${Number(x.id)}/poster?v=${Number(x.versi)}` });
  else if (k === "dokumen") panelSetoran(P, { dasar: DASAR + "/dokumen", berkas: (id) => `${DASAR}/dokumen/${Number(id)}/berkas` });
  else if (k === "lowongan") panelLowongan(P);
  else if (k === "pengumuman") panelPengumuman(P, { dasar: DASAR + "/pengumuman", prov: true, kepala: ["wa.ey", "wa.pn.j", "wa.pn.d"] });
  else if (k === "tim") panelTim(P);
  else panelJejak(P);
}

/* ---------- Ringkasan: nilai null berarti fitur belum aktif di server, bukan nol ---------- */
const kartuHtml = ([k, ik, ke], n) => `<section class="jm-rs-k"><a class="jm-rs-kh" href="?tab=${esc(ke)}" data-ke="${esc(ke)}">${ikon(ik, 20)}<h3>${esc(t("wa.r.k." + k))}</h3>${ikon("panah-kanan", 16)}</a>
  <div class="jm-rs-sel jm-rs-sel-kuat"><small>${esc(t("wa.r.s." + k))}</small>${n == null ? `<span class="jm-pil jm-rs-nodata">${esc(t("wa.r.belum"))}</span>` : `<strong${n ? "" : ' class="jm-rs-nol"'}>${esc(angka(n))}</strong>`}</div></section>`;
function panelRingkasan(P, segar) {
  P.innerHTML = `${kepalaTab("ringkasan", "wa.ey", "wa.r.j", "wa.r.d")}<div id="waRingkas" aria-live="polite">${hantuHtml(4)}</div>`;
  const el = P.querySelector("#waRingkas"), kini = Math.floor(Date.now() / 1000);
  const bagianHtml = (id, ik, judul, kartu) => `<section class="jm-rs-utama" aria-labelledby="${esc(id)}"><h2 id="${esc(id)}" class="jm-rs-h">${ikon(ik, 20)}${esc(t(judul))}</h2><div class="jm-rs-kartu">` + kartu + "</div></section>";
  segar.then((d) => {
    if (!P.isConnected) return;
    ubinKepala(P, ANGKA.slice(0, 2).map(([k, ik]) => ({ ikon: ik, nilai: d[k] ?? t("wa.r.belum"), label: t("wa.r.k." + k) })));
    el.innerHTML = `<div class="jm-rs-grid jm-rs-satu">${bagianHtml("waRa", "lonceng", "wa.r.antre", ANTRE.map((x) => kartuHtml(x, d.antrean?.[x[0]])).join(""))}${bagianHtml("waRb", "ringkasan", "wa.r.angka", ANGKA.map((x) => kartuHtml(x, d[x[0]])).join(""))}
      <p class="jm-bantu">${esc(t("wa.r.sumber", { waktu: `${tanggal(tanggalDariUnix(kini))}, ${jam(kini)}` }))}</p></div>`;
  }, (e) => {
    if (!P.isConnected) return;
    el.innerHTML = keadaan(e.kode || "umum");
    el.querySelector("[data-aksi=ulang]")?.addEventListener("click", () => bukaTab("ringkasan"));
  });
}
