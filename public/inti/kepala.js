/* Kepala situs navy bersama + pita draf + kaki (DS §5). Dipakai semua halaman buatan layar:
   const saya = await mulaiHalaman();
   Halaman memberi <header class="top" id="kepala"></header>, opsional <div id="pita"></div> dan <footer class="jm-kaki" id="kaki"></footer>. */
import { SITUS, SEMUA, rumah, kodeHal } from "/inti/peta_situs.js";
import { mulaiPwa, bersihkanPerangkat } from "/inti/pwa.js";
import { t, angka, mulaiBahasa, pindahBahasa, bahasa, pilihBahasa } from "/i18n.js";
import { api, esc, ikon, nanti, galatHtml } from "/inti/umum.js";
import { subnavHtml, remahHtml } from "/inti/komponen.js";
import { pasangRel } from "/inti/rel.js";
import { pasangGerak } from "/inti/gerak.js";
import { pasangPilih } from "/inti/pilih.js";
import { pasangCari } from "/inti/cari_global.js";
import { pasangBukti } from "/inti/bukti.js";
import { catatHalaman, pantauSesi } from "/inti/statistik.js";
import { sosmedHtml } from "/inti/sosmed.js";
import { teksLencana } from "/inti/pesan_umum.js";
import { akunMenuHtml, pasangAkunMenu } from "/inti/akun_menu.js";
import { jumlahBaru } from "/inti/baru_hitung.js";
import "/inti/mata_sandi.js";
import "/inti/galat_gambar.js";
import "/inti/sejajar.js";
import "/inti/istilah.js";
import "/inti/pantau.js";
import { JALUR_ANALISIS } from "/inti/analisis_jalur.js";

export const PITA_DRAF = false; // pemilik 7 Nov 2026: pita draf tidak ditampilkan
const STAF = ["pengurus", "kurator", "admin", "super"];

const PILIHAN_BAHASA = [["id", "Bahasa Indonesia"], ["zh", "中文"], ["en", "English"]]; // urutan persis: Indonesia, Mandarin, Inggris
const benderaImg = (b) => `<img src="/img/bendera/${b === "zh" ? "cn" : b === "en" ? "gb" : "id"}.svg" alt="" width="24" height="24" loading="lazy">`;

const boleh = (hak, s) => hak === null || (hak === "masuk" && s.masuk) || (hak === "staf" && s.masuk && STAF.includes(s.peran)) || (hak === "admin" && s.masuk && ["admin", "super"].includes(s.peran));

/* Salinan data akun untuk tab ini: halaman berikutnya langsung tampil, lalu dicocokkan dengan server; bila berbeda, halaman dimuat ulang.
   Hanya tampilan yang memakainya: hak tetap diperiksa server di tiap permintaan. Dihapus saat keluar (bersihkanPerangkat) dan mati bersama tab. */
const KUNCI_SAYA = "jm-saya", POKOK = ["masuk", "peran", "nama", "bahasa", "wajib_ganti", "perlu_totp"];
const simpanSaya = (s) => { try { s?.masuk ? sessionStorage.setItem(KUNCI_SAYA, JSON.stringify(s)) : sessionStorage.removeItem(KUNCI_SAYA); } catch (e) {} };
async function ambilSaya() {
  const baru = api("/api/saya").then((s) => (s.baca_saja || simpanSaya(s), s), () => ({ masuk: false, galat: true }));
  let lama = null;
  try { lama = JSON.parse(sessionStorage.getItem(KUNCI_SAYA)); } catch (e) {}
  if (!lama?.masuk || !document.getElementById("kepala")) return baru;
  baru.then((s) => { if (s.baca_saja) pitaBaca(); if (!s.galat && !s.baca_saja && POKOK.some((k) => s[k] !== lama[k])) location.reload(); });
  return lama;
}

/* Basis data sedang terganggu: situs tetap terbaca, isian dan data akun belum bisa dipakai (src/tahan.js). */
function pitaBaca() {
  if (document.getElementById("pitaBaca")) return;
  const p = document.createElement("div");
  p.id = "pitaBaca"; p.className = "jm-pita jm-pita-baca"; p.setAttribute("role", "status");
  p.innerHTML = `${ikon("info", 18)}<span data-i18n="jm.baca_saja">${t("jm.baca_saja")}</span>`;
  document.body.append(p);
}

const temaEfektif = () => document.documentElement.dataset.theme || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");

