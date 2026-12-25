/* /admin: rangka tab. Tab Akun di admin_akun.js. Hak ditegakkan di server; layar hanya tidak menampilkan yang bukan haknya.
   INP: chrome (tab aktif, nilai filter, tombol) berubah seketika di handler; render tabel menyusul lewat nanti(). */
import { segarkan } from "/inti/kesegaran.js";
import { t, angka, kamusMalas } from "/i18n.js";
import { esc, api, nanti, kosongHtml, ikon, pesanHtml, hantuHtml, galatHtml } from "/inti/umum.js";
import { mulaiHalaman } from "/inti/kepala.js";
import { panelAkun } from "/admin_akun.js";
import { panelAnggota } from "/admin_anggota.js";
import { panelAgenda } from "/admin_agenda.js";
import { panelSosmed } from "/admin_sosmed.js";
import { panelEvent } from "/admin_event.js";
import { panelKoreksi, panelAudit } from "/admin_koreksi.js";
import { panelPortal } from "/admin_portal.js";
import { panelSurel } from "/admin_surel.js";
import { panelKesehatan } from "/admin_kesehatan.js";
import { panelKesegaran } from "/admin_kesegaran.js";
import { panelStatistik } from "/admin_statistik.js";
import { panelPustaka } from "/admin_pustaka.js";
import { panelBeritaMeti } from "/admin_berita_meti.js";
import { panelDokPustaka } from "/admin_dok_pustaka.js";
import { panelBeranda } from "/admin_beranda.js";
import { panelKta } from "/admin_kta.js";
import { panelLangganan } from "/admin_langganan.js";
import { panelPesan } from "/admin_pesan.js";
import { panelMetiWilayah } from "/admin_meti_wilayah.js";
import { panelPersetujuan } from "/admin_daftar.js";
import { panelKonsultasi } from "/admin_konsultasi.js";
import { panelKiriman } from "/admin_kiriman.js";
import { panelHariIni } from "/admin_hariini.js";
import { panelKotak } from "/admin_kotak.js";
import { panelKeamanan } from "/admin_keamanan.js";
import { panelPerkenalan } from "/admin_perkenalan.js";
import { panelKeanggotaan } from "/admin_keanggotaan.js";
import { panelMacet } from "/admin_macet.js";
import { panelKlub } from "/admin_klub.js";
import { panelRilis } from "/admin_rilis.js";
import { panelSetoran } from "/admin_setoran.js";
import { panelHalaman } from "/admin_halaman.js";
import { panelSurat } from "/admin_surat.js";
import { panelDiskusi } from "/admin_diskusi.js";
import { panelSuara } from "/admin_suara.js";
import { panelPengumuman } from "/admin_pengumuman.js";
import { panelSaran } from "/admin_saran.js";
import { panelEventUsul } from "/admin_event_usul.js";
import { panelTrafik } from "/admin_trafik.js";
import { panelLapis } from "/admin_lapis.js";
import { panelPokja } from "/admin_pokja.js";
import { panelKas } from "/admin_kas.js";
import { panelIuran } from "/admin_iuran.js";
import { panelDirektoriAnggota } from "/admin_direktori_anggota.js";
import { teksLencana } from "/inti/pesan_umum.js";
import { PERAN_TAB_G4 } from "/admin_umum.js";
import { tabAdmin, STAF } from "/inti/tab_admin.js";

