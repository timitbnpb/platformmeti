-- 0070_pokja.sql: kelompok kerja per bidang: anggota, dokumen, notulen. Idempoten. D1 hanya lewat hak.js.
-- Isi ruang hanya untuk anggota aktif dan admin. Notulen yang sudah disahkan beku (trigger). Tanpa baris contoh.
CREATE TABLE IF NOT EXISTS pokja (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nama TEXT NOT NULL CHECK (length(nama) BETWEEN 3 AND 120),
  uraian TEXT NOT NULL CHECK (length(uraian) BETWEEN 5 AND 1500),
  bidang TEXT NOT NULL CHECK (bidang IN ('surya','bayu','hidro','panas-bumi','bioenergi','biomassa-sampah','penyimpanan','hidrogen','nuklir','kebijakan','jaringan','pembiayaan','umum')),
  aktif INTEGER NOT NULL DEFAULT 1 CHECK (aktif IN (0,1)),
  dibuat INTEGER NOT NULL DEFAULT (unixepoch()),
  dibuat_oleh INTEGER NOT NULL REFERENCES akun(id)
);
CREATE TABLE IF NOT EXISTS pokja_anggota (
  pokja_id INTEGER NOT NULL REFERENCES pokja(id),
  akun_id INTEGER NOT NULL REFERENCES akun(id) ON DELETE CASCADE,
  peran TEXT NOT NULL DEFAULT 'anggota' CHECK (peran IN ('ketua','sekretaris','anggota')),
  status TEXT NOT NULL DEFAULT 'minta' CHECK (status IN ('minta','aktif')),
  dibuat INTEGER NOT NULL DEFAULT (unixepoch()),
  diputus_oleh INTEGER REFERENCES akun(id) ON DELETE SET NULL,
  PRIMARY KEY (pokja_id, akun_id),
  CHECK (status = 'aktif' OR peran = 'anggota')
) WITHOUT ROWID;
CREATE INDEX IF NOT EXISTS pokja_anggota_akun ON pokja_anggota (akun_id);
CREATE TABLE IF NOT EXISTS pokja_dok (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  pokja_id INTEGER NOT NULL REFERENCES pokja(id),
  akun_id INTEGER NOT NULL REFERENCES akun(id),
  judul TEXT NOT NULL CHECK (length(judul) BETWEEN 3 AND 160),
  kunci TEXT NOT NULL UNIQUE CHECK (length(kunci) <= 80),
  tipe TEXT NOT NULL CHECK (tipe IN ('pdf','docx','xlsx','pptx','csv','png','jpg','webp')),
  ukuran INTEGER NOT NULL CHECK (ukuran BETWEEN 1 AND 10485760),
  dibuat INTEGER NOT NULL DEFAULT (unixepoch())
);
CREATE INDEX IF NOT EXISTS pokja_dok_pokja ON pokja_dok (pokja_id, id DESC);
CREATE TABLE IF NOT EXISTS pokja_rapat (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  pokja_id INTEGER NOT NULL REFERENCES pokja(id),
  tanggal TEXT NOT NULL CHECK (tanggal GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'),
  hadir TEXT NOT NULL CHECK (length(hadir) BETWEEN 2 AND 2000),
  isi TEXT NOT NULL CHECK (length(isi) BETWEEN 5 AND 8000),
  keputusan TEXT CHECK (keputusan IS NULL OR length(keputusan) <= 3000),
  penulis INTEGER NOT NULL REFERENCES akun(id),
  sah_oleh INTEGER REFERENCES akun(id),
  sah_pada INTEGER,
  dibuat INTEGER NOT NULL DEFAULT (unixepoch()),
  CHECK ((sah_oleh IS NULL) = (sah_pada IS NULL))
);
CREATE INDEX IF NOT EXISTS pokja_rapat_pokja ON pokja_rapat (pokja_id, tanggal DESC);
CREATE TRIGGER IF NOT EXISTS pokja_rapat_beku BEFORE UPDATE ON pokja_rapat WHEN OLD.sah_pada IS NOT NULL BEGIN SELECT RAISE(ABORT, 'pokja_rapat sah tidak boleh diubah'); END;
CREATE TRIGGER IF NOT EXISTS pokja_rapat_utuh BEFORE DELETE ON pokja_rapat WHEN OLD.sah_pada IS NOT NULL BEGIN SELECT RAISE(ABORT, 'pokja_rapat sah tidak boleh dihapus'); END;
