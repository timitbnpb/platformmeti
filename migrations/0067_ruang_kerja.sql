-- 0067_ruang_kerja.sql: manajemen organisasi: tugas, KPI per orang, pendataan, dan verifikasi. Idempoten. D1 hanya lewat hak.js.
-- Angka KPI dan isian pendataan baru dihitung sesudah disahkan ORANG LAIN (dipaksa CHECK). Catatan tugas hanya bertambah.
CREATE TABLE IF NOT EXISTS rk_kpi (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nama TEXT NOT NULL CHECK (length(nama) BETWEEN 3 AND 160),
  akun_id INTEGER NOT NULL REFERENCES akun(id),
  satuan TEXT NOT NULL CHECK (length(satuan) BETWEEN 1 AND 40),
  sasaran REAL NOT NULL CHECK (sasaran > 0),
  arah TEXT NOT NULL DEFAULT 'naik' CHECK (arah IN ('naik','turun')),
  mulai TEXT NOT NULL CHECK (mulai GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'),
  tenggat TEXT NOT NULL CHECK (tenggat GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'),
  cara_ukur TEXT NOT NULL CHECK (length(cara_ukur) BETWEEN 5 AND 500),
  aktif INTEGER NOT NULL DEFAULT 1 CHECK (aktif IN (0,1)),
  dibuat INTEGER NOT NULL DEFAULT (unixepoch()),
  dibuat_oleh INTEGER NOT NULL REFERENCES akun(id),
  CHECK (tenggat >= mulai)
);
CREATE INDEX IF NOT EXISTS rk_kpi_akun ON rk_kpi (akun_id, aktif);
CREATE TABLE IF NOT EXISTS rk_capaian (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  kpi_id INTEGER NOT NULL REFERENCES rk_kpi(id),
  akun_id INTEGER NOT NULL REFERENCES akun(id),
  tanggal TEXT NOT NULL CHECK (tanggal GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'),
  nilai REAL NOT NULL CHECK (nilai >= 0),
  bukti_url TEXT NOT NULL CHECK (bukti_url GLOB 'https://*' AND length(bukti_url) <= 600),
  status TEXT NOT NULL DEFAULT 'baru' CHECK (status IN ('baru','sah','tolak')),
  catatan TEXT CHECK (catatan IS NULL OR length(catatan) <= 500),
  diputus_oleh INTEGER REFERENCES akun(id),
  diputus_pada INTEGER,
  dibuat INTEGER NOT NULL DEFAULT (unixepoch()),
  CHECK (status = 'baru' OR (diputus_oleh IS NOT NULL AND diputus_oleh <> akun_id)),
  CHECK (status <> 'tolak' OR catatan IS NOT NULL)
);
CREATE INDEX IF NOT EXISTS rk_capaian_kpi ON rk_capaian (kpi_id, status, tanggal DESC);
CREATE TABLE IF NOT EXISTS rk_tugas (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  judul TEXT NOT NULL CHECK (length(judul) BETWEEN 3 AND 160),
  uraian TEXT CHECK (uraian IS NULL OR length(uraian) <= 2000),
  bidang TEXT CHECK (bidang IS NULL OR bidang IN ('organisasi','advokasi','sdm','pendanaan','umkm','esg','komunikasi','internasional','data')),
  akun_id INTEGER NOT NULL REFERENCES akun(id),
  kpi_id INTEGER REFERENCES rk_kpi(id),
  prioritas TEXT NOT NULL DEFAULT 'sedang' CHECK (prioritas IN ('tinggi','sedang','rendah')),
  mulai TEXT NOT NULL CHECK (mulai GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'),
  tenggat TEXT NOT NULL CHECK (tenggat GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'),
  status TEXT NOT NULL DEFAULT 'rencana' CHECK (status IN ('rencana','jalan','tinjau','selesai','batal')),
  kemajuan INTEGER NOT NULL DEFAULT 0 CHECK (kemajuan BETWEEN 0 AND 100),
  dibuat INTEGER NOT NULL DEFAULT (unixepoch()),
  diubah INTEGER NOT NULL DEFAULT (unixepoch()),
  dibuat_oleh INTEGER NOT NULL REFERENCES akun(id),
  CHECK (tenggat >= mulai)
);
CREATE INDEX IF NOT EXISTS rk_tugas_akun ON rk_tugas (akun_id, status, tenggat);
CREATE TABLE IF NOT EXISTS rk_catatan (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  tugas_id INTEGER NOT NULL REFERENCES rk_tugas(id),
  akun_id INTEGER NOT NULL REFERENCES akun(id),
  status TEXT NOT NULL CHECK (status IN ('rencana','jalan','tinjau','selesai','batal')),
  kemajuan INTEGER NOT NULL CHECK (kemajuan BETWEEN 0 AND 100),
  isi TEXT CHECK (isi IS NULL OR length(isi) <= 1000),
  bukti_url TEXT CHECK (bukti_url IS NULL OR (bukti_url GLOB 'https://*' AND length(bukti_url) <= 600)),
  dibuat INTEGER NOT NULL DEFAULT (unixepoch())
);
CREATE INDEX IF NOT EXISTS rk_catatan_tugas ON rk_catatan (tugas_id, id);
CREATE TRIGGER IF NOT EXISTS rk_catatan_tetap BEFORE UPDATE ON rk_catatan BEGIN SELECT RAISE(ABORT, 'rk_catatan tidak boleh diubah'); END;
CREATE TRIGGER IF NOT EXISTS rk_catatan_utuh BEFORE DELETE ON rk_catatan BEGIN SELECT RAISE(ABORT, 'rk_catatan tidak boleh dihapus'); END;
-- Pendataan: kolom = [{ "nama", "jenis": teks|angka|tanggal|tautan, "wajib" }], beku sejak dibuat.
CREATE TABLE IF NOT EXISTS rk_data (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  judul TEXT NOT NULL CHECK (length(judul) BETWEEN 3 AND 160),
  petunjuk TEXT NOT NULL CHECK (length(petunjuk) BETWEEN 5 AND 1500),
  kolom TEXT NOT NULL CHECK (json_valid(kolom) AND json_type(kolom) = 'array' AND json_array_length(kolom) BETWEEN 1 AND 12 AND length(kolom) <= 2000),
  sasaran INTEGER CHECK (sasaran IS NULL OR sasaran BETWEEN 1 AND 100000),
  tenggat TEXT NOT NULL CHECK (tenggat GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'),
  terbuka INTEGER NOT NULL DEFAULT 1 CHECK (terbuka IN (0,1)),
  dibuat INTEGER NOT NULL DEFAULT (unixepoch()),
  dibuat_oleh INTEGER NOT NULL REFERENCES akun(id)
);
CREATE TABLE IF NOT EXISTS rk_isian (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  data_id INTEGER NOT NULL REFERENCES rk_data(id),
  akun_id INTEGER NOT NULL REFERENCES akun(id),
  isi TEXT NOT NULL CHECK (json_valid(isi) AND json_type(isi) = 'array' AND length(isi) <= 6000),
  sumber_url TEXT NOT NULL CHECK (sumber_url GLOB 'https://*' AND length(sumber_url) <= 600),
  status TEXT NOT NULL DEFAULT 'baru' CHECK (status IN ('baru','sah','tolak')),
  catatan TEXT CHECK (catatan IS NULL OR length(catatan) <= 500),
  diputus_oleh INTEGER REFERENCES akun(id),
  diputus_pada INTEGER,
  dibuat INTEGER NOT NULL DEFAULT (unixepoch()),
  CHECK (status = 'baru' OR (diputus_oleh IS NOT NULL AND diputus_oleh <> akun_id)),
  CHECK (status <> 'tolak' OR catatan IS NOT NULL)
);
CREATE INDEX IF NOT EXISTS rk_isian_data ON rk_isian (data_id, status, id DESC);
CREATE TRIGGER IF NOT EXISTS rk_isian_terbuka BEFORE INSERT ON rk_isian
WHEN NOT EXISTS (SELECT 1 FROM rk_data WHERE id = NEW.data_id AND terbuka = 1)
BEGIN SELECT RAISE(ABORT, 'rk_isian tidak boleh: pendataan sudah ditutup'); END;
