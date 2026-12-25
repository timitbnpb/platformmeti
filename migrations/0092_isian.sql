-- 0092_isian.sql (docs/perencanaan/SISTEM-ISIAN.md §2): isian data berskema dari akun masuk, ditinjau admin. Idempoten; tanpa ALTER. D1 hanya lewat src/hak/isian.js.
-- Alur: menunggu -> terbit | ditolak | ditarik; terbit -> ditarik. Isi beku sesudah diputus, tanpa DELETE.
-- Tiap UPDATE menaikkan revisi tepat satu: jumlah revisi baris terbit dan ditarik menjadi penanda versi penggabungan (src/isian_saji.js).
CREATE TABLE IF NOT EXISTS isian (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  jenis TEXT NOT NULL CHECK (length(jenis) BETWEEN 2 AND 40 AND jenis NOT GLOB '*[^a-z0-9_]*'),
  cara TEXT NOT NULL CHECK (cara IN ('baru','ubah')),
  sasaran TEXT CHECK (sasaran IS NULL OR length(sasaran) BETWEEN 1 AND 120),
  isi TEXT NOT NULL CHECK (json_valid(isi) AND json_type(isi) = 'object' AND length(CAST(isi AS BLOB)) <= 32768),
  sumber_url TEXT NOT NULL CHECK (sumber_url GLOB 'https://?*' AND sumber_url NOT GLOB '* *' AND length(sumber_url) <= 600),
  catatan TEXT CHECK (catatan IS NULL OR length(catatan) BETWEEN 1 AND 1000),
  bukti TEXT NOT NULL DEFAULT 'klaim' CHECK (bukti IN ('klaim','media','kajian','resmi')),
  status TEXT NOT NULL DEFAULT 'menunggu' CHECK (status IN ('menunggu','terbit','ditolak','ditarik')),
  alasan TEXT CHECK (alasan IS NULL OR length(alasan) BETWEEN 5 AND 500),
  oleh INTEGER NOT NULL REFERENCES akun(id),
  pemutus INTEGER REFERENCES akun(id),
  dibuat INTEGER NOT NULL DEFAULT (unixepoch()),
  diubah INTEGER NOT NULL DEFAULT (unixepoch()),
  diputus INTEGER,
  revisi INTEGER NOT NULL DEFAULT 0 CHECK (revisi >= 0),
  CHECK ((cara = 'ubah') = (sasaran IS NOT NULL)),
  CHECK (status NOT IN ('ditolak','ditarik') OR alasan IS NOT NULL),
  CHECK ((status = 'menunggu') = (diputus IS NULL)),
  CHECK (status = 'menunggu' OR pemutus IS NOT NULL)
);
CREATE INDEX IF NOT EXISTS isian_status ON isian (status, jenis, revisi);
CREATE INDEX IF NOT EXISTS isian_oleh ON isian (oleh, status);

CREATE TABLE IF NOT EXISTS isian_berkas (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  isian_id INTEGER NOT NULL REFERENCES isian(id),
  kunci TEXT NOT NULL UNIQUE CHECK (kunci GLOB 'isian/?*' AND length(kunci) <= 80),
  tipe TEXT NOT NULL CHECK (tipe IN ('jpg','png','webp')),
  ukuran INTEGER NOT NULL CHECK (ukuran BETWEEN 1 AND 5242880),
  lebar INTEGER CHECK (lebar IS NULL OR lebar BETWEEN 1 AND 20000),
  tinggi INTEGER CHECK (tinggi IS NULL OR tinggi BETWEEN 1 AND 20000),
  dibuat INTEGER NOT NULL DEFAULT (unixepoch())
);
CREATE INDEX IF NOT EXISTS isian_berkas_induk ON isian_berkas (isian_id, id);

CREATE TRIGGER IF NOT EXISTS isian_awal
BEFORE INSERT ON isian WHEN NEW.status <> 'menunggu' OR NEW.revisi <> 0
BEGIN SELECT RAISE(ABORT, 'isian baru tidak boleh selain menunggu'); END;

