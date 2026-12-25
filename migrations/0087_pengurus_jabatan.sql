-- 0087_pengurus_jabatan.sql (docs/perencanaan/SURAT-ANGGOTA-UNIT.md §7): jabatan bertanggal berlaku yang menunjuk SK, komitmen,
-- usul kursi, nonaktif/keberatan/berhenti, lingkup pemungutan suara pengurus. Idempoten, tanpa ALTER. D1 hanya lewat src/hak/*.

-- sk_id menunjuk srt_keluar berjenis SK yang sudah bernomor. akun_id dan nama kosong = kursi kosong.
CREATE TABLE IF NOT EXISTS pengurus_jabatan (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  sk_id INTEGER NOT NULL,
  unit TEXT NOT NULL CHECK (length(unit) BETWEEN 2 AND 80),
  jabatan TEXT NOT NULL CHECK (length(jabatan) BETWEEN 2 AND 120),
  akun_id INTEGER REFERENCES akun(id) ON DELETE SET NULL,
  nama TEXT CHECK (nama IS NULL OR length(nama) BETWEEN 2 AND 160),
  mulai TEXT NOT NULL CHECK (mulai GLOB '[0-9][0-9][0-9][0-9]-[0-1][0-9]-[0-3][0-9]'),
  selesai TEXT CHECK (selesai IS NULL OR selesai GLOB '[0-9][0-9][0-9][0-9]-[0-1][0-9]-[0-3][0-9]'),
  urut INTEGER NOT NULL DEFAULT 0 CHECK (urut BETWEEN 0 AND 9999),
  batal INTEGER NOT NULL DEFAULT 0 CHECK (batal IN (0,1)),
  komitmen_teks TEXT CHECK (komitmen_teks IS NULL OR length(komitmen_teks) <= 1000),
  komitmen_pada INTEGER,
  oleh INTEGER REFERENCES akun(id) ON DELETE SET NULL,
  dibuat INTEGER NOT NULL DEFAULT (unixepoch()),
  CHECK (selesai IS NULL OR selesai >= mulai)
);
CREATE INDEX IF NOT EXISTS pengurus_jabatan_akun ON pengurus_jabatan (akun_id);
CREATE TRIGGER IF NOT EXISTS pengurus_jabatan_sk BEFORE INSERT ON pengurus_jabatan
WHEN NOT EXISTS (SELECT 1 FROM srt_keluar WHERE id = NEW.sk_id AND jenis = 'sk' AND status IN ('bernomor','terkirim','dijawab'))
BEGIN SELECT RAISE(ABORT, 'jabatan tidak boleh tanpa SK bernomor'); END;
CREATE TRIGGER IF NOT EXISTS pengurus_jabatan_tetap BEFORE UPDATE ON pengurus_jabatan
WHEN NEW.sk_id <> OLD.sk_id OR NEW.unit <> OLD.unit OR NEW.jabatan <> OLD.jabatan OR NEW.mulai <> OLD.mulai OR NEW.nama IS NOT OLD.nama
  OR (NEW.akun_id IS NOT OLD.akun_id AND NEW.akun_id IS NOT NULL) OR (OLD.komitmen_pada IS NOT NULL AND NEW.komitmen_pada IS NOT OLD.komitmen_pada)
BEGIN SELECT RAISE(ABORT, 'jabatan tidak boleh diubah, akhiri lalu buat baru'); END;
CREATE TRIGGER IF NOT EXISTS pengurus_jabatan_utuh BEFORE DELETE ON pengurus_jabatan
BEGIN SELECT RAISE(ABORT, 'jabatan tidak boleh dihapus'); END;

CREATE TABLE IF NOT EXISTS usul_kursi (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  akun_id INTEGER NOT NULL REFERENCES akun(id) ON DELETE CASCADE,
  jenis TEXT NOT NULL CHECK (jenis IN ('kursi','komite')),
  unit TEXT CHECK (unit IS NULL OR length(unit) <= 80),
  nama TEXT NOT NULL CHECK (length(nama) BETWEEN 3 AND 160),
  alasan TEXT NOT NULL CHECK (length(alasan) BETWEEN 10 AND 1000),
  status TEXT NOT NULL DEFAULT 'diajukan' CHECK (status IN ('diajukan','ditinjau','diterima','ditolak','ditarik')),
  putusan TEXT CHECK (putusan IS NULL OR length(putusan) <= 1000),
  diputus_oleh INTEGER REFERENCES akun(id) ON DELETE SET NULL,
  diputus_pada INTEGER,
  dibuat INTEGER NOT NULL DEFAULT (unixepoch()),
  CHECK (status NOT IN ('diterima','ditolak') OR length(trim(COALESCE(putusan, ''))) > 0)
);
CREATE INDEX IF NOT EXISTS usul_kursi_akun ON usul_kursi (akun_id);

CREATE TABLE IF NOT EXISTS anggota_putusan (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  anggota_id TEXT NOT NULL,
  jenis TEXT NOT NULL CHECK (jenis IN ('nonaktif','berhenti')),
  asal TEXT NOT NULL CHECK (asal IN ('admin','anggota')),
  alasan TEXT NOT NULL CHECK (length(alasan) BETWEEN 10 AND 1000),
  batas_keberatan TEXT CHECK (batas_keberatan IS NULL OR batas_keberatan GLOB '[0-9][0-9][0-9][0-9]-[0-1][0-9]-[0-3][0-9]'),
  keberatan TEXT CHECK (keberatan IS NULL OR length(keberatan) <= 2000),
  keberatan_pada INTEGER,
  status TEXT NOT NULL DEFAULT 'diberitahukan' CHECK (status IN ('diberitahukan','keberatan','ditetapkan','dibatalkan')),
  putusan TEXT CHECK (putusan IS NULL OR length(putusan) <= 1000),
  diputus_oleh INTEGER REFERENCES akun(id) ON DELETE SET NULL,
  diputus_pada INTEGER,
  dibuat_oleh INTEGER REFERENCES akun(id) ON DELETE SET NULL,
  dibuat INTEGER NOT NULL DEFAULT (unixepoch()),
  CHECK (asal = 'anggota' OR batas_keberatan IS NOT NULL)
);
CREATE UNIQUE INDEX IF NOT EXISTS anggota_putusan_terbuka ON anggota_putusan (anggota_id) WHERE status IN ('diberitahukan','keberatan');
CREATE TRIGGER IF NOT EXISTS anggota_putusan_final BEFORE UPDATE ON anggota_putusan
WHEN OLD.status IN ('ditetapkan','dibatalkan') AND (NEW.status <> OLD.status OR NEW.alasan <> OLD.alasan OR NEW.putusan IS NOT OLD.putusan OR NEW.keberatan IS NOT OLD.keberatan)
BEGIN SELECT RAISE(ABORT, 'keputusan tidak boleh diubah'); END;
CREATE TRIGGER IF NOT EXISTS anggota_putusan_utuh BEFORE DELETE ON anggota_putusan
BEGIN SELECT RAISE(ABORT, 'keputusan tidak boleh dihapus'); END;

-- Acara suara yang pemilihnya pengurus saja (suara_acara.pemilih = 'akun'). Satu suara per orang dijaga PRIMARY KEY dan UNIQUE 0066.
CREATE TABLE IF NOT EXISTS suara_lingkup (
  acara_id INTEGER PRIMARY KEY REFERENCES suara_acara(id),
  lingkup TEXT NOT NULL CHECK (lingkup = 'pengurus')
);
