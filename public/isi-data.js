/* /isi-data (docs/perencanaan/SISTEM-ISIAN.md §6): pilih jenis menurut kelompok, cari entri yang sudah ada sebelum menambah,
   formulir entri baru atau pembetulan, dan status usulan sendiri. Keadaan di alamat: ?jenis=<kode>, lalu &baru=1 atau &ubah=<id>.
   INP: tombol kelompok dan alamat berubah seketika; data dan tabel menyusul lewat nanti(). */
import { t, angka, tanggal, tanggalDariUnix } from "/i18n.js";
import { api, esc, ikon, nanti, hantuHtml, galatHtml, pesanHtml } from "/inti/umum.js";
import { mulaiHalaman } from "/inti/kepala.js";
import { khUbin } from "/inti/kh.js";
import { exHtml, cariHtml } from "/inti/komponen.js";
import { jendelaBorang, pasangDraf } from "/inti/borang.js";
import { pasangTabel } from "/admin_tabel.js";
import { SPEK, KELOMPOK, cariJenis, jenisTerakhir, catatJenis } from "/inti/isian/spek.js";
import { pasangBorangIsian, kirimIsian, nilaiSekarang, barisJenis, labelJenis, labelMedan, galatKirimTeks } from "/inti/isian/borang_isian.js";

const saya = await mulaiHalaman();
const $ = (id) => document.getElementById(id);
const isi = $("idIsi"), ADMIN = ["admin", "super"].includes(saya.peran);
const PIL = { menunggu: "jm-pil-warn", terbit: "jm-pil-ok", ditolak: "jm-pil-bad", ditarik: "" };
let kelompok = KELOMPOK[0].kode, cari = "", usulan = null, kotor = false;

const alamat = (jenis, lain = "") => "/isi-data" + (jenis ? `?jenis=${encodeURIComponent(jenis)}${lain}` : "");
const baca = () => { const p = new URLSearchParams(location.search), jenis = p.get("jenis"); return SPEK.has(jenis) ? { jenis, ubah: p.get("ubah") || "", baru: p.has("baru") && !SPEK.get(jenis).hanyaUbah } : { jenis: "" }; };
const tautHtml = (href, kunci, ik, utama) => `<a class="jm-tbl${utama ? " jm-tbl-utama" : ""}" href="${esc(href)}">${ikon(ik, 16)}<span>${esc(t(kunci))}</span></a>`;
/** Sesudah pindah langkah, fokus ke judul langkah itu supaya pembaca layar dan papan ketik ikut pindah. */
function fokusJudul() { const j = isi.querySelector(".jm-ex-j"); if (j) { j.tabIndex = -1; j.focus({ preventScroll: true }); isi.scrollIntoView({ block: "nearest" }); } }
function ubin() {
  const n = (s) => (usulan ? angka(usulan.filter((u) => u.status === s).length) : "...");
  khUbin("idUbin", [{ ikon: "daftar", nilai: angka(SPEK.size), label: t("isd.u.jenis") }, { ikon: "jam", nilai: n("menunggu"), label: t("isd.u.tunggu") }, { ikon: "centang", nilai: n("terbit"), label: t("isd.u.terbit") }]);
}

/* ---------- langkah 1: pilih jenis ---------- */
const jenisTautHtml = (kode) => `<a class="isd-jenis" href="${esc(alamat(kode))}">${ikon(SPEK.get(kode).ikon, 22)}<span>${esc(labelJenis(kode))}</span></a>`;
// mencari melintasi semua kelompok; tanpa kata kunci hanya kelompok terpilih
const jenisHtml = () => (cari ? cariJenis(cari, labelJenis) : [...SPEK.keys()].filter((k) => SPEK.get(k).kelompok === kelompok)).map(jenisTautHtml).join("") || `<p class="jm-bantu">${esc(t("jm.kosong.cocok"))}</p>`;
function pilihJenis() {
  const terakhir = jenisTerakhir(localStorage);
  isi.innerHTML = exHtml({ ikon: "tambah", topik: t("isd.pilih.ey"), judulHtml: esc(t("isd.pilih.judul")), subHtml: esc(t("isd.pilih.sub")),
    isiHtml: `${cariHtml({ id: "idCari", label: t("isd.cari_jenis") })}
      ${terakhir.length ? `<h3 class="jm-bantu">${esc(t("isd.terakhir"))}</h3><nav class="isd-ubin" aria-label="${esc(t("isd.terakhir"))}">${terakhir.map((k) => jenisTautHtml(k)).join("")}</nav>` : ""}
      <div class="jm-seg" role="group" aria-label="${esc(t("isd.pilih.kelompok"))}">${KELOMPOK.map((k) => `<button type="button" data-kelompok="${esc(k.kode)}" aria-pressed="${k.kode === kelompok ? "true" : "false"}">${ikon(k.ikon, 18)}<span>${esc(t("is.k." + k.kode))}</span></button>`).join("")}</div>
      <nav class="isd-ubin" id="idJenis" aria-label="${esc(t("isd.pilih.judul"))}">${jenisHtml()}</nav>` });
  $("idCari").value = cari;
}

