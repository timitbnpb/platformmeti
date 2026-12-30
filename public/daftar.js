/* /daftar (terbuka untuk tamu): pendaftaran anggota dua langkah (kategori, lalu data). /daftar/lacak#<token>: status, iuran, rekening, unggah bukti.
   Tanpa NIK/KTP dan data keuangan. Token dikirim di BADAN permintaan. Teks lewat kamus i18n. */
import { t, angka, tanggal, tanggalDariUnix, bahasa, bahasaData } from "/i18n.js";
import { api, galatHtml, galatTeks, esc, pesanHtml, ikon, rupiah } from "/inti/umum.js";
import { mulaiHalaman } from "/inti/kepala.js";
import { pilihHtml } from "/inti/komponen.js";
import { khUbin } from "/inti/kh.js";
import { unggahHtml } from "/inti/unggah.js";
import { PROV } from "/inti/prov_singkat.js";
import { susunDraf, simpanDraf, bacaDraf, hapusDraf, kirimFoto, salahLangkah, catatLangkah } from "/inti/daftar_draf.js";
import { IKON_TEK } from "/inti/ikon_tek.js";
import { tautanAdmin } from "/inti/hubungi_admin.js";

await mulaiHalaman();
const $ = (id) => document.getElementById(id);
const isi = $("dft-isi");
// Tarif resmi bersumber (public/data/keanggotaan.json): 6 kategori, manfaat, dokumen.
const D = await fetch("/data/keanggotaan.json").then((r) => (r.ok ? r.json() : null)).catch(() => null) || { kategori: [], manfaat: [], dokumen: [], sumber: {} };
const KAT = D.kategori, kat = (k) => KAT.find((x) => x.kode === k);
const KEBIJAKAN = "https://metiires.or.id/policy";
const sebelumHtml = () => `<div class="dft-info">${ikon("info", 18)}<div><b ${tx("dft.sbl.j")}>${esc(t("dft.sbl.j"))}</b><ul>${[1, 2, 3].map((n) => `<li data-i18n="dft.sbl.${esc(n)}">${esc(t("dft.sbl." + n))}</li>`).join("")}</ul><a href="${esc(KEBIJAKAN)}/membership" target="_blank" rel="noopener noreferrer" ${tx("jm.kaki.kebijakan")}>${esc(t("jm.kaki.kebijakan"))}</a></div></div>`;
const L = (o) => (o && (o[bahasaData()] ?? o.id)) || "";
const IK_LANGKAH = ["topik", "ubah", "kartu", "unduh", "perisai"];
const ukuran = (b) => (b >= 1048576 ? angka(b / 1048576, { desimal: 1 }) + " MB" : angka(Math.round(b / 1024)) + " KB");
const centang = '<svg class="dft-cek" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
const TEK = ["surya", "bayu", "hidro", "panas-bumi", "bioenergi", "biomassa-sampah", "nuklir", "penyimpanan"];
const SEKTOR = Array.from({ length: 14 }, (_, i) => i + 1);
const RE_LACAK = /^[0-9a-f]{64}$/;
const tx = (k) => `data-i18n="${k}"`;
const medan = (id, kunci, { tipe = "text", maks = 120, auto = "off", perlu = false, mode = "" } = {}) =>
  `<div class="jm-medan jm-ambang"><input class="jm-isian" id="${id}" name="${id}" type="${tipe}" maxlength="${maks}" autocomplete="${auto}" placeholder=" "${mode ? ` inputmode="${mode}"` : ""}${perlu ? " required" : ""}><label for="${id}" ${tx(kunci)}>${esc(t(kunci))}</label></div>`;
const area = (id, kunci, maks) => `<div class="jm-medan jm-ambang"><textarea class="jm-isian dft-area" id="${id}" name="${id}" maxlength="${maks}" rows="3" placeholder=" "></textarea><label for="${id}" ${tx(kunci)}>${esc(t(kunci))}</label></div>`;
const pesan = (jenis, teks) => { const p = $("dft-pesan"); if (p) p.innerHTML = teks ? pesanHtml(jenis, teks) : ""; };

/* ======================================== formulir bertahap ======================================== */
const S = { langkah: 1, jenis: "individu", kepakaran: new Set() };
const KUNCI_FOTO = "jm-daftar-foto"; // penanda unggah foto gagal, dibaca halaman lacak
const toko = () => { try { return sessionStorage; } catch { return null; } };
const simpan = () => { if (S.siap && !S.terkirim) simpanDraf(toko(), susunDraf($("dft-form").querySelectorAll("input,textarea,select"), S.langkah, S.undangan)); };
const LANGKAH = ["dft.l1", "dft.l2"];