const saya = await mulaiHalaman();
const $ = (id) => document.getElementById(id);
/* tab berat dimuat saat dibuka: spek semua jenis isian tidak ikut diunduh tab lain */
const LAMBAT = { persuratan: () => import("/persuratan.js").then((m) => m.panelPersuratan), isian: () => import("/admin_isian.js").then((m) => m.panelIsian), sponsor: () => import("/admin_sponsor.js").then((m) => m.panelSponsor), iklan: () => import("/admin_iklan.js").then((m) => m.panelIklan), imporchat: () => import("/admin_impor_chat.js").then((m) => m.panelImporChat), unit: () => import("/admin_unit.js").then((m) => m.panelUnit), ruangacara: () => import("/admin_acara.js").then((m) => m.panelRuangAcara), arsip: () => import("/admin_arsip.js").then((m) => m.panelArsip), galerialbum: () => import("/admin_galeri_album.js").then((m) => m.panelGaleriAlbum),
  manfaat: () => import("/admin_mitra_pengurus.js").then((m) => m.panelManfaat), calonpengurus: () => import("/admin_mitra_pengurus.js").then((m) => m.panelCalonPengurus),
  jabatan: () => import("/admin_pengurus_jabatan.js").then((m) => m.panelJabatan), putusan: () => import("/admin_anggota_putusan.js").then((m) => m.panelPutusan), kotakaman: () => import("/admin_kotak_aman.js").then((m) => m.panelKotakAman),
  mitra: () => import("/admin_pengetahuan_mitra.js").then((m) => m.panelMitra), naskahkebijakan: () => import("/admin_pengetahuan_mitra.js").then((m) => m.panelNaskahKebijakan), kliping: () => import("/admin_pengetahuan_mitra.js").then((m) => m.panelKliping) };
const KAMUS_TAB = { persuratan: "/persuratan.js", arsip: "/admin_arsip.js", iklan: "/admin_iklan.js", isian: "/admin_isian.js", imporchat: "/admin_impor_chat.js", unit: "/admin_unit.js", ruangacara: "/admin_acara.js", manfaat: "/admin_mitra_pengurus.js", calonpengurus: "/admin_mitra_pengurus.js", jabatan: "/admin_pengurus_jabatan.js", putusan: "/admin_anggota_putusan.js", kotakaman: "/admin_kotak_aman.js", mitra: "/admin_pengetahuan_mitra.js", naskahkebijakan: "/admin_pengetahuan_mitra.js", kliping: "/admin_pengetahuan_mitra.js" };
async function bukaLambat(k, P) {
  P.innerHTML = hantuHtml(5);
  try { const [panel] = await Promise.all([LAMBAT[k](), kamusMalas(KAMUS_TAB[k])]); if (P.isConnected) panel(P, saya); } catch (e) { P.innerHTML = galatHtml("jaringan"); P.querySelector("[data-aksi=ulang]")?.addEventListener("click", () => bukaLambat(k, P)); }
}
const isi = $("isi");
const dlg = $("dlg");

if (!saya.masuk) {
  location.replace("/masuk?ke=" + encodeURIComponent("/admin"));
} else if (!STAF.includes(saya.peran)) {
  isi.innerHTML = kosongHtml("jm.akses.ditolak");
} else {
  // Server menolak perubahan akun selama dua langkah belum dipasang (totp_wajib): ajak di depan, bukan sesudah gagal.
  if (saya.perlu_totp) isi.insertAdjacentHTML("beforebegin", `<div class="jm-pesan jm-pesan-galat" role="status">${ikon("perisai")}<span>${esc(t("adm.totp.ajak"))} <a href="/profil-saya#keamanan">${esc(t("adm.totp.buka"))}</a></span></div>`);
  jalan();
}