/* ---------- langkah 2: cari dulu ---------- */
const betulkanHtml = (jenis, r) => `<a class="jm-tbl jm-tbl-kecil" href="${esc(alamat(jenis, "&ubah=" + encodeURIComponent(r.id)))}">${ikon("ubah", 16)}<span>${esc(t("is.betulkan"))}</span></a>`;
function cariDulu(jenis) {
  catatJenis(localStorage, jenis);
  isi.innerHTML = exHtml({ ikon: SPEK.get(jenis).ikon, topik: labelJenis(jenis), judulHtml: esc(t("isd.cari.judul")), subHtml: esc(t("isd.cari.sub")),
    aksiHtml: tautHtml(alamat(), "isd.ganti", "panah-kiri") + (SPEK.get(jenis).hanyaUbah ? "" : tautHtml(alamat(jenis, "&baru=1"), "isd.tambah", "tambah", true)), isiHtml: `<div id="idAda">${hantuHtml(5)}</div>` });
  nanti(async () => {
    let baris;
    try { baris = await barisJenis(jenis); } catch (e) { if ($("idAda")) $("idAda").innerHTML = galatHtml(e.kode || "umum"); return; }
    if (!$("idAda") || baca().jenis !== jenis) return;
    pasangTabel($("idAda"), { baris, per: 10, cari: true, kosong: "isd.ada.kosong", satuan: "isd.satuan", awal: { k: "judul", arah: 1 }, kolom: [
      { k: "judul", judul: t("isd.k.entri") },
      { k: "aksi", judul: t("isd.k.aksi"), urut: false, nilai: () => null, tampil: (r) => betulkanHtml(jenis, r) }] });
  });
}