function bentuk() {
  const prov = Object.entries(PROV).map(([k, v]) => [k, v[0]]);
  isi.innerHTML = `<ol class="dft-langkah" aria-label="${esc(t("dft.langkah"))}">${LANGKAH.map((k, i) => `<li data-l="${i + 1}"><b>${i + 1}</b><span ${tx(k)}>${esc(t(k))}</span></li>`).join("")}</ol>
  <form class="dft-form" id="dft-form" novalidate>
    <div id="dft-pesan" aria-live="polite"></div>
    <fieldset class="dft-set" data-langkah="1"><legend ${tx("dft.l1.j")}>${esc(t("dft.l1.j"))}</legend>
      <div class="dft-jenis">${KAT.map((k) => `<label class="dft-ubin"><input type="radio" name="jenis" value="${k.kode}"${k.kode === S.jenis ? " checked" : ""}><span class="dft-no">${esc(String(k.no).padStart(2, "0"))}</span><span class="dft-ubin-teks"><b>${esc(L(k.nama))}</b><small>${esc(t("dft.orang", { n: k.perwakilan }))}, ${esc(rupiah(k.iuran_awal))}</small></span></label>`).join("")}</div>
    </fieldset>
    <fieldset class="dft-set" data-langkah="2" hidden><legend ${tx("dft.l2.j")}>${esc(t("dft.l2.j"))}</legend>
      ${medan("nama", "dft.nama", { auto: "name", perlu: true })}
      <div class="dft-dua">${medan("surel", "dft.surel", { tipe: "email", maks: 120, auto: "email", perlu: true, mode: "email" })}${medan("hp", "dft.hp", { tipe: "tel", maks: 20, auto: "tel", perlu: true, mode: "tel" })}</div>
      <div class="dft-org" id="dft-org" hidden>
        ${medan("badan_nama", "dft.badan.nama", { maks: 160, auto: "organization" })}
        <label class="jm-cek dft-setuju"><input type="checkbox" id="pj_saya" checked><span ${tx("dft.pj.saya")}>${esc(t("dft.pj.saya"))}</span></label>
        <div class="dft-dua" id="dft-pj" hidden>${medan("pj_nama", "dft.pj.nama")}${medan("pj_kontak", "dft.pj.kontak")}</div>
      </div>
      ${area("alasan", "dft.alasan", 1000)}
      <label class="jm-cek dft-setuju"><input type="checkbox" id="setuju" required>${ikon("perisai", 18)}<span ${tx("dft.setuju")}>${esc(t("dft.setuju"))}</span></label>
      <p class="dft-kecil"><a href="${esc(KEBIJAKAN)}" target="_blank" rel="noopener noreferrer" ${tx("dft.privasi")}>${esc(t("dft.privasi"))}</a></p>
      <details class="dft-lipat"><summary ${tx("dft.lengkapi")}>${esc(t("dft.lengkapi"))}</summary><div class="dft-set">
        <div class="dft-dua">${medan("gelar", "dft.gelar", { maks: 40 })}${medan("jabatan", "dft.jabatan", { auto: "organization-title" })}</div>
        <div id="dft-kampus">${medan("organisasi", "dft.organisasi", { maks: 160, auto: "organization" })}</div>
        <div class="dft-dua">${medan("kota", "dft.kota", { maks: 80, auto: "address-level2" })}${pilihHtml({ id: "prov", ikon: "wilayah", label: t("dft.prov"), opsi: [["", t("dft.prov.pilih"), "wilayah"], ...prov.map(([k, n]) => [k, n, "wilayah"])] })}</div>
        <p class="dft-wilayah" id="dft-mw" hidden>${ikon("wilayah", 16)}<span></span></p>
        ${medan("pendidikan", "dft.pendidikan", { maks: 120 })}
        <div class="dft-org" id="dft-org-lain" hidden>
          <div class="dft-dua">${pilihHtml({ id: "badan_sektor", ikon: "jenis", label: t("dft.badan.sektor"), opsi: [["", t("dft.badan.sektor"), "jenis"], ...SEKTOR.map((n) => [t("dft.sek." + n), t("dft.sek." + n), "jenis"])] })}${medan("badan_situs", "dft.badan.situs", { tipe: "url", maks: 200, mode: "url" })}</div>
          ${area("badan_alamat", "dft.badan.alamat", 300)}
        </div>
        <p class="dft-sub" ${tx("dft.kepakaran")}>${esc(t("dft.kepakaran"))}</p>
        <div class="dft-tek">${TEK.map((k) => `<label class="dft-chip"><input type="checkbox" name="kepakaran" value="${k}">${IKON_TEK[k]}<span>${esc(t("pj.tek." + k))}</span></label>`).join("")}</div>
        ${area("pengalaman", "dft.pengalaman", 1000)}
        ${medan("tautan", "dft.tautan", { tipe: "url", maks: 200, mode: "url" })}
        <p class="dft-sub" ${tx("dft.foto")}>${esc(t("dft.foto"))}</p>
        ${unggahHtml({ id: "foto", terima: "image/jpeg,image/png,image/webp", maks: 2 * 1024 * 1024, bantu: t("dft.foto.bantu"), ikon: "gambar" })}
      </div></details>
      ${sebelumHtml()}
      <p class="dft-info">${ikon("info", 18)}<span ${tx("dft.tanpa_nik")}>${esc(t("dft.tanpa_nik"))}</span></p>
      <input class="dft-madu" type="text" id="situs_web" name="situs_web" tabindex="-1" autocomplete="off" aria-hidden="true">
    </fieldset>
    <div class="dft-aksi"><button type="button" class="jm-tbl" id="dft-balik" hidden>${ikon("panah-kiri", 18)}<span ${tx("dft.balik")}>${esc(t("dft.balik"))}</span></button><button type="button" class="jm-tbl jm-tbl-utama" id="dft-lanjut"><span ${tx("dft.lanjut")}>${esc(t("dft.lanjut"))}</span>${ikon("panah-kanan", 18)}</button><button type="submit" class="jm-tbl jm-tbl-utama" id="dft-kirim" hidden>${ikon("centang", 18)}<span ${tx("dft.kirim")}>${esc(t("dft.kirim"))}</span></button></div>
  </form>`;
  const f = $("dft-form");
  f.addEventListener("change", (e) => {
    if (e.target.name === "jenis") { S.jenis = e.target.value; org(); }
    if (e.target.id === "prov") mw();
    if (e.target.id === "pj_saya") $("dft-pj").hidden = e.target.checked;
  });
  f.addEventListener("input", simpan); f.addEventListener("change", simpan);
  // begitu kolom yang ditandai diubah, tandanya hilang
  for (const jenis of ["input", "change"]) f.addEventListener(jenis, (e) => { if (e.target.getAttribute("aria-invalid")) { $(e.target.getAttribute("aria-describedby"))?.remove(); e.target.removeAttribute("aria-invalid"); e.target.removeAttribute("aria-describedby"); } });
  $("dft-lanjut").addEventListener("click", () => { if (valid(S.langkah)) ke(S.langkah + 1); });
  $("dft-balik").addEventListener("click", () => (history.state?.dft > 1 && history.state.dft === S.langkah ? history.back() : ke(S.langkah - 1)));
  f.addEventListener("submit", (e) => { e.preventDefault(); if (S.langkah < 2) ke(2); else if (valid(2)) kirim(); });
  org(); ke(1); S.siap = true;
}
addEventListener("popstate", (e) => { if ($("dft-form") && !S.terkirim) ke(e.state?.dft || 1, false); });
/* muat ulang atau tab ditutup ponsel: isian dan langkah kembali */
function pulihkan() {
  const d = bacaDraf(toko());
  if (!d) return;
  if (RE_LACAK.test(d.undangan || "")) S.undangan = d.undangan;
  if (kat(d.jenis)) { S.jenis = d.jenis; const r = isi.querySelector(`input[name="jenis"][value="${S.jenis}"]`); if (r) r.checked = true; }
  for (const [id, v] of Object.entries(d.nilai)) { const el = $(id); if (el && el.closest("#dft-form") && el.type !== "file") el.value = v; }
  for (const x of isi.querySelectorAll('input[name="kepakaran"]')) x.checked = d.kepakaran.includes(x.value);
  if (d.nilai.pj_nama) $("pj_saya").checked = false; // centang tidak ikut draf: penanggung jawab orang lain pernah diisi
  org(); mw(); isi.hidden = false; ke(Number(d.langkah) || 1);
}
function org() {
  const badan = !!kat(S.jenis)?.organisasi;
  $("dft-org").hidden = $("dft-org-lain").hidden = !badan;
  $("dft-kampus").hidden = badan; // badan: nama organisasi = nama badan, tidak ditanya dua kali
  $("dft-pj").hidden = $("pj_saya").checked;
  const lab = document.querySelector('label[for="organisasi"]');
  const kunci = S.jenis === "pelajar" ? "dft.kampus" : "dft.organisasi";
  lab.textContent = t(kunci); lab.setAttribute("data-i18n", kunci);
}
function mw() {
  const k = $("prov").value, p = $("dft-mw");
  p.hidden = !k;
  if (k) p.querySelector("span").textContent = t("dft.mw", { nama: PROV[k][0] });
}
function ke(n, catat = true) {
  S.langkah = Math.min(2, Math.max(1, n));
  for (const s of isi.querySelectorAll("fieldset[data-langkah]")) s.hidden = +s.dataset.langkah !== S.langkah;
  for (const li of isi.querySelectorAll(".dft-langkah li")) { li.classList.toggle("on", +li.dataset.l === S.langkah); li.classList.toggle("selesai", +li.dataset.l < S.langkah); if (+li.dataset.l === S.langkah) li.setAttribute("aria-current", "step"); else li.removeAttribute("aria-current"); }
  $("dft-balik").hidden = S.langkah === 1;
  $("dft-lanjut").hidden = S.langkah === 2;
  $("dft-kirim").hidden = S.langkah !== 2;
  pesan("galat", "");
  if (S.siap) { isi.querySelector(".dft-langkah").scrollIntoView({ block: "nearest" }); if (catat) catatLangkah(history, S.langkah); }
  simpan();
}
const nilai = (id) => ($(id)?.value || "").trim();
function tandaiSalah(daftar) {
  const f = $("dft-form");
  for (const p of f.querySelectorAll(".dft-salah")) p.remove();
  for (const el of f.querySelectorAll("[aria-invalid]")) { el.removeAttribute("aria-invalid"); el.removeAttribute("aria-describedby"); }
  for (const [id, k] of daftar) {
    const el = $(id), p = document.createElement("p");
    el.setAttribute("aria-invalid", "true"); el.setAttribute("aria-describedby", id + "-salah");
    p.className = "dft-salah"; p.id = id + "-salah"; p.setAttribute("data-i18n", k); p.textContent = t(k);
    const wadah = el.closest(".jm-medan");
    if (wadah) wadah.append(p); else el.closest("label").after(p);
  }
  if (daftar.length) $(daftar[0][0]).focus();
}
function valid(n) {
  const salah = salahLangkah(n, nilai, { organisasi: kat(S.jenis)?.organisasi, pjSaya: $("pj_saya").checked, setuju: $("setuju").checked });
  pesan("galat", "");
  tandaiSalah(salah);
  return !salah.length;
}
const nol = (v) => (v === "" ? null : v);
async function kirim() {
  const tombol = $("dft-kirim"), lbl = tombol.querySelector("span");
  tombol.disabled = true; lbl.textContent = t("jm.memuat");
  const berbadan = !!kat(S.jenis)?.organisasi, pjSaya = $("pj_saya").checked;
  const badan = { jenis: S.jenis, nama: nilai("nama"), gelar: nol(nilai("gelar")), surel: nilai("surel"), hp: nilai("hp"), jabatan: nol(nilai("jabatan")), organisasi: nol(nilai(berbadan ? "badan_nama" : "organisasi")), kota: nol(nilai("kota")),
    prov: nol($("prov").value), pendidikan: nol(nilai("pendidikan")), kepakaran: [...isi.querySelectorAll('input[name="kepakaran"]:checked')].map((x) => x.value), pengalaman: nol(nilai("pengalaman")), tautan: nol(nilai("tautan")),
    alasan: nilai("alasan"), setuju: true, situs_web: $("situs_web").value, ...(S.undangan && { undangan: S.undangan }) };
  if (berbadan) Object.assign(badan, { badan_nama: nilai("badan_nama"), badan_sektor: nol($("badan_sektor").value), badan_situs: nol(nilai("badan_situs")), badan_alamat: nol(nilai("badan_alamat")), pj_nama: nilai(pjSaya ? "nama" : "pj_nama"), pj_kontak: nilai(pjSaya ? "hp" : "pj_kontak") });
  try {
    const { token } = await api("/api/daftar", { metode: "POST", badan });
    S.terkirim = true; hapusDraf(toko());
    const berkas = $("foto").files[0], gagal = berkas ? await kirimFoto(token, berkas) : "";
    if (gagal) try { sessionStorage.setItem(KUNCI_FOTO, gagal); } catch { /* halaman lacak tetap menyediakan unggah ulang */ }
    location.assign("/daftar/lacak#" + token);
  } catch (e) {
    pesan("galat", galatTeks(e.kode || "umum"));
    tombol.disabled = false; lbl.textContent = t("dft.kirim");
  }
}

