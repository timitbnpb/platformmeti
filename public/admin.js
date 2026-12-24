/* /admin: rangka tab. Tab Akun di admin_akun.js. Hak ditegakkan di server; layar hanya tidak menampilkan yang bukan haknya.
   INP: chrome (tab aktif, nilai filter, tombol) berubah seketika di handler; render tabel menyusul lewat nanti(). */
import { t, angka } from "/i18n.js";
import { esc, api, nanti, kosongHtml, ikon, pesanHtml } from "/inti/umum.js";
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
import { teksLencana } from "/inti/pesan_umum.js";
import { PERAN_TAB_G4 } from "/admin_umum.js";
import { tabAdmin, STAF } from "/inti/tab_admin.js";

const saya = await mulaiHalaman();
const $ = (id) => document.getElementById(id);
const isi = $("isi");
const dlg = $("dlg");

if (!saya.masuk) {
  location.replace("/masuk?ke=" + encodeURIComponent("/admin"));
} else if (!STAF.includes(saya.peran)) {
  isi.innerHTML = kosongHtml("jm.akses.ditolak");
} else {
  jalan();
}

function jalan() {
  const adm = ["admin", "super"].includes(saya.peran);
  const TAB = tabAdmin(saya.peran, PERAN_TAB_G4);
  const MENU = [["hariini", "adm.m.hariini", "lonceng"], ["anggota", "adm.m.anggota", "orang"], ["konten", "adm.m.konten", "beranda"], ["data", "adm.m.data", "tabel"], ["komunikasi", "adm.m.komunikasi", "surel"], ["analitik", "adm.m.analitik", "analisis"]]
    .filter(([m]) => TAB.some((x) => x[3] === m));
  const menuDari = (k) => TAB.find((x) => x[0] === k)[3];
  const dariUrl = new URLSearchParams(location.search).get("tab");
  let tab = TAB.some((x) => x[0] === dariUrl) ? dariUrl : TAB[0][0];
  const terakhir = {}; // menu -> sub-tab terakhir dibuka

  const kabari = (jenis, teks) => { $("status").innerHTML = teks ? pesanHtml(jenis, teks) : ""; };

  /* ---------- rangka dan tab ---------- */

  const subHtml = (menu) => {
    const isiSub = TAB.filter((x) => x[3] === menu);
    return isiSub.length < 2 ? "" : isiSub.map(([k, kunci, ik]) => `<button type="button" role="tab" id="tab-${k}" data-tab="${k}" aria-selected="${k === tab}" aria-controls="panel" tabindex="${k === tab ? 0 : -1}">${ikon(ik, 18)}<span>${esc(t(kunci))}</span></button>`).join("");
  };

  /* sidebar kiri (>= 1100px, lewat CSS): kelompok MENU berikon, sub-tab berlencana hitungan, kaki "Pembaruan data" */
  const sisiHtml = () => MENU.map(([m, kunci, ik]) => `<div class="jm-sisi-grup"><p class="jm-sisi-j">${ikon(ik, 18)}<span>${esc(t(kunci))}</span></p>${TAB.filter((x) => x[3] === m).map(([k, kt, ikt]) => `<button type="button" class="jm-sisi-t" id="sk-${k}" data-sk="${k}"${k === tab ? ' aria-current="page"' : ""}>${ikon(ikt, 18)}<span>${esc(t(kt))}</span></button>`).join("")}</div>`).join("") + '<div class="jm-sisi-kaki" id="sisiKaki"></div>';
  const kakiSisi = async () => {
    const kaki = $("sisiKaki");
    if (!kaki || !adm) return;
    const d = await fetch("/data/kesegaran.json").then((r) => (r.ok ? r.json() : null)).catch(() => null);
    const n = d?.ringkas || {};
    if (!d || !kaki.isConnected) return;
    kaki.innerHTML = `<p class="jm-sisi-j">${ikon("jam", 18)}<span>${esc(t("adm.rs.segar"))}</span></p>${["segar", "perlu", "basi"].map((s) => `<button type="button" class="jm-sisi-s" data-ke="kesegaran"><span>${esc(t("kes.s." + s))}</span><b class="jm-pil ${s === "segar" ? "jm-pil-ok" : s === "perlu" ? "jm-pil-warn" : "jm-pil-bad"}">${esc(angka(n[s] || 0))}</b></button>`).join("")}`;
  };

  function rangka() {
    terakhir[menuDari(tab)] = tab;
    isi.innerHTML = `
      <div class="jm-adm-ruang"><aside class="jm-adm-sisi" id="sisi" aria-label="${esc(t("admin.tab.label"))}">${sisiHtml()}</aside><div class="jm-adm-badan">
      <div class="jm-adm-nav">
        <div class="jm-tab jm-adm-menu" role="group" aria-label="${esc(t("admin.tab.label"))}">
          ${MENU.map(([m, kunci, ik]) => `<button type="button" data-menu="${m}" aria-pressed="${m === menuDari(tab)}">${ikon(ik, 20)}<span>${esc(t(kunci))}</span></button>`).join("")}
        </div>
        <div class="jm-tab jm-adm-alt" id="subTab" role="tablist" aria-label="${esc(t("adm.m.sub"))}"${subHtml(menuDari(tab)) ? "" : " hidden"}>${subHtml(menuDari(tab))}</div>
      </div>
      <section class="jm-adm-panel" id="panel" role="tabpanel" aria-labelledby="tab-${tab}"></section>
      <div class="jm-adm-status" id="status" aria-live="polite"></div></div></div>`;
    // kolom Aksi tidak bisa diurutkan: tandai sebelum pengurut global (inti/komponen.js, 60 ms) memasang tombol urut
    const aksiTh = new Set(["admin.k.aksi", "pd.c.aksi", "kf.ad.k.aksi", "adm.event.k.aksi", "adm.kta.k.aksi", "adm.anggota.k.aksi", "adm.mw.c.aksi", "kam.k.aksi"].map((k) => t(k)));
    new MutationObserver(() => { for (const th of $("panel").querySelectorAll("th:not([data-urut])")) if (aksiTh.has(th.textContent.trim())) th.dataset.urut = "tidak"; }).observe($("panel"), { childList: true, subtree: true });
    $("panel").addEventListener("click", klikKe);
    const nav = isi.querySelector(".jm-adm-nav");
    nav.addEventListener("click", klikTab);
    nav.addEventListener("keydown", tombolTab);
    $("sisi").addEventListener("click", (e) => { const b = e.target.closest("[data-sk],[data-ke]"); if (b && b.getAttribute("aria-current") !== "page") pilihTab(b.dataset.sk || b.dataset.ke); });
    kakiSisi();
    bukaTab(tab);
    lencanaTab();
  }

  // angka di tab Pesan (belum dibalas, dari peristiwa "pesan-belum") dan Langganan (baru 7 hari, dari ringkasan); 0 tampil redup
  const hitungTab = { pesan: 0, langganan: 0, persetujuan: 0, koreksi: 0, portal: 0, konsultasi: 0, perkenalan: 0 };
  function lencanaTab() {
    for (const [k, n] of Object.entries(hitungTab)) {
      for (const id of ["tab-", "sk-"]) {
        const b = document.getElementById(id + k);
        if (!b) continue;
        b.querySelector(".jm-adm-n")?.remove();
        b.insertAdjacentHTML("beforeend", `<b class="jm-adm-n${n ? "" : " jm-adm-n0"}">${esc(teksLencana(n))}</b>`);
      }
    }
  }
  if (adm) {
    document.addEventListener("pesan-belum", (e) => { hitungTab.pesan = e.detail; lencanaTab(); });
    api("/api/admin/pesan-belum").then((d) => { hitungTab.pesan = d.belum || 0; lencanaTab(); document.dispatchEvent(new CustomEvent("pesan-belum", { detail: hitungTab.pesan })); }).catch(() => {});
    api("/api/admin/ringkas").then((d) => { const q = d.antrean || {}; Object.assign(hitungTab, { langganan: q.langganan || 0, persetujuan: (q.pendaftar || 0) + (q.bukti || 0), koreksi: q.koreksi || 0, portal: q.portal || 0, konsultasi: q.konsultasi || 0, perkenalan: q.perkenalan || 0 }); lencanaTab(); }).catch(() => {});
  }

  // Chrome urgent: penanda menu dan sub-tab berubah seketika; isi panel menyusul lewat nanti().
  function pilihTab(k, saring = "") {
    if (!TAB.some((x) => x[0] === k)) return;
    const menu = menuDari(k);
    terakhir[menu] = k;
    const lama = isi.querySelector("[data-menu][aria-pressed=true]")?.dataset.menu;
    for (const x of isi.querySelectorAll("[data-menu]")) x.setAttribute("aria-pressed", String(x.dataset.menu === menu));
    const sub = $("subTab");
    if (lama !== menu) { sub.innerHTML = subHtml(menu); sub.hidden = !sub.innerHTML; lencanaTab(); }
    for (const x of sub.querySelectorAll("[data-tab]")) { const aktif = x.dataset.tab === k; x.setAttribute("aria-selected", String(aktif)); x.tabIndex = aktif ? 0 : -1; }
    for (const x of isi.querySelectorAll("[data-sk]")) { if (x.dataset.sk === k) x.setAttribute("aria-current", "page"); else x.removeAttribute("aria-current"); }
    history.replaceState(null, "", `${location.pathname}?tab=${k}${saring}`);
    nanti(() => bukaTab(k));
  }
  function klikTab(e) {
    const m = e.target.closest("[data-menu]");
    if (m) { if (m.getAttribute("aria-pressed") !== "true") pilihTab(terakhir[m.dataset.menu] || TAB.find((x) => x[3] === m.dataset.menu)[0]); return; }
    const b = e.target.closest("[data-tab]");
    if (b && b.getAttribute("aria-selected") !== "true") pilihTab(b.dataset.tab);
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
  function tombolTab(e) {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    const baris = e.target.closest(".jm-tab");
    const semua = baris ? [...baris.querySelectorAll("button")] : [];
    const i = semua.indexOf(document.activeElement);
    if (i < 0) return;
    const baru = semua[(i + (e.key === "ArrowRight" ? 1 : semua.length - 1)) % semua.length];
    baru.focus();
    baru.click();
  }

  function bukaTab(k) {
    tab = k;
    kabari("ok", "");
    $("panel").setAttribute("aria-labelledby", "tab-" + k);
    const P = $("panel");
    if (k === "hariini") panelHariIni(P, { tabAda: (x) => TAB.some((y) => y[0] === x) }); else if (k === "kotak") panelKotak(P); else if (k === "keamanan") panelKeamanan(P, saya); else if (k === "akun") panelAkun(P, { peran: saya.peran, kabari }); else if (k === "jejak") panelAudit(P); else if (k === "koreksi") panelKoreksi(P); else if (k === "kesehatan") panelKesehatan(P);
    else if (k === "kesegaran") panelKesegaran(P);
    else if (k === "kiriman") panelKiriman(P); else if (k === "statistik") panelStatistik(P); else if (k === "pustaka") panelPustaka(P); else if (k === "metiberita") panelBeritaMeti(P); else if (k === "dokpustaka") panelDokPustaka(P); else if (k === "beranda") panelBeranda(P); else if (k === "agenda") panelAgenda(P, saya); else if (k === "sosmed") panelSosmed(P); else if (k === "kta") panelKta(P); else if (k === "event") panelEvent(P); else if (k === "langganan") panelLangganan(P); else if (k === "pesan") panelPesan(P); else if (k === "metiwilayah") panelMetiWilayah(P); else if (k === "portal") panelPortal(P); else if (k === "surel") panelSurel(P); else if (k === "persetujuan") panelPersetujuan(P, { boleh: adm }); else if (k === "konsultasi") panelKonsultasi(P); else if (k === "perkenalan") panelPerkenalan(P); else if (k === "keanggotaan") panelKeanggotaan(P, saya); else if (k === "macet") panelMacet(P); else if (k === "klub") panelKlub(P); else if (k === "rilis") panelRilis(P); else panelAnggota(P, { boleh: adm, kabari });
  }

  // Dialog #dlg dipakai bersama tab lain (konten, event, agenda): tombol "batal" ditutup di sini.
  dlg.addEventListener("click", (e) => { if (e.target.closest('[data-aksi="batal"]')) dlg.close(); });

  document.addEventListener("jm:bahasa", () => nanti(rangka));
  rangka();
}
