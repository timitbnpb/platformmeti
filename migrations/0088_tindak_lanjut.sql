-- 0088_tindak_lanjut.sql (RANCANGAN-INDUK-100 butir 9, 43, 46, 89, 94; SURAT-ANGGOTA-UNIT.md §8): tugas tindak lanjut di atas program kerja,
-- pengajuan percontohan, penanda draf berita dari laporan, dan pertanyaan ke pakar. Idempoten; tanpa ALTER. D1 hanya lewat src/hak/tindak_lanjut.js.

-- Tugas = baris proker (tenggat = proker.selesai) + penanggung jawab dan asalnya. Tidak ada tabel tugas kedua.
CREATE TABLE IF NOT EXISTS proker_tl (
  proker_id INTEGER PRIMARY KEY REFERENCES proker(id) ON DELETE CASCADE,
  sumber_jenis TEXT NOT NULL CHECK (sumber_jenis IN ('notulen','rapat','acara','mou','lain')),
  sumber_id TEXT CHECK (sumber_id IS NULL OR length(sumber_id) BETWEEN 1 AND 80),
  pj TEXT NOT NULL CHECK (length(pj) BETWEEN 2 AND 160),
  pj_akun INTEGER REFERENCES akun(id) ON DELETE SET NULL,
  dibuat INTEGER NOT NULL DEFAULT (unixepoch())
);
CREATE INDEX IF NOT EXISTS proker_tl_sumber ON proker_tl (sumber_jenis, sumber_id);
CREATE INDEX IF NOT EXISTS proker_tl_pj ON proker_tl (pj_akun);

CREATE TABLE IF NOT EXISTS percontohan (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  unit TEXT NOT NULL CHECK (length(unit) BETWEEN 2 AND 30),
  judul TEXT NOT NULL CHECK (length(judul) BETWEEN 3 AND 200),
  uraian TEXT NOT NULL CHECK (length(uraian) BETWEEN 10 AND 4000),
  lokasi TEXT CHECK (lokasi IS NULL OR length(lokasi) <= 160),
  akun_id INTEGER REFERENCES akun(id) ON DELETE SET NULL,
  dibuat INTEGER NOT NULL DEFAULT (unixepoch())
);
CREATE INDEX IF NOT EXISTS percontohan_unit ON percontohan (unit);
CREATE INDEX IF NOT EXISTS percontohan_akun ON percontohan (akun_id);

-- Status hanya bertambah: status kini = baris riwayat terakhir.
CREATE TABLE IF NOT EXISTS percontohan_riwayat (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  percontohan_id INTEGER NOT NULL REFERENCES percontohan(id),
  status TEXT NOT NULL CHECK (status IN ('diterima','dinilai','dicoba','selesai','ditolak')),
  alasan TEXT CHECK (alasan IS NULL OR length(alasan) <= 1000),
  oleh INTEGER,
  waktu INTEGER NOT NULL DEFAULT (unixepoch()),
  CHECK (status <> 'ditolak' OR length(trim(COALESCE(alasan, ''))) > 0)
);
CREATE INDEX IF NOT EXISTS percontohan_riwayat_induk ON percontohan_riwayat (percontohan_id, id);
CREATE TRIGGER IF NOT EXISTS percontohan_riwayat_urut BEFORE INSERT ON percontohan_riwayat
WHEN NOT CASE COALESCE((SELECT status FROM percontohan_riwayat WHERE percontohan_id = NEW.percontohan_id ORDER BY id DESC LIMIT 1), '')
  WHEN '' THEN NEW.status = 'diterima'
  WHEN 'diterima' THEN NEW.status IN ('dinilai','ditolak')
  WHEN 'dinilai' THEN NEW.status IN ('dicoba','ditolak')
  WHEN 'dicoba' THEN NEW.status IN ('selesai','ditolak')
  ELSE 0 END
