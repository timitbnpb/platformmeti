-- 0069_trafik.sql: kunjungan per sesi peramban: orang, agen otomatis, bot (tab Trafik /admin). Idempoten. D1 hanya lewat hak.js.
-- Tanpa akun, IP, atau isi halaman. s = kode acak per tab dari peramban; h = hash bergaram harian yang sama dengan lalin_tamu (garam dimusnahkan tiap hari).
-- ruas = urutan waktu "h30a10d5": h orang aktif, a alat otomatis, d diam, dalam detik. Baris lebih tua dari 95 hari dibuang.
CREATE TABLE IF NOT EXISTS trafik_sesi (
  s TEXT PRIMARY KEY CHECK (length(s) = 16 AND s NOT GLOB '*[^0-9a-f]*'),
  tgl TEXT NOT NULL CHECK (tgl GLOB '[0-9][0-9][0-9][0-9]-[0-1][0-9]-[0-3][0-9]'),
  h TEXT NOT NULL CHECK (length(h) = 16 AND h NOT GLOB '*[^0-9a-f]*'),
  jenis TEXT NOT NULL CHECK (jenis IN ('orang','agen','bot')),
  nama TEXT CHECK (nama IS NULL OR length(nama) <= 40),
  mulai INTEGER NOT NULL,
  akhir INTEGER NOT NULL,
  tampilan INTEGER NOT NULL DEFAULT 0 CHECK (tampilan BETWEEN 0 AND 5000),
  aktif INTEGER NOT NULL DEFAULT 0 CHECK (aktif BETWEEN 0 AND 86400),
  total INTEGER NOT NULL DEFAULT 0 CHECK (total BETWEEN 0 AND 86400),
  ruas TEXT NOT NULL DEFAULT '' CHECK (length(ruas) <= 600)
) WITHOUT ROWID;
CREATE INDEX IF NOT EXISTS trafik_sesi_tgl ON trafik_sesi (tgl, jenis);
CREATE INDEX IF NOT EXISTS trafik_sesi_akhir ON trafik_sesi (akhir DESC);