/* ---------- langkah 3: formulir ---------- */
/* Isian awal dari alamat (?i.nomor=14&i.judul=...), dipakai antrean peraturan di /admin. Hanya medan sederhana milik spek; tetap diperiksa orang sebelum dikirim. */
const BISA_DARI_ALAMAT = new Set(["teks", "panjang", "angka", "tanggal", "tautan", "pilih"]);
const isianAlamat = (spek) => { const p = new URLSearchParams(location.search); return Object.fromEntries([...spek.medan.filter((m) => BISA_DARI_ALAMAT.has(m.jenis)).map((m) => m.nama), "_sumber_url"].map((k) => [k, p.get("i." + k)]).filter(([, v]) => v)); };
async function formulir({ jenis, ubah }) {
  const spek = SPEK.get(jenis), cara = ubah ? "ubah" : "baru", kembali = tautHtml(alamat(jenis), "isd.kembali", "panah-kiri");
  let nilai = ubah ? {} : isianAlamat(spek);
  if (ubah) {
    isi.innerHTML = hantuHtml(6);
    try { nilai = await nilaiSekarang(jenis, ubah); } catch (e) { isi.innerHTML = galatHtml(e.kode || "umum"); return; }
    const kini = baca();
    if (kini.jenis !== jenis || kini.ubah !== ubah) return;
    if (!nilai) { isi.innerHTML = exHtml({ ikon: spek.ikon, topik: labelJenis(jenis), judulHtml: esc(t("isd.tak_ada")), aksiHtml: kembali, isiHtml: pesanHtml("galat", t("is.g.tidak_ada")) }); return; }
  }
  let nama = "";
  try { nama = spek.judul(nilai) || ""; } catch (e) { /* tanpa judul: cukup kodenya */ }
  isi.innerHTML = exHtml({ ikon: spek.ikon, topik: labelJenis(jenis), judulHtml: esc(t(ubah ? "isd.form.ubah" : "isd.form.baru")), subHtml: ubah ? esc(nama || ubah) : "", aksiHtml: kembali,
    isiHtml: `<form class="isd-form" id="idForm" novalidate>
      <p class="isd-info">${ikon("info", 18)}<span>${esc(t(ubah ? "isd.info.ubah" : "isd.info.baru"))}</span></p>
      <div id="idMedan"></div>
      ${ADMIN ? `<label class="jm-cek bo-cek"><input type="checkbox" id="idTerbit"><span>${esc(t("isd.terbit"))}</span></label>` : ""}
      <div id="idStatus"></div>
      <div class="jm-aksi"><button type="submit" class="jm-tbl jm-tbl-utama" id="idKirim">${ikon("centang", 16)}<span>${esc(t(ADMIN ? "isd.kirim_admin" : "isd.kirim"))}</span></button>${tautHtml(alamat(jenis), "jm.batal", "silang")}</div>
      <p class="jm-bantu">${esc(t("isd.turunan"))}</p></form>` });
  const borang = pasangBorangIsian($("idMedan"), jenis, { cara, nilai }), st = $("idStatus"), tombol = $("idKirim");
  const draf = pasangDraf($("idForm"), `isd:${jenis}:${ubah}`);
  if (draf.pulih) { kotor = true; st.innerHTML = pesanHtml("info", t("bo.draf_pulih")); }
  $("idForm").addEventListener("input", () => { kotor = true; });
  $("idForm").addEventListener("click", (e) => { if (e.target.closest('a[href^="/isi-data"]')) draf.buang(); }); // tautan Batal
  $("idForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const d = borang.baca();
    if (!d) { st.innerHTML = pesanHtml("galat", borang.umum().join(" ") || t("is.g.periksa")); return; }
    const { berkas, ...badan } = d;
    tombol.disabled = true; tombol.setAttribute("aria-busy", "true"); st.innerHTML = "";
    try { const r = await kirimIsian({ jenis, cara, sasaran: ubah || undefined, ...badan, terbit: $("idTerbit")?.checked || undefined }, berkas); draf.buang(); selesai(jenis, r); }
    catch (g) {
      const lain = g.rinci?.length ? borang.tandai(g.rinci) : [];
      st.innerHTML = pesanHtml("galat", lain.join(" ") || galatKirimTeks(g));
      tombol.disabled = false; tombol.removeAttribute("aria-busy");
    }
  });
}
function selesai(jenis, r) {
  history.replaceState(null, "", alamat(jenis));
  isi.innerHTML = exHtml({ ikon: "centang", topik: labelJenis(jenis), judulHtml: esc(t(r.status === "terbit" ? "isd.ok.terbit" : "isd.ok.tunggu")),
    isiHtml: `<div class="isd-form" role="status"><p>${esc(t(r.status === "terbit" ? "isd.ok.terbit_isi" : "isd.ok.tunggu_isi"))}</p>${r.berkasGagal ? pesanHtml("galat", t("isd.ok.berkas")) : ""}
      <div class="jm-aksi">${tautHtml(alamat(jenis), "isd.lagi", "tambah", true)}${tautHtml(alamat(), "isd.ganti", "daftar")}</div></div>` });
  fokusJudul();
  muatSaya();
}

