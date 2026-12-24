-- 0064_diskusi.sql: diskusi artikel (suka, komentar dengan balasan satu tingkat, laporan). Idempoten (IF NOT EXISTS). D1 hanya lewat hak.js.
-- Sasaran = jenis + id data publik (bukan FK: datanya berkas statis).

CREATE TABLE IF NOT EXISTS diskusi_komentar (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  jenis TEXT NOT NULL CHECK (jenis IN ('berita','siaran','isu','regulasi','proyek')),
  sasaran_id TEXT NOT NULL CHECK (length(sasaran_id) BETWEEN 1 AND 100),
  akun_id INTEGER NOT NULL REFERENCES akun(id) ON DELETE CASCADE,
  induk_id INTEGER REFERENCES diskusi_komentar(id) ON DELETE CASCADE,
  isi TEXT NOT NULL CHECK (length(isi) BETWEEN 2 AND 2000),
  tersembunyi INTEGER NOT NULL DEFAULT 0 CHECK (tersembunyi IN (0,1,2)), -- 1 = admin, 2 = tiga laporan, menunggu tinjauan
  alasan TEXT CHECK (alasan IS NULL OR length(alasan) <= 500),
  dihapus INTEGER NOT NULL DEFAULT 0 CHECK (dihapus IN (0,1)),
  dibuat INTEGER NOT NULL DEFAULT (unixepoch()),
  diubah INTEGER
);
CREATE INDEX IF NOT EXISTS diskusi_komentar_sasaran ON diskusi_komentar (jenis, sasaran_id, induk_id, id DESC);
CREATE INDEX IF NOT EXISTS diskusi_komentar_waktu ON diskusi_komentar (dibuat DESC);
CREATE INDEX IF NOT EXISTS diskusi_komentar_induk ON diskusi_komentar (induk_id);

CREATE TABLE IF NOT EXISTS diskusi_suka (
  jenis TEXT NOT NULL CHECK (jenis IN ('berita','siaran','isu','regulasi','proyek')),
  sasaran_id TEXT NOT NULL CHECK (length(sasaran_id) BETWEEN 1 AND 100),
  akun_id INTEGER NOT NULL REFERENCES akun(id) ON DELETE CASCADE,
  dibuat INTEGER NOT NULL DEFAULT (unixepoch()),
  PRIMARY KEY (jenis, sasaran_id, akun_id)
);
CREATE INDEX IF NOT EXISTS diskusi_suka_waktu ON diskusi_suka (dibuat DESC);

CREATE TABLE IF NOT EXISTS diskusi_suka_komentar (
  komentar_id INTEGER NOT NULL REFERENCES diskusi_komentar(id) ON DELETE CASCADE,
  akun_id INTEGER NOT NULL REFERENCES akun(id) ON DELETE CASCADE,
  dibuat INTEGER NOT NULL DEFAULT (unixepoch()),
  PRIMARY KEY (komentar_id, akun_id)
);

CREATE TABLE IF NOT EXISTS diskusi_lapor (
  komentar_id INTEGER NOT NULL REFERENCES diskusi_komentar(id) ON DELETE CASCADE,
  akun_id INTEGER NOT NULL REFERENCES akun(id) ON DELETE CASCADE,
  alasan TEXT NOT NULL CHECK (length(alasan) BETWEEN 5 AND 300),
  selesai INTEGER NOT NULL DEFAULT 0 CHECK (selesai IN (0,1)),
  dibuat INTEGER NOT NULL DEFAULT (unixepoch()),
  PRIMARY KEY (komentar_id, akun_id)
);
