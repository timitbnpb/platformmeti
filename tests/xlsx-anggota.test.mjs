// Pembaca Excel basis anggota di peramban (public/inti/xlsx_anggota.js, SURAT-ANGGOTA-UNIT.md P-2, P-6, P-7).
// Semua nama, nomor, dan surel di bawah ini karangan untuk uji; bukan data anggota sungguhan.
import { test } from "node:test";
import assert from "node:assert/strict";
import { deflateRawSync } from "node:zlib";
import { bacaXlsx, petaKolom, kenali, rakitAnggota, rakitCalon, potong, lunas } from "../public/inti/xlsx_anggota.js";

/* ---------- pembuat xlsx kecil untuk uji ---------- */
const enc = new TextEncoder();
const u16 = (n) => [n & 255, n >> 8], u32 = (n) => [n & 255, (n >> 8) & 255, (n >> 16) & 255, (n >>> 24) & 255];
function zip(berkas) {
  const lokal = [], pusat = [];
  let letak = 0;
  for (const [nama, isi] of berkas) {
    const n = enc.encode(nama), mentah = enc.encode(isi), padat = deflateRawSync(mentah);
    const kepala = [...u16(20), ...u16(0), ...u16(8), 0, 0, 0, 0, ...u32(0), ...u32(padat.length), ...u32(mentah.length), ...u16(n.length), ...u16(0)];
    lokal.push(Uint8Array.from([...u32(0x04034b50), ...kepala, ...n, ...padat]));
    pusat.push(Uint8Array.from([...u32(0x02014b50), ...u16(20), ...kepala, ...u16(0), ...u16(0), ...u16(0), ...u32(0), ...u32(letak), ...n]));
    letak += lokal.at(-1).length;
  }
  const cd = pusat.reduce((a, x) => a + x.length, 0);
  return Buffer.concat([...lokal, ...pusat, Uint8Array.from([...u32(0x06054b50), 0, 0, 0, 0, ...u16(berkas.length), ...u16(berkas.length), ...u32(cd), ...u32(letak), 0, 0])]);
}
const x = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");
const huruf = (i) => (i < 26 ? "" : String.fromCharCode(64 + Math.floor(i / 26))) + String.fromCharCode(65 + (i % 26));
// lembar: [nama, baris]; sel teks jadi teks bersama, sel angka jadi <v> tanpa jenis, sel {sebaris} jadi inlineStr
function xlsx(lembar) {
  const teks = [], ke = (s) => { let i = teks.indexOf(s); if (i < 0) i = teks.push(s) - 1; return i; };
  const isiLembar = lembar.map(([, baris]) => `<worksheet><sheetData>${baris.map((b, r) => `<row r="${r + 1}">${b.map((v, c) => (v === "" || v == null ? "" : typeof v === "number" ? `<c r="${huruf(c)}${r + 1}"><v>${v}</v></c>`
    : v.sebaris ? `<c r="${huruf(c)}${r + 1}" t="inlineStr"><is><t>${x(v.sebaris)}</t></is></c>` : `<c r="${huruf(c)}${r + 1}" t="s" s="3"><v>${ke(v)}</v></c>`)).join("")}</row>`).join("")}</sheetData></worksheet>`);
  return zip([
    ["xl/workbook.xml", `<workbook><sheets>${lembar.map(([n], i) => `<sheet name="${x(n)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join("")}</sheets></workbook>`],
    ["xl/_rels/workbook.xml.rels", `<Relationships>${lembar.map((_, i) => `<Relationship Id="rId${i + 1}" Type="x" Target="worksheets/sheet${i + 1}.xml"/>`).join("")}</Relationships>`],
    ["xl/sharedStrings.xml", `<sst>${teks.map((s) => `<si><r><t>${x(s.slice(0, 1))}</t></r><r><t xml:space="preserve">${x(s.slice(1))}</t></r><rPh><t>fonetik</t></rPh></si>`).join("")}</sst>`],
    ...isiLembar.map((s, i) => [`xl/worksheets/sheet${i + 1}.xml`, s]),
  ]);
}

const GABUNGAN = ["SEMUA ANGGOTA", [
  ["Daftar rekaan untuk uji"], [],
  ["NO", "KATEGORI", "NO. ANGGOTA", "GELAR DEPAN", "NAMA", "GELAR BELAKANG", "JABATAN", "INSTANSI", "EMAIL", "SELULAR", "WILAYAH", "STATUS KIRIM", "CATATAN KHUSUS", "KOLOM LAIN"],
  [1, "Anggota Individu", 2001.001, "Dr.", "Tokoh Rekaan Satu", "M.T.", "Peneliti", "Lembaga Uji Rekaan", "satu@example.org; dua@example.org", "0800-0000-0001", "DKI Jakarta", "KIRIM", "", "abaikan"],
  [2, "Individu - kontak gagal", "2002.0002", "", "Tokoh Rekaan Dua & Rekan", "", "", "", "", "", "", "TIDAK BISA - tanpa kontak"],
  [3, "Anggota Utama", "U-0003", "", "PT Rekaan Energi Uji", "", "", "PT Rekaan Energi Uji", "kontak@example.org", "", "", "KIRIM"],
  [4, "Pengurus Wilayah", "", "", "Pengurus Rekaan Tanpa Nomor", "", "Ketua", "", "", "", "Provinsi Uji"],
  [5, "Jabatan ex-officio", "", "", "Kepala Dinas Rekaan", "", "Penasihat"],
  [6, "Anggota Individu", "2003.0006", "", "Tokoh Rekaan Enam", "", "", "", "", "", "", "JANGAN KIRIM - WAFAT"],
  [7, "Anggota Individu", "", "", "", "", "tanpa nama", "x", "y"],
]];
const INDIVIDU = ["Individu 3 v2", [
  ["NO", "TAHUN", "NO. ANGGOTA", "GELAR DEPAN", "FIRST NAME", "LAST NAME", "ALAMAT", "JABATAN", "INSTANSI/PERUSAHAAN", "TELP", "SELULAR", "EMAIL", "Year 2024", "Year 2025", "STATUS KEANGGOTAAN (usulan)", "JABATAN TERKINI (diterapkan)"],
  [1, 2001, "2001.0010", "Bapak", "Tokoh Rekaan", "Satu", "Jalan Rekaan 1", "Jabatan lama", "Instansi lama", "021 000 0001", "0800-0000-0009", "lain@example.org", 1, "", "AKTIF - iuran terakhir 2024", "abaikan"],
  [2, 2002, "2002.0002", "", "Tokoh Rekaan Dua", "& Rekan", "", "", "", "", "", "", "", "Sudah", "PASIF - iuran terakhir 2022"],
]];
const CALON = ["PENDAFTARAN BARU 3", [
  ["Calon rekaan"], ["USULAN NO. ANGGOTA", "TAHUN", "GELAR DEPAN", "NAMA", "GELAR BELAKANG", "JABATAN DI METI", "UNIT DI SK", "EMAIL (isi sekretariat)", "SELULAR (isi sekretariat)", "PRIORITAS"],
  ["2026.9001", 2026, "Ir.", "Calon Rekaan Satu", "", "Ketua Bidang Uji", "Bidang Rekaan", "", "", "A - Segera"],
  ["2026.9002", 2026, "", "Calon Rekaan Dua", "", "Anggota", "Bidang Rekaan", { sebaris: "calon@example.org" }, "", "C - Sedang"],
  ["2026.9003", 2026, "", "Calon Rekaan Satu", "", "Anggota", "Bidang Lain", "", "", "D - Kehormatan"],
]];
const WILAYAH = ["METI Wilayah", [
  ["WILAYAH", "STATUS DOKUMEN", "DASAR"], ["Provinsi Uji", "DRAF", "tanpa nomor"], [],
  ["NO", "WILAYAH", "UNIT / BIDANG", "GELAR DEPAN", "NAMA", "GELAR BELAKANG", "JABATAN DI WILAYAH", "JENIS ENTRI", "USULAN NO. ANGGOTA"],
  [1, "Provinsi Uji", "Dewan Penasihat", "", "Gubernur Provinsi Uji", "", "Anggota", "Jabatan ex-officio"],
  [2, "Provinsi Uji", "Pengurus Harian", "", "Pengurus Rekaan Tanpa Nomor", "", "Ketua", "Nama orang"],
]];
const AUDIT = ["AUDIT PERUBAHAN", [["BARIS", "NO. ANGGOTA", "NAMA (sebelum diperbaiki)", "KOLOM", "NILAI LAMA", "NILAI BARU"], [2, "2001.0010", "Tokoh Rekaan", "E", "a", "b"]]];
const buku = async () => bacaXlsx(xlsx([["RINGKASAN", [["Ringkasan rekaan"], ["Jumlah", 3]]], GABUNGAN, INDIVIDU, WILAYAH, AUDIT, CALON]));

test("bacaXlsx: nama lembar, teks bersama beruntai, teks sebaris, angka, dan entitas XML", async () => {
  const l = await buku();
  assert.deepEqual(l.map((s) => s.nama), ["RINGKASAN", "SEMUA ANGGOTA", "Individu 3 v2", "METI Wilayah", "AUDIT PERUBAHAN", "PENDAFTARAN BARU 3"]);
  assert.equal(l[1].baris[1][4], "NAMA"); // baris kosong dibuang, bacaan fonetik tidak ikut
  assert.equal(l[1].baris[3][4], "Tokoh Rekaan Dua & Rekan");
  assert.equal(l[5].baris[3][7], "calon@example.org");
  assert.equal(l[1].baris[2][2], "2001.001");
  await assert.rejects(() => bacaXlsx(zip([["lain.txt", "bukan buku kerja"]])), (e) => e.kode === "xlsx_rusak");
  await assert.rejects(() => bacaXlsx(new Uint8Array(40)), (e) => e.kode === "zip_rusak");
});

test("petaKolom: kepala dikenali dari namanya, keterangan dalam kurung diabaikan, kolom tahun jadi iuran", () => {
  const k = petaKolom(INDIVIDU[1][0]);
  assert.deepEqual([k.peta.no_anggota, k.peta.nama_depan, k.peta.nama_belakang, k.peta.surel, k.peta.status, k.peta.jabatan, k.peta.tahun_masuk], [2, 4, 5, 11, 14, 7, 1]);
  assert.equal(k.peta.telepon, 10, "seluler dipilih sebelum telepon kantor");
  assert.deepEqual(k.iuran, { 2024: 12, 2025: 13 });
  assert.deepEqual(k.asing, ["NO", "ALAMAT", "TELP", "JABATAN TERKINI (diterapkan)"]);
});

test("kenali: lembar anggota, calon, dan yang dilewati; kepala boleh di bawah judul", async () => {
  const k = (await buku()).map(kenali);
  assert.deepEqual(k.map((x) => [x.guna, x.jumlah]), [["lewati", 0], ["anggota", 6], ["anggota", 2], ["calon", 2], ["lewati", 1], ["calon", 3]]);
  assert.equal(k[1].kepala, 1);
  assert.equal(k[3].kepala, 2, "tabel kedua di lembar wilayah yang dipakai");
  assert.equal(k[2].jenis, "individu");
  assert.equal(kenali({ nama: "not found 286", baris: [] }).status, "tidak-ditemukan");
});

test("rakitAnggota: gabung per nomor, jenis dan status dari kategori, iuran, pengurus tanpa nomor tidak ikut", async () => {
  const l = await buku(), a = rakitAnggota(l, l.map(kenali).filter((k) => k.guna === "anggota"));
  assert.equal(a.baris.length, 4);
  assert.deepEqual([a.digabung, a.bukan_anggota, a.tanpa_nama, a.tanpa_jenis], [2, 2, 1, 0]);
  assert.deepEqual(a.per_jenis, { individu: 3, utama: 1 });
  const [satu, dua, pt, enam] = a.baris;
  assert.equal(satu.no_anggota, "2001.0010", "nol di belakang nomor dipulihkan");
  assert.deepEqual([satu.nama, satu.gelar_depan, satu.jabatan, satu.tahun_masuk, satu.status, satu.kunci], ["Tokoh Rekaan Satu", "Dr.", "Peneliti", 2001, "aktif", "b1"]);
  assert.deepEqual(satu.iuran, { 2024: true });
  assert.equal(satu.surel, "satu@example.org; dua@example.org", "pemilihan surel pertama yang sah dikerjakan server");
  assert.deepEqual([dua.status, dua.jenis, dua.iuran], ["tidak-ditemukan", "individu", { 2025: true }]);
  assert.deepEqual([pt.jenis, pt.no_anggota, pt.tahun_masuk], ["utama", "U-0003", undefined]);
  assert.equal(enam.status, "wafat");
  assert.ok(!JSON.stringify(a.baris).includes("Bapak"), "sapaan bukan gelar");
});

test("rakitCalon: prioritas, kontak, bukan orang dibuang, nama kembar sekali saja", async () => {
  const l = await buku(), c = rakitCalon(l, l.map(kenali).filter((k) => k.guna === "calon"));
  assert.deepEqual([c.baris.length, c.bukan_orang, c.ganda, c.tanpa_kontak], [3, 1, 1, 2]);
  assert.deepEqual(c.baris[0], { nama: "Pengurus Rekaan Tanpa Nomor", jabatan: "Ketua", unit: "Provinsi Uji, Pengurus Harian" });
  assert.deepEqual(c.baris[1], { nama: "Calon Rekaan Satu", gelar_depan: "Ir.", jabatan: "Ketua Bidang Uji", unit: "Bidang Rekaan", prioritas: "A", no_usulan: "2026.9001" });
  assert.equal(c.baris[2].surel, "calon@example.org");
});

test("lunas dan potong", () => {
  assert.deepEqual(["1", "Sudah", "FREE", "45123", "", "0", "-", "belum", "0812 345"].map(lunas), [true, true, true, true, false, false, false, false, false]);
  const baris = Array.from({ length: 12 }, (_, i) => ({ nama: "Rekaan " + i }));
  assert.deepEqual(potong(baris, { maksBaris: 5 }).map((p) => p.length), [5, 5, 2]);
  assert.equal(potong(baris, { maksBita: 60 }).length > 3, true);
  assert.deepEqual(potong(baris).flat(), baris);
});
