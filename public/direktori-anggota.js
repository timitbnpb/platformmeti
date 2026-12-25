/* /direktori-anggota: ikut serta sukarela, sertifikat kompetensi, dan pencarian anggota dengan alasan kecocokan. */
import { t, angka, tanggal } from "/i18n.js";
import { api, esc, ikon, nanti, hantuHtml, galatHtml, galatTeks, kosongHtml, pesanHtml } from "/inti/umum.js";
import { mulaiHalaman } from "/inti/kepala.js";
import { exHtml } from "/inti/komponen.js";
import { paginasiHtml, sorotHalaman } from "/inti/paginasi.js";
import { bacaBorang, kirimBorang, medanHtml } from "/inti/borang.js";
import { pasangCariPeran } from "/peran_anggota.js";

await mulaiHalaman();
const akar = document.getElementById("isi");
const TEK = ["surya", "bayu", "hidro", "panas-bumi", "bioenergi", "biomassa-sampah", "penyimpanan", "hidrogen", "nuklir"];
const AHLI = ["studi-kelayakan", "perancangan", "pengadaan", "konstruksi", "operasi-pemeliharaan", "pembiayaan", "perizinan", "lingkungan-sosial", "audit-energi", "riset", "pelatihan", "hukum"];
const PERAN = ["investor", "pengembang", "pemasok", "konsultan", "akademisi", "kontraktor", "teknisi"];
const GRUP = [["subsektor", TEK, "pj.tek."], ["keahlian", AHLI, "dang.ahli."], ["peran", PERAN, "dang.peran."], ["cari_peran", PERAN, "dang.peran."], ["cari_subsektor", TEK, "pj.tek."]];
const AWALAN = Object.fromEntries(GRUP.map(([k, , a]) => [k, a]));
let PROV = [], SAYA = null, hal = 1, saring = {};
const namaProv = (k) => PROV.find((p) => p[0] === k)?.[1] ?? k;
const sertMedan = () => [
  { nama: "nama", label: "dang.s.nama", jenis: "teks", wajib: true, min: 3 }, { nama: "penerbit", label: "dang.s.penerbit", jenis: "teks", wajib: true, min: 2 },
  { nama: "nomor", label: "dang.s.nomor", jenis: "teks", wajib: true, maks: 60 }, { nama: "berlaku_sampai", label: "dang.s.sampai", jenis: "tanggal" },
];
const saringMedan = () => [
  ...[["subsektor", TEK], ["keahlian", AHLI], ["peran", PERAN]].map(([k, d]) => ({ nama: k, label: "dang.f." + k, jenis: "pilih", nilai: saring[k], opsi: [["", t("dang.semua")], ...d.map((x) => [x, t(AWALAN[k] + x)])] })),
  { nama: "provinsi", label: "dang.f.provinsi", jenis: "pilih", nilai: saring.provinsi, opsi: [["", t("dang.semua")], ...PROV] },
];
const grupHtml = ([k, daftar, awalan], p) => `<fieldset class="bo-pilih jm-penuh"><legend>${esc(t("dang.f." + k))}</legend><div class="bo-aksi">${daftar.map((x) => `<label><input type="checkbox" name="${esc(k)}" value="${esc(x)}"${p[k]?.includes(x) ? " checked" : ""}><span>${esc(t(awalan + x))}</span></label>`).join("")}</div></fieldset>`;

function profilHtml() {
  const p = SAYA.profil || {};
  const medan = [{ nama: "provinsi", label: "dang.f.provinsi", jenis: "pilih", nilai: p.provinsi, opsi: [["", "-"], ...PROV] }, { nama: "cari", label: "dang.f.cari", jenis: "panjang", nilai: p.cari, maks: 300 }, { nama: "ikut", label: "dang.f.ikut", jenis: "cek", nilai: p.ikut }];
  return `<form class="bo-form" id="dangProfil">${GRUP.map((g) => grupHtml(g, p)).join("")}<div class="jm-form-grid">${medan.map((m) => medanHtml(m)).join("")}</div><div class="bo-status" aria-live="polite"></div><div class="jm-aksi"><button type="submit" class="jm-tbl jm-tbl-utama">${ikon("centang", 16)}<span>${esc(t("dang.simpan"))}</span></button></div></form>`;
}
const sertHtml = (s, milik) => `<li>${esc(s.nama)}, ${esc(s.penerbit)}, ${esc(s.nomor)}${s.berlaku_sampai ? `, ${esc(t("dang.s.sd", { tanggal: tanggal(s.berlaku_sampai) }))}` : ""} <span class="jm-pil ${s.status === "diperiksa" ? "jm-pil-ok" : "jm-pil-warn"}">${esc(t("dang.st." + s.status))}</span>${milik ? ` <button type="button" class="jm-tbl jm-tbl-kecil" data-hapus="${Number(s.id)}">${ikon("silang", 16)}<span>${esc(t("dang.hapus"))}</span></button>` : ""}</li>`;
const alasanHtml = (a) => `<li>${esc(t("dang.cocok." + a.k, { v: a.v.map((x) => (a.k === "wilayah" ? namaProv(x) : t((a.k === "subsektor" ? "pj.tek." : "dang.peran.") + x))).join(", ") }))}</li>`;
const tagHtml = (r) => ["peran", "subsektor", "keahlian"].flatMap((k) => r[k].map((x) => `<span class="jm-pil">${esc(t(AWALAN[k] + x))}</span>`)).join("");
const orangHtml = (r) => `<li class="bo-butir"><h3>${esc(r.nama)}</h3><p class="bo-meta">${r.instansi ? `<span>${esc(r.instansi)}</span>` : ""}${r.provinsi ? `<span>${esc(namaProv(r.provinsi))}</span>` : ""}${tagHtml(r)}</p>${r.cari ? `<p class="bo-isi">${esc(t("dang.dicari", { v: r.cari }))}</p>` : ""}
  ${r.alasan.length ? `<p><b>${esc(t("dang.skor", { n: angka(r.skor) }))}</b></p><ul class="bo-titik">${r.alasan.map((a) => alasanHtml(a)).join("")}</ul>` : ""}${r.sertifikat.length ? `<ul class="bo-titik">${r.sertifikat.map((s) => sertHtml(s, false)).join("")}</ul>` : ""}
  <div class="bo-aksi"><a class="jm-tbl" href="/kotak-masuk?ke=akun:${Number(r.akun_id)}">${ikon("surel", 16)}<span>${esc(t("dang.hubungi"))}</span></a></div></li>`;

