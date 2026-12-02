-- 0052_totp.sql (sisa audit 29): masuk dua langkah TOTP, OPT-IN per akun. Idempoten (IF NOT EXISTS).
-- Rahasia TOTP disimpan TERENKRIPSI (AES-GCM, kunci turunan dari rahasia Worker TOTP_RAHASIA); kode pemulihan dan tiket hanya hash SHA-256.
-- Tabel pendamping, bukan kolom akun: ALTER ADD COLUMN tidak idempoten. Kolom ini tidak pernah keluar dari Worker.

-- Satu baris per akun. aktif = 0 selama penyiapan (sesudah /totp/mulai, sebelum kode pertama benar).
-- langkah_terakhir = langkah 30 detik dari kode terakhir yang diterima; kode dengan langkah <= ini ditolak (cegah pakai ulang).
CREATE TABLE IF NOT EXISTS akun_totp (
  akun_id INTEGER PRIMARY KEY REFERENCES akun(id) ON DELETE CASCADE,
  rahasia_enc TEXT NOT NULL CHECK (length(rahasia_enc) BETWEEN 40 AND 200),
  aktif INTEGER NOT NULL DEFAULT 0 CHECK (aktif IN (0,1)),
  langkah_terakhir INTEGER NOT NULL DEFAULT 0 CHECK (langkah_terakhir >= 0),
  dibuat INTEGER NOT NULL DEFAULT (unixepoch()),
  aktif_pada INTEGER,
  CHECK (aktif = 0 OR aktif_pada IS NOT NULL)
);

-- Kode pemulihan sekali pakai (10 per aktivasi). dipakai bukan NULL = hangus.
CREATE TABLE IF NOT EXISTS akun_totp_pulih (
  akun_id INTEGER NOT NULL REFERENCES akun(id) ON DELETE CASCADE,
  kode_hash TEXT NOT NULL CHECK (length(kode_hash) = 64 AND kode_hash NOT GLOB '*[^0-9a-f]*'),
  dipakai INTEGER,
  PRIMARY KEY (akun_id, kode_hash)
) WITHOUT ROWID;

-- Tiket langkah kedua: sandi (atau Google) sudah benar, sesi belum dibuat. Umur 5 menit, sekali pakai, hanya hash tersimpan.
-- ke = tujuan sesudah masuk (hanya jalur dalam situs; untuk alur Google).
CREATE TABLE IF NOT EXISTS masuk_tiket (
  tiket_hash TEXT PRIMARY KEY CHECK (length(tiket_hash) = 64 AND tiket_hash NOT GLOB '*[^0-9a-f]*'),
  akun_id INTEGER NOT NULL REFERENCES akun(id) ON DELETE CASCADE,
  lewat TEXT NOT NULL CHECK (lewat IN ('sandi','google')),
  ke TEXT CHECK (ke IS NULL OR (ke GLOB '/*' AND ke NOT GLOB '//*' AND length(ke) <= 300)),
  sampai INTEGER NOT NULL
) WITHOUT ROWID;
CREATE INDEX IF NOT EXISTS masuk_tiket_sampai ON masuk_tiket (sampai);
