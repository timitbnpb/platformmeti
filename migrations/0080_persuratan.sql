-- 0080_persuratan.sql: register surat bernomor, surat masuk, disposisi, berkas, templat salinan, dan muatan (docs/perencanaan/SURAT-ANGGOTA-UNIT.md §2). Idempoten.
-- D1 hanya lewat src/hak/persuratan.js. Nomor diberi server, satu deret per kode dan tahun.

-- muatan dipakai bersama 0080, 0081, dan 0082.
CREATE TABLE IF NOT EXISTS muatan (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  jenis TEXT NOT NULL CHECK (length(jenis) BETWEEN 1 AND 40),
  nama_berkas TEXT NOT NULL CHECK (length(nama_berkas) BETWEEN 1 AND 160),
  sha256 TEXT NOT NULL CHECK (length(sha256) = 64),
  jumlah INTEGER NOT NULL CHECK (jumlah >= 0),
  status TEXT NOT NULL DEFAULT 'aktif' CHECK (status IN ('aktif','dibatalkan')),
  oleh INTEGER NOT NULL REFERENCES akun(id),
  dibuat INTEGER NOT NULL DEFAULT (unixepoch()),
  dibatalkan INTEGER
);
CREATE INDEX IF NOT EXISTS muatan_jenis ON muatan (jenis, id);

CREATE TABLE IF NOT EXISTS srt_deret (
  kode TEXT PRIMARY KEY CHECK (length(kode) BETWEEN 1 AND 12),
  nama TEXT NOT NULL,
  pola TEXT NOT NULL CHECK (instr(pola, '{urut}') > 0),
  lebar INTEGER NOT NULL DEFAULT 4 CHECK (lebar BETWEEN 1 AND 8),
  aktif INTEGER NOT NULL DEFAULT 1 CHECK (aktif IN (0,1))
);
INSERT OR IGNORE INTO srt_deret (kode, nama, pola) VALUES
  ('KU', 'Surat Ketua Umum', '{urut}/METI-KU/{romawi}/{tahun}'),
  ('EXE', 'Surat eksekutif', '{urut}/METI-EXE/{romawi}/{tahun}'),
  ('ACARA', 'Surat panitia acara', '{urut}/METI-INDOEBTKE/{romawi}/{tahun}'),
  ('SK', 'Surat keputusan', '{urut}/SK/METI/{romawi}/{tahun}'),
  ('DISP', 'Disposisi', '{urut} DISP KU/{tahun}'),
  ('NTL', 'Notulen', '{urut}/NTL/METI/{romawi}/{tahun}'),
  ('AGD', 'Agenda surat masuk', '{urut}/AGD/{tahun}');

CREATE TABLE IF NOT EXISTS srt_nomor (
  kode TEXT NOT NULL REFERENCES srt_deret(kode),
  tahun INTEGER NOT NULL CHECK (tahun BETWEEN 1999 AND 2100),
  terakhir INTEGER NOT NULL CHECK (terakhir >= 0),
  PRIMARY KEY (kode, tahun)
);

CREATE TABLE IF NOT EXISTS srt_keluar (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  deret TEXT REFERENCES srt_deret(kode),
  jenis TEXT NOT NULL CHECK (jenis IN ('surat','undangan','permohonan','tugas','sk','notulen','rundown','lain')),
  nomor TEXT UNIQUE CHECK (nomor IS NULL OR length(nomor) BETWEEN 1 AND 80),
  urut INTEGER,
  tahun INTEGER,
  tanggal TEXT CHECK (tanggal IS NULL OR tanggal GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'),
  perihal TEXT NOT NULL CHECK (length(perihal) BETWEEN 1 AND 300),
  kepada TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(kepada)),
  tembusan TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(tembusan)),
  isi TEXT NOT NULL DEFAULT '{}' CHECK (json_valid(isi) AND length(isi) <= 30000),
  teks TEXT CHECK (teks IS NULL OR length(teks) <= 40000),
  templat TEXT CHECK (templat IS NULL OR length(templat) <= 60),
  penanda TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(penanda)),
  sifat TEXT NOT NULL DEFAULT 'biasa' CHECK (sifat IN ('biasa','penting','segera','rahasia')),
  akses TEXT NOT NULL DEFAULT 'admin' CHECK (akses IN ('admin','pengurus')),
  acara TEXT CHECK (acara IS NULL OR length(acara) <= 120),
  unit TEXT CHECK (unit IS NULL OR length(unit) <= 80),
  status TEXT NOT NULL DEFAULT 'draf' CHECK (status IN ('draf','diperiksa','bernomor','terkirim','dijawab','batal')),
  perlu_jawab INTEGER NOT NULL DEFAULT 0 CHECK (perlu_jawab IN (0,1)),
  batas_jawab TEXT,
  jawaban_id INTEGER,
  asal TEXT NOT NULL DEFAULT 'sistem' CHECK (asal IN ('sistem','lama')),
  muatan_id INTEGER REFERENCES muatan(id),
  versi INTEGER NOT NULL DEFAULT 1,
  alasan_batal TEXT CHECK (alasan_batal IS NULL OR length(alasan_batal) <= 500),
  pembuat INTEGER NOT NULL REFERENCES akun(id),
  penyunting INTEGER NOT NULL REFERENCES akun(id), -- penulis isi terakhir; tidak memeriksa sendiri
  pemeriksa INTEGER REFERENCES akun(id),
  diperiksa_pada INTEGER,
  bernomor_pada INTEGER,
  tgl_kirim TEXT,
  cara_kirim TEXT CHECK (cara_kirim IS NULL OR length(cara_kirim) <= 80),
  dijawab_pada INTEGER,
  dibatalkan_pada INTEGER,
  dibuat INTEGER NOT NULL DEFAULT (unixepoch()),
  diubah INTEGER,
  CHECK (status NOT IN ('bernomor','terkirim','dijawab') OR (nomor IS NOT NULL AND tanggal IS NOT NULL)),
  CHECK (status <> 'batal' OR length(trim(COALESCE(alasan_batal, ''))) > 0),
  CHECK (asal = 'lama' OR deret IS NOT NULL),
  CHECK (asal = 'lama' OR status NOT IN ('terkirim','dijawab') OR (tgl_kirim IS NOT NULL AND cara_kirim IS NOT NULL))
);
CREATE INDEX IF NOT EXISTS srt_keluar_tanggal ON srt_keluar (tanggal, id);
CREATE INDEX IF NOT EXISTS srt_keluar_muatan ON srt_keluar (muatan_id);

