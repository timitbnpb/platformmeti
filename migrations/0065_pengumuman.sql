-- 0065_pengumuman.sql: pengumuman pengelola di situs dan, bila dipilih, lewat bot WhatsApp. Idempoten. D1 hanya lewat hak.js.
-- WhatsApp hanya untuk pengumuman yang boleh dibaca semua akun: nomor di mesin bot tidak punya peran. Yang sudah terbit tidak disunting, hanya dicabut.
CREATE TABLE IF NOT EXISTS pengumuman (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  judul TEXT NOT NULL CHECK (length(judul) BETWEEN 5 AND 140),
  isi TEXT NOT NULL CHECK (length(isi) BETWEEN 10 AND 1500),
  tautan TEXT CHECK (tautan IS NULL OR length(tautan) <= 300),
  tingkat TEXT NOT NULL DEFAULT 'info' CHECK (tingkat IN ('info','penting','mendesak')),
  sasaran TEXT NOT NULL DEFAULT 'semua' CHECK (sasaran IN ('semua','anggota','pengelola','wilayah')),
  wa INTEGER NOT NULL DEFAULT 0 CHECK (wa IN (0,1)),
  mulai INTEGER NOT NULL,
  selesai INTEGER NOT NULL,
  dicabut_pada INTEGER,
  dibuat INTEGER NOT NULL DEFAULT (unixepoch()),
  dibuat_oleh INTEGER NOT NULL REFERENCES akun(id),
  CHECK (selesai > mulai),
  CHECK (wa = 0 OR sasaran = 'semua')
);
CREATE INDEX IF NOT EXISTS pengumuman_masa ON pengumuman (selesai, mulai);
CREATE TRIGGER IF NOT EXISTS pengumuman_tetap BEFORE UPDATE ON pengumuman
WHEN OLD.dicabut_pada IS NOT NULL OR NEW.judul <> OLD.judul OR NEW.isi <> OLD.isi OR NEW.tautan IS NOT OLD.tautan OR NEW.sasaran <> OLD.sasaran OR NEW.wa <> OLD.wa
BEGIN SELECT RAISE(ABORT, 'pengumuman tidak boleh diubah, cabut lalu buat baru'); END;
CREATE TABLE IF NOT EXISTS pengumuman_baca (
  pengumuman_id INTEGER NOT NULL REFERENCES pengumuman(id) ON DELETE CASCADE,
  akun_id INTEGER NOT NULL REFERENCES akun(id) ON DELETE CASCADE,
  waktu INTEGER NOT NULL DEFAULT (unixepoch()),
  PRIMARY KEY (pengumuman_id, akun_id)
) WITHOUT ROWID;
