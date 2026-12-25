// Skema 0085 di D1 LOKAL nyata: jalan ulang aman dan CHECK utama (masa jabatan, foto berizin tayang, angka bersumber, isu bertahap). Data karangan.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { buatEnv, pecahSql } from "./_bantu.mjs";

let E, tutup;
before(async () => { ({ env: E, tutup } = await buatEnv()); });
after(async () => { await tutup?.(); });
const q = (s, ...p) => E.DB.prepare(s).bind(...p);
const tolak = (s, ...p) => assert.rejects(() => q(s, ...p).run(), /constraint/i, s);

test("0085 aman dijalankan dua kali dan tidak menghapus baris", async () => {
  await q("INSERT INTO wilayah_angka (kode_prov, nama, nilai, satuan, tahun, sumber_url) VALUES ('21', 'Angka karangan', 1.5, 'MW', 2025, 'https://contoh.example/a')").run();
  for (const s of pecahSql(readFileSync(new URL("../migrations/0085_wilayah_lengkap.sql", import.meta.url), "utf8"))) await q(s).run();
  assert.equal((await q("SELECT COUNT(*) AS n FROM wilayah_angka").first()).n, 1);
});
test("0085 pengurus: provinsi dua angka, masa jabatan harus maju", async () => {
  await tolak("INSERT INTO wilayah_jabatan (kode_prov, nama, jabatan, mulai, selesai) VALUES ('2a', 'Nama Karangan', 'Ketua', '2026-01-01', '2029-01-01')");
  await tolak("INSERT INTO wilayah_jabatan (kode_prov, nama, jabatan, mulai, selesai) VALUES ('21', 'Nama Karangan', 'Ketua', '2026-01-01', '2026-01-01')");
  await q("INSERT INTO wilayah_jabatan (kode_prov, nama, jabatan, mulai, selesai) VALUES ('21', 'Nama Karangan', 'Ketua', '2026-01-01', '2029-01-01')").run();
});
test("0085 laporan: ditolak wajib beralasan; foto wajib berizin tayang dan bukan PDF", async () => {
  await tolak("INSERT INTO wilayah_laporan (kode_prov, judul, tanggal, tempat, ringkasan, status) VALUES ('21', 'Laporan uji', '2026-07-25', 'Batam', 'Ringkasan karangan', 'ditolak')");
  const id = (await q("INSERT INTO wilayah_laporan (kode_prov, judul, tanggal, tempat, ringkasan) VALUES ('21', 'Laporan uji', '2026-07-25', 'Batam', 'Ringkasan karangan')").run()).meta.last_row_id;
  const b = "INSERT INTO wilayah_laporan_berkas (laporan_id, jenis, kunci, nama, tipe, ukuran, izin_tayang) VALUES (?, ?, ?, 'a', ?, 10, ?)";
  await tolak(b, id, "foto", "wilayah-laporan/1/a.jpg", "image/jpeg", 0);
  await tolak(b, id, "foto", "wilayah-laporan/1/b.pdf", "application/pdf", 1);
  await tolak(b, id, "dokumen", "lain/1/c.pdf", "application/pdf", 0);
  await q(b, id, "foto", "wilayah-laporan/1/a.jpg", "image/jpeg", 1).run();
  await q(b, id, "dokumen", "wilayah-laporan/1/c.pdf", "application/pdf", 0).run();
});
test("0085 angka wajib bersumber https dan unik per nama dan tahun; dokumen boleh tanpa berkas tetapi ukuran ikut kosong", async () => {
  await tolak("INSERT INTO wilayah_angka (kode_prov, nama, nilai, satuan, tahun, sumber_url) VALUES ('21', 'Tanpa sumber', 1, 'MW', 2025, 'http://contoh.example')");
  await tolak("INSERT INTO wilayah_angka (kode_prov, nama, nilai, satuan, tahun, sumber_url) VALUES ('21', 'Angka karangan', 2, 'MW', 2025, 'https://contoh.example/b')");
  await q("INSERT INTO wilayah_dokumen (kode_prov, jenis, judul) VALUES ('21', 'sk', 'Dokumen karangan')").run();
  await tolak("INSERT INTO wilayah_dokumen (kode_prov, jenis, judul, ukuran) VALUES ('21', 'sk', 'Dokumen karangan dua', 5)");
  await tolak("INSERT INTO wilayah_dokumen (kode_prov, jenis, judul, status) VALUES ('21', 'sk', 'Dokumen karangan tiga', 'ditarik')");
});
test("0085 isu: dijawab wajib berjawaban, selesai wajib berhasil; syarat hanya lima kode", async () => {
  const isu = "INSERT INTO wilayah_isu (kode_prov, judul, uraian, tahap, tanggal, jawaban, hasil) VALUES ('21', 'Isu karangan', 'Uraian isu karangan', ?, '2026-08-01', ?, ?)";
  await tolak(isu, "dijawab", null, null);
  await tolak(isu, "selesai", "Jawaban karangan", null);
  await q(isu, "selesai", "Jawaban karangan", "Hasil karangan").run();
  const a = (await q("INSERT INTO meti_wilayah_ajuan (kode_prov, isi) VALUES ('21', '{}')").run()).meta.last_row_id;
  await tolak("INSERT INTO wilayah_syarat (ajuan_id, kode, status) VALUES (?, 'lain', 'terpenuhi')", a);
  await q("INSERT INTO wilayah_syarat (ajuan_id, kode, status) VALUES (?, 'ketua', 'terpenuhi')", a).run();
  await tolak("INSERT INTO wilayah_syarat (ajuan_id, kode, status) VALUES (?, 'ketua', 'kurang')", a);
});