function jalan() {
  const adm = ["admin", "super"].includes(saya.peran);
  const TAB = tabAdmin(saya.peran, PERAN_TAB_G4);
  const MENU = [["hariini", "adm.m.hariini", "lonceng"], ["anggota", "adm.m.anggota", "orang"], ["organisasi", "adm.m.organisasi", "sambung"], ["data", "adm.m.data", "tabel"], ["konten", "adm.m.konten", "beranda"], ["komunikasi", "adm.m.komunikasi", "surel"], ["analitik", "adm.m.analitik", "analisis"]]
    .filter(([m]) => TAB.some((x) => x[3] === m));
  const menuDari = (k) => TAB.find((x) => x[0] === k)[3];
  const dariUrl = new URLSearchParams(location.search).get("tab");
  let tab = TAB.some((x) => x[0] === dariUrl) ? dariUrl : TAB[0][0];

  const kabari = (jenis, teks) => { $("status").innerHTML = teks ? pesanHtml(jenis, teks) : ""; };

  /* ---------- rangka dan tab ---------- */

  /* Satu navigasi di semua lebar: kelompok bisa dilipat dan diingat; di layar sempit isinya pindah ke laci <dialog>. */
  const LIPAT = "jm-adm-lipat";
  const lipatan = () => { try { return JSON.parse(localStorage.getItem(LIPAT)) || []; } catch (e) { return []; } };
  const sisiHtml = () => `<p class="jm-sisi-merek"><img src="/img/logo-meti-tanda.png" alt="" width="32" height="32"><b>${esc(t("adm.merek"))}</b></p>` + MENU.map(([m, kunci, ik]) => `<details class="jm-sisi-grup" data-grup="${m}"${lipatan().includes(m) && m !== menuDari(tab) ? "" : " open"}><summary class="jm-sisi-j">${ikon(ik, 18)}<span>${esc(t(kunci))}</span></summary>${TAB.filter((x) => x[3] === m).map(([k, kt, ikt]) => `<button type="button" class="jm-sisi-t" id="sk-${k}" data-sk="${k}"${k === tab ? ' aria-current="page"' : ""}>${ikon(ikt, 18)}<span>${esc(t(kt))}</span></button>`).join("")}</details>`).join("") + '<div class="jm-sisi-kaki" id="sisiKaki"></div>';
  const kakiSisi = async () => {
    const kaki = $("sisiKaki");
    if (!kaki || !adm) return;
    const d = await fetch("/data/kesegaran.json").then((r) => (r.ok ? r.json() : null)).catch(() => null);
    const n = segarkan(d)?.ringkas || {};
    if (!d || !kaki.isConnected) return;
    kaki.innerHTML = `<p class="jm-sisi-j">${ikon("jam", 18)}<span>${esc(t("adm.rs.segar"))}</span></p>${["segar", "perlu", "basi"].map((s) => `<button type="button" class="jm-sisi-s" data-ke="kesegaran"><span>${esc(t("kes.s." + s))}</span><b class="jm-pil ${s === "segar" ? "jm-pil-ok" : s === "perlu" ? "jm-pil-warn" : "jm-pil-bad"}">${esc(angka(n[s] || 0))}</b></button>`).join("")}`;
  };

  function rangka() {
    isi.innerHTML = `
      <div class="jm-adm-ruang"><nav class="jm-adm-sisi" id="sisi" aria-label="${esc(t("admin.tab.label"))}"><div id="sisiIsi">${sisiHtml()}</div></nav><div class="jm-adm-badan">
      <button type="button" class="jm-tbl jm-adm-buka" id="sisiBuka" aria-haspopup="dialog" aria-controls="sisiLaci">${ikon("daftar", 18)}<span id="sisiKini"></span></button>
      <dialog class="jm-adm-laci" id="sisiLaci" aria-label="${esc(t("admin.tab.label"))}"><button type="button" class="jm-tbl jm-tbl-kecil" id="sisiTutup" autofocus>${esc(t("jm.tutup"))}</button></dialog>
      <section id="panel" aria-labelledby="sk-${tab}"></section>
      <div class="jm-adm-status" id="status" aria-live="polite"></div></div></div>`;
    // kolom Aksi tidak bisa diurutkan: tandai sebelum pengurut global (inti/komponen.js, 60 ms) memasang tombol urut
    const aksiTh = new Set(["admin.k.aksi", "pd.c.aksi", "kf.ad.k.aksi", "adm.event.k.aksi", "adm.kta.k.aksi", "adm.anggota.k.aksi", "adm.mw.c.aksi", "kam.k.aksi"].map((k) => t(k)));
    new MutationObserver(() => { for (const th of $("panel").querySelectorAll("th:not([data-urut])")) if (aksiTh.has(th.textContent.trim())) th.dataset.urut = "tidak"; }).observe($("panel"), { childList: true, subtree: true });
    $("panel").addEventListener("click", klikKe);
    const laci = $("sisiLaci");
    $("sisiBuka").addEventListener("click", () => { laci.append($("sisiIsi")); laci.showModal(); $("sk-" + tab).scrollIntoView({ block: "center" }); });
    laci.addEventListener("close", () => $("sisi").append($("sisiIsi")));
    laci.addEventListener("click", (e) => { if (e.target === laci || e.target.closest("#sisiTutup")) laci.close(); });
    $("sisiIsi").addEventListener("click", (e) => {
      const b = e.target.closest("[data-sk],[data-ke]"); if (!b) return;
      if (b.getAttribute("aria-current") !== "page") pilihTab(b.dataset.sk || b.dataset.ke);
      if (laci.open) { laci.close(); window.scrollTo({ top: 0 }); }
    });
    $("sisiIsi").addEventListener("toggle", () => { try { localStorage.setItem(LIPAT, JSON.stringify([...$("sisiIsi").querySelectorAll("details:not([open])")].map((d) => d.dataset.grup))); } catch (e) { /* tanpa penyimpanan: tetap jalan */ } }, true);
    kakiSisi();
    bukaTab(tab);
    lencanaTab();
  }

  // angka di tab Pesan (belum dibalas, dari peristiwa "pesan-belum") dan Langganan (baru 7 hari, dari ringkasan); 0 tampil redup
  const hitungTab = { pesan: 0, langganan: 0, persetujuan: 0, koreksi: 0, portal: 0, konsultasi: 0, perkenalan: 0 };
  function lencanaTab() {
    for (const [k, n] of Object.entries(hitungTab)) {
      const b = document.getElementById("sk-" + k);
      if (!b) continue;
      b.querySelector(".jm-adm-n")?.remove();
      if (n) b.insertAdjacentHTML("beforeend", `<b class="jm-adm-n">${esc(teksLencana(n))}</b>`);
    }
  }
  if (adm) {
    document.addEventListener("pesan-belum", (e) => { hitungTab.pesan = e.detail; lencanaTab(); });
    api("/api/admin/pesan-belum").then((d) => { hitungTab.pesan = d.belum || 0; lencanaTab(); document.dispatchEvent(new CustomEvent("pesan-belum", { detail: hitungTab.pesan })); }).catch(() => {});
    api("/api/admin/ringkas").then((d) => { const q = d.antrean || {}; Object.assign(hitungTab, { langganan: q.langganan || 0, persetujuan: (q.pendaftar || 0) + (q.bukti || 0) + (q.perlu_tautan || 0), koreksi: q.koreksi || 0, portal: q.portal || 0, konsultasi: q.konsultasi || 0, perkenalan: q.perkenalan || 0 }); lencanaTab(); }).catch(() => {});
    api("/api/admin/kotak?hitung=1").then((d) => { for (const k of ["setoran", "halaman", "surat", "diskusi", "suara", "saran", "eventusul", "isian"]) hitungTab[k] = d.hitung[k] || 0; hitungTab.sponsor = d.hitung.minat_sponsor || 0; hitungTab.mitra = d.hitung.kerja_sama || 0; hitungTab.kotak = Object.values(d.hitung).reduce((a, b) => a + b, 0); lencanaTab(); }).catch(() => {});
  }

  // Chrome urgent: penanda menu dan sub-tab berubah seketika; isi panel menyusul lewat nanti().
  function pilihTab(k, saring = "") {
    if (!TAB.some((x) => x[0] === k)) return;
    for (const x of isi.querySelectorAll("[data-sk]")) { if (x.dataset.sk === k) x.setAttribute("aria-current", "page"); else x.removeAttribute("aria-current"); }
    history.replaceState(null, "", `${location.pathname}?tab=${k}${saring}`);
    nanti(() => bukaTab(k));
  }
  // kartu beranda dan tautan data-ke membuka tab lain tanpa memuat ulang halaman
  function klikKe(e) {
    const a = e.target.closest("[data-ke]");
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
    e.preventDefault();
    const q = new URLSearchParams((a.getAttribute("href") || "").split("?")[1] || "");
    q.delete("tab");
    pilihTab(a.dataset.ke, q.size ? "&" + q : "");
    window.scrollTo({ top: 0 });
  }
  function bukaTab(k) {
    tab = k;
    kabari("ok", "");
    $("panel").setAttribute("aria-labelledby", "sk-" + k);
    $("sisiKini").textContent = t(TAB.find((x) => x[0] === k)[1]);
    // Wadah baru tiap buka tab: pendengar milik tab lama ikut terbuang, tidak menumpuk di #panel.
    const P = document.createElement("div");
    P.className = "jm-adm-panel";
    $("panel").replaceChildren(P);
    if (k === "hariini") panelHariIni(P, { tabAda: (x) => TAB.some((y) => y[0] === x) }); else if (k === "kotak") panelKotak(P); else if (k === "keamanan") panelKeamanan(P, saya); else if (k === "akun") panelAkun(P, { peran: saya.peran, kabari }); else if (k === "jejak") panelAudit(P); else if (k === "koreksi") panelKoreksi(P); else if (k === "kesehatan") panelKesehatan(P);
    else if (k === "kesegaran") panelKesegaran(P);
    else if (k === "kiriman") panelKiriman(P); else if (k === "setoran") panelSetoran(P); else if (k === "halaman") panelHalaman(P); else if (k === "surat") panelSurat(P); else if (k === "diskusi") panelDiskusi(P); else if (k === "suara") panelSuara(P); else if (k === "pengumuman") panelPengumuman(P); else if (k === "saran") panelSaran(P); else if (k === "eventusul") panelEventUsul(P); else if (k === "trafik") panelTrafik(P); else if (k === "lapis") panelLapis(P); else if (k === "iuran") panelIuran(P, saya); else if (k === "pokja") panelPokja(P); else if (k === "kas") panelKas(P); else if (k === "sertifikat") panelDirektoriAnggota(P); else if (k === "statistik") panelStatistik(P); else if (k === "pustaka") panelPustaka(P); else if (k === "metiberita") panelBeritaMeti(P); else if (k === "dokpustaka") panelDokPustaka(P); else if (k === "beranda") panelBeranda(P); else if (k === "agenda") panelAgenda(P, saya); else if (k === "sosmed") panelSosmed(P); else if (k === "kta") panelKta(P); else if (k === "event") panelEvent(P); else if (k === "langganan") panelLangganan(P); else if (k === "pesan") panelPesan(P); else if (k === "metiwilayah") panelMetiWilayah(P); else if (k === "portal") panelPortal(P); else if (k === "surel") panelSurel(P); else if (k === "persetujuan") panelPersetujuan(P, { boleh: adm }); else if (k === "konsultasi") panelKonsultasi(P); else if (k === "perkenalan") panelPerkenalan(P); else if (k === "keanggotaan") panelKeanggotaan(P, saya); else if (k === "macet") panelMacet(P); else if (k === "klub") panelKlub(P); else if (k === "rilis") panelRilis(P); else if (LAMBAT[k]) bukaLambat(k, P); else panelAnggota(P, { boleh: adm, kabari });
  }

  // Dialog #dlg dipakai bersama tab lain (konten, event, agenda): tombol "batal" ditutup di sini.
  dlg.addEventListener("click", (e) => { if (e.target.closest('[data-aksi="batal"]')) dlg.close(); });

  document.addEventListener("jm:bahasa", () => nanti(rangka));
  rangka();
}
