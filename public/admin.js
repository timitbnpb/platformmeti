/* /admin: tab Akun (JM-B05) dan tab Jejak (JM-B07). Hak ditegakkan di server; layar hanya tidak menampilkan yang bukan haknya.
   INP: chrome (tab aktif, nilai filter, tombol) berubah seketika di handler; render tabel menyusul lewat nanti(). */
import { segarkan } from "/inti/kesegaran.js";
import { t, ada, angka, tanggal, tanggalDariUnix, jam } from "/i18n.js";
import { esc, api, nanti, debounce, hantuHtml, kosongHtml, galatHtml, galatTeks, ikon, pesanHtml } from "/inti/umum.js";
import { paginasiHtml, sorotHalaman } from "/inti/paginasi.js";
import { mulaiHalaman } from "/inti/kepala.js";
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

const saya = await mulaiHalaman();
const $ = (id) => document.getElementById(id);
const isi = $("isi");
const dlg = $("dlg");

const PERAN = ["anggota", "pengurus", "kurator", "wilayah", "admin", "super"];
const STATUS = ["menunggu", "aktif", "nonaktif"];
const BARIS_HAL = 50;
const STAF = ["kurator", "admin", "super"];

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
  const sa = saya.peran === "super";
  const peranBisa = sa ? PERAN : PERAN.filter((p) => p !== "super");
  // kurator: hanya tab Anggota (tab Akun dan Jejak tidak ada di DOM; server tetap menolak). CSV hanya admin dan super.
  const adm = ["admin", "super"].includes(saya.peran);
  // [kunci, kunci i18n label, ikon, menu]. Hak per tab sama seperti sebelum dikelompokkan; server tetap menolak.
  const ad = (...x) => (adm ? x : []);
  const st = (...x) => (STAF.includes(saya.peran) ? x : []), untuk = (peran, ...x) => (peran.includes(saya.peran) ? x : []);
  const TAB = [
    // Kelompok meniru pusat admin Sistem Pabrik: perlu tindakan dulu, lalu orang, organisasi, isi situs, data, komunikasi, pemantauan.
    ...ad(["hariini", "adm.hi.tab", "lonceng", "hariini"], ["kotak", "kt.tab", "daftar", "hariini"]),
    ...ad(["persetujuan", "pd.tab", "centang", "anggota"], ["akun", "admin.tab.akun", "orang", "anggota"]), ...st(["anggota", "adm.anggota.tab", "direktori", "anggota"]),
    ...ad(["kta", "adm.kta.tab", "kartu", "anggota"], ["iuran", "ii.a.j", "kalender", "anggota"], ["sertifikat", "dang.a.j", "medali", "anggota"], ["pokja", "apk2.tab", "sambung", "organisasi"], ["kas", "aks.tab", "transaksi", "organisasi"]), ...untuk(PERAN_TAB_G4.keanggotaan, ["keanggotaan", "kgt.tab", "grafik", "anggota"]), ...ad(["surel", "sm.ad.tab", "surel", "anggota"], ["keamanan", "kam.tab", "kunci", "anggota"]),
    ...ad(["suara", "asv.tab", "survei", "organisasi"], ["metiwilayah", "adm.mw.tab", "wilayah", "organisasi"], ["portal", "ap.tab", "gedung", "organisasi"], ["halaman", "ahl.tab", "ubah", "organisasi"], ["klub", "akb.tab", "petir", "organisasi"]), ...untuk(PERAN_TAB_G4.perkenalan, ["perkenalan", "apk.tab", "sambung", "organisasi"]),
    ...ad(["setoran", "ast.tab", "unggah", "data"]), ...st(["koreksi", "admin.tab.koreksi", "ubah", "data"]), ...ad(["kiriman", "akr.tab", "kamera", "data"]), ...untuk(PERAN_TAB_G4.macet, ["macet", "amc.tab", "peringatan", "data"]), ...st(["kesehatan", "admin.tab.kesehatan", "perisai", "data"], ["kesegaran", "kes.tab", "jam", "data"]),
    ...ad(["beranda", "admin.tab.beranda", "beranda", "konten"], ["pustaka", "adm.pu.tab", "unduh", "konten"]), ...st(["agenda", "adm.agenda.tab", "kalender", "konten"]),
    ...ad(["event", "adm.event.tab", "kalender-bintang", "konten"], ["eventusul", "aeu.tab", "tiket", "konten"], ["metiberita", "adm.bm.tab", "berita", "konten"], ["dokpustaka", "adm.dp.tab", "buku", "konten"], ["sosmed", "adm.so.tab", "tautan", "konten"], ["rilis", "ari.tab", "bintang", "konten"]),
    ...ad(["pengumuman", "apn.tab", "siaran", "komunikasi"], ["saran", "asr.tab", "kutip", "komunikasi"], ["pesan", "admin.tab.pesan", "info", "komunikasi"], ["surat", "asu.tab", "surel", "komunikasi"], ["diskusi", "adk.tab", "diskusi", "komunikasi"], ["konsultasi", "kf.ad.tab", "palu", "komunikasi"], ["langganan", "admin.tab.langganan", "berita", "komunikasi"]),
    ...ad(["trafik", "atr.tab", "globe", "analitik"], ["statistik", "admin.tab.statistik", "analisis", "analitik"], ["jejak", "admin.tab.jejak", "jejak", "analitik"], ["lapis", "lap.tab", "perisai", "analitik"]),
  ];
  const MENU = [["hariini", "adm.m.hariini", "lonceng"], ["anggota", "adm.m.anggota", "orang"], ["organisasi", "adm.m.organisasi", "sambung"], ["data", "adm.m.data", "tabel"], ["konten", "adm.m.konten", "beranda"], ["komunikasi", "adm.m.komunikasi", "surel"], ["analitik", "adm.m.analitik", "analisis"]]
    .filter(([m]) => TAB.some((x) => x[3] === m));
  const menuDari = (k) => TAB.find((x) => x[0] === k)[3];
  const dariUrl = new URLSearchParams(location.search).get("tab");
  let tab = TAB.some((x) => x[0] === dariUrl) ? dariUrl : TAB[0][0];

  const A = { cari: "", peran: "", status: "", hal: 1, baris: [], galat: null, ctl: null };

  const daftarDari = (d, kunci) => (Array.isArray(d) ? d : d && (d[kunci] || d.data || d.baris)) || [];
  const opsi = (daftar, awalan, pilih, semua) =>
    (semua ? `<option value="">${esc(t(semua))}</option>` : "") +
    daftar.map((v) => `<option value="${v}"${v === pilih ? " selected" : ""}>${esc(t(awalan + v))}</option>`).join("");
  const kabari = (jenis, teks) => { $("status").innerHTML = teks ? pesanHtml(jenis, teks) : ""; };

  /* ---------- rangka dan tab ---------- */

  /* Satu navigasi di semua lebar (pola Sistem Pabrik): kelompok bisa dilipat dan diingat; di layar sempit isinya pindah ke laci <dialog>. */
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
    $("panel").addEventListener("click", klikPanel);
    $("panel").addEventListener("click", klikKe);
    $("panel").addEventListener("input", inputPanel);
    $("panel").addEventListener("change", ubahPanel);
    $("panel").addEventListener("submit", kirimPanel);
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
    api("/api/admin/ringkas").then((d) => { const q = d.antrean || {}; Object.assign(hitungTab, { langganan: q.langganan || 0, persetujuan: (q.pendaftar || 0) + (q.bukti || 0), koreksi: q.koreksi || 0, portal: q.portal || 0, konsultasi: q.konsultasi || 0, perkenalan: q.perkenalan || 0 }); lencanaTab(); }).catch(() => {});
    api("/api/admin/kotak?hitung=1").then((d) => { for (const k of ["setoran", "halaman", "surat", "diskusi", "suara", "saran", "eventusul"]) hitungTab[k] = d.hitung[k] || 0; hitungTab.kotak = Object.values(d.hitung).reduce((a, b) => a + b, 0); lencanaTab(); }).catch(() => {});
  }

  // Chrome urgent: penanda menu dan sub-tab berubah seketika; isi panel menyusul lewat nanti().
  function pilihTab(k, dorong = true) {
    if (!TAB.some((x) => x[0] === k)) return;
    for (const x of isi.querySelectorAll("[data-sk]")) { if (x.dataset.sk === k) x.setAttribute("aria-current", "page"); else x.removeAttribute("aria-current"); }
    if (dorong) history.replaceState(null, "", `${location.pathname}?tab=${k}`);
    nanti(() => bukaTab(k));
  }
  // kartu beranda dan tautan data-ke membuka tab lain tanpa memuat ulang halaman
  function klikKe(e) {
    const a = e.target.closest("[data-ke]");
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
    e.preventDefault();
    pilihTab(a.dataset.ke);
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
    if (k === "hariini") panelHariIni(P, { tabAda: (x) => TAB.some((y) => y[0] === x) }); else if (k === "kotak") panelKotak(P); else if (k === "keamanan") panelKeamanan(P, saya); else if (k === "akun") panelAkun(); else if (k === "jejak") panelAudit(P); else if (k === "koreksi") panelKoreksi(P); else if (k === "kesehatan") panelKesehatan(P);
    else if (k === "kesegaran") panelKesegaran(P);
    else if (k === "kiriman") panelKiriman(P); else if (k === "setoran") panelSetoran(P); else if (k === "halaman") panelHalaman(P); else if (k === "surat") panelSurat(P); else if (k === "diskusi") panelDiskusi(P); else if (k === "suara") panelSuara(P); else if (k === "pengumuman") panelPengumuman(P); else if (k === "saran") panelSaran(P); else if (k === "eventusul") panelEventUsul(P); else if (k === "trafik") panelTrafik(P); else if (k === "lapis") panelLapis(P); else if (k === "iuran") panelIuran(P); else if (k === "pokja") panelPokja(P); else if (k === "kas") panelKas(P); else if (k === "sertifikat") panelDirektoriAnggota(P); else if (k === "statistik") panelStatistik(P); else if (k === "pustaka") panelPustaka(P); else if (k === "metiberita") panelBeritaMeti(P); else if (k === "dokpustaka") panelDokPustaka(P); else if (k === "beranda") panelBeranda(P); else if (k === "agenda") panelAgenda(P, saya); else if (k === "sosmed") panelSosmed(P); else if (k === "kta") panelKta(P); else if (k === "event") panelEvent(P); else if (k === "langganan") panelLangganan(P); else if (k === "pesan") panelPesan(P); else if (k === "metiwilayah") panelMetiWilayah(P); else if (k === "portal") panelPortal(P); else if (k === "surel") panelSurel(P); else if (k === "persetujuan") panelPersetujuan(P, { boleh: adm }); else if (k === "konsultasi") panelKonsultasi(P); else if (k === "perkenalan") panelPerkenalan(P); else if (k === "keanggotaan") panelKeanggotaan(P, saya); else if (k === "macet") panelMacet(P); else if (k === "klub") panelKlub(P); else if (k === "rilis") panelRilis(P); else panelAnggota(P, { boleh: adm, kabari });
  }

  /* ---------- tab Akun ---------- */

  const kolomCakupan = (id, nilai) => `
    <div class="jm-medan" id="${id}Kolom"${nilai === undefined ? " hidden" : ""}>
      <label for="${id}">${esc(t("admin.prov"))}</label>
      <input class="jm-isian" id="${id}" inputmode="numeric" pattern="[0-9]{2}" maxlength="2" autocomplete="off" value="${esc(nilai || "")}">
    </div>`;

  function panelAkun() {
    $("panel").innerHTML = `
      <div class="jm-bar jm-adm-bar1">
        <div class="jm-medan"><label class="sr" for="aCari">${esc(t("admin.cari"))}</label>
          <input class="jm-isian" id="aCari" type="search" autocomplete="off" placeholder="${esc(t("admin.cari"))}" value="${esc(A.cari)}"></div>
        <select data-ikon="orang" class="jm-pilih" id="aPeran" aria-label="${esc(t("admin.f.peran"))}">${opsi(PERAN, "peran.", A.peran, "admin.f.semua_peran")}</select>
        <select data-ikon="status" class="jm-pilih" id="aStatus" aria-label="${esc(t("admin.f.status"))}">${opsi(STATUS, "status.", A.status, "admin.f.semua_status")}</select>
        <button type="button" class="jm-tbl jm-tbl-utama" id="aBuat" aria-expanded="false" aria-controls="aForm">${ikon("tambah", 18)}${esc(t("admin.buat"))}</button>
      </div>
      <form class="jm-adm-form" id="aForm" novalidate hidden>
        <div class="jm-medan"><label for="fSurel">${esc(t("masuk.surel"))}</label><input class="jm-isian" id="fSurel" type="email" autocomplete="off" autocapitalize="none" spellcheck="false" required></div>
        <div class="jm-medan"><label for="fNama">${esc(t("admin.nama"))}</label><input class="jm-isian" id="fNama" autocomplete="off" maxlength="120" required></div>
        <div class="jm-medan"><label for="fPeran">${esc(t("admin.f.peran"))}</label><select data-ikon="orang" class="jm-pilih" id="fPeran">${opsi(peranBisa, "peran.", "anggota")}</select></div>
        ${kolomCakupan("fProv")}
        <div class="jm-lebar" id="fPesan"></div>
        <div class="jm-aksi jm-lebar"><button type="submit" class="jm-tbl jm-tbl-utama" id="fKirim">${esc(t("admin.buat"))}</button><button type="button" class="jm-tbl" data-aksi="batal-buat">${esc(t("jm.batal"))}</button></div>
      </form>
      <div id="aTaut"></div>
      <div id="aDaftar" aria-live="polite"></div>
      <div class="jm-hal" id="aHal"></div>`;
    muatAkun();
  }

  async function muatAkun() {
    if (A.ctl) A.ctl.abort();
    A.ctl = new AbortController();
    const sinyal = A.ctl.signal;
    $("aDaftar").innerHTML = hantuHtml(5);
    const q = new URLSearchParams({ hal: String(A.hal) });
    if (A.cari) q.set("cari", A.cari);
    if (A.peran) q.set("peran", A.peran);
    if (A.status) q.set("status", A.status);
    try {
      A.baris = daftarDari(await api("/api/admin/akun?" + q, { signal: sinyal }), "akun");
      A.galat = null;
    } catch (e) {
      if (e.name === "AbortError") return;
      A.galat = e.kode || "umum";
      A.baris = [];
    }
    nanti(() => { if (tab === "akun") gambarAkun(); });
  }

  const pil = (status) => `<span class="jm-pil ${status === "aktif" ? "jm-pil-ok" : status === "menunggu" ? "jm-pil-warn" : "jm-pil-bad"}">${esc(ada("status." + status) ? t("status." + status) : status)}</span>`;
  const labelPeran = (p) => (ada("peran." + p) ? t("peran." + p) : p);

  function gambarAkun() {
    const daftar = $("aDaftar");
    if (!daftar) return;
    if (A.galat) daftar.innerHTML = galatHtml(A.galat);
    else if (!A.baris.length) daftar.innerHTML = kosongHtml("jm.kosong.cocok", A.cari || A.peran || A.status ? { data: "reset", kunci: "jm.kosong.reset" } : null);
    else {
      const baris = A.baris.map((r) => {
        const kunciSA = r.peran === "super" && !sa; // Admin tidak mengubah akun super (server tetap menjaga)
        const aksi = [
          kunciSA ? "" : `<button type="button" class="jm-tbl jm-tbl-kecil" data-aksi="peran" data-id="${esc(r.id)}">${ikon("ubah", 16)}${esc(t("admin.ubah_peran"))}</button>`,
          `<button type="button" class="jm-tbl jm-tbl-kecil" data-aksi="taut" data-id="${esc(r.id)}">${ikon("tautan", 16)}${esc(t("admin.salin_taut"))}</button>`,
          kunciSA || r.status === "nonaktif" ? "" : `<button type="button" class="jm-tbl jm-tbl-kecil jm-tbl-bahaya" data-aksi="nonaktif" data-id="${esc(r.id)}">${ikon("blokir", 16)}${esc(t("admin.nonaktifkan"))}</button>`,
        ].join("");
        return `<tr>
          <td data-l="${esc(t("admin.k.akun"))}"><strong>${esc(r.nama)}</strong><small>${esc(r.surel)}</small></td>
          <td data-l="${esc(t("admin.f.peran"))}">${esc(labelPeran(r.peran))}${r.cakupan_prov ? `<small>${esc(t("admin.prov_n", { n: r.cakupan_prov }))}</small>` : ""}</td>
          <td data-l="${esc(t("admin.f.status"))}">${pil(r.status)}</td>
          <td class="jm-nowrap" data-l="${esc(t("admin.k.masuk"))}">${r.masuk_terakhir ? esc(tanggal(tanggalDariUnix(r.masuk_terakhir))) : "-"}</td>
          <td data-l="${esc(t("admin.k.aksi"))}"><div class="jm-sel-aksi">${aksi}</div></td></tr>`;
      }).join("");
      daftar.innerHTML = `<div class="jm-gulir"><table class="jm-tabel"><thead><tr>
        <th scope="col">${esc(t("admin.k.akun"))}</th><th scope="col">${esc(t("admin.f.peran"))}</th><th scope="col">${esc(t("admin.f.status"))}</th><th scope="col">${esc(t("admin.k.masuk"))}</th><th scope="col">${esc(t("admin.k.aksi"))}</th>
        </tr></thead><tbody>${baris}</tbody></table></div>`;
    }
    halaman("aHal", A.hal, A.baris.length);
  }

  function halaman(id, hal, n) {
    const el = $(id);
    if (el) el.innerHTML = paginasiHtml({ hal, per: BARIS_HAL, n, ada: n >= BARIS_HAL, satuan: "jm.pag.u.akun" });
  }

  function tampilTaut(url) {
    const el = $("aTaut");
    if (!url) { el.innerHTML = pesanHtml("galat", galatTeks("umum")); return; }
    const penuh = /^https?:\/\//.test(url) ? url : url.startsWith("/") ? location.origin + url : `${location.origin}/aktivasi#t=${encodeURIComponent(url)}`;
    el.innerHTML = `<div class="jm-taut"><strong>${esc(t("admin.taut.judul"))}</strong><p class="jm-bantu">${esc(t("admin.taut.sekali"))}</p>
      <div class="jm-medan"><label class="sr" for="tautIsi">${esc(t("admin.taut.judul"))}</label><input class="jm-isian" id="tautIsi" readonly value="${esc(penuh)}"></div>
      <div class="jm-aksi"><button type="button" class="jm-tbl jm-tbl-utama" data-aksi="salin">${ikon("salin", 18)}${esc(t("admin.salin_taut"))}</button><button type="button" class="jm-tbl" data-aksi="tutup-taut">${esc(t("jm.tutup"))}</button></div>
      <span class="jm-bantu" id="salinStatus" role="status"></span></div>`;
    $("tautIsi").select();
  }

  async function salin() {
    const k = $("tautIsi");
    k.select();
    let ok = false;
    try { await navigator.clipboard.writeText(k.value); ok = true; } catch (e) {}
    $("salinStatus").textContent = t(ok ? "admin.taut.tersalin" : "admin.taut.manual");
  }

  /* ---------- dialog ubah peran dan nonaktifkan ---------- */

  const cari = (id) => A.baris.find((r) => String(r.id) === String(id));

  function bukaDialog(html) { dlg.innerHTML = html; if (!dlg.open) dlg.showModal(); }

  function dialogPeran(r) {
    bukaDialog(`<form class="jm-form" id="dForm" data-id="${esc(r.id)}" novalidate>
      <h2 id="dlgJudul">${esc(t("admin.ubah_peran"))}</h2><p class="jm-bantu">${esc(r.nama)}</p>
      <div id="dPesan"></div>
      <div class="jm-medan"><label for="dPeran">${esc(t("admin.f.peran"))}</label><select data-ikon="orang" class="jm-pilih" id="dPeran">${opsi(peranBisa, "peran.", r.peran)}</select></div>
      ${kolomCakupan("dProv", r.peran === "wilayah" ? r.cakupan_prov || "" : undefined)}
      <div class="jm-aksi"><button type="submit" class="jm-tbl jm-tbl-utama">${esc(t("jm.simpan"))}</button><button type="button" class="jm-tbl" data-aksi="batal">${esc(t("jm.batal"))}</button></div></form>`);
  }
  function dialogNonaktif(r) {
    bukaDialog(`<form class="jm-form" id="nForm" data-id="${esc(r.id)}">
      <h2 id="dlgJudul">${esc(t("admin.nonaktifkan"))}</h2><p>${esc(t("admin.nonaktif.isi", { nama: r.nama }))}</p>
      <div id="dPesan"></div>
      <div class="jm-aksi"><button type="submit" class="jm-tbl jm-tbl-bahaya">${esc(t("admin.nonaktifkan"))}</button><button type="button" class="jm-tbl" data-aksi="batal">${esc(t("jm.batal"))}</button></div></form>`);
  }

  async function kirimDialog(e) {
    const f = e.target;
    // Dialog dipakai bersama modul lain (event, KTA, dan seterusnya): hanya formulir akun milik berkas ini yang diproses di sini.
    // Tanpa penjaga ini, formulir modul lain ikut mengirim PATCH /api/admin/akun/undefined.
    if (f.id !== "dForm" && f.id !== "nForm") return;
    e.preventDefault();
    const tbl = f.querySelector('button[type="submit"]');
    let badan;
    if (f.id === "dForm") {
      const peran = $("dPeran").value;
      const prov = $("dProv").value.trim();
      if (peran === "wilayah" && !/^\d{2}$/.test(prov)) { $("dPesan").innerHTML = pesanHtml("galat", galatTeks("salah-masukan")); return; }
      badan = { peran, cakupan_prov: peran === "wilayah" ? prov : null };
    } else badan = { status: "nonaktif" };
    tbl.disabled = true;
    try {
      await api("/api/admin/akun/" + encodeURIComponent(f.dataset.id), { metode: "PATCH", badan });
      dlg.close();
      kabari("ok", t("admin.tersimpan"));
      muatAkun();
    } catch (err) {
      tbl.disabled = false;
      $("dPesan").innerHTML = pesanHtml("galat", galatTeks(err.kode || "umum"));
    }
  }
  dlg.addEventListener("submit", kirimDialog);
  dlg.addEventListener("click", (e) => { if (e.target.closest('[data-aksi="batal"]')) dlg.close(); });
  dlg.addEventListener("change", (e) => { if (e.target.id === "dPeran") $("dProvKolom").hidden = e.target.value !== "wilayah"; });

  /* ---------- penangan panel ---------- */

  const cariDebounce = debounce(() => { A.hal = 1; muatAkun(); });

  function inputPanel(e) {
    if (e.target.id === "aCari") { A.cari = e.target.value.trim(); cariDebounce(); }
  }
  function ubahPanel(e) {
    if (e.target.id === "aPeran") { A.peran = e.target.value; A.hal = 1; muatAkun(); }
    else if (e.target.id === "aStatus") { A.status = e.target.value; A.hal = 1; muatAkun(); }
    else if (e.target.id === "fPeran") $("fProvKolom").hidden = e.target.value !== "wilayah";
  }

  function klikPanel(e) {
    const b = e.target.closest("button");
    if (!b || tab !== "akun") return; // tab lain punya penangan sendiri
    const ke = A;
    if (b.dataset.hal) { ke.hal = +b.dataset.hal; sorotHalaman(b, ke.hal); muatAkun(); return; }
    switch (b.id === "aBuat" ? "buat" : b.dataset.aksi) {
      case "buat": {
        const form = $("aForm");
        const buka = form.hidden;
        form.hidden = !buka; // chrome urgent
        b.setAttribute("aria-expanded", String(buka));
        if (buka) $("fSurel").focus();
        break;
      }
      case "batal-buat": $("aForm").hidden = true; $("aBuat").setAttribute("aria-expanded", "false"); break;
      case "reset":
        A.cari = A.peran = A.status = ""; A.hal = 1; panelAkun();
        break;
      case "ulang": muatAkun(); break;
      case "peran": { const r = cari(b.dataset.id); if (r) dialogPeran(r); break; }
      case "nonaktif": { const r = cari(b.dataset.id); if (r) dialogNonaktif(r); break; }
      case "taut": buatTaut(b); break;
      case "salin": salin(); break;
      case "tutup-taut": $("aTaut").replaceChildren(); break;
    }
  }

  async function buatTaut(b) {
    b.disabled = true;
    kabari("ok", "");
    try {
      const d = await api(`/api/admin/akun/${encodeURIComponent(b.dataset.id)}/aktivasi`, { metode: "POST" });
      tampilTaut(d && d.tautan_aktivasi);
      $("aTaut").scrollIntoView({ block: "nearest" });
    } catch (err) { kabari("galat", galatTeks(err.kode || "umum")); }
    b.disabled = false;
  }

  async function kirimPanel(e) {
    if (e.target.id !== "aForm") return;
    e.preventDefault();
    const peran = $("fPeran").value;
    const badan = { surel: $("fSurel").value.trim(), nama: $("fNama").value.trim(), peran };
    if (peran === "wilayah") badan.cakupan_prov = $("fProv").value.trim();
    if (!badan.surel.includes("@") || !badan.nama || (peran === "wilayah" && !/^\d{2}$/.test(badan.cakupan_prov))) {
      $("fPesan").innerHTML = pesanHtml("galat", galatTeks("salah-masukan"));
      return;
    }
    const kirim = $("fKirim");
    kirim.disabled = true;
    $("fPesan").replaceChildren();
    try {
      const d = await api("/api/admin/akun", { metode: "POST", badan });
      $("aForm").reset();
      $("aForm").hidden = true;
      $("aBuat").setAttribute("aria-expanded", "false");
      tampilTaut(d && d.tautan_aktivasi);
      A.hal = 1;
      muatAkun();
    } catch (err) { $("fPesan").innerHTML = pesanHtml("galat", galatTeks(err.kode || "umum")); }
    kirim.disabled = false;
  }

  document.addEventListener("jm:bahasa", () => nanti(rangka));
  rangka();
}