BEGIN SELECT RAISE(ABORT, 'urutan status percontohan tidak boleh'); END;
CREATE TRIGGER IF NOT EXISTS percontohan_riwayat_tetap BEFORE UPDATE ON percontohan_riwayat
BEGIN SELECT RAISE(ABORT, 'riwayat percontohan tidak boleh diubah'); END;
CREATE TRIGGER IF NOT EXISTS percontohan_riwayat_utuh BEFORE DELETE ON percontohan_riwayat
BEGIN SELECT RAISE(ABORT, 'riwayat percontohan tidak boleh dihapus'); END;

-- Satu draf berita per laporan atau risalah; dibuang bila beritanya dihapus.
CREATE TABLE IF NOT EXISTS berita_draf (
  sumber_jenis TEXT NOT NULL CHECK (sumber_jenis IN ('wilayah_laporan','risalah')),
  sumber_id INTEGER NOT NULL,
  berita_id INTEGER NOT NULL REFERENCES berita_meti(id) ON DELETE CASCADE,
  oleh INTEGER REFERENCES akun(id) ON DELETE SET NULL,
  dibuat INTEGER NOT NULL DEFAULT (unixepoch()),
  PRIMARY KEY (sumber_jenis, sumber_id)
) WITHOUT ROWID;

CREATE TABLE IF NOT EXISTS pakar_tanya (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  penanya INTEGER NOT NULL REFERENCES akun(id) ON DELETE CASCADE,
  isi TEXT NOT NULL CHECK (length(isi) BETWEEN 10 AND 2000),
  jenis TEXT CHECK (jenis IS NULL OR jenis IN ('berita','siaran','isu','regulasi','proyek')),
  sasaran_id TEXT CHECK (sasaran_id IS NULL OR length(sasaran_id) BETWEEN 1 AND 100),
  pakar INTEGER REFERENCES akun(id) ON DELETE SET NULL,
  batas TEXT CHECK (batas IS NULL OR batas GLOB '[0-9][0-9][0-9][0-9]-[0-1][0-9]-[0-3][0-9]'),
  diteruskan_oleh INTEGER REFERENCES akun(id) ON DELETE SET NULL,
  diteruskan INTEGER,
  dibuat INTEGER NOT NULL DEFAULT (unixepoch()),
  CHECK ((jenis IS NULL) = (sasaran_id IS NULL)),
  CHECK (pakar IS NULL OR pakar <> penanya)
);
CREATE INDEX IF NOT EXISTS pakar_tanya_pakar ON pakar_tanya (pakar);
CREATE INDEX IF NOT EXISTS pakar_tanya_penanya ON pakar_tanya (penanya);
CREATE INDEX IF NOT EXISTS pakar_tanya_sasaran ON pakar_tanya (jenis, sasaran_id);

CREATE TABLE IF NOT EXISTS pakar_jawab (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  tanya_id INTEGER NOT NULL REFERENCES pakar_tanya(id) ON DELETE CASCADE,
  pakar INTEGER NOT NULL,
  isi TEXT NOT NULL CHECK (length(isi) BETWEEN 10 AND 6000),
  dibuat INTEGER NOT NULL DEFAULT (unixepoch()),
  putusan TEXT CHECK (putusan IS NULL OR putusan IN ('setuju','tolak')),
  alasan TEXT CHECK (alasan IS NULL OR length(alasan) <= 500),
  diputus_oleh INTEGER,
  diputus INTEGER,
  CHECK (putusan IS NOT 'tolak' OR length(trim(COALESCE(alasan, ''))) > 0)
);
-- Paling banyak satu jawaban yang menunggu atau disetujui; sesudah ditolak pakar boleh menjawab lagi.
CREATE UNIQUE INDEX IF NOT EXISTS pakar_jawab_satu ON pakar_jawab (tanya_id) WHERE putusan IS NULL OR putusan = 'setuju';
CREATE TRIGGER IF NOT EXISTS pakar_jawab_beku BEFORE UPDATE ON pakar_jawab
WHEN OLD.putusan IS NOT NULL OR NEW.isi IS NOT OLD.isi OR NEW.tanya_id <> OLD.tanya_id OR NEW.pakar <> OLD.pakar
BEGIN SELECT RAISE(ABORT, 'jawaban pakar tidak boleh diubah'); END;
