-- 0058_kesehatan.sql: pantauan galat peramban, kecepatan halaman, dan catatan tugas terjadwal (B71 sampai B73). Idempoten; tanpa ALTER.
-- TIDAK menyimpan akun, IP, isi formulir, atau token. Galat digabung per sidik per hari; kecepatan hanya agregat per halaman per hari.
-- Retensi (dibuang saat mencatat tugas harian): galat 30 hari, kecepatan 90 hari, tugas 30 hari.
CREATE TABLE IF NOT EXISTS pantau_galat (
  sidik TEXT NOT NULL CHECK (length(sidik) = 16),
  hari TEXT NOT NULL CHECK (length(hari) = 10),
  pesan TEXT NOT NULL CHECK (length(pesan) BETWEEN 1 AND 160),
  berkas TEXT NOT NULL DEFAULT '' CHECK (length(berkas) <= 120),
  baris INTEGER NOT NULL DEFAULT 0,
  halaman TEXT NOT NULL CHECK (length(halaman) <= 80),
  versi TEXT NOT NULL CHECK (length(versi) <= 40),
  peramban TEXT NOT NULL CHECK (length(peramban) <= 20),
  jumlah INTEGER NOT NULL DEFAULT 1 CHECK (jumlah >= 1),
  terakhir INTEGER NOT NULL DEFAULT (unixepoch()),
  PRIMARY KEY (hari, sidik)
);
CREATE TABLE IF NOT EXISTS pantau_cepat (
  hari TEXT NOT NULL CHECK (length(hari) = 10),
  halaman TEXT NOT NULL CHECK (length(halaman) <= 80),
  metrik TEXT NOT NULL CHECK (metrik IN ('lcp','inp','cls')),
  n INTEGER NOT NULL DEFAULT 1 CHECK (n >= 1),
  baik INTEGER NOT NULL DEFAULT 0,
  buruk INTEGER NOT NULL DEFAULT 0,
  jumlah REAL NOT NULL DEFAULT 0,
  PRIMARY KEY (hari, halaman, metrik)
);
CREATE TABLE IF NOT EXISTS tugas_jalan (
  id INTEGER PRIMARY KEY,
  nama TEXT NOT NULL CHECK (length(nama) BETWEEN 1 AND 40),
  mulai INTEGER NOT NULL,
  ms INTEGER NOT NULL DEFAULT 0,
  ok INTEGER NOT NULL CHECK (ok IN (0,1)),
  catatan TEXT CHECK (catatan IS NULL OR length(catatan) <= 160)
);
CREATE INDEX IF NOT EXISTS tugas_jalan_nama ON tugas_jalan (nama, mulai);
