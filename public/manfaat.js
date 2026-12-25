/* /manfaat: manfaat menurut jenis keanggotaan dan mitra diskon (SURAT-ANGGOTA-UNIT.md §4). Isinya dikelola admin di tab Mitra diskon.
   Jumlah anggota di kepala hanya dari angka resmi (P-10); sebelum ditayangkan, angkanya tidak tampil.
   INP: pilihan jenis berubah seketika; daftar menyusul lewat nanti(). */
import { t, angka, tanggal } from "/i18n.js";
import { api, esc, ikon, nanti, hantuHtml } from "/inti/umum.js";
import { mulaiHalaman } from "/inti/kepala.js";
import { exHtml } from "/inti/komponen.js";
import { khSisi } from "/inti/kh.js";
import { JENIS_MANFAAT, keadaanHtml, mitraDaftarHtml, angkaResmi } from "/keanggotaan_umum.js";

const saya = await mulaiHalaman();
const isi = document.getElementById("isi");
const IKON_JENIS = { semua: "daftar", individu: "orang", utama: "mahkota", perusahaan: "gedung", organisasi: "sambung", koperasi: "koper" };
let baris = null, jenis = new URLSearchParams(location.search).get("jenis");
if (!JENIS_MANFAAT.includes(jenis)) jenis = "semua";

const cocok = () => baris.filter((r) => jenis === "semua" || r.jenis === "semua" || r.jenis === jenis);
const segmenHtml = () => `<div class="jm-tab jm-tab-rata" role="tablist" aria-label="${esc(t("mft.pilih_jenis"))}">${JENIS_MANFAAT.map((j) => `<button type="button" role="tab" data-jenis="${esc(j)}" aria-selected="${esc(j === jenis)}">${ikon(IKON_JENIS[j], 16)}<span>${esc(t("kgu.jenis." + j))}</span></button>`).join("")}</div>`;
const kosongHtml = (kunci) => `<div class="jm-kosong">${ikon("info", 32)}<p>${esc(t(kunci))}</p></div>`;
function daftarHtml() {
  const c = cocok(), mitra = c.filter((r) => r.nama), umum = c.filter((r) => !r.nama);
  return exHtml({ id: "manfaat", ikon: "bintang", topik: t("mft.ey"), judulHtml: esc(t("mft.umum_j", { n: angka(umum.length) })), isiHtml: umum.length ? mitraDaftarHtml(umum) : kosongHtml("mft.umum_kosong") })
    + exHtml({ id: "mitra", ikon: "tag", topik: t("mft.ey"), judulHtml: esc(t("mft.mitra_j", { n: angka(mitra.length) })), subHtml: esc(t("mft.mitra_d")),
      aksiHtml: `<a class="jm-tbl jm-tbl-kecil" href="/kta">${ikon("kartu", 16)}<span>${esc(t("mft.ke_kta"))}</span></a>`, isiHtml: mitra.length ? mitraDaftarHtml(mitra) : kosongHtml("mft.mitra_kosong") });
}
function gambar() {
  isi.innerHTML = `${segmenHtml()}<div class="kg-papan" id="mftDaftar">${daftarHtml()}</div>`;
}
async function kepala() {
  const a = await angkaResmi();
  khSisi("#kh", { ubin: [{ ikon: "bintang", nilai: angka(baris.filter((r) => !r.nama).length), label: t("mft.u.manfaat") }, { ikon: "tag", nilai: angka(new Set(baris.filter((r) => r.nama).map((r) => r.nama)).size), label: t("mft.u.mitra") },
    ...(a ? [{ ikon: "orang", nilai: angka(a.terdaftar), label: t("mft.u.anggota", { tanggal: tanggal(a.tanggal) }) }] : [])] });
}
async function muat() {
  isi.innerHTML = hantuHtml(4);
  try { baris = (await api("/api/manfaat")).baris; } catch (e) { isi.innerHTML = keadaanHtml(e.kode); khSisi("#kh", { fakta: [{ ikon: "kartu", label: t("ps.s.anggota"), nilai: t("ps.h.kta"), href: "/kta" }] }); return; }
  gambar(); kepala();
}
isi.addEventListener("click", (e) => {
  const b = e.target.closest("[data-jenis]");
  if (e.target.closest('[data-aksi="ulang"]')) return void muat();
  if (!b || b.dataset.jenis === jenis) return;
  jenis = b.dataset.jenis;
  for (const x of isi.querySelectorAll("[data-jenis]")) x.setAttribute("aria-selected", String(x === b)); // chrome urgent
  history.replaceState(null, "", jenis === "semua" ? location.pathname : "?jenis=" + jenis);
  nanti(() => { document.getElementById("mftDaftar").innerHTML = daftarHtml(); });
});
document.addEventListener("jm:bahasa", () => { if (baris) { gambar(); kepala(); } });
if (!saya.masuk) location.replace("/masuk?ke=" + encodeURIComponent("/manfaat")); else muat();
