/* /admin: rangka tab. Tab Akun di admin_akun.js. Hak ditegakkan di server; layar hanya tidak menampilkan yang bukan haknya.
   INP: chrome (tab aktif, nilai filter, tombol) berubah seketika di handler; render tabel menyusul lewat nanti(). */
import { segarkan } from "/inti/kesegaran.js";
import { t, angka, kamusMalas } from "/i18n.js";
import { esc, api, nanti, kosongHtml, ikon, pesanHtml, hantuHtml, galatHtml } from "/inti/umum.js";
import { mulaiHalaman } from "/inti/kepala.js";
import { panelHariIni } from "/admin_hariini.js";
import { teksLencana } from "/inti/pesan_umum.js";
import { PERAN_TAB_G4 } from "/admin_umum.js";
import { tabAdmin, STAF, UTAMA } from "/inti/tab_admin.js";

const saya = await mulaiHalaman();
const $ = (id) => document.getElementById(id);
/* Isi tab dimuat saat dibuka; yang terunduh bersama /admin hanya Hari ini. */
const LAMBAT = {
  keamanan: () => import("/admin_keamanan.js").then((m) => m.panelKeamanan), akun: () => import("/admin_akun.js").then((m) => m.panelAkun), jejak: () => import("/admin_koreksi.js").then((m) => m.panelAudit),
  koreksi: () => import("/admin_koreksi.js").then((m) => m.panelKoreksi), kesehatan: () => import("/admin_kesehatan.js").then((m) => m.panelKesehatan), kesegaran: () => import("/admin_kesegaran.js").then((m) => m.panelKesegaran),
  kiriman: () => import("/admin_kiriman.js").then((m) => m.panelKiriman), setoran: () => import("/admin_setoran.js").then((m) => m.panelSetoran), halaman: () => import("/admin_halaman.js").then((m) => m.panelHalaman),
  surat: () => import("/admin_surat.js").then((m) => m.panelSurat), diskusi: () => import("/admin_diskusi.js").then((m) => m.panelDiskusi), suara: () => import("/admin_suara.js").then((m) => m.panelSuara),
  pengumuman: () => import("/admin_pengumuman.js").then((m) => m.panelPengumuman), saran: () => import("/admin_saran.js").then((m) => m.panelSaran), eventusul: () => import("/admin_event_usul.js").then((m) => m.panelEventUsul),
  trafik: () => import("/admin_trafik.js").then((m) => m.panelTrafik), lapis: () => import("/admin_lapis.js").then((m) => m.panelLapis), iuran: () => import("/admin_iuran.js").then((m) => m.panelIuran),
  pokja: () => import("/admin_pokja.js").then((m) => m.panelPokja), kas: () => import("/admin_kas.js").then((m) => m.panelKas), sertifikat: () => import("/admin_direktori_anggota.js").then((m) => m.panelDirektoriAnggota),
  statistik: () => import("/admin_statistik.js").then((m) => m.panelStatistik), pustaka: () => import("/admin_pustaka.js").then((m) => m.panelPustaka), metiberita: () => import("/admin_berita_meti.js").then((m) => m.panelBeritaMeti),
  dokpustaka: () => import("/admin_dok_pustaka.js").then((m) => m.panelDokPustaka), beranda: () => import("/admin_beranda.js").then((m) => m.panelBeranda), agenda: () => import("/admin_agenda.js").then((m) => m.panelAgenda),
  sosmed: () => import("/admin_sosmed.js").then((m) => m.panelSosmed), kta: () => import("/admin_kta.js").then((m) => m.panelKta), event: () => import("/admin_event.js").then((m) => m.panelEvent),
  langganan: () => import("/admin_langganan.js").then((m) => m.panelLangganan), pesan: () => import("/admin_pesan.js").then((m) => m.panelPesan), metiwilayah: () => import("/admin_meti_wilayah.js").then((m) => m.panelMetiWilayah),
  portal: () => import("/admin_portal.js").then((m) => m.panelPortal), surel: () => import("/admin_surel.js").then((m) => m.panelSurel), persetujuan: () => import("/admin_daftar.js").then((m) => m.panelPersetujuan),
  konsultasi: () => import("/admin_konsultasi.js").then((m) => m.panelKonsultasi), perkenalan: () => import("/admin_perkenalan.js").then((m) => m.panelPerkenalan), keanggotaan: () => import("/admin_keanggotaan.js").then((m) => m.panelKeanggotaan),
  macet: () => import("/admin_macet.js").then((m) => m.panelMacet), klub: () => import("/admin_klub.js").then((m) => m.panelKlub), rilis: () => import("/admin_rilis.js").then((m) => m.panelRilis),
  anggota: () => import("/admin_anggota.js").then((m) => m.panelAnggota),
  persuratan: () => import("/persuratan.js").then((m) => m.panelPersuratan), isian: () => import("/admin_isian.js").then((m) => m.panelIsian), sponsor: () => import("/admin_sponsor.js").then((m) => m.panelSponsor), iklan: () => import("/admin_iklan.js").then((m) => m.panelIklan), imporchat: () => import("/admin_impor_chat.js").then((m) => m.panelImporChat), unit: () => import("/admin_unit.js").then((m) => m.panelUnit), ruangacara: () => import("/admin_acara.js").then((m) => m.panelRuangAcara), arsip: () => import("/admin_arsip.js").then((m) => m.panelArsip), galerialbum: () => import("/admin_galeri_album.js").then((m) => m.panelGaleriAlbum),
  manfaat: () => import("/admin_mitra_pengurus.js").then((m) => m.panelManfaat), calonpengurus: () => import("/admin_mitra_pengurus.js").then((m) => m.panelCalonPengurus),
  jabatan: () => import("/admin_pengurus_jabatan.js").then((m) => m.panelJabatan), putusan: () => import("/admin_anggota_putusan.js").then((m) => m.panelPutusan), kotakaman: () => import("/admin_kotak_aman.js").then((m) => m.panelKotakAman),
  mitra: () => import("/admin_pengetahuan_mitra.js").then((m) => m.panelMitra), naskahkebijakan: () => import("/admin_pengetahuan_mitra.js").then((m) => m.panelNaskahKebijakan), kliping: () => import("/admin_pengetahuan_mitra.js").then((m) => m.panelKliping) };