async function muatDaftar() {
  const el = document.getElementById("dang-daftar");
  try {
    const q = new URLSearchParams(Object.entries(saring).filter(([, v]) => v));
    q.set("hal", hal);
    const r = await api("/api/direktori-anggota?" + q);
    nanti(() => { el.innerHTML = r.total ? `<ul class="bo-daftar">${r.baris.map((x) => orangHtml(x)).join("")}</ul>${paginasiHtml({ hal, total: r.total, per: r.per })}` : kosongHtml("dang.kosong"); });
  } catch (e) { el.innerHTML = e.kode === "dilarang" ? pesanHtml("info", t("dang.perlu_kta")) : galatHtml(e.kode || "umum"); }
}
async function gambar() {
  try { SAYA = await api("/api/direktori-anggota/saya"); } catch (e) { akar.innerHTML = e.kode === "fitur_belum_aktif" ? kosongHtml("sv.nonaktif") : galatHtml(e.kode || "umum"); return; }
  const cari = SAYA.kta ? `<form class="jm-form-grid" id="dangSaring">${saringMedan().map((m) => medanHtml({ ...m, wajib: true })).join("")}</form><div id="dang-daftar">${hantuHtml(3)}</div>`
    : `${pesanHtml("info", t("dang.siapkan"))}<div class="jm-aksi"><a class="jm-tbl jm-tbl-utama" href="/kta">${ikon("kartu", 16)}<span>${esc(t("dang.ke_kta"))}</span></a><a class="jm-tbl" href="/daftar">${ikon("centang", 16)}<span>${esc(t("dang.ke_daftar"))}</span></a></div>`;
  akar.innerHTML = exHtml({ id: "cari", ikon: "direktori", judulHtml: esc(t("dang.cari_j")), isiHtml: cari })
    + exHtml({ id: "profil", ikon: "orang", judulHtml: esc(t("dang.profil_j")), isiHtml: profilHtml() })
    + exHtml({ id: "sert", ikon: "perisai", judulHtml: esc(t("dang.sert_j")), isiHtml: `<ul class="bo-titik">${SAYA.sertifikat.map((s) => sertHtml(s, true)).join("")}</ul><form class="bo-form" id="dangSert"><div class="jm-form-grid">${sertMedan().map((m) => medanHtml(m)).join("")}</div><div class="bo-status" aria-live="polite"></div><div class="jm-aksi"><button type="submit" class="jm-tbl">${ikon("tambah", 16)}<span>${esc(t("dang.s.tambah"))}</span></button></div></form>` });
  if (SAYA.kta) muatDaftar();
}
akar.addEventListener("change", (e) => {
  const f = e.target.closest("#dangSaring");
  if (f) { saring = Object.fromEntries(new FormData(f)); hal = 1; nanti(muatDaftar); }
});
akar.addEventListener("submit", async (e) => {
  e.preventDefault();
  const f = e.target;
  if (f.id === "dangSert") { if (await kirimBorang(f, () => api("/api/direktori-anggota/sertifikat", { metode: "POST", badan: bacaBorang(f, sertMedan()) }))) gambar(); return; }
  if (f.id !== "dangProfil") return;
  const d = new FormData(f);
  const badan = { ikut: f.elements.ikut.checked, provinsi: d.get("provinsi") || null, cari: d.get("cari").trim() || null, ...Object.fromEntries(GRUP.map(([k]) => [k, d.getAll(k)])) };
  if (await kirimBorang(f, () => api("/api/direktori-anggota/saya", { metode: "PUT", badan }))) { f.querySelector(".bo-status").innerHTML = pesanHtml("ok", t("dang.tersimpan")); SAYA.profil = badan; if (SAYA.kta) muatDaftar(); }
});
akar.addEventListener("click", async (e) => {
  if (e.target.closest("[data-aksi=ulang]")) return void gambar();
  const h = e.target.closest("[data-hal]");
  if (h && !h.disabled) { hal = Number(h.dataset.hal); sorotHalaman(h, hal); nanti(muatDaftar); return; }
  const x = e.target.closest("[data-hapus]");
  if (!x) return;
  x.disabled = true;
  try { await api("/api/direktori-anggota/sertifikat/" + Number(x.dataset.hapus), { metode: "DELETE" }); gambar(); }
  catch (err) { x.disabled = false; x.querySelector("span").textContent = galatTeks(err.kode || "umum"); }
});
document.addEventListener("jm:bahasa", gambar);
pasangCariPeran(document.getElementById("dangPeran")); // saringan peran anggota (SURAT-ANGGOTA-UNIT.md §4)
PROV = ((await fetch("/data/wilayah.json").then((r) => (r.ok ? r.json() : null)).catch(() => null))?.baris || []).map((p) => [p.kode, p.nama]);
gambar();