/* ======================================== lacak ======================================== */
async function lacak(token) {
  isi.innerHTML = `<div class="jm-hantu" role="status"><i></i><i></i><i></i></div>`;
  let d;
  try { d = await api("/api/daftar/lacak", { metode: "POST", badan: { token } }); } catch (e) {
    if (e.kode !== "tidak_ditemukan") { isi.innerHTML = galatHtml(e.kode, true); return; } // jaringan putus atau terlalu sering: tautannya tidak salah
    isi.innerHTML = `<div class="dft-selesai">${ikon("peringatan", 36)}<h2 ${tx("dft.lacak.tak")}>${esc(t("dft.lacak.tak"))}</h2><p ${tx("dft.lacak.tak_cara")}>${esc(t("dft.lacak.tak_cara"))}</p><div class="dft-aksi"><a class="jm-tbl jm-tbl-utama" href="${esc(tautanAdmin(t("dft.admin.judul"), t("dft.lacak.tak_pesan")).href)}" ${tx("dft.hubungi")}>${esc(t("dft.hubungi"))}</a><a class="jm-tbl" href="/daftar" ${tx("dft.daftar_baru")}>${esc(t("dft.daftar_baru"))}</a></div></div>`;
    return;
  }
  const p = d.pendaftaran, r = d.rekening;
  const pil = (k, v) => `<span class="jm-pil ${v === "ok" ? "jm-pil-ok" : v === "bad" ? "jm-pil-bad" : "jm-pil-warn"}">${esc(t(k))}</span>`;
  const st = { menunggu: "warn", disetujui: "ok", ditolak: "bad" }[p.status], by = { belum: "bad", menunggu: "warn", lunas: "ok" }[p.bayar];
  const rek = r.nomor
    ? `<dl class="dft-rek"><div><dt ${tx("dft.rek.bank")}>${esc(t("dft.rek.bank"))}</dt><dd>${esc(r.bank)}</dd></div><div><dt ${tx("dft.rek.nomor")}>${esc(t("dft.rek.nomor"))}</dt><dd class="dft-nomor"><b id="dft-no">${esc(r.nomor)}</b><button type="button" class="jm-tbl" id="dft-salin">${ikon("salin", 16)}<span ${tx("dft.salin")}>${esc(t("dft.salin"))}</span></button></dd></div><div><dt ${tx("dft.rek.nama")}>${esc(t("dft.rek.nama"))}</dt><dd>${esc(r.nama)}</dd></div>${r.catatan ? `<div><dt ${tx("dft.rek.catatan")}>${esc(t("dft.rek.catatan"))}</dt><dd>${esc(r.catatan)}</dd></div>` : ""}</dl>`
    : `<p class="dft-info">${ikon("info", 18)}<span ${tx("dft.rek.kosong")}>${esc(t("dft.rek.kosong"))}</span></p>`;
  const bisaBayar = p.status !== "ditolak" && p.bayar !== "lunas";
  const tautan = `${location.origin}/daftar/lacak#${token}`, admin = tautanAdmin(t("dft.admin.judul"), t("dft.admin.pesan", { nama: p.nama }));
  const ketStatus = p.status !== "disetujui" ? t("dft.st." + p.status + ".d") : p.akun_aktif ? t("dft.aktif") : t("dft.disetujui_pada", { tanggal: tanggalDariUnix(p.diputus_pada) });
  const bukti = d.bukti.length ? `<ul class="dft-bukti">${d.bukti.map((b) => `<li>${ikon(b.tipe === "application/pdf" ? "pdf" : "gambar", 18)}<span>${esc(tanggalDariUnix(b.dibuat))}</span>${pil("dft.bukti." + b.status, { diterima: "ok", ditolak: "bad", menunggu: "warn" }[b.status])}${b.catatan ? `<small>${esc(b.catatan)}</small>` : ""}</li>`).join("")}</ul>` : "";
  isi.innerHTML = `<div class="dft-lacak">
    <section class="dft-blok dft-lebar"><h2>${ikon("salin", 20)}<span ${tx("dft.tautan.j")}>${esc(t("dft.tautan.j"))}</span></h2>
      <p class="dft-kecil" ${tx("dft.tautan.d")}>${esc(t("dft.tautan.d"))}</p>
      <input class="jm-isian" id="dft-url" readonly value="${esc(tautan)}" aria-label="${esc(t("dft.tautan.j"))}">
      <div class="dft-aksi"><button type="button" class="jm-tbl jm-tbl-utama" id="dft-salin-url">${ikon("salin", 16)}<span ${tx("dft.salin")}>${esc(t("dft.salin"))}</span></button><a class="jm-tbl" href="${esc("https://wa.me/?text=" + encodeURIComponent(t("dft.tautan.wa_pesan", { tautan })))}" target="_blank" rel="noopener noreferrer">${ikon("whatsapp", 16)}<span ${tx("dft.tautan.wa")}>${esc(t("dft.tautan.wa"))}</span></a><a class="jm-tbl" href="${esc(admin.href)}"${admin.ikon === "whatsapp" ? ' target="_blank" rel="noopener noreferrer"' : ""}>${ikon(admin.ikon, 16)}<span ${tx("dft.hubungi")}>${esc(t("dft.hubungi"))}</span></a></div></section>
    <section class="dft-blok"><h2>${ikon("centang", 20)}<span ${tx("dft.status")}>${esc(t("dft.status"))}</span></h2>
      <p class="dft-besar">${esc(p.nama)} ${pil("dft.st." + p.status, st)}</p>
      <p class="dft-info">${ikon("info", 18)}<span>${esc(ketStatus)}</span></p>
      ${p.akun_aktif ? `<a class="jm-tbl jm-tbl-utama" href="/masuk" ${tx("jm.masuk")}>${esc(t("jm.masuk"))}</a>` : ""}
      ${p.catatan ? `<p class="dft-info">${ikon("peringatan", 18)}<span>${esc(p.catatan)}</span></p>` : ""}
      <p class="dft-kecil"><span ${tx("dft.dibuat")}>${esc(t("dft.dibuat"))}</span> ${esc(tanggalDariUnix(p.dibuat))}</p></section>
    <section class="dft-blok"><h2>${ikon("kartu", 20)}<span ${tx("dft.iuran")}>${esc(t("dft.iuran"))}</span></h2>
      <p class="dft-besar">${p.iuran ? esc(rupiah(p.iuran)) : esc(t("dft.iuran.kosong"))} ${pil("dft.bayar." + p.bayar, by)}</p>
      <p class="dft-kecil">${esc(L(kat(p.jenis)?.nama))}${kat(p.jenis)?.iuran_tahunan ? `, ${esc(t("dft.tahunan.nilai", { n: rupiah(kat(p.jenis).iuran_tahunan) }))}` : ""}</p>
      ${p.status === "ditolak" ? "" : (bisaBayar ? sebelumHtml() : "") + rek}
      ${bisaBayar ? `<div id="dft-pesan" aria-live="polite"></div>${unggahHtml({ id: "bukti", terima: "image/jpeg,image/png,image/webp,application/pdf", maks: 5 * 1024 * 1024, bantu: t("dft.bukti.bantu", { n: d.bukti_maks }), ikon: "unduh" })}
        <div class="dft-aksi"><button type="button" class="jm-tbl jm-tbl-utama" id="dft-unggah" disabled>${ikon("unduh", 18)}<span ${tx("dft.bukti.kirim")}>${esc(t("dft.bukti.kirim"))}</span></button>${d.online ? `<button type="button" class="jm-tbl" id="dft-online">${ikon("kartu", 18)}<span ${tx("dft.online")}>${esc(t("dft.online"))}</span></button>` : ""}</div>` : ""}
      ${bukti}</section>${p.status === "menunggu" ? `
    <section class="dft-blok"><h2>${ikon("gambar", 20)}<span ${tx("dft.foto")}>${esc(t("dft.foto"))}</span></h2>
      <p class="dft-kecil" ${tx("dft.foto.ulang")}>${esc(t("dft.foto.ulang"))}</p>
      <div id="dft-foto-pesan" aria-live="polite"></div>
      ${unggahHtml({ id: "foto", terima: "image/jpeg,image/png,image/webp", maks: 2 * 1024 * 1024, bantu: t("dft.foto.bantu"), ikon: "gambar" })}
      <div class="dft-aksi"><button type="button" class="jm-tbl" id="dft-foto-kirim" disabled>${ikon("gambar", 18)}<span ${tx("dft.foto.kirim")}>${esc(t("dft.foto.kirim"))}</span></button></div></section>` : ""}</div>
`;
  const salin = (tombol, sumber) => tombol?.addEventListener("click", async () => {
    const el = sumber(), teks = el.value ?? el.textContent, label = tombol.querySelector("span");
    try { await navigator.clipboard.writeText(teks); } catch { const r2 = document.createRange(); r2.selectNodeContents(el); getSelection().removeAllRanges(); getSelection().addRange(r2); el.select?.(); document.execCommand?.("copy"); }
    label.textContent = t("dft.tersalin"); setTimeout(() => { label.textContent = t("dft.salin"); }, 2000);
  });
  salin($("dft-salin"), () => $("dft-no"));
  salin($("dft-salin-url"), () => $("dft-url"));
  const fotoTbl = $("dft-foto-kirim");
  if (fotoTbl) {
    const kabar = (kode) => { $("dft-foto-pesan").innerHTML = !kode ? pesanHtml("ok", t("dft.foto.terkirim")) : pesanHtml("galat", kode === "tidak_ditemukan" ? t("dft.foto.sudah") : `${t("dft.foto.gagal")} ${galatTeks(kode)}`); };
    let gagal = ""; try { gagal = sessionStorage.getItem(KUNCI_FOTO) || ""; sessionStorage.removeItem(KUNCI_FOTO); } catch { /* tanpa penyimpanan */ }
    if (gagal) kabar(gagal);
    $("foto").parentElement.addEventListener("unggah:ubah", (e) => { fotoTbl.disabled = !e.detail; });
    fotoTbl.addEventListener("click", async () => {
      const b = $("foto").files[0]; if (!b) return;
      fotoTbl.disabled = true;
      const kode = await kirimFoto(token, b);
      kabar(kode);
      fotoTbl.disabled = !kode || kode === "tidak_ditemukan";
    });
  }
  const unggah = $("dft-unggah");
  if (unggah) {
    $("bukti").parentElement.addEventListener("unggah:ubah", (e) => { unggah.disabled = !e.detail; });
    unggah.addEventListener("click", async () => {
      const f = $("bukti").files[0]; if (!f) return;
      unggah.disabled = true;
      const fd = new FormData(); fd.set("token", token); fd.set("berkas", f);
      const res = await fetch("/api/daftar/bukti", { method: "POST", credentials: "same-origin", headers: { "x-pb": "1" }, body: fd }).catch(() => null);
      if (res?.ok) return lacak(token);
      const j = await res?.json().catch(() => ({}));
      pesan("galat", res ? (j?.kode === "konflik" ? t("dft.bukti.penuh") : galatTeks(j?.kode || "umum")) : galatTeks("jaringan"));
      unggah.disabled = false;
    });
  }
  $("dft-online")?.addEventListener("click", async (e) => {
    e.currentTarget.disabled = true;
    try { const { url } = await api("/api/daftar/bayar-online", { metode: "POST", badan: { token } }); location.assign(url); } catch (er) { pesan("galat", galatTeks(er.kode || "umum")); e.currentTarget.disabled = false; }
  });
}

