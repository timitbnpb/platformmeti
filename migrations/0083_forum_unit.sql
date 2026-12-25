-- 0083: forum untuk enam unit baru (institute, energi-muda, wilayah, sdu, dewan-pakar, komite). CHECK bidang di forum_utas (0040) diperluas.
-- SQLite tidak bisa mengubah CHECK, jadi tabel dibangun ulang. forum_balasan merujuk forum_utas dengan ON DELETE CASCADE: anaknya disalin ke
-- tabel baru yang merujuk tabel baru, lalu anak lama dibuang LEBIH DULU supaya DROP forum_utas tidak menghapus balasan.
-- Data, nomor urut, indeks, dan trigger dipertahankan; aman dijalankan ulang. forum_lapor tidak berubah.
PRAGMA defer_foreign_keys = true;

CREATE TABLE IF NOT EXISTS forum_utas_baru (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  bidang TEXT NOT NULL CHECK (bidang IN ('organisasi','advokasi','sdm','pendanaan','umkm','esg','komunikasi','internasional','data','institute','energi-muda','wilayah','sdu','dewan-pakar','komite')),
  akun_id INTEGER NOT NULL REFERENCES akun(id) ON DELETE CASCADE,
  judul TEXT NOT NULL CHECK (length(judul) BETWEEN 5 AND 160),
  isi TEXT NOT NULL CHECK (length(isi) BETWEEN 10 AND 4000),
  tersembunyi INTEGER NOT NULL DEFAULT 0 CHECK (tersembunyi IN (0,1)),
  alasan TEXT CHECK (alasan IS NULL OR length(alasan) <= 500),
  dibuat INTEGER NOT NULL DEFAULT (unixepoch()),
  CHECK (tersembunyi = 0 OR alasan IS NOT NULL)
);
CREATE TABLE IF NOT EXISTS forum_balasan_baru (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  utas_id INTEGER NOT NULL REFERENCES forum_utas_baru(id) ON DELETE CASCADE,
  akun_id INTEGER NOT NULL REFERENCES akun(id) ON DELETE CASCADE,
  isi TEXT NOT NULL CHECK (length(isi) BETWEEN 2 AND 2000),
  tersembunyi INTEGER NOT NULL DEFAULT 0 CHECK (tersembunyi IN (0,1)),
  alasan TEXT CHECK (alasan IS NULL OR length(alasan) <= 500),
  dibuat INTEGER NOT NULL DEFAULT (unixepoch()),
  CHECK (tersembunyi = 0 OR alasan IS NOT NULL)
);
INSERT OR IGNORE INTO forum_utas_baru (id, bidang, akun_id, judul, isi, tersembunyi, alasan, dibuat)
  SELECT id, bidang, akun_id, judul, isi, tersembunyi, alasan, dibuat FROM forum_utas;
INSERT OR IGNORE INTO forum_balasan_baru (id, utas_id, akun_id, isi, tersembunyi, alasan, dibuat)
  SELECT id, utas_id, akun_id, isi, tersembunyi, alasan, dibuat FROM forum_balasan;
-- nomor tertinggi yang pernah dipakai ikut pindah, supaya id tidak dipakai ulang (forum_lapor menunjuk id tanpa kunci asing)
DELETE FROM sqlite_sequence WHERE name IN ('forum_utas_baru','forum_balasan_baru');
INSERT INTO sqlite_sequence (name, seq) SELECT name || '_baru', seq FROM sqlite_sequence WHERE name IN ('forum_utas','forum_balasan');

DROP TABLE forum_balasan;
DROP TABLE forum_utas;
ALTER TABLE forum_utas_baru RENAME TO forum_utas;
ALTER TABLE forum_balasan_baru RENAME TO forum_balasan;

CREATE INDEX IF NOT EXISTS forum_utas_bidang ON forum_utas (bidang, tersembunyi, id DESC);
CREATE INDEX IF NOT EXISTS forum_balasan_utas ON forum_balasan (utas_id, id);
CREATE TRIGGER IF NOT EXISTS forum_balasan_sah
BEFORE INSERT ON forum_balasan
WHEN NOT EXISTS (SELECT 1 FROM forum_utas WHERE id = NEW.utas_id AND tersembunyi = 0)
BEGIN SELECT RAISE(ABORT, 'forum_balasan tidak boleh: utas tidak ada atau disembunyikan'); END;
