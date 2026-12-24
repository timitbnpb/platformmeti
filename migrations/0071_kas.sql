-- 0071_kas.sql: buku kas organisasi. Idempoten. Append-only: salah catat dibatalkan dengan baris balik beralasan. D1 hanya lewat hak.js.
CREATE TABLE IF NOT EXISTS kas (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  tanggal TEXT NOT NULL CHECK (tanggal GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'),
  arah TEXT NOT NULL CHECK (arah IN ('masuk','keluar')),
  kategori TEXT NOT NULL CHECK (kategori IN ('iuran','acara','donasi','hibah','operasional','honor','sewa','perjalanan','lain')),
  jumlah INTEGER NOT NULL CHECK (typeof(jumlah) = 'integer' AND jumlah > 0 AND jumlah <= 1000000000000),
  uraian TEXT NOT NULL CHECK (length(uraian) BETWEEN 3 AND 300),
  bukti_kunci TEXT CHECK (bukti_kunci IS NULL OR length(bukti_kunci) <= 80),
  bukti_tipe TEXT CHECK (bukti_tipe IS NULL OR bukti_tipe IN ('pdf','png','jpg','webp')),
  balik_dari INTEGER UNIQUE REFERENCES kas(id),
  alasan TEXT CHECK (alasan IS NULL OR length(alasan) BETWEEN 5 AND 300),
  dibuat INTEGER NOT NULL DEFAULT (unixepoch()),
  dibuat_oleh INTEGER NOT NULL REFERENCES akun(id),
  CHECK ((balik_dari IS NULL) = (alasan IS NULL)),
  CHECK ((bukti_kunci IS NULL) = (bukti_tipe IS NULL))
);
CREATE INDEX IF NOT EXISTS kas_tanggal ON kas (tanggal DESC, id DESC);
CREATE TRIGGER IF NOT EXISTS kas_tetap BEFORE UPDATE ON kas BEGIN SELECT RAISE(ABORT, 'kas tidak boleh diubah'); END;
CREATE TRIGGER IF NOT EXISTS kas_utuh BEFORE DELETE ON kas BEGIN SELECT RAISE(ABORT, 'kas tidak boleh dihapus'); END;
CREATE TRIGGER IF NOT EXISTS kas_balik_sah BEFORE INSERT ON kas
WHEN NEW.balik_dari IS NOT NULL AND NOT EXISTS (SELECT 1 FROM kas a WHERE a.id = NEW.balik_dari AND a.balik_dari IS NULL AND a.arah <> NEW.arah AND a.jumlah = NEW.jumlah AND a.kategori = NEW.kategori)
BEGIN SELECT RAISE(ABORT, 'kas tidak boleh: baris balik tidak cocok'); END;