/* ======================================== halaman pilih kategori ======================================== */
const KUNCI_LANDING = { atas: "dft-atas", bawah: "dft-bawah" };
const P = { kat: "individu" };
const rupiahKat = (n) => (n == null ? "-" : rupiah(n));
function detail(k) {
  const ada = new Set(k.manfaat), daftar = [L(k.hak_wakil), ...D.manfaat.filter((m) => ada.has(m.kunci)).map((m) => L(m.teks))];
  return `<article class="dft-detail" aria-label="${esc(L(k.nama))}">
    <header>${k.rekomendasi ? `<span class="jm-pil jm-pil-ok">${esc(t("dft.rek"))}</span>` : ""}<h3>${esc(L(k.nama))}</h3><p>${esc(L(k.deskripsi))}</p></header>
    <div class="dft-harga"><small>${esc(t("dft.awal"))}</small><b>${esc(rupiah(k.iuran_awal))}</b>${k.iuran_tahunan ? `<span>${esc(t("dft.tahunan.nilai", { n: rupiah(k.iuran_tahunan) }))}</span>` : ""}</div>
    <h4>${esc(t("dft.dapat"))}</h4>
    <ul class="dft-dapat">${daftar.map((x) => `<li>${centang}<span>${esc(x)}</span></li>`).join("")}</ul>
    <p class="dft-cocok">${ikon("orang", 18)}<span><b>${esc(t("dft.cocok"))}</b> ${esc(t("dft.orang", { n: k.perwakilan }))}</span></p>
    <p class="dft-kecil">${esc(t("dft.cocok.d"))}</p>
    <button type="button" class="jm-tbl jm-tbl-utama" data-daftar="${esc(k.kode)}">${ikon("centang", 18)}<span>${esc(t("dft.daftar"))}</span></button></article>`;
}
function pilih() {
  const sel = kat(P.kat);
  return `<section class="dft-bagian" aria-labelledby="dft-pilih-j"><header class="dft-bagian-kepala"><p class="jm-kh-ey">${ikon("kartu", 16)}<span ${tx("dft.pilih.ey")}>${esc(t("dft.pilih.ey"))}</span></p><h2 id="dft-pilih-j" ${tx("dft.pilih.j")}>${esc(t("dft.pilih.j"))}</h2><p ${tx("dft.pilih.d")}>${esc(t("dft.pilih.d"))}</p></header>
    <div class="dft-pilih"><ul class="dft-kat">${KAT.map((k) => `<li><button type="button" class="dft-kartu-kat" data-kat="${esc(k.kode)}" aria-expanded="${k.kode === P.kat}" aria-controls="dft-panel"><span class="dft-no">${esc(String(k.no).padStart(2, "0"))}</span>
        <span class="dft-kat-teks"><b>${esc(L(k.nama))}</b><small>${ikon("orang", 14)}${esc(t("dft.orang", { n: k.perwakilan }))}</small></span>
        <span class="dft-kat-harga">${k.rekomendasi ? `<span class="jm-pil jm-pil-ok">${esc(t("dft.rek"))}</span>` : ""}<b>${esc(rupiah(k.iuran_awal))}</b><small>${esc(t("dft.awal"))}</small></span></button>
        <div class="dft-akor">${k.kode === P.kat ? detail(k) : ""}</div></li>`).join("")}</ul>
      <div class="dft-panel" id="dft-panel" aria-live="polite">${sel ? detail(sel) : ""}</div></div></section>`;
}
function banding() {
  const baris = [
    { j: t("dft.awal"), v: (k) => k.iuran_awal, tampil: (k) => rupiah(k.iuran_awal) },
    { j: t("dft.tahunan"), v: (k) => k.iuran_tahunan ?? 0, tampil: (k) => rupiahKat(k.iuran_tahunan) },
    { j: t("dft.paket"), v: (k) => k.perwakilan, tampil: (k) => t("dft.orang", { n: k.perwakilan }) },
    ...D.manfaat.map((m) => ({ j: L(m.teks), v: (k) => (k.manfaat.includes(m.kunci) ? 1 : 0), cek: true }))];
  return `<section class="dft-bagian" aria-labelledby="dft-banding-j"><header class="dft-bagian-kepala"><p class="jm-kh-ey">${ikon("tabel", 16)}<span ${tx("dft.banding.ey")}>${esc(t("dft.banding.ey"))}</span></p><h2 id="dft-banding-j" ${tx("dft.banding.j")}>${esc(t("dft.banding.j"))}</h2><p ${tx("dft.banding.d")}>${esc(t("dft.banding.d"))}</p></header>
    <div class="jm-gulir"><table class="jm-tabel dft-tabel"><thead><tr><th scope="col">${esc(t("dft.banding.manfaat"))}</th>${KAT.map((k) => `<th scope="col" class="jm-tengah">${esc(L(k.nama))}</th>`).join("")}</tr></thead>
    <tbody>${baris.map((b) => `<tr><th scope="row">${esc(b.j)}</th>${KAT.map((k) => `<td class="jm-tengah" data-urut="${b.v(k)}">${b.cek ? (b.v(k) ? `${centang}<span class="sr">${esc(t("dft.ya"))}</span>` : `<span class="dft-tidak" aria-hidden="true">-</span><span class="sr">${esc(t("dft.tidak"))}</span>`) : esc(b.tampil(k))}</td>`).join("")}</tr>`).join("")}</tbody></table></div></section>`;
}
function alur() {
  return `<section class="dft-bagian" aria-labelledby="dft-alur-j"><header class="dft-bagian-kepala"><p class="jm-kh-ey">${ikon("linimasa", 16)}<span ${tx("dft.alur.ey")}>${esc(t("dft.alur.ey"))}</span></p><h2 id="dft-alur-j" ${tx("dft.alur.j")}>${esc(t("dft.alur.j"))}</h2><p ${tx("dft.alur.d")}>${esc(t("dft.alur.d"))}</p></header>
    <ol class="dft-alur">${[1, 2, 3, 4, 5].map((i) => `<li><span class="dft-alur-ik">${ikon(IK_LANGKAH[i - 1], 22)}<b>${i}</b></span><h3>${esc(t("dft.alur." + i))}</h3><p>${esc(t("dft.alur." + i + ".d"))}</p></li>`).join("")}</ol></section>`;
}
function dokumen() {
  if (!D.dokumen.length) return "";
  return `<section class="dft-bagian dft-gelap" aria-labelledby="dft-dok-j"><header class="dft-bagian-kepala"><p class="jm-kh-ey">${ikon("pdf", 16)}<span ${tx("dft.dok.ey")}>${esc(t("dft.dok.ey"))}</span></p><h2 id="dft-dok-j" ${tx("dft.dok.j")}>${esc(t("dft.dok.j"))}</h2><p ${tx("dft.dok.d")}>${esc(t("dft.dok.d"))}</p></header>
    <ul class="dft-dok">${D.dokumen.map((d) => `<li><span class="dft-dok-ik">${ikon("pdf", 26)}</span><h3>${esc(L(d.judul))}</h3><p>${esc(L(d.deskripsi))}</p><small>${esc(t("dft.dok.meta", { ukuran: ukuran(d.ukuran), tgl: tanggal(d.diubah) }))}</small>
      <a class="jm-tbl" href="${esc(d.url)}" target="_blank" rel="noopener noreferrer">${ikon("unduh", 16)}<span>${esc(t("dft.dok.buka"))}</span></a></li>`).join("")}</ul></section>`;
}
function kepalaTarif() {
  const s = D.sumber || {};
  $("dft-tarif").innerHTML = `<span>${esc(t("dft.tarif"))}</span><button type="button" class="dft-dot" id="dft-dot" aria-expanded="false" aria-controls="dft-sumber" aria-label="${esc(t("dft.tarif.sumber_label"))}">${ikon("info", 16)}</button>
    <span class="dft-sumber" id="dft-sumber" hidden>${esc(t("dft.tarif.sumber"))} <a href="${esc(s.url || "https://metiires.or.id/membership")}" target="_blank" rel="noopener noreferrer">metiires.or.id/membership</a></span>`;
  $("dft-dot").addEventListener("click", (e) => { const b = e.currentTarget, buka = b.getAttribute("aria-expanded") !== "true"; b.setAttribute("aria-expanded", String(buka)); $("dft-sumber").hidden = !buka; });
}
function landing() {
  kepalaTarif();
  const iuran = KAT.map((k) => k.iuran_tahunan).filter((n) => n > 0);
  khUbin("dft-ubin", [{ ikon: "orang", nilai: angka(KAT.length), label: t("dft.ubin.kat") }, ...(iuran.length ? [{ ikon: "kartu", nilai: angka(Math.min(...iuran)), label: t("dft.ubin.iuran") }] : []), { ikon: "pdf", nilai: angka(D.dokumen.length), label: t("dft.ubin.dok") }]);
  $(KUNCI_LANDING.atas).innerHTML = pilih();
  $(KUNCI_LANDING.bawah).innerHTML = banding() + alur() + dokumen();
  document.addEventListener("click", (e) => {
    const k = e.target.closest("[data-kat]");
    if (k && P.kat !== k.dataset.kat) { P.kat = k.dataset.kat; $(KUNCI_LANDING.atas).innerHTML = pilih(); $(KUNCI_LANDING.atas).querySelector(`[data-kat="${P.kat}"]`)?.focus({ preventScroll: true }); return; }
    const d = e.target.closest("[data-daftar]");
    if (d) {
      S.jenis = d.dataset.daftar;
      const r = isi.querySelector(`input[name="jenis"][value="${S.jenis}"]`); if (r) r.checked = true;
      org(); isi.hidden = false; ke(2); isi.scrollIntoView({ block: "start" });
    }
  });
}

