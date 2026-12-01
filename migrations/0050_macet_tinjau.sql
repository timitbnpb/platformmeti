-- 0050_macet_tinjau.sql (G45-503, fitur 71): putusan kurator atas peringatan proyek macet. Idempoten (IF NOT EXISTS); tanpa ALTER.
-- Skor dan kelas TIDAK disimpan di D1: pipa menulis potret public/data/proyek_macet.json (Hipotesis, "diduga"). D1 hanya memegang putusan manusia atas satu proyek:
--   abaikan = sembunyikan peringatan sampai tanggal (alasan dan tanggal WAJIB), pantau = tampil pil "dipantau", selesai = peringatan berakhir.
-- Satu baris per proyek (ganti saat putusan baru); riwayat perubahan ada di jejak. Skor tetap dihitung dan tampil di profil proyek (DT 2.6, ALGORITMA 2).
CREATE TABLE IF NOT EXISTS macet_tinjau (
  proyek_id TEXT PRIMARY KEY CHECK (length(proyek_id) BETWEEN 2 AND 60 AND proyek_id NOT GLOB '*[^A-Za-z0-9_-]*'),
  putusan TEXT NOT NULL CHECK (putusan IN ('abaikan','pantau','selesai')),
  alasan TEXT CHECK (alasan IS NULL OR length(alasan) BETWEEN 5 AND 300),
  sampai TEXT CHECK (sampai IS NULL OR (sampai GLOB '[0-9][0-9][0-9][0-9]-[0-1][0-9]-[0-3][0-9]' AND date(sampai) = sampai)),
  oleh INTEGER REFERENCES akun(id) ON DELETE SET NULL,
  diubah INTEGER NOT NULL DEFAULT (unixepoch()),
  CHECK (putusan <> 'abaikan' OR (alasan IS NOT NULL AND sampai IS NOT NULL)),
  CHECK (putusan = 'abaikan' OR sampai IS NULL)
) WITHOUT ROWID;
CREATE INDEX IF NOT EXISTS macet_tinjau_aktif ON macet_tinjau (putusan, sampai);
