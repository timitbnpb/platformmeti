/* /tanya: percakapan tanya jawab atas data wiki. Riwayat HANYA di sessionStorage peramban (hilang saat tab ditutup, tidak pernah ke server). */
import { mulaiHalaman } from "/inti/kepala.js";
import { t, angka } from "/i18n.js";
import { esc, ikon, api } from "/inti/umum.js";
import { exHtml, cariHtml } from "/inti/komponen.js";
import { khUbin } from "/inti/kh.js";
import { saatBahasa } from "/analisis.js";
import { kartuJawab, tanyaMuat, tanyaRusak } from "/inti/tanya_kartu.js";

const $ = (id) => document.getElementById(id), KUNCI = "jm.tanya.riwayat", MAKS = 20;
// Contoh per jenis pertanyaan (saling lepas). Teksnya di kamus, sama di tiap bahasa karena data dan alatnya berbahasa Indonesia.
const CONTOH = [
  ["tny.k.nasional", ["tny.q.nasional1", "tny.q.nasional2", "tny.q.nasional3"]],
  ["tny.k.provinsi", ["tny.q.provinsi1", "tny.q.provinsi2", "tny.q.provinsi3"]],
  ["tny.k.proyek", ["tny.q.proyek1", "tny.q.proyek2", "tny.q.proyek3"]],
  ["tny.k.regulasi", ["tny.q.regulasi1", "tny.q.regulasi2", "tny.q.regulasi3"]],
  ["tny.k.lain", ["tny.q.lain1", "tny.q.lain2"]],
];
const tombolHtml = (q) => `<li><button type="button" data-q="${esc(q)}">${esc(q)}</button></li>`;
const baca = () => { try { const a = JSON.parse(sessionStorage.getItem(KUNCI) || "[]"); return Array.isArray(a) ? a.filter((x) => x && typeof x.pertanyaan === "string" && x.status).slice(0, MAKS) : []; } catch { return []; } };
const simpan = (a) => { try { sessionStorage.setItem(KUNCI, JSON.stringify(a.slice(0, MAKS))); } catch { /* penyimpanan dilarang: riwayat tak tersimpan */ } };
let riwayat = baca(), ctl = null;

const ubin = () => khUbin("tnyUbin", !riwayat.length ? [] : [{ ikon: "jejak", nilai: angka(riwayat.length), label: t("tny.kh.riwayat") }, { ikon: "centang", nilai: angka(riwayat.filter((r) => r.status === "jawab").length), label: t("tny.kh.dijawab") }, { ikon: "cari2", nilai: angka(riwayat.filter((r) => r.status === "kosong").length), label: t("tny.kh.kosong") }]);
const rangka = () => {
  $("tnyEx").innerHTML = exHtml({ id: "tnyIsi", ikon: "cari2", topik: t("tny.eyebrow"), judulHtml: esc(t("tny.mulai")), subHtml: esc(t("tny.petunjuk")),
    isiHtml: `<div class="tny-hasil tny-alur" id="tnyHasil" aria-live="polite"></div>
      <ul class="tny-contoh tny-saran" id="tnySaran" aria-label="${esc(t("tny.saran"))}"></ul>
      <form class="tny-form" id="tnyForm">${cariHtml({ id: "tnyQ", label: t("tny.placeholder"), placeholder: t("tny.placeholder") })}<button type="submit" class="jm-tbl jm-tbl-utama">${esc(t("tny.kirim"))}</button></form>
      <button type="button" class="jm-tbl tny-baru" id="tnyHapus" hidden>${esc(t("tny.hapus"))}</button>
      <h3 class="tny-judul-contoh">${esc(t("tny.contoh"))}</h3>
      <div class="tny-kelompok">${CONTOH.map(([k, qs]) => `<section><h4 class="tny-h">${esc(t(k))}</h4><ul class="tny-contoh">${qs.map((k) => tombolHtml(t(k))).join("")}</ul></section>`).join("")}</div>` });
};
function lengkapi() {
  $("tnySaran").innerHTML = (riwayat[0]?.saran || []).map((q) => tombolHtml(q)).join("");
  $("tnyHapus").hidden = !riwayat.length;
  ubin();
}
// Percakapan: terlama di atas, terbaru tepat di atas kotak tanya.
function gambar() { $("tnyHasil").replaceChildren(...[...riwayat].reverse().map(kartuJawab)); lengkapi(); }
async function tanya(q) {
  q = q.trim();
  if (q.length < 5) return;
  ctl?.abort(); ctl = new AbortController();
  const sebelum = riwayat[0]?.maksud || riwayat[0]?.pertanyaan, tunggu = document.createElement("div");
  tunggu.innerHTML = tanyaMuat();
  $("tnyHasil").querySelector(".tny-tunggu")?.remove(); tunggu.className = "tny-tunggu"; $("tnyHasil").append(tunggu);
  try {
    const d = await api("/api/tanya", { metode: "POST", badan: { pertanyaan: q, sebelum }, signal: ctl.signal });
    riwayat = [d, ...riwayat.filter((r) => r.pertanyaan !== d.pertanyaan)].slice(0, MAKS); simpan(riwayat);
    gambar(); $("tnyQ").value = "";
    $("tnyHasil").lastElementChild?.scrollIntoView({ block: "start" });
  } catch (e) { if (e.name !== "AbortError") tunggu.innerHTML = tanyaRusak(e); }
}
function pasang() {
  $("tnyForm").addEventListener("submit", (e) => { e.preventDefault(); tanya($("tnyQ").value); });
  $("tnyIsi").addEventListener("click", (e) => {
    const c = e.target.closest("[data-q]");
    if (c) tanya(c.dataset.q);
    else if (e.target.closest("#tnyHapus")) { ctl?.abort(); riwayat = []; simpan(riwayat); gambar(); }
  });
}
(async () => {
  await mulaiHalaman();
  rangka(); pasang(); gambar();
  const q = new URLSearchParams(location.search).get("q");
  if (q) { $("tnyQ").value = q; tanya(q); }
  saatBahasa(() => { rangka(); pasang(); gambar(); });
})();