// tautan lacak yang terpotong dijelaskan, bukan diganti halaman daftar
if (location.pathname === "/daftar/lacak") { $("dft-tarif").hidden = $("dft-terbuka").hidden = true; lacak(location.hash.slice(1)); } else { bentuk(); isi.hidden = true; landing(); pulihkan(); undangan(); }

/* /daftar#undangan=<token> (fragmen, supaya token tidak tercatat di log server): tautan lengkapi data dari sekretariat (SURAT-ANGGOTA-UNIT.md P-7). Isian awal diambil dengan token di BADAN permintaan;
   token dihapus dari bilah alamat supaya tidak tersimpan di riwayat. Orangnya tetap memeriksa, melengkapi, dan menyetujui sendiri. */
async function undangan() {
  const token = new URLSearchParams(location.hash.slice(1)).get("undangan") || "";
  if (!token) return;
  try { history.replaceState(null, "", location.pathname + location.search); } catch (e) { /* alamat tetap */ }
  let c = null;
  if (RE_LACAK.test(token)) c = await api("/api/daftar/undangan", { metode: "POST", badan: { token } }).catch(() => null);
  isi.hidden = false; ke(1);
  if (!c) { pesan("galat", t("dfu.tidak_berlaku")); isi.scrollIntoView({ block: "start" }); return; }
  S.undangan = token;
  const isiMedan = (id, v) => { const el = $(id); if (el && v && !el.value) el.value = String(v).slice(0, el.maxLength > 0 ? el.maxLength : 200); };
  isiMedan("nama", c.nama); isiMedan("gelar", [c.gelar_depan, c.gelar_belakang].filter(Boolean).join(", ")); isiMedan("jabatan", c.jabatan); isiMedan("surel", c.surel); isiMedan("hp", c.telepon);
  simpan();
  pesan("ok", t("dfu.terisi", { nama: c.nama }));
  isi.scrollIntoView({ block: "start" });
}
