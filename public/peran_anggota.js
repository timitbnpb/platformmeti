/* Peran dan keahlian anggota (SURAT-ANGGOTA-UNIT.md §4): isian di profil saya dan saringan peran di direktori anggota.
   Hanya peran yang dicentang "tampil" yang terlihat anggota lain; surel dan nomor telepon tidak pernah ikut.
   INP: saringan dan nomor halaman berubah seketika; daftar menyusul lewat nanti(). */
import { t, angka } from "/i18n.js";
import { api, esc, ikon, nanti, hantuHtml, galatTeks, pesanHtml } from "/inti/umum.js";
import { exHtml } from "/inti/komponen.js";
import { paginasiHtml, sorotHalaman } from "/inti/paginasi.js";
import { medanHtml } from "/inti/borang.js";
import { PROV } from "/inti/prov_singkat.js";
import { keadaanHtml } from "/keanggotaan_umum.js";

export const PERAN = ["penyedia-teknologi", "pengembang", "pembeli", "pemberi-dana", "kontraktor", "konsultan", "periset", "pelatih", "pemerintah", "komunitas"];
const TEK = ["surya", "bayu", "hidro", "panas-bumi", "bioenergi", "biomassa-sampah", "penyimpanan", "hidrogen", "nuklir"];
const PER = 10;
const provOpsi = () => Object.entries(PROV).map(([k, v]) => [k, v[0]]).sort((a, b) => a[1].localeCompare(b[1], "id"));
const namaProv = (k) => PROV[k]?.[0] ?? k;

/* ---------- isian di profil saya ---------- */
const cekHtml = (nama, nilai, teks, on) => `<label><input type="checkbox" name="${esc(nama)}" value="${esc(nilai)}"${on ? " checked" : ""}><span>${esc(teks)}</span></label>`;
const grupHtml = (legenda, isiHtml) => `<fieldset class="bo-pilih jm-penuh"><legend>${esc(legenda)}</legend><div class="bo-aksi">` + isiHtml + "</div></fieldset>";
const peranHtml = (p, r) => `<details class="jm-kartu kg-blok" data-peran="${esc(p)}"${r ? " open" : ""}><summary class="jm-ex-hd kg-bar"><span class="kg-sel"><b>${esc(t("apr.p." + p))}</b><small>${esc(t("apr.d." + p))}</small></span>${r ? `<span class="jm-pil ${r.tampil ? "jm-pil-ok" : "jm-pil-warn"}">${esc(t(r.tampil ? "apr.tampil_ya" : "apr.tampil_tidak"))}</span>` : ""}</summary>
  <label class="jm-cek bo-cek"><input type="checkbox" name="aktif-${esc(p)}"${r ? " checked" : ""}><span>${esc(t("apr.f.aktif"))}</span></label>
  <div class="jm-form-grid">${medanHtml({ nama: "uraian-" + p, label: "apr.f.uraian", jenis: "panjang", maks: 500, nilai: r?.uraian, bantu: "apr.b.uraian" })}${medanHtml({ nama: "mencari-" + p, label: "apr.f.mencari", jenis: "panjang", maks: 300, nilai: r?.mencari, bantu: "apr.b.mencari" })}
  ${grupHtml(t("apr.f.teknologi"), TEK.map((k) => cekHtml("tek-" + p, k, t("pj.tek." + k), r?.teknologi.includes(k))).join(""))}${grupHtml(t("apr.f.wilayah"), provOpsi().map(([k, n]) => cekHtml("wil-" + p, k, n, r?.wilayah.includes(k))).join(""))}</div>
  <label class="jm-cek bo-cek"><input type="checkbox" name="tampil-${esc(p)}"${r?.tampil ? " checked" : ""}><span>${esc(t("apr.f.tampil"))}</span></label></details>`;
export function pasangPeranSaya(el) {
  if (!el) return;
  const borangHtml = (baris) => `<form class="jm-form" id="aprForm"><p class="jm-bantu">${esc(t("apr.saya_d"))}</p><div class="kg-papan">${PERAN.map((p) => peranHtml(p, baris.find((r) => r.peran === p))).join("")}</div><div class="bo-status" aria-live="polite"></div>
    <div class="jm-aksi"><button type="submit" class="jm-tbl jm-tbl-utama">${ikon("centang", 16)}<span>${esc(t("apr.simpan"))}</span></button><a class="jm-tbl" href="/direktori-anggota#peran">${ikon("direktori", 16)}<span>${esc(t("apr.ke_direktori"))}</span></a></div></form>`;
  const kartu = (isiHtml) => exHtml({ id: "peran", ikon: "sambung", topik: t("apr.ey"), judulHtml: esc(t("apr.saya_j")), isiHtml });
  async function muat() {
    el.innerHTML = kartu(hantuHtml(3));
    let baris;
    try { baris = (await api("/api/anggota-peran/saya")).baris; } catch (e) { el.innerHTML = e.kode === "fitur_belum_aktif" ? "" : kartu(keadaanHtml(e.kode)); return; }
    nanti(() => { el.innerHTML = kartu(borangHtml(baris)); });
  }
  el.addEventListener("submit", async (e) => {
    e.preventDefault();
    const f = e.target, d = new FormData(f), b = f.querySelector("[type=submit]"), st = f.querySelector(".bo-status");
    const baris = PERAN.filter((p) => d.has("aktif-" + p)).map((p) => ({ peran: p, uraian: String(d.get("uraian-" + p) || "").trim() || null, mencari: String(d.get("mencari-" + p) || "").trim() || null, teknologi: d.getAll("tek-" + p), wilayah: d.getAll("wil-" + p), tampil: d.has("tampil-" + p) }));
    b.disabled = true; b.setAttribute("aria-busy", "true");
    try { await api("/api/anggota-peran/saya", { metode: "PUT", badan: { baris } }); await muat(); nanti(() => { const s = el.querySelector(".bo-status"); if (s) s.innerHTML = pesanHtml("ok", t("apr.tersimpan", { n: angka(baris.length) })); }); }
    catch (x) { st.innerHTML = pesanHtml("galat", galatTeks(x.kode || "jaringan")); b.disabled = false; b.removeAttribute("aria-busy"); }
  });
  el.addEventListener("click", (e) => { if (e.target.closest('[data-aksi="ulang"]')) muat(); });
  document.addEventListener("jm:bahasa", muat);
  muat();
}

