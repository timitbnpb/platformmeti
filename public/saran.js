/* /saran: kirim saran atau masukan, kiriman saya beserta tanggapan, dan saran yang ditayangkan pengelola (bisa didukung). */
import { t, angka, tanggal, tanggalDariUnix } from "/i18n.js";
import { api, esc, ikon, nanti, hantuHtml, galatHtml, galatTeks, kosongHtml, pesanHtml } from "/inti/umum.js";
import { mulaiHalaman } from "/inti/kepala.js";
import { exHtml } from "/inti/komponen.js";
import { paginasiHtml, sorotHalaman } from "/inti/paginasi.js";
import { bacaBorang, kirimBorang, medanHtml } from "/inti/borang.js";

await mulaiHalaman();
const akar = document.getElementById("isi");
const PIL = { baru: "", ditinjau: "jm-pil-warn", dikerjakan: "jm-pil-warn", selesai: "jm-pil-ok", tidak: "jm-pil-bad" };
const opsi = (awalan, daftar) => daftar.map((k) => [k, t(awalan + k)]);
const medan = () => [
  { nama: "jenis", label: "sr.f.jenis", jenis: "pilih", wajib: true, opsi: opsi("sr.jns.", ["saran", "masukan", "keluhan", "pujian"]) },
  { nama: "topik", label: "sr.f.topik", jenis: "pilih", wajib: true, opsi: opsi("sr.tpk.", ["fitur", "data", "tampilan", "organisasi", "layanan", "lain"]) },
  { nama: "judul", label: "sr.f.judul", jenis: "teks", wajib: true, min: 5, maks: 140, penuh: true },
  { nama: "isi", label: "sr.f.isi", jenis: "panjang", wajib: true, min: 10, maks: 2000, bantu: "sr.f.isi_b" },
  { nama: "tampil_nama", label: "sr.f.nama", jenis: "cek" },
];
const S = { milik: { hal: 1 }, umum: { hal: 1 } };
const dukungHtml = (r) => `<button type="button" class="jm-tbl jm-tbl-kecil" data-dukung="${Number(r.id)}" aria-pressed="${r.saya_dukung ? "true" : "false"}">${ikon("suka", 16)}<span>${esc(t("sr.dukung", { n: angka(r.dukung) }))}</span></button>`;
const butirHtml = (r, milik) => `<li class="bo-butir"><h3>${esc(r.judul)}</h3><p class="bo-meta"><span class="jm-pil ${esc(PIL[r.status])}">${esc(t("sr.st." + r.status))}</span><span>${esc(t("sr.jns." + r.jenis))}</span><span>${esc(t("sr.tpk." + r.topik))}</span><span>${esc(tanggal(tanggalDariUnix(r.dibuat)))}</span>${!milik && r.nama ? `<span>${esc(r.nama)}</span>` : ""}</p>
  <p class="bo-isi">${esc(r.isi)}</p>${r.tanggapan ? `<p class="bo-tanggapan"><b>${esc(t("sr.tanggapan"))}</b><br>${esc(r.tanggapan)}</p>` : ""}${milik ? "" : `<div class="bo-aksi">${dukungHtml(r)}</div>`}</li>`;
async function muat(k) {
  const el = document.getElementById("sr-" + k), milik = k === "milik";
  try {
    const r = await api(`/api/saran?hal=${Number(S[k].hal)}${milik ? "&milik=1" : ""}`);
    nanti(() => { el.innerHTML = r.total ? `<ul class="bo-daftar">${r.baris.map((x) => butirHtml(x, milik)).join("")}</ul>${paginasiHtml({ hal: S[k].hal, total: r.total, per: r.per })}` : kosongHtml(milik ? "sr.kosong_milik" : "sr.kosong_umum"); });
  } catch (e) { el.innerHTML = e.kode === "fitur_belum_aktif" ? kosongHtml("sv.nonaktif") : galatHtml(e.kode || "umum"); }
}
function gambar() {
  akar.innerHTML = exHtml({ id: "kirim", ikon: "kutip", judulHtml: esc(t("sr.kirim_j")), isiHtml: `<form class="bo-form" id="srForm"><div class="jm-form-grid">${medan().map((m) => medanHtml(m)).join("")}</div><div class="bo-status" aria-live="polite"></div><div class="jm-aksi"><button type="submit" class="jm-tbl jm-tbl-utama">${ikon("panah-kanan", 16)}<span>${esc(t("sr.kirim"))}</span></button></div></form>` })
    + exHtml({ id: "umum", ikon: "suka", judulHtml: esc(t("sr.umum")), isiHtml: `<div id="sr-umum">${hantuHtml(3)}</div>` })
    + exHtml({ id: "milik", ikon: "linimasa", judulHtml: esc(t("sr.milik")), isiHtml: `<div id="sr-milik">${hantuHtml(3)}</div>` });
  muat("umum"); muat("milik");
}
akar.addEventListener("submit", async (e) => {
  e.preventDefault();
  const f = e.target;
  if (await kirimBorang(f, () => api("/api/saran", { metode: "POST", badan: bacaBorang(f, medan()) }))) { f.reset(); f.querySelector(".bo-status").innerHTML = pesanHtml("ok", t("sr.terkirim")); S.milik.hal = 1; muat("milik"); }
});
akar.addEventListener("click", async (e) => {
  if (e.target.closest("[data-aksi=ulang]")) return void gambar();
  const h = e.target.closest("[data-hal]");
  if (h && !h.disabled) { const k = h.closest("#sr-milik") ? "milik" : "umum"; S[k].hal = Number(h.dataset.hal); sorotHalaman(h, S[k].hal); nanti(() => muat(k)); return; }
  const d = e.target.closest("[data-dukung]");
  if (!d || d.disabled) return;
  const mau = d.getAttribute("aria-pressed") !== "true";
  d.disabled = true; d.setAttribute("aria-pressed", String(mau));
  try { const r = await api(`/api/saran/${Number(d.dataset.dukung)}/dukung`, { metode: "POST", badan: { dukung: mau } }); d.querySelector("span").textContent = t("sr.dukung", { n: angka(r.dukung) }); }
  catch (x) { d.setAttribute("aria-pressed", String(!mau)); d.querySelector("span").textContent = x.kode === "tidak_ditemukan" ? t("sr.milik_sendiri") : galatTeks(x.kode); }
  finally { d.disabled = false; }
});
document.addEventListener("jm:bahasa", gambar);
gambar();