const KAMUS_TAB = { persuratan: "/persuratan.js", arsip: "/admin_arsip.js", iklan: "/admin_iklan.js", isian: "/admin_isian.js", imporchat: "/admin_impor_chat.js", unit: "/admin_unit.js", ruangacara: "/admin_acara.js", manfaat: "/admin_mitra_pengurus.js", calonpengurus: "/admin_mitra_pengurus.js", jabatan: "/admin_pengurus_jabatan.js", putusan: "/admin_anggota_putusan.js", kotakaman: "/admin_kotak_aman.js", mitra: "/admin_pengetahuan_mitra.js", naskahkebijakan: "/admin_pengetahuan_mitra.js", kliping: "/admin_pengetahuan_mitra.js" };
async function bukaLambat(k, P, opsi) {
  P.innerHTML = hantuHtml(5);
  try { const [panel] = await Promise.all([LAMBAT[k](), kamusMalas(KAMUS_TAB[k])]); if (P.isConnected) panel(P, opsi); } catch (e) { P.innerHTML = galatHtml("jaringan"); P.querySelector("[data-aksi=ulang]")?.addEventListener("click", () => bukaLambat(k, P, opsi)); }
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
  let dariUrl = new URLSearchParams(location.search).get("tab");
  if (dariUrl === "kotak") { dariUrl = "hariini"; history.replaceState(null, "", location.pathname + "?tab=hariini#antrean"); } // tautan lama
  let tab = TAB.some((x) => x[0] === dariUrl) ? dariUrl : TAB[0][0];

  const kabari = (jenis, teks) => { $("status").innerHTML = teks ? pesanHtml(jenis, teks) : ""; };
  // tab yang menerima selain data akun
  const OPSI = { akun: { peran: saya.peran, kabari }, persetujuan: { boleh: adm }, anggota: { boleh: adm, kabari }, setoran: undefined, pengumuman: undefined, eventusul: undefined };

  /* ---------- rangka dan tab ---------- */

  /* Satu navigasi di semua lebar: yang terbuka hanya kelompok yang sedang dipakai; di layar sempit isinya pindah ke laci <dialog>.
     Tab di luar UTAMA yang belum pernah dibuka di peramban ini ada di "Lainnya". */
  const PAKAI = "jm-adm-pakai";
  const dipakai = () => { try { return JSON.parse(localStorage.getItem(PAKAI)) || []; } catch (e) { return []; } };
  const tombolTabHtml = ([k, kt, ikt]) => `<button type="button" class="jm-sisi-t" id="sk-${k}" data-sk="${k}"${k === tab ? ' aria-current="page"' : ""}>${ikon(ikt, 18)}<span>${esc(t(kt))}</span></button>`;
  const grupTerbuka = (m) => m === "hariini" || m === menuDari(tab) || (menuDari(tab) === "hariini" && m === "anggota");
  function sisiHtml() {
    const pakai = dipakai(), tampil = (x) => UTAMA.has(x[0]) || x[0] === tab || pakai.includes(x[0]);
    return `<p class="jm-sisi-merek"><img src="/img/logo-meti-tanda.png" alt="" width="32" height="32"><b>${esc(t("adm.merek"))}</b></p>` + MENU.map(([m, kunci, ik]) => {
      const isiM = TAB.filter((x) => x[3] === m), lain = isiM.filter((x) => !tampil(x));
      return `<details class="jm-sisi-grup" data-grup="${esc(m)}"${grupTerbuka(m) ? " open" : ""}><summary class="jm-sisi-j">${ikon(ik, 18)}<span>${esc(t(kunci))}</span></summary>${isiM.filter(tampil).map((x) => tombolTabHtml(x)).join("")}${lain.length ? `<details class="jm-sisi-grup" data-lain><summary class="jm-sisi-j">${ikon("daftar", 18)}<span>${esc(t("adm.m.lain", { n: angka(lain.length) }))}</span></summary>${lain.map((x) => tombolTabHtml(x)).join("")}</details>` : ""}</details>`;
    }).join("") + '<div class="jm-sisi-kaki" id="sisiKaki"></div>';
  }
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
      <h2 class="jm-adm-j" id="admJ"></h2>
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
    kakiSisi();
    bukaTab(tab);
    lencanaTab();
  }

  // angka di tab Pesan (belum dibalas, dari peristiwa "pesan-belum") dan Langganan (baru 7 hari, dari ringkasan); 0 tampil redup
  const hitungTab = { hariini: 0, pesan: 0, langganan: 0, persetujuan: 0, koreksi: 0, portal: 0, konsultasi: 0, perkenalan: 0 };
  function lencanaTab() {
    for (const [k, n] of Object.entries(hitungTab)) {
      const b = document.getElementById("sk-" + k);
      if (!b) continue;
      b.querySelector(".jm-adm-n")?.remove();
      if (n) b.insertAdjacentHTML("beforeend", `<b class="jm-adm-n">${esc(teksLencana(n))}</b>`);
      const lain = n && b.closest("[data-lain]"); // ada antrean: naik dari "Lainnya"
      if (lain) lain.before(b);
    }
    for (const g of document.querySelectorAll("#sisiIsi > [data-grup]")) {   // kelompok tertutup tetap menyebut jumlah antreannya (disembunyikan CSS saat terbuka)
      const n = TAB.reduce((z, x) => z + (x[3] === g.dataset.grup ? hitungTab[x[0]] || 0 : 0), 0), j = g.firstElementChild;
      j.querySelector(".jm-adm-n")?.remove();
      if (n) j.insertAdjacentHTML("beforeend", `<b class="jm-adm-n">${esc(teksLencana(n))}</b>`);
    }
  }
  if (adm) {
    document.addEventListener("pesan-belum", (e) => { hitungTab.pesan = e.detail; lencanaTab(); });
    api("/api/admin/pesan-belum").then((d) => { hitungTab.pesan = d.belum || 0; lencanaTab(); document.dispatchEvent(new CustomEvent("pesan-belum", { detail: hitungTab.pesan })); }).catch(() => {});
    api("/api/admin/ringkas").then((d) => { const q = d.antrean || {}; Object.assign(hitungTab, { langganan: q.langganan || 0, persetujuan: (q.pendaftar || 0) + (q.bukti || 0) + (q.perlu_tautan || 0), koreksi: q.koreksi || 0, portal: q.portal || 0, konsultasi: q.konsultasi || 0, perkenalan: q.perkenalan || 0 }); lencanaTab(); }).catch(() => {});
    api("/api/admin/kotak?hitung=1").then((d) => { for (const k of ["setoran", "halaman", "surat", "diskusi", "suara", "saran", "eventusul", "isian"]) hitungTab[k] = d.hitung[k] || 0; hitungTab.sponsor = d.hitung.minat_sponsor || 0; hitungTab.mitra = d.hitung.kerja_sama || 0; hitungTab.hariini = Object.values(d.hitung).reduce((a, b) => a + b, 0); lencanaTab(); }).catch(() => {});
  }

  // Chrome urgent: penanda menu dan sub-tab berubah seketika; isi panel menyusul lewat nanti().
  function pilihTab(k, saring = "") {
    if (!TAB.some((x) => x[0] === k)) return;
    for (const x of isi.querySelectorAll("[data-sk]")) { if (x.dataset.sk === k) x.setAttribute("aria-current", "page"); else x.removeAttribute("aria-current"); }
    history.replaceState(null, "", `${location.pathname}?tab=${k}${saring}`);
    const tombol = $("sk-" + k), lain = tombol?.closest("[data-lain]");
    if (lain) lain.before(tombol); // yang baru dibuka tidak boleh tersembunyi di "Lainnya"
    const grup = tombol?.closest("[data-grup]"); if (grup) grup.open = true;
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
    try { localStorage.setItem(PAKAI, JSON.stringify([...new Set([...dipakai(), k])])); } catch (e) { /* tanpa penyimpanan: tetap jalan */ }
    kabari("ok", "");
    $("panel").setAttribute("aria-labelledby", "sk-" + k);
    const [, nama, ik] = TAB.find((x) => x[0] === k);
    $("sisiKini").textContent = t(nama);
    $("admJ").innerHTML = `${ikon(ik, 22)}<span>${esc(t(nama))}</span>`;
    // Wadah baru tiap buka tab: pendengar milik tab lama ikut terbuang, tidak menumpuk di #panel.
    const P = document.createElement("div");
    P.className = "jm-adm-panel";
    $("panel").replaceChildren(P);
    if (k === "hariini") panelHariIni(P, { tabAda: (x) => TAB.some((y) => y[0] === x), saya });
    else bukaLambat(k, P, k in OPSI ? OPSI[k] : saya);
  }

  // Dialog #dlg dipakai bersama tab lain (konten, event, agenda): tombol "batal" ditutup di sini.
  dlg.addEventListener("click", (e) => { if (e.target.closest('[data-aksi="batal"]')) dlg.close(); });

  document.addEventListener("jm:bahasa", () => nanti(rangka));
  rangka();
}
