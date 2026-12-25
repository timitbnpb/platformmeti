/* /ad-art: naskah AD dan ART per pasal (SURAT-ANGGOTA-UNIT.md §4). Daftar isi, cari pasal di peramban, tautan per pasal (#AD-29),
   catatan pasal yang bertentangan (pengurus dan admin), dan kewajiban organisasi (#kewajiban-<id>). Isi hanya dari D1 lewat /api/adart.
   INP: kotak cari dan tab berubah seketika; saringan pasal menyusul lewat debounce dan nanti(). */
import { mulaiHalaman } from "/inti/kepala.js";
import { t, angka } from "/i18n.js";
import { api, esc, ikon, nanti, debounce, hantuHtml, kosongHtml } from "/inti/umum.js";
import { tabHalaman } from "/inti/tab_halaman.js";
import { cariHtml, pilihHtml, exHtml } from "/inti/komponen.js";
import { pilHtml, paragrafHtml, keadaanHtml } from "/unit_umum.js";

const saya = await mulaiHalaman();
const $ = (id) => document.getElementById(id);
const DALAM = ["pengurus", "admin", "super"].includes(saya?.peran);
const idPasal = (p) => `${p.bagian}-${p.pasal}`;
const namaBagian = (b) => t("uaa.bagian." + b);
let D = null, versi = "";

const judulPasal = (p) => t("uaa.pasal_n", { n: p.pasal }) + (p.judul ? `: ${p.judul}` : "");
const pasalBagian = (bag) => D.pasal.filter((p) => p.bagian === bag);
const tocBabHtml = (ps, b) => `${b ? `<li class="un-aa-bab">${esc(b)}</li>` : ""}${ps.filter((p) => (p.bab || "") === b).map((p) => `<li><a href="#${esc(idPasal(p))}">${esc(judulPasal(p))}</a></li>`).join("")}`;
const tocHtml = (bag) => { const ps = pasalBagian(bag), bab = [...new Set(ps.map((p) => p.bab || ""))]; return ps.length ? `<li><b>${esc(namaBagian(bag))}</b><ul>${bab.map((b) => tocBabHtml(ps, b)).join("")}</ul></li>` : ""; };
const pasalHtml = (p, sebelum, berCatatan) => `${p.bab && p.bab !== sebelum?.bab ? `<h3 class="un-aa-bab">${esc(p.bab)}</h3>` : ""}${exHtml({ id: idPasal(p), kelas: "un-aa-pasal", tingkat: "h4", judulHtml: esc(judulPasal(p)),
  isiHtml: `${paragrafHtml(p.isi)}<p class="un-pils">${berCatatan.has(p.id) ? `<a class="jm-pil jm-pil-warn" href="#catatan">${esc(t("uaa.ada_catatan"))}</a>` : ""}<button type="button" class="jm-tbl jm-tbl-kecil" data-salin="${esc(idPasal(p))}">${ikon("tautan", 14)}<span>${esc(t("uaa.salin", { n: p.pasal }))}</span></button></p>` })}`;