/* ---------- usulan saya ---------- */
const idEntri = (r) => (r.cara === "baru" ? "isian-" + r.id : r.sasaran);
function judulUsulan(r) {
  let j = "";
  try { j = SPEK.get(r.jenis)?.judul(r.isi) || ""; } catch (e) { /* pembetulan sering tanpa medan judul */ }
  return j || r.sasaran || "#" + r.id;
}
function entriHtml(r) {
  const s = SPEK.get(r.jenis), judul = judulUsulan(r), tuju = r.status === "terbit" && s ? (s.rinci ? s.rinci + encodeURIComponent(idEntri(r)) : s.halaman) : "";
  return `${tuju ? `<a href="${esc(tuju)}">${esc(judul)}</a>` : esc(judul)}${r.cara === "ubah" ? `<br><small class="jm-bantu">${esc(t("isd.diubah"))} ${esc(Object.keys(r.isi).map(labelMedan).join(", "))}</small>` : ""}`;
}
const statusHtml = (r) => `<span class="jm-pil ${esc(PIL[r.status] ?? "")}">${esc(t("is.s." + r.status))}</span>${r.alasan && r.status === "ditolak" ? `<br><small class="jm-bantu">${esc(r.alasan)}</small>` : ""}`;
const tarikHtml = (r) => (r.status === "menunggu" ? `<button type="button" class="jm-tbl jm-tbl-kecil" data-tarik="${esc(r.id)}">${ikon("blokir", 16)}<span>${esc(t("isd.tarik"))}</span></button>` : "-");
async function muatSaya() {
  try { usulan = (await api("/api/isian/saya")).baris; } catch (e) { $("idSaya").innerHTML = galatHtml(e.kode || "umum"); return; }
  ubin(); tabelSaya();
}
function tabelSaya() {
  pasangTabel($("idSaya"), { baris: usulan, per: 10, kosong: "isd.saya.kosong", satuan: "isd.satuan_usulan", awal: { k: "dibuat", arah: -1 }, kolom: [
    { k: "jenis", judul: t("isd.k.jenis"), nilai: (r) => labelJenis(r.jenis) },
    { k: "entri", judul: t("isd.k.entri"), nilai: judulUsulan, tampil: entriHtml },
    { k: "cara", judul: t("isd.k.cara"), nilai: (r) => t("is.c." + r.cara) },
    { k: "status", judul: t("isd.k.status"), nilai: (r) => t("is.s." + r.status), tampil: statusHtml },
    { k: "dibuat", judul: t("isd.k.dibuat"), tampil: (r) => esc(tanggal(tanggalDariUnix(r.dibuat))) },
    { k: "aksi", judul: t("isd.k.aksi"), urut: false, nilai: () => null, tampil: tarikHtml }] });
}
$("idSaya").addEventListener("click", (e) => {
  const b = e.target.closest("[data-tarik]");
  if (e.target.closest("[data-aksi=ulang]")) { $("idSaya").innerHTML = hantuHtml(3); nanti(muatSaya); }
  if (b) jendelaBorang({ judul: t("isd.tarik.judul"), tombol: t("isd.tarik"), ikonTombol: "blokir", isiHtml: () => `<p>${esc(t("isd.tarik.isi"))}</p>`, kirim: async () => { await api(`/api/isian/${encodeURIComponent(b.dataset.tarik)}/tarik`, { metode: "POST" }); nanti(muatSaya); } });
});

/* ---------- alur ---------- */
async function gambar(pindah = false) {
  const s = baca();
  kotor = false;
  if (!s.jenis) pilihJenis(); else if (s.ubah || s.baru) await formulir(s); else cariDulu(s.jenis);
  if (pindah) fokusJudul();
}
isi.addEventListener("input", (e) => { if (e.target.id !== "idCari") return; cari = e.target.value.trim(); $("idJenis").innerHTML = jenisHtml(); });
isi.addEventListener("click", (e) => {
  const k = e.target.closest("[data-kelompok]"), a = e.target.closest('a[href^="/isi-data"]');
  if (k) {
    kelompok = k.dataset.kelompok;
    cari = $("idCari").value = "";
    for (const x of isi.querySelectorAll("[data-kelompok]")) x.setAttribute("aria-pressed", String(x === k));
    $("idJenis").innerHTML = jenisHtml();
  } else if (e.target.closest("[data-aksi=ulang]")) gambar();
  else if (a && !e.defaultPrevented && e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey) { e.preventDefault(); history.pushState(null, "", a.getAttribute("href")); nanti(() => gambar(true)); }
});
addEventListener("popstate", () => gambar());
// bahasa berganti atau kamus menyusul: gambar ulang, kecuali formulir yang sedang diisi (isinya tidak boleh hilang)
document.addEventListener("jm:bahasa", () => nanti(() => { ubin(); if (usulan) tabelSaya(); if (!kotor) gambar(); }));
ubin();
gambar();
muatSaya();