CREATE TRIGGER IF NOT EXISTS isian_batas
BEFORE INSERT ON isian WHEN (SELECT peran FROM akun WHERE id = NEW.oleh) NOT IN ('admin','super')
  AND (SELECT COUNT(*) FROM isian WHERE oleh = NEW.oleh AND status = 'menunggu') >= 30
BEGIN SELECT RAISE(ABORT, 'isian menunggu tidak boleh lebih dari 30'); END;

CREATE TRIGGER IF NOT EXISTS isian_tetap
BEFORE UPDATE ON isian
WHEN NEW.id IS NOT OLD.id OR NEW.jenis IS NOT OLD.jenis OR NEW.cara IS NOT OLD.cara OR NEW.sasaran IS NOT OLD.sasaran
  OR NEW.sumber_url IS NOT OLD.sumber_url OR NEW.oleh IS NOT OLD.oleh OR NEW.dibuat IS NOT OLD.dibuat
BEGIN SELECT RAISE(ABORT, 'identitas isian tidak boleh diubah'); END;

CREATE TRIGGER IF NOT EXISTS isian_beku
BEFORE UPDATE ON isian WHEN OLD.status <> 'menunggu' AND (NEW.isi IS NOT OLD.isi OR NEW.bukti IS NOT OLD.bukti OR NEW.catatan IS NOT OLD.catatan)
BEGIN SELECT RAISE(ABORT, 'isi yang sudah diputus tidak boleh diubah'); END;

CREATE TRIGGER IF NOT EXISTS isian_revisi
BEFORE UPDATE ON isian WHEN NEW.revisi <> OLD.revisi + 1
BEGIN SELECT RAISE(ABORT, 'revisi isian tidak boleh melompat'); END;

CREATE TRIGGER IF NOT EXISTS isian_transisi
BEFORE UPDATE ON isian
WHEN NEW.status IS NOT OLD.status AND NOT (OLD.status = 'menunggu' OR (OLD.status = 'terbit' AND NEW.status = 'ditarik'))
BEGIN SELECT RAISE(ABORT, 'perpindahan status isian tidak boleh'); END;

-- terbit, tolak, dan menarik yang terbit hanya oleh admin atau super; pengusul hanya menarik miliknya selagi menunggu
CREATE TRIGGER IF NOT EXISTS isian_pemutus
BEFORE UPDATE ON isian
WHEN NEW.status IS NOT OLD.status
  AND COALESCE((SELECT peran FROM akun WHERE id = NEW.pemutus), '') NOT IN ('admin','super')
  AND NOT (OLD.status = 'menunggu' AND NEW.status = 'ditarik' AND NEW.pemutus = OLD.oleh)
BEGIN SELECT RAISE(ABORT, 'akun ini tidak boleh memutus isian'); END;

CREATE TRIGGER IF NOT EXISTS isian_tanpa_hapus
BEFORE DELETE ON isian
BEGIN SELECT RAISE(ABORT, 'isian tidak boleh dihapus'); END;

CREATE TRIGGER IF NOT EXISTS isian_berkas_batas
BEFORE INSERT ON isian_berkas
WHEN (SELECT status FROM isian WHERE id = NEW.isian_id) IS NOT 'menunggu' OR (SELECT COUNT(*) FROM isian_berkas WHERE isian_id = NEW.isian_id) >= 4
BEGIN SELECT RAISE(ABORT, 'berkas tidak boleh lebih dari 4 atau sesudah diputus'); END;

CREATE TRIGGER IF NOT EXISTS isian_berkas_tetap
BEFORE UPDATE ON isian_berkas
BEGIN SELECT RAISE(ABORT, 'berkas isian tidak boleh diubah'); END;

CREATE TRIGGER IF NOT EXISTS isian_berkas_tanpa_hapus
BEFORE DELETE ON isian_berkas
BEGIN SELECT RAISE(ABORT, 'berkas isian tidak boleh dihapus'); END;