const bagianHtml = (bag, berCatatan) => { const ps = pasalBagian(bag); return ps.length ? `<section class="un-aa-bagian" aria-label="${esc(namaBagian(bag))}"><h2>${esc(namaBagian(bag))}</h2>${ps.map((p, i) => pasalHtml(p, ps[i - 1], berCatatan)).join("")}</section>` : ""; };
function naskahHtml() {
  if (!D.pasal.length) return `<div>${kosongHtml(D.versi.length ? "uaa.kosong_pasal" : "uaa.kosong")}${D.boleh.kelola ? kelolaHtml() : ""}</div>`;
  const aktif = D.versi.find((v) => v.id === D.aktif), berCatatan = new Set(D.catatan.filter((c) => c.status === "terbuka").flatMap((c) => c.pasal));
  return `${exHtml({ id: "uaaIsi", kelas: "un-aa-isi", ikon: "daftar", topik: aktif ? t("uaa.v." + aktif.status) : "", judulHtml: esc(t("uaa.isi")), subHtml: aktif ? esc([aktif.judul, aktif.tahun, aktif.keterangan].filter(Boolean).join(", ")) : "",
      isiHtml: `<nav aria-label="${esc(t("uaa.isi"))}"><ul class="un-aa-toc">${["AD", "ART"].map((bag) => tocHtml(bag)).join("")}</ul></nav>${D.boleh.kelola ? kelolaHtml() : ""}` })}
    <div class="un-aa-badan"><div class="un-aa-alat"><div class="jm-saring">${cariHtml({ id: "uaaCari", label: t("uaa.cari"), placeholder: t("uaa.cari") })}${D.versi.length > 1 ? pilihHtml({ id: "uaaVersi", ikon: "tahun", label: t("uaa.versi"), opsi: D.versi.map((v) => [v.id, `${v.judul} (${t("uaa.v." + v.status)})`]), nilai: D.aktif }) : ""}</div>
      <p class="jm-bantu" id="uaaHitung" aria-live="polite">${esc(t("uaa.jumlah", { n: angka(D.pasal.length) }))}</p></div>
      <div id="uaaTakCocok" hidden>${kosongHtml("uaa.tak_cocok")}</div>${["AD", "ART"].map((bag) => bagianHtml(bag, berCatatan)).join("")}</div>`;
}
const kelolaHtml = () => `<p><a class="jm-tbl jm-tbl-kecil" href="/admin?tab=unit">${ikon("ubah", 14)}<span>${esc(t("uaa.kelola"))}</span></a></p>`;
const rujukHtml = (c) => { const ps = c.pasal.map((id) => D.pasal.find((p) => p.id === id)).filter(Boolean); return ps.length ? `<p class="un-pils">${ps.map((p) => `<a class="jm-pil" href="#${esc(idPasal(p))}">${esc(p.bagian)} ${esc(t("uaa.pasal_n", { n: p.pasal }))}</a>`).join("")}</p>` : ""; };
function catatanHtml() {
  if (!D.catatan.length) return kosongHtml("uaa.c.kosong");
  return `<div class="un-kisi">${D.catatan.map((c) => exHtml({ ikon: "peringatan", topik: t("uaa.tab.catatan"), judulHtml: esc(c.judul), aksiHtml: pilHtml("uaa.c.s.", c.status), tingkat: "h2",
    isiHtml: `${paragrafHtml(c.uraian)}${rujukHtml(c)}${c.putusan ? `<div class="un-putusan"><b>${esc(t("uaa.c.putusan"))}</b>${paragrafHtml(c.putusan)}</div>` : ""}` })).join("")}</div>`;
}
function saringPasal(q) {
  const kata = q.trim().toLowerCase();
  let n = 0;
  for (const el of document.querySelectorAll(".un-aa-pasal")) { const cocok = !kata || el.textContent.toLowerCase().includes(kata); el.hidden = !cocok; if (cocok) n++; }
  for (const b of document.querySelectorAll(".un-aa-bagian")) b.hidden = !b.querySelector(".un-aa-pasal:not([hidden])");
  $("uaaTakCocok").hidden = n > 0;
  $("uaaHitung").textContent = kata ? t("uaa.cocok", { n: angka(n), kata: q.trim() }) : t("uaa.jumlah", { n: angka(D.pasal.length) });
}
const tuju = () => { const el = location.hash.length > 1 && document.getElementById(decodeURIComponent(location.hash.slice(1))); if (el) { el.hidden = false; el.scrollIntoView({ block: "start" }); el.classList.add("un-sorot"); } };
async function muat() {
  $("panelNaskah").innerHTML = hantuHtml(6);
  try { D = await api("/api/adart" + (versi ? "?versi=" + encodeURIComponent(versi) : "")); } catch (e) { $("panelNaskah").innerHTML = keadaanHtml(e.kode || "umum"); $("panelCatatan").innerHTML = ""; return; }
  nanti(() => { $("panelNaskah").innerHTML = naskahHtml(); $("panelCatatan").innerHTML = catatanHtml(); tuju(); });
}
let kewajiban;
const janji = muat();
tabHalaman("tabHal", {
  label: "uaa.tab", judul: "uaa.title",
  tab: [
    { k: "naskah", ikon: "buku", teks: "uaa.tab.naskah", panel: "panelNaskah", muat: () => janji, cocok: (h) => h === "" || h === "#naskah" || /^#(AD|ART)-/.test(h) },
    ...(DALAM ? [{ k: "catatan", ikon: "peringatan", teks: "uaa.tab.catatan", panel: "panelCatatan", muat: () => janji },
      { k: "kewajiban", ikon: "kalender", teks: "uaa.tab.kewajiban", panel: "panelKewajiban", muat: () => (kewajiban ??= import("/adart_kelola.js").then((m) => m.panelKewajiban($("panelKewajiban")))), cocok: (h) => h.startsWith("#kewajiban") }] : []),
  ],
});
$("panelNaskah").addEventListener("input", debounce((e) => { if (e.target.id === "uaaCari") nanti(() => saringPasal(e.target.value)); }, 150));
$("panelNaskah").addEventListener("change", (e) => { if (e.target.id === "uaaVersi") { versi = e.target.value; muat(); } });
$("main").addEventListener("click", (e) => {
  const b = e.target.closest("[data-salin]");
  if (b) navigator.clipboard?.writeText(`${location.origin}/ad-art#${b.dataset.salin}`).then(() => { b.lastElementChild.textContent = t("uaa.disalin"); }, () => {});
  else if (e.target.closest('#panelNaskah [data-aksi="ulang"]')) muat();
});
addEventListener("hashchange", () => nanti(tuju));
document.addEventListener("jm:bahasa", () => D && nanti(() => { $("panelNaskah").innerHTML = naskahHtml(); $("panelCatatan").innerHTML = catatanHtml(); }));