CREATE TABLE IF NOT EXISTS srt_masuk (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  agenda TEXT CHECK (agenda IS NULL OR length(agenda) <= 40),
  pengirim TEXT NOT NULL CHECK (length(pengirim) BETWEEN 1 AND 200),
  nomor TEXT CHECK (nomor IS NULL OR length(nomor) <= 80),
  tanggal TEXT CHECK (tanggal IS NULL OR tanggal GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'),
  diterima TEXT NOT NULL CHECK (diterima GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'),
  perihal TEXT NOT NULL CHECK (length(perihal) BETWEEN 1 AND 300),
  jenis TEXT CHECK (jenis IS NULL OR length(jenis) <= 40),
  sifat TEXT NOT NULL DEFAULT 'biasa' CHECK (sifat IN ('biasa','penting','segera','rahasia')),
  ringkas TEXT CHECK (ringkas IS NULL OR length(ringkas) <= 2000),
  perlu_jawab INTEGER NOT NULL DEFAULT 0 CHECK (perlu_jawab IN (0,1)),
  batas_jawab TEXT,
  status TEXT NOT NULL DEFAULT 'diterima' CHECK (status IN ('diterima','didisposisi','selesai')),
  balasan_id INTEGER REFERENCES srt_keluar(id),
  hasil TEXT CHECK (hasil IS NULL OR length(hasil) <= 1000),
  akses TEXT NOT NULL DEFAULT 'admin' CHECK (akses IN ('admin','pengurus')),
  muatan_id INTEGER REFERENCES muatan(id),
  pembuat INTEGER NOT NULL REFERENCES akun(id),
  dibuat INTEGER NOT NULL DEFAULT (unixepoch()),
  diubah INTEGER,
  CHECK (status <> 'selesai' OR length(trim(COALESCE(hasil, ''))) > 0)
);
CREATE INDEX IF NOT EXISTS srt_masuk_diterima ON srt_masuk (diterima, id);
CREATE INDEX IF NOT EXISTS srt_masuk_muatan ON srt_masuk (muatan_id);

CREATE TABLE IF NOT EXISTS srt_disposisi (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  masuk_id INTEGER NOT NULL REFERENCES srt_masuk(id),
  nomor TEXT NOT NULL UNIQUE,
  kepada_akun INTEGER REFERENCES akun(id) ON DELETE SET NULL,
  kepada_nama TEXT NOT NULL CHECK (length(kepada_nama) BETWEEN 2 AND 160),
  isi TEXT NOT NULL CHECK (length(isi) BETWEEN 2 AND 1000),
  batas TEXT,
  status TEXT NOT NULL DEFAULT 'baru' CHECK (status IN ('baru','dikerjakan','selesai')),
  hasil TEXT CHECK (hasil IS NULL OR length(hasil) <= 1000),
  oleh INTEGER NOT NULL REFERENCES akun(id),
  waktu INTEGER NOT NULL DEFAULT (unixepoch()),
  diubah INTEGER,
  CHECK (status <> 'selesai' OR length(trim(COALESCE(hasil, ''))) > 0)
);
CREATE INDEX IF NOT EXISTS srt_disposisi_masuk ON srt_disposisi (masuk_id);
CREATE INDEX IF NOT EXISTS srt_disposisi_akun ON srt_disposisi (kepada_akun, status);

CREATE TABLE IF NOT EXISTS srt_berkas (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  induk TEXT NOT NULL CHECK (induk IN ('keluar','masuk')),
  induk_id INTEGER NOT NULL,
  kunci TEXT NOT NULL UNIQUE CHECK (kunci GLOB 'surat/*'),
  nama TEXT NOT NULL CHECK (length(nama) BETWEEN 1 AND 160),
  tipe TEXT NOT NULL CHECK (tipe IN ('pdf','docx','png','jpg','webp')),
  ukuran INTEGER NOT NULL CHECK (ukuran BETWEEN 1 AND 15728640),
  sha256 TEXT NOT NULL CHECK (length(sha256) = 64),
  label TEXT NOT NULL CHECK (label IN ('surat','lampiran','bukti')),
  versi INTEGER NOT NULL DEFAULT 1,
  oleh INTEGER NOT NULL REFERENCES akun(id),
  waktu INTEGER NOT NULL DEFAULT (unixepoch())
);
CREATE INDEX IF NOT EXISTS srt_berkas_induk ON srt_berkas (induk, induk_id);

CREATE TABLE IF NOT EXISTS srt_templat (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  kode TEXT NOT NULL CHECK (length(kode) BETWEEN 2 AND 40),
  jenis TEXT NOT NULL,
  judul TEXT NOT NULL CHECK (length(judul) BETWEEN 2 AND 160),
  isi TEXT NOT NULL CHECK (length(isi) BETWEEN 1 AND 20000),
  medan TEXT NOT NULL CHECK (json_valid(medan) AND length(medan) <= 8000),
  versi INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'aktif' CHECK (status IN ('aktif','arsip')),
  oleh INTEGER NOT NULL REFERENCES akun(id),
  dibuat INTEGER NOT NULL DEFAULT (unixepoch()),
  UNIQUE (kode, versi)
);

-- Nomor tidak pernah mundur, diubah, atau dipakai ulang.
CREATE TRIGGER IF NOT EXISTS srt_nomor_maju
BEFORE UPDATE ON srt_nomor
WHEN NEW.terakhir < OLD.terakhir OR NEW.kode <> OLD.kode OR NEW.tahun <> OLD.tahun
BEGIN SELECT RAISE(ABORT, 'nomor tidak boleh mundur'); END;

CREATE TRIGGER IF NOT EXISTS srt_nomor_tanpa_hapus
BEFORE DELETE ON srt_nomor
BEGIN SELECT RAISE(ABORT, 'deret nomor tidak boleh dihapus'); END;

-- Surat bernomor dari sistem: nomor, tanggal, perihal, penerima, dan isi beku. Surat batal final.
CREATE TRIGGER IF NOT EXISTS srt_keluar_beku
BEFORE UPDATE ON srt_keluar
WHEN OLD.nomor IS NOT NULL AND OLD.asal = 'sistem' AND (NEW.nomor IS NOT OLD.nomor OR NEW.urut IS NOT OLD.urut OR NEW.tahun IS NOT OLD.tahun
  OR NEW.tanggal IS NOT OLD.tanggal OR NEW.perihal IS NOT OLD.perihal OR NEW.kepada IS NOT OLD.kepada OR NEW.tembusan IS NOT OLD.tembusan
  OR NEW.isi IS NOT OLD.isi OR NEW.teks IS NOT OLD.teks OR NEW.templat IS NOT OLD.templat OR NEW.penanda IS NOT OLD.penanda
  OR NEW.deret IS NOT OLD.deret OR NEW.jenis IS NOT OLD.jenis OR NEW.asal IS NOT OLD.asal)
BEGIN SELECT RAISE(ABORT, 'surat bernomor tidak boleh diubah'); END;

CREATE TRIGGER IF NOT EXISTS srt_keluar_status
BEFORE UPDATE ON srt_keluar
WHEN (OLD.status = 'batal' AND NEW.status <> 'batal') OR (OLD.status IN ('bernomor','terkirim','dijawab') AND NEW.status IN ('draf','diperiksa'))
  OR (OLD.status IN ('terkirim','dijawab') AND NEW.status = 'bernomor') OR (OLD.status = 'dijawab' AND NEW.status = 'terkirim')
BEGIN SELECT RAISE(ABORT, 'status surat tidak boleh mundur'); END;

CREATE TRIGGER IF NOT EXISTS srt_keluar_tanpa_hapus
BEFORE DELETE ON srt_keluar
WHEN OLD.asal = 'sistem'
BEGIN SELECT RAISE(ABORT, 'surat tidak boleh dihapus, batalkan'); END;