/* Sasaran tautan "Lewati ke isi": <main> bila ada, kalau tidak elemen isi pertama sesudah kepala. Diberi id dan tabindex agar bisa menerima fokus. */
function sasaranIsi(kepala) {
  let s = document.querySelector("main");
  for (let e = kepala.nextElementSibling; !s && e; e = e.nextElementSibling) if (!["pita", "subnav"].includes(e.id) && !/^(SCRIPT|DIALOG)$/.test(e.tagName)) s = e;
  if (!s) return "";
  /* banyak halaman punya <div id="isi"> DI DALAM <main>: id kembar membuat getElementById("isi") mengenai <main> dan layar menghapus kepalanya sendiri */
  // Jangan pernah "isi": ~65 halaman membuat #isi sendiri, termasuk yang dibangun skrip sesudah kepala (regulasi).
  s.id ||= "isi-utama"; s.tabIndex = -1; s.classList.add("jm-isi-utama");
  return s.id;
}

function gambarKepala(el, saya) {
  const jalur = location.pathname;
  const kini = rumah(jalur), CARET = '<svg class="jm-caret" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';
  const teksHtml = (k) => `<span data-i18n="${esc(k)}">${t(k)}</span>`;
  /* butir menu: ubin ikon, nama, keterangan satu baris (diisi menu_ket.js saat menu didekati); utama = pintu pertama grup */
  const butirHtml = (x, utama, keluarga) => {
    const k = kodeHal(x[0]), nama = keluarga ? "ps.s." + keluarga.k : "ps.h." + k, kiniIni = kini?.jalur === x[0] ? "page" : keluarga && kini?.sub === keluarga.k && kini.menu ? "true" : "";
    const ketHtml = () => (keluarga ? `<small>${esc(keluarga.hal.filter(tampil).map((h) => t("ps.h." + kodeHal(h[0]))).join(", "))}</small>` : `<small data-ket="${esc(k)}"></small>`);   // pintu keluarga menyebut isi di dalamnya
    return `<a class="jm-mn-a${utama ? " jm-mn-utama" : ""}" href="${x[0]}"${kiniIni ? ` aria-current="${kiniIni}"` : ""}><span class="jm-mn-u jm-mn-w-${k}">${ikon(x[1], utama ? 22 : 18)}</span><span class="jm-mn-t"><b data-i18n="${esc(nama)}">${t(nama)}</b>${ketHtml()}</span>${utama ? ikon("panah-kanan", 18) : ""}</a>`;
  };
  const tampil = (x) => x[2]?.menu !== 0;
  /* menu dari peta situs: satu grup satu panel. Keluarga halaman (satu: 1) cukup satu pintu; subkelompok lain mendaftar halamannya, dan yang lebih dari dua diberi judul.
     Grup pintu dan akun tidak masuk menu. Tamu hanya melihat halaman yang memang bisa ia buka. */
  const berandaHtml = `<a class="jm-nav-a" href="/"${kini?.jalur === "/" ? ' aria-current="page"' : ""}>${ikon("beranda", 18)}${teksHtml("ps.g.pintu")}</a>`;
  const penuh = saya.masuk || !!saya.galat;   // status akun tidak terbaca: jangan menyembunyikan menu orang yang sebenarnya sudah masuk
  const tab = berandaHtml + (penuh ? SITUS.filter((g) => g.k !== "pintu" && g.k !== "akun").map((g) => {
    const id = "grup-" + g.k, sub = g.sub.map((s) => [s, s.hal.filter(tampil)]).filter(([, h]) => h.length), berjudul = sub.filter(([s, h]) => !s.satu && h.length > 2);
    const [utama, ...pintu] = sub.filter((x) => !berjudul.includes(x)).flatMap(([s, h]) => (s.satu ? [[h[0], s]] : h.map((x) => [x])));
    const dekat = berjudul.length > 0, bagian = dekat ? berjudul : [[null, pintu]], isiHtml = (x) => butirHtml(x[0], false, x[1]);
    return `<div class="jm-grup"><button type="button" class="jm-nav-a jm-grup-tbl" aria-expanded="false" aria-controls="${id}"${kini?.grup === g.k ? ' aria-current="true"' : ""}>${ikon(g.ikon, 18)}${teksHtml("ps.g." + g.k)}${CARET}</button><div class="jm-sub" id="${id}" data-kolom="${dekat ? 4 : 2}" hidden><div class="jm-mn-sisi">${butirHtml(utama[0], true, utama[1])}${dekat ? pintu.map((x) => isiHtml(x)).join("") : ""}</div><div class="jm-mn-isi">${bagian.map(([s, h]) => `<div class="jm-sub-k jm-mn-s${Math.min(h.length, 4)}">${s ? `<p class="jm-sub-j" data-i18n="ps.s.${s.k}">${t("ps.s." + s.k)}</p>` : ""}${h.map((x) => (s ? butirHtml(x) : isiHtml(x))).join("")}</div>`).join("")}</div></div></div>`;
  }).join("") : SEMUA.filter((x) => x.publik && x.menu && x.jalur !== "/").map((x) => `<a class="jm-nav-a" href="${esc(x.jalur)}"${kini === x ? ' aria-current="page"' : ""}>${ikon(x.ikon, 18)}${teksHtml("ps.h." + kodeHal(x.jalur))}</a>`).join(""));
  const b = bahasa();
  const akun = saya.masuk
    ? akunMenuHtml(saya)
    : `${jalur.startsWith("/daftar") ? "" : `<a class="jm-tbl jm-tbl-utama jm-kp-daftar" href="/daftar" data-i18n="dft.daftar">${t("dft.daftar")}</a>`}<a class="iconbtn jm-akun" href="/masuk?ke=${encodeURIComponent(jalur === "/masuk" ? "/" : jalur)}" data-i18n-attr="aria-label:jm.masuk;title:jm.masuk" aria-label="${t("jm.masuk")}" title="${t("jm.masuk")}">${ikon("masuk", 22)}<span class="jm-teks" data-i18n="jm.masuk">${t("jm.masuk")}</span></a>`;
  el.innerHTML = `
    <a class="jm-lewati" href="#${esc(sasaranIsi(el))}" data-i18n="jm.lewati">${t("jm.lewati")}</a>
    <button type="button" class="iconbtn" id="burger" aria-expanded="false" aria-controls="menu" data-i18n-attr="aria-label:jm.menu;title:jm.menu" aria-label="${t("jm.menu")}" title="${t("jm.menu")}">${ikon("burger", 22)}</button>
    <a class="jm-merek" href="/" aria-label="${t("jm.merek")}"><img src="/img/logo-meti-tanda-96.webp" width="42" height="40" alt=""><span data-i18n="jm.merek">${t("jm.merek")}</span></a>
    <nav class="tabs" id="menu" data-i18n-attr="aria-label:jm.menu" aria-label="${t("jm.menu")}">${tab}</nav>
    <div class="jm-sisi">
      <button type="button" class="iconbtn jm-bulat jm-cari-kotak" id="kepalaCari" aria-haspopup="dialog" data-i18n-attr="aria-label:cari.tombol;title:cari.tombol" aria-label="${t("cari.tombol")}" title="${t("cari.tombol")}">${ikon("cari", 20)}<span class="jm-cari-kotak-t" data-i18n="cari.kotak">${t("cari.kotak")}</span><span class="jm-cari-kotak-k" aria-hidden="true"><kbd>${/mac|iphone|ipad/i.test(navigator.platform || navigator.userAgent || "") ? "⌘" : "Ctrl"}</kbd><kbd>K</kbd></span></button>
      <div class="jm-bhs"><button type="button" class="iconbtn jm-bulat jm-bahasa" id="bahasa" aria-haspopup="true" aria-expanded="false" aria-controls="bahasaMenu" data-i18n-attr="aria-label:jm.ganti_bahasa;title:jm.ganti_bahasa" aria-label="${t("jm.ganti_bahasa")}" title="${t("jm.ganti_bahasa")}">${benderaImg(b)}</button>
      <div class="jm-bhs-menu" id="bahasaMenu" role="group" hidden>${PILIHAN_BAHASA.map(([k, n]) => `<button type="button" data-b="${k}" aria-pressed="${b === k}">${benderaImg(k)}<span>${n}</span></button>`).join("")}</div></div>
      <button type="button" class="iconbtn jm-bulat" id="tema" data-i18n-attr="aria-label:jm.tema;title:jm.tema" aria-label="${t("jm.tema")}" title="${t("jm.tema")}">${ikon("tema", 20)}</button>
      ${saya.masuk ? `<a class="iconbtn jm-bulat jm-baru-tbl" id="baruTbl" href="/baru" hidden>${ikon("bintang", 20)}<span class="jm-am-lencana" id="baruN"></span></a>` : ""}
      ${saya.masuk ? `<button type="button" class="iconbtn jm-bulat jm-baru-tbl" id="lonceng" aria-haspopup="dialog" aria-expanded="false" data-i18n-attr="aria-label:lc.judul;title:lc.judul" aria-label="${t("lc.judul")}" title="${t("lc.judul")}">${ikon("lonceng", 20)}<span class="jm-am-lencana" id="lcN" hidden></span></button>` : ""}
      ${akun}
    </div>`;
}

