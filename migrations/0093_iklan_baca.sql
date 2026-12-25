-- 0093_iklan_baca.sql (KEPUTUSAN-METI E-68): iklan yang dikelola admin dan jumlah dibaca per artikel Siaran pers. Idempoten; tanpa ALTER.
-- Iklan tampil hanya bila status 'tayang', bergambar, dan hari ini di dalam masa tayangnya. Tayang dan klik dihitung agregat per hari.
-- Jumlah dibaca: satu angka terkumpul per artikel. baca_sidik hanya memuat sidik bergaram harian (garam di lalin_garam dimusnahkan tiap hari),
-- jadi tidak ada identitas pembaca yang tersimpan dan sidik lama tidak bisa dilacak balik.
CREATE TABLE IF NOT EXISTS iklan (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  judul TEXT NOT NULL CHECK (length(judul) BETWEEN 2 AND 120),
  pemasang TEXT NOT NULL CHECK (length(pemasang) BETWEEN 2 AND 160),
  gambar_kunci TEXT UNIQUE CHECK (gambar_kunci IS NULL OR (gambar_kunci GLOB 'iklan/?*' AND length(gambar_kunci) <= 80)),
  alt TEXT NOT NULL CHECK (length(trim(alt)) BETWEEN 2 AND 200),
  tautan TEXT NOT NULL CHECK (tautan GLOB 'https://?*' AND tautan NOT GLOB '* *' AND length(tautan) <= 500),
  letak TEXT NOT NULL CHECK (letak IN ('samping','sela','popup')),
  mulai TEXT NOT NULL CHECK (mulai GLOB '[0-9][0-9][0-9][0-9]-[0-1][0-9]-[0-3][0-9]'),
  selesai TEXT NOT NULL CHECK (selesai GLOB '[0-9][0-9][0-9][0-9]-[0-1][0-9]-[0-3][0-9]'),
  status TEXT NOT NULL DEFAULT 'draf' CHECK (status IN ('draf','tayang','henti')),
  dibuat INTEGER NOT NULL DEFAULT (unixepoch()),
  diubah INTEGER NOT NULL DEFAULT (unixepoch()),
  oleh INTEGER NOT NULL REFERENCES akun(id),
  CHECK (selesai >= mulai),
  CHECK (status <> 'tayang' OR gambar_kunci IS NOT NULL)
);
CREATE INDEX IF NOT EXISTS iklan_aktif ON iklan (status, letak, mulai, selesai);

CREATE TABLE IF NOT EXISTS iklan_hitung (
  iklan_id INTEGER NOT NULL REFERENCES iklan(id),
  tgl TEXT NOT NULL CHECK (tgl GLOB '[0-9][0-9][0-9][0-9]-[0-1][0-9]-[0-3][0-9]'),
  tayang INTEGER NOT NULL DEFAULT 0 CHECK (tayang >= 0),
  klik INTEGER NOT NULL DEFAULT 0 CHECK (klik >= 0),
  PRIMARY KEY (iklan_id, tgl)
) WITHOUT ROWID;

CREATE TRIGGER IF NOT EXISTS iklan_tanpa_hapus
BEFORE DELETE ON iklan
BEGIN SELECT RAISE(ABORT, 'iklan tidak boleh dihapus, hentikan'); END;

CREATE TABLE IF NOT EXISTS baca_artikel (
  artikel TEXT PRIMARY KEY CHECK (length(artikel) BETWEEN 2 AND 60 AND artikel NOT GLOB '*[^A-Za-z0-9_-]*'),
  n INTEGER NOT NULL DEFAULT 0 CHECK (n >= 0),
  diubah INTEGER NOT NULL DEFAULT (unixepoch())
) WITHOUT ROWID;
CREATE INDEX IF NOT EXISTS baca_artikel_n ON baca_artikel (n DESC);

CREATE TABLE IF NOT EXISTS baca_sidik (
  tgl TEXT NOT NULL CHECK (tgl GLOB '[0-9][0-9][0-9][0-9]-[0-1][0-9]-[0-3][0-9]'),
  h TEXT NOT NULL CHECK (length(h) = 16 AND h NOT GLOB '*[^0-9a-f]*'),
  PRIMARY KEY (tgl, h)
) WITHOUT ROWID;
