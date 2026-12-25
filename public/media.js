/* /media: halaman depan tulisan. Satu utama, deretan terbaru, lalu kelompok per rubrik; saring dan cari disimpan di alamat.
   INP: kontrol berubah seketika, daftar diambil dan digambar lewat nanti(). */
import { mulaiHalaman } from "/inti/kepala.js";
import { t } from "/i18n.js";
import { api, esc, ikon, nanti, debounce, hantuHtml, galatHtml } from "/inti/umum.js";
import { cariHtml, pilihHtml } from "/inti/komponen.js";
import { paginasiHtml, sorotHalaman } from "/inti/paginasi.js";
import { PROV } from "/inti/prov_singkat.js";
import { RUBRIK, susunDepan } from "/tulisan_isi.js";
import { TOPIK, kartuHtml } from "/media_umum.js";

await mulaiHalaman();
const $ = (i) => document.getElementById(i);
const KUNCI = ["q", "rubrik", "topik", "prov", "penulis"];
const dariUrl = new URLSearchParams(location.search);
const S = Object.fromEntries(KUNCI.map((k) => [k, dariUrl.get(k) || ""]));
S.halaman = Number(dariUrl.get("halaman")) || 1;
let urutan = 0;

function saring() {
  const pilih = (k, ik, semua, daftar) => pilihHtml({ id: "f-" + k, ikon: ik, label: t(semua), nilai: S[k], opsi: [["", t(semua)], ...daftar] });
  $("saring").innerHTML = cariHtml({ id: "f-q", label: t("med.cari") }) +
    pilih("rubrik", "daftar", "med.semua_rubrik", RUBRIK.map((r) => [r, t("med.r." + r)])) +
    pilih("topik", "topik", "med.semua_topik", TOPIK.map((k) => [k, t("med.tek." + k)])) +
    pilih("prov", "lokasi", "med.semua_prov", Object.entries(PROV).map(([k, [n]]) => [k, n]));
  $("f-q").value = S.q;
}
const alamat = () => {
  const q = new URLSearchParams(KUNCI.filter((k) => S[k]).map((k) => [k, S[k]]));
  if (S.halaman > 1) q.set("halaman", S.halaman);
  return q.size ? "?" + q : "";
};
const bagianHtml = (judul, baris) => `<section class="med-bagian"><h2>${esc(judul)}</h2><div class="med-kisi">${baris.map((b) => kartuHtml(b)).join("")}</div></section>`;
const tersaring = () => KUNCI.some((k) => S[k] && (k !== "q" || S.q.length > 1));

function gambar(d) {
  const el = $("isi");
  if (!d.jumlah) {
    el.innerHTML = tersaring()
      ? `<div class="jm-kosong">${ikon("cari2", 32)}<p>${esc(t("med.kosong_saring"))}</p><button type="button" class="jm-tbl" data-aksi="hapus">${esc(t("med.hapus_saring"))}</button></div>`
      : `<div class="jm-kosong">${ikon("ubah", 32)}<p>${esc(t("med.kosong"))}</p><a class="jm-tbl jm-tbl-utama" href="/media/tulis">${esc(t("med.tulis_pertama"))}</a></div>`;
    return;
  }
  const depan = !tersaring() && d.halaman === 1;
  const penulisHtml = S.penulis && d.baris[0] ? `<p class="med-aksi"><span>${esc(t("med.oleh", { nama: d.baris[0].penulis }))}</span><button type="button" class="jm-tbl jm-tbl-kecil" data-aksi="hapus">${ikon("silang", 16)}${esc(t("med.hapus_saring"))}</button></p>` : "";
  const badanHtml = () => {
    if (!depan) return `<div class="med-kisi">${d.baris.map((b) => kartuHtml(b)).join("")}</div>`;
    const { utama, terbaru, lain } = susunDepan(d.baris, d.kelompok);
    return kartuHtml(utama, true) + (terbaru.length ? bagianHtml(t("med.terbaru"), terbaru) : "") +
      RUBRIK.map((r) => { const b = d.kelompok.filter((x) => x.rubrik === r); return b.length ? bagianHtml(t("med.r." + r), b) : ""; }).join("") +
      (lain.length ? bagianHtml(t("med.lain"), lain) : "");
  };
  el.innerHTML = penulisHtml + badanHtml() + paginasiHtml({ hal: d.halaman, total: d.jumlah, per: d.per, satuan: "med.satuan" });
}
async function muat() {
  const n = ++urutan, q = new URLSearchParams(alamat());
  if (q.get("q")?.length < 2) q.delete("q");
  try {
    const d = await api("/api/tulisan?" + q);
    if (n === urutan) nanti(() => gambar(d));
  } catch (e) { if (n === urutan) $("isi").innerHTML = galatHtml(e.kode || "umum"); }
}
function ubah() {
  history.replaceState(null, "", location.pathname + alamat());
  $("isi").innerHTML = hantuHtml(4);
  nanti(muat);
}

saring();
$("saring").addEventListener("change", (e) => { const k = e.target.id.slice(2); if (e.target.matches("select")) { S[k] = e.target.value; S.halaman = 1; ubah(); } });
$("saring").addEventListener("input", debounce((e) => { if (e.target.id === "f-q") { S.q = e.target.value.trim().slice(0, 80); S.halaman = 1; ubah(); } }, 350));
$("isi").addEventListener("click", (e) => {
  const h = e.target.closest("[data-hal]");
  if (h && !h.disabled) { sorotHalaman(h, Number(h.dataset.hal)); S.halaman = Number(h.dataset.hal); ubah(); scrollTo({ top: 0 }); return; }
  const a = e.target.closest("[data-aksi]")?.dataset.aksi;
  if (a === "hapus") { for (const k of KUNCI) S[k] = ""; S.halaman = 1; saring(); ubah(); }
  if (a === "ulang") ubah();
});
document.addEventListener("jm:bahasa", () => nanti(() => { saring(); muat(); }));
muat();