// halaman energi, topik, sertifikasi, kerja, regulasi, dan hitung mendapat tautan ke /panduan-proyek
const PANDUAN = /^\/(surya|angin|hidro|panas-bumi|bioenergi|sampah-energi|baterai-ev|hidrogen|energi-laut|nuklir|topik|sertifikasi|kerja|regulasi|perizinan|hitung)(\/|$)/;

function pasangPenangan(el, saya) {
  const tutupGrup = () => el.querySelectorAll(".jm-grup-tbl[aria-expanded=true]").forEach((b) => { b.setAttribute("aria-expanded", "false"); document.getElementById(b.getAttribute("aria-controls")).hidden = true; });
  document.addEventListener("click", (e) => { if (!e.target.closest(".jm-grup")) tutupGrup(); });
  const tutupBhs = () => { const m = el.querySelector("#bahasaMenu"); if (m && !m.hidden) { m.hidden = true; el.querySelector("#bahasa").setAttribute("aria-expanded", "false"); } };
  document.addEventListener("click", (e) => { if (!e.target.closest(".jm-bhs")) tutupBhs(); });
  /* keterangan menu: sekali, saat penunjuk atau fokus pertama kali masuk kepala; gagal = menu tetap terpakai tanpa keterangan */
  const isiKet = () => { for (const j of ["pointerover", "focusin", "click"]) el.removeEventListener(j, isiKet); import("/inti/menu_ket.js").then((m) => m.isiKeterangan(el.querySelector("#menu"))).catch(() => {}); };
  for (const j of ["pointerover", "focusin", "click"]) el.addEventListener(j, isiKet);
  /* Escape: fokus kembali ke tombol grup, tidak hilang bersama panel */
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") { document.activeElement?.closest?.(".jm-sub")?.previousElementSibling?.focus(); tutupGrup(); tutupBhs(); } });
  /* tanpa mengubah hash (beberapa halaman membaca location.hash): pindahkan fokus dan gulir sendiri */
  el.querySelector(".jm-lewati")?.addEventListener("click", (e) => { const s = document.querySelector(".jm-isi-utama"); if (!s) return; e.preventDefault(); s.focus({ preventScroll: true }); s.scrollIntoView(); });
  el.addEventListener("click", (e) => {
    const tbl = e.target.closest("button");
    if (!tbl) return;
    if (tbl.classList.contains("jm-grup-tbl")) { const sub = document.getElementById(tbl.getAttribute("aria-controls")), buka = tbl.getAttribute("aria-expanded") !== "true"; tutupGrup(); tbl.setAttribute("aria-expanded", String(buka)); sub.hidden = !buka; return; }   // satu menu terbuka sekaligus (pemilik 8 Nov 2026)
    if (tbl.id === "burger") {
      const buka = tbl.getAttribute("aria-expanded") !== "true";
      tbl.setAttribute("aria-expanded", String(buka));
      el.querySelector("#menu").classList.toggle("buka", buka);
    } else if (tbl.id === "bahasa") {
      const m = el.querySelector("#bahasaMenu"), buka = m.hidden;
      m.hidden = !buka; tbl.setAttribute("aria-expanded", String(buka));
    } else if (tbl.dataset.b) {
      // chrome urgent: bendera berganti seketika; kamus dan render menyusul sesudah satu bingkai tercat
      const baru = tbl.dataset.b;
      el.querySelector("#bahasa").innerHTML = benderaImg(baru);
      for (const x of el.querySelectorAll("#bahasaMenu button")) x.setAttribute("aria-pressed", String(x === tbl));
      el.querySelector("#bahasaMenu").hidden = true; el.querySelector("#bahasa").setAttribute("aria-expanded", "false");
      nanti(() => pindahBahasa(baru, { masuk: saya.masuk }));
    } else if (tbl.id === "tema") {
      const baru = temaEfektif() === "dark" ? "light" : "dark";
      document.documentElement.dataset.theme = baru;
      try { localStorage.setItem("jm-tema", baru); } catch (err) {}
    } else if (tbl.id === "keluar") {
      tbl.setAttribute("aria-busy", "true");
      /* langsung ke /masuk dan GANTI riwayat: tombol Back tidak bisa membuka lagi halaman privat dari cache (pemilik 9 Nov 2026) */
      /* G45-1605: KTA offline, cache, dan service worker dihapus dari perangkat sebelum sesi ditutup */
      bersihkanPerangkat().catch(() => {}).then(() => api("/api/keluar", { metode: "POST" })).catch(() => {}).finally(() => location.replace("/masuk?keluar=1"));
    }
  });
}