/* ---------- saringan peran di direktori anggota ---------- */
const orangHtml = (r) => `<li class="bo-butir"><h3>${esc(r.nama)}</h3><p class="bo-meta">${r.instansi ? `<span>${esc(r.instansi)}</span>` : ""}<span class="jm-pil jm-pil-ok">${esc(t("apr.p." + r.peran))}</span>${r.teknologi.map((k) => `<span class="jm-pil">${esc(t("pj.tek." + k))}</span>`).join("")}</p>
  ${r.wilayah.length ? `<p class="jm-bantu">${esc(t("apr.di", { wilayah: r.wilayah.map(namaProv).join(", ") }))}</p>` : ""}${r.uraian ? `<p class="bo-isi">${esc(r.uraian)}</p>` : ""}${r.mencari ? `<p class="bo-isi">${esc(t("apr.mencari", { v: r.mencari }))}</p>` : ""}
  <div class="bo-aksi"><a class="jm-tbl" href="/kotak-masuk?ke=akun:${Number(r.akun_id)}">${ikon("surel", 16)}<span>${esc(t("apr.hubungi"))}</span></a></div></li>`;
export function pasangCariPeran(el) {
  if (!el) return;
  const S = { saring: { peran: "", teknologi: "", prov: "" }, baris: [], hal: 1 };
  const semua = (opsi) => [["", t("apr.semua")], ...opsi];
  const medan = () => [["peran", PERAN.map((p) => [p, t("apr.p." + p)])], ["teknologi", TEK.map((k) => [k, t("pj.tek." + k)])], ["prov", provOpsi()]].map(([k, opsi]) => ({ nama: k, label: "apr.s." + k, jenis: "pilih", wajib: true, nilai: S.saring[k], opsi: semua(opsi) }));
  const saringHtml = () => `<form class="jm-form-grid" id="aprSaring">${medan().map((m) => medanHtml(m)).join("")}</form><div id="aprDaftar">${hantuHtml(3)}</div>`;
  const daftarHtml = () => (S.baris.length ? `<ul class="bo-daftar">${S.baris.slice((S.hal - 1) * PER, S.hal * PER).map((r) => orangHtml(r)).join("")}</ul>${paginasiHtml({ hal: S.hal, total: S.baris.length, per: PER })}` : `<div class="jm-kosong">${ikon("info", 32)}<p>${esc(t("apr.kosong"))}</p><a class="jm-tbl" href="/profil-saya#peran">${ikon("ubah", 16)}<span>${esc(t("apr.isi_peran"))}</span></a></div>`);
  const daftar = () => el.querySelector("#aprDaftar");
  async function muat() {
    try { const q = new URLSearchParams(Object.entries(S.saring).filter(([, v]) => v)); S.baris = (await api("/api/anggota-peran" + (q.size ? "?" + q : ""))).baris; }
    catch (e) { if (e.kode === "fitur_belum_aktif") { el.innerHTML = ""; return; } if (daftar()) daftar().innerHTML = keadaanHtml(e.kode); return; }
    nanti(() => { if (daftar()) daftar().innerHTML = daftarHtml(); });
  }
  function gambar() { el.innerHTML = exHtml({ id: "peran", ikon: "sambung", topik: t("apr.ey"), judulHtml: esc(t("apr.cari_j")), subHtml: esc(t("apr.cari_d")), isiHtml: saringHtml() }); muat(); }
  el.addEventListener("change", (e) => { const f = e.target.closest("#aprSaring"); if (f) { S.saring = Object.fromEntries(new FormData(f)); S.hal = 1; daftar().innerHTML = hantuHtml(3); nanti(muat); } });
  el.addEventListener("click", (e) => {
    const h = e.target.closest("[data-hal]");
    if (e.target.closest('[data-aksi="ulang"]')) { daftar().innerHTML = hantuHtml(3); muat(); }
    else if (h && !h.disabled) { S.hal = Number(h.dataset.hal); sorotHalaman(h, S.hal); nanti(() => { daftar().innerHTML = daftarHtml(); }); }
  });
  document.addEventListener("jm:bahasa", gambar);
  gambar();
}