/* ---------- kaki situs (model metiires.or.id, diperbaiki): merek + angka bersumber + sosial, empat kolom, bilah bawah ---------- */
const MI = "https://metiires.or.id";
const SVG = (d, u = 18) => `<svg viewBox="0 0 24 24" width="${u}" height="${u}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${d}</svg>`;
const IK = { kunci: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>', pin: '<path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>', surel: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>', web: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>',
  linkedin: '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M8 10v7M8 7v.01M12 17v-4a2 2 0 0 1 4 0v4M12 10v7"/>', instagram: '<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><path d="M17.5 6.5v.01"/>', atas: '<path d="M12 19V5M5 12l7-7 7 7"/>' };
/* kaki dari peta situs (E-04: platform ini rumah resminya); ikon dan label sama dengan menu */
const KOLOM = [
  ["ps.g.meti", ["/tentang", "/roadmap", "/produk-meti", "/meti-wilayah", "/sponsor"]],
  ["ps.g.kabar", ["/berita", "/siaran-pers", "/kalender", "/galeri"]],
  ["ps.g.data", ["/insight", "/ruang-analisis", "/data", "/metode"]],
  ["ps.g.pelaku", ["/direktori", "/proyek", "/regulasi", "/daftar"]],
];
const KOLOM_TAMU = [["ps.s.sesi", ["/daftar", "/masuk", "/langganan", "/sponsor"]]]; // hanya yang bisa dibuka tanpa akun
const KONTAK = [
  ["jm.kaki.kantor", "PSW Tower, Lt. 2, Jl. Pangeran Antasari No. 75, Jakarta Selatan 12150", IK.pin, "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent("PSW Tower, Jl. Pangeran Antasari No. 75, Jakarta Selatan")],
  ["jm.kaki.surel", "meti.ires@gmail.com", IK.surel, "mailto:meti.ires@gmail.com"],
  ["jm.kaki.situs", "www.metiires.or.id", IK.web, "https://www.metiires.or.id"],
];
function kakiHtml(saya) {
  const penuh = saya.masuk || !!saya.galat, kol = (penuh ? KOLOM : KOLOM_TAMU).map(([jd, ls]) => `<nav class="jm-kaki-kol" aria-labelledby="${jd.replace(/\./g, "-")}"><h2 id="${jd.replace(/\./g, "-")}" data-i18n="${jd}">${t(jd)}</h2><ul>${ls.map((j) => { const k = "ps.h." + kodeHal(j); return `<li><a href="${j}">${ikon(rumah(j).ikon, 16)}<span data-i18n="${k}">${t(k)}</span></a></li>`; }).join("")}</ul></nav>`).join("");
  const kontak = KONTAK.map(([k, v, ik, u]) => `<li><span class="jm-kaki-ik">${SVG(ik, 16)}</span><span><small data-i18n="${k}">${t(k)}</small><a href="${u}"${u.startsWith("http") ? ' target="_blank" rel="noopener noreferrer"' : ""}>${v}</a></span></li>`).join("");
  return `<div class="jm-kaki-isi jm-wadah">
    <div class="jm-kaki-k1"><div class="jm-kaki-merek"><span class="jm-kaki-logo"><img src="/img/logo-meti-tanda-96.webp" width="40" height="38" alt=""></span><div><strong>METI</strong><span data-i18n="jm.kaki_org_pendek">${t("jm.kaki_org_pendek")}</span></div></div>
      <ul class="jm-kaki-stat" id="kakiStat"><li title="${t("jm.kaki.sumber_berdiri")}" data-i18n-attr="title:jm.kaki.sumber_berdiri"><i>${ikon("kalender", 18)}</i><b>1999</b><span data-i18n="jm.kaki.berdiri">${t("jm.kaki.berdiri")}</span></li></ul></div>
    ${kol}
  </div>
  <div class="jm-kaki-kontak jm-wadah">
    <nav class="jm-kaki-kol jm-kaki-hub" aria-labelledby="jm-kaki-hubungi"><h2 id="jm-kaki-hubungi" data-i18n="jm.kaki.hubungi">${t("jm.kaki.hubungi")}</h2><ul>${kontak}<li class="jm-kaki-lgli"><a class="jm-tbl jm-kaki-lg" href="/langganan">${SVG(IK.surel, 16)}<span data-i18n="jm.kaki.langganan">${t("jm.kaki.langganan")}</span></a><div class="jm-kaki-sos">${sosmedHtml()}</div></li></ul></nav>
  </div>
  <div class="jm-kaki-bawah jm-wadah"><p>&copy; ${Number(new Date().getFullYear())} METI</p>${penuh ? `<a href="/kredit-foto" data-i18n="jm.kaki.kredit_foto">${t("jm.kaki.kredit_foto")}</a>` : ""}<a href="${MI}/policy/membership" target="_blank" rel="noopener noreferrer" data-i18n="jm.kaki.kebijakan">${t("jm.kaki.kebijakan")}</a>
    <button type="button" class="jm-kaki-atas" id="kakiAtas" aria-label="${t("jm.kaki.atas")}" title="${t("jm.kaki.atas")}" data-i18n-attr="aria-label:jm.kaki.atas;title:jm.kaki.atas">${SVG(IK.atas, 16)}</button></div>`;
}
/* angka kaki: hanya yang bersumber; ringkas.json (lapis sesuai peran) bila sudah masuk; title = sumber dan tanggal bangun */
async function kakiIsi(kaki, saya) {
  kaki.querySelector("#kakiAtas")?.addEventListener("click", () => scrollTo({ top: 0, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }));
  if (!saya?.masuk) return;
  try {
    /* angka milik METI sendiri (pemilik 8 Nov 2026): anggota, METI Wilayah berdiri, pengurus. Bukan proyek/organisasi ekosistem. */
    const ul = kaki.querySelector("#kakiStat"), ambil = (u) => fetch(u).then((x) => (x.ok ? x.json() : null)).catch(() => null);
    // jumlah anggota hanya dari angka resmi yang ditayangkan admin (SURAT-ANGGOTA-UNIT.md P-10); belum ditayangkan = tidak tampil
    const [resmi, pg, kini] = await Promise.all([ambil("/api/anggota-angka"), ambil("/data/pengurus-meti.json"), ambil("/api/meti-wilayah")]);
    const tambah = (n, kunci, ik, judul) => { if (Number.isFinite(n) && n > 0) ul.insertAdjacentHTML("beforeend", `<li title="${esc(judul || "")}"><i>${ikon(ik, 18)}</i><b>${angka(n)}</b><span data-i18n="${kunci}">${t(kunci)}</span></li>`); };
    if (resmi?.angka) tambah(resmi.angka.terdaftar, "jm.kaki.anggota", "orang", resmi.angka.tanggal);
    tambah(kini?.hitung?.berdiri, "jm.kaki.wilayah", "lokasi", kini?.sumber);
    if (pg) tambah(new Set([...Object.values(pg.unit || {}).flat(), ...(pg.bidang || []).flatMap((b) => b.anggota || [])].filter((o) => o?.nama).map((o) => o.nama)).size, "jm.kaki.pengurus_n", "direktori");
  } catch (e) { /* tanpa potret: angka disembunyikan, bukan ditebak */ }
}

/* Titik "apa yang baru" (G45-1504): tautan ke /baru hanya tampil bila ada catatan terbit sesudah kunjungan terakhir; angka maksimal "99+".
   Nama aksesibelnya memuat jumlahnya, jadi tidak bergantung pada warna titik. */
function titikBaru(kepala) {
  const a = kepala?.querySelector("#baruTbl");
  if (!a) return;
  const tanda = (n) => {
    a.hidden = !(n > 0);
    const teks = n >= 99 ? "99+" : angka(n), label = t("br2.titik", { n: teks });
    a.querySelector("#baruN").textContent = teks; a.setAttribute("aria-label", label); a.title = label;
  };
  document.addEventListener("jm:baru", (e) => tanda(e.detail));
  if (location.pathname !== "/baru") jumlahBaru().then(tanda).catch(() => {});
}

/* panel dan angka lonceng dimuat sesudah halaman siap: muat pertama hanya menanggung tombolnya */
function lonceng(kepala, saya) {
  const muat = () => nanti(() => import("/inti/lonceng.js").then((m) => m.pasangLonceng(kepala, saya)).catch(() => {}));
  if (document.readyState === "complete") muat(); else addEventListener("load", muat, { once: true });
}

/* lencana pesan belum dibaca di ikon Admin (navbar); diperbarui oleh tab Pesan lewat peristiwa "pesan-belum" */
function lencanaAdmin(kepala, saya) {
  const a = kepala?.querySelector('a[href="/admin"]');
  if (!a || !boleh("admin", saya)) return;
  const tanda = (n) => { a.querySelector(".ps-lencana")?.remove(); if (n > 0) a.insertAdjacentHTML("beforeend", `<span class="ps-lencana ps-lencana-nav">${teksLencana(n)}</span>`); };
  document.addEventListener("pesan-belum", (e) => tanda(e.detail));
  api("/api/admin/pesan-belum").then((d) => tanda(d.belum || 0)).catch(() => {});
}

/* halaman yang dipulihkan dari cache riwayat (bfcache, mis. tombol Back sesudah keluar) bisa menampilkan keadaan masuk yang sudah basi:
   periksa ulang sesi, dan bila sudah keluar alihkan ke /masuk. */
if (typeof window !== "undefined" && !window.__jmPageshow) {
  window.__jmPageshow = true;
  addEventListener("pageshow", (e) => {
    if (!e.persisted || /^\/$|^\/(masuk|aktivasi|ganti-sandi|daftar|berhenti|langganan|sponsor|kta\/v\/)/.test(location.pathname)) return;
    fetch("/api/saya", { credentials: "same-origin", cache: "no-store" }).then((r) => r.json()).then((s) => {
      if (s && s.masuk === false) location.replace("/masuk?ke=" + encodeURIComponent(location.pathname + location.search + location.hash));
    }).catch(() => {});
  });
}
/* Tautan seksi (#id): isi di atasnya dan seksinya sendiri dimuat belakangan, jadi gulir diulang tiap halaman berubah, juga bila elemennya sudah ada.
   Berhenti begitu pengguna bertindak atau lewat batas. */
export function gulirKeHash({ doc = document, win = window, hash = win.location.hash, batas = 8000 } = {}) {
  let id = "";
  try { id = decodeURIComponent(hash.slice(1)); } catch { return null; }
  if (!id || !win.MutationObserver) return null;
  const AKSI = ["wheel", "touchstart", "keydown", "pointerdown", "mousedown"]; // mousedown: menyeret bilah gulir
  let jeda;
  const henti = () => { amati.disconnect(); win.clearTimeout(jeda); for (const a of AKSI) win.removeEventListener(a, henti); };
  const amati = new win.MutationObserver(() => doc.getElementById(id)?.scrollIntoView());
  amati.observe(doc.documentElement, { childList: true, subtree: true });
  for (const a of AKSI) win.addEventListener(a, henti, { passive: true });
  jeda = win.setTimeout(henti, batas);
  return henti;
}

/* Ponsel: halaman yang ternyata lebih dari sepuluh layar diringkas sendiri (ringkas_ponsel.js), selama pembaca masih di atas.
   Halaman yang memanggil ringkasPonsel dengan pilihannya sendiri tidak terpengaruh. */
function ringkasOtomatis() {
  const utama = document.querySelector("main");
  if (!utama || location.pathname === "/" || !matchMedia("(max-width:767px)").matches) return;
  const o = new ResizeObserver(() => {
    if (utama.scrollHeight < innerHeight * 10) return;
    o.disconnect();
    if (scrollY < innerHeight) import("/inti/ringkas_ponsel.js").then((m) => m.ringkasPonsel({ buka: 2, per: 8 })).catch(() => {});
  });
  o.observe(utama);
}

/* nama rincian (proyek, lembaga, provinsi) baru ada sesudah h1 tergambar */
function namaRemah() {
  const kini = document.getElementById("remahKini"), isi = document.querySelector("main") || document.body;
  if (!kini) return;
  const salin = () => { const n = [...isi.querySelectorAll("h1")].find((h) => h.offsetParent)?.textContent.trim(); if (n) kini.textContent = n; };
  let jeda = 0;
  salin();
  new MutationObserver(() => { cancelAnimationFrame(jeda); jeda = requestAnimationFrame(salin); }).observe(isi, { childList: true, subtree: true, attributes: true, attributeFilter: ["hidden"] });
}
/* Tidak ada halaman yang berhenti di kerangka abu: bila skrip halaman gagal, atau kerangka yang terlihat belum terisi
   sesudah 20 detik, kerangkanya diganti pesan dan tombol coba lagi. Isi yang datang terlambat tetap menimpa pesan ini. */
let dijaga = false;
function jagaKerangka() {
  if (dijaga) return;
  dijaga = true;
  const ganti = () => {
    for (const h of document.querySelectorAll("main .jm-hantu")) {
      const r = h.getBoundingClientRect();
      if (!r.height || r.top > innerHeight || r.bottom < 0) continue;   // kerangka malas di luar layar memang belum dimuat
      const w = document.createElement("div");
      w.innerHTML = galatHtml(navigator.onLine ? "layanan" : "jaringan");
      w.querySelector("[data-aksi=ulang]").addEventListener("click", () => location.reload());
      h.replaceWith(w);
    }
  };
  addEventListener("unhandledrejection", () => setTimeout(ganti, 600));
  addEventListener("error", (e) => { if (e.filename?.startsWith(location.origin)) setTimeout(ganti, 600); });
  setTimeout(ganti, 20000);
}
/* Subnav menyembunyi di balik kepala saat digulir turun dan muncul lagi saat digulir naik (pemilik 25 Des 2026). Geser kecil diabaikan supaya tidak berkedip. */
function subnavGulir() {
  let y0 = scrollY, rf = 0;
  addEventListener("scroll", () => {
    rf ||= requestAnimationFrame(() => {
      rf = 0;
      const y = Math.max(0, Math.min(scrollY, document.documentElement.scrollHeight - innerHeight)); // pantulan di ujung halaman tidak membalik arah
      if (y > 120 && Math.abs(y - y0) < 8) return;
      document.documentElement.classList.toggle("jm-gulir-turun", y > 120 && y > y0);
      y0 = y;
    });
  }, { passive: true });
}

export async function mulaiHalaman() {
  gulirKeHash();
  jagaKerangka();
  /* akun dan kamus diminta bersamaan; kamus kedua hanya bila bahasa akun berbeda dan belum ada pilihan di perangkat */
  const [saya] = await Promise.all([ambilSaya(), mulaiBahasa()]);
  if (pilihBahasa(saya.bahasa) !== bahasa()) await mulaiBahasa(saya.bahasa);
  if (saya.baca_saja) pitaBaca();
  /* mode Mandarin: nama dan judul dari berkas data ikut diterjemahkan; hanya sesudah masuk karena petanya di balik login */
  if (saya.masuk) {
    const zh = () => { if (bahasa() === "zh" || zhPernah) { zhPernah = true; import("/inti/nama_zh.js").then((m) => m.namaZh(bahasa() === "zh")).catch(() => {}); } };
    let zhPernah = false;
    zh(); document.addEventListener("jm:bahasa", zh);
  }
  const kepala = document.getElementById("kepala");
  /* halaman akun (masuk, aktivasi, ganti sandi) dan tamu: tanpa menu dan kaki, fokus ke formulir */
  const fokusAkun = /^\/(masuk|aktivasi|ganti-sandi|berhenti|kta\/v\/)/.test(location.pathname) || (saya?.masuk === false && !saya?.galat && !/^\/(langganan.*|sponsor|daftar(\/.*)?|index\.html)?$/.test(location.pathname));
  /* server memastikan tidak ada sesi (habis, dicabut, atau baru keluar): KTA offline dan cache akun sebelumnya tidak boleh tertinggal di perangkat ini */
  if (saya?.masuk === false && !saya?.galat) navigator.serviceWorker?.getRegistration().then((r) => r && bersihkanPerangkat()).catch(() => {});
  if (fokusAkun) {
    document.documentElement.classList.add("jm-fokus-akun");
    kepala?.remove(); document.getElementById("kaki")?.remove(); document.getElementById("pita")?.remove(); document.getElementById("subnav")?.remove();
    return saya;
  }
  if (kepala) { gambarKepala(kepala, saya); pasangPenangan(kepala, saya); saya.masuk ? pasangCari(kepala, saya) : kepala.querySelector("#kepalaCari")?.remove(); if (saya.masuk) { pasangAkunMenu(kepala, saya); titikBaru(kepala); lonceng(kepala, saya); } }
  pasangBukti();
  if (kepala && !document.getElementById("subnav")) {
    kepala.insertAdjacentHTML("afterend", subnavHtml(location.pathname, !saya.masuk) + (saya.masuk ? remahHtml(location.pathname + (new URLSearchParams(location.search).has("kab") ? "/kab" : "")) : ""));
    namaRemah();
    /* halaman aktif terlihat walau deretnya lebih lebar dari layar */
    const s = document.querySelector("#subnav .jm-tab"), a = s?.querySelector("[aria-current]");
    if (a) s.scrollLeft = a.offsetLeft - (s.clientWidth - a.offsetWidth) / 2;
    if (s) subnavGulir();
  }
  const pita = document.getElementById("pita");
  if (pita && PITA_DRAF) {
    pita.className = "jm-pita";
    pita.setAttribute("role", "note");
    pita.innerHTML = `${ikon("info", 18)}<span data-i18n="jm.pita">${t("jm.pita")}</span>`;
  }
  const kaki = document.getElementById("kaki");
  if (kaki) { kaki.innerHTML = kakiHtml(saya); kakiIsi(kaki, saya); }
  pasangRel();
  pasangGerak();
  if (saya.masuk) { import("/pesan.js").then((m) => m.pasangPesan()).catch(() => {}); lencanaAdmin(kepala, saya); mulaiPwa(); import("/inti/pengumuman.js").then((m) => m.pasangPengumuman()).catch(() => {}); } // /pesan.js terkunci bagi tamu: impor dinamis hanya sesudah masuk
  pasangPilih();
  if (saya.masuk) { catatHalaman(); pantauSesi(); }
  /* tur pengenalan di halaman pertama sesudah masuk (penanda dari masuk.js); server yang memutuskan perlu tampil atau tidak */
  try { if (saya.masuk && sessionStorage.getItem("jm-tur-cek")) { sessionStorage.removeItem("jm-tur-cek"); import("/inti/tur.js").then((m) => m.pasangTur()).catch(() => {}); } } catch { /* tanpa penyimpanan */ }
  const jalurIni = location.pathname.replace(/\/$/, "");
  if (saya.masuk && JALUR_ANALISIS.has(jalurIni)) import("/inti/analisis_halaman.js").then((m) => m.pasangAnalisisHalaman(jalurIni)).catch(() => {});
  if (PANDUAN.test(jalurIni)) import("/inti/panduan_taut.js").then((m) => m.pasangPanduanTaut()).catch(() => {});
  if (saya.masuk) import("/inti/angka_bicara.js").then((m) => m.pasangAngkaBicara()).catch(() => {}); // angka bicara dan risiko sektor, dimuat malas di kaki halaman
  ringkasOtomatis();
  if (document.querySelector(".jm-kh[data-kh-tautan]")) import("/inti/kh.js").then((m) => m.khTautanOtomatis()).catch(() => {});
  return saya;
}
