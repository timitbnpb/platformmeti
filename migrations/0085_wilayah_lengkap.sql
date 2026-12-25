-- 0085_wilayah_lengkap.sql (docs/perencanaan/RUANG-ACARA-WILAYAH.md R-11 sampai R-13). Idempoten; tanpa ALTER.
-- Bergantung pada muatan (0080).
-- Syarat pembentukan menempel pada meti_wilayah_ajuan (0015). Data wilayah tidak dihapus: disembunyikan atau ditarik.
CREATE TABLE IF NOT EXISTS wilayah_syarat (
  ajuan_id INTEGER NOT NULL REFERENCES meti_wilayah_ajuan(id) ON DELETE CASCADE,
  kode TEXT NOT NULL CHECK (kode IN ('anggota','cakupan','ketua','sekretaris','bendahara')),
  status TEXT NOT NULL DEFAULT 'belum' CHECK (status IN ('belum','terpenuhi','kurang')),
  bukti TEXT CHECK (bukti IS NULL OR length(bukti) BETWEEN 1 AND 500),
  diubah INTEGER NOT NULL DEFAULT (unixepoch()),
  oleh INTEGER REFERENCES akun(id) ON DELETE SET NULL,
  PRIMARY KEY (ajuan_id, kode)
);

CREATE TABLE IF NOT EXISTS wilayah_dokumen (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  kode_prov TEXT NOT NULL CHECK (length(kode_prov) = 2 AND kode_prov NOT GLOB '*[^0-9]*'),
  jenis TEXT NOT NULL CHECK (jenis IN ('sk','program','notulen','laporan','lainnya')),
  judul TEXT NOT NULL CHECK (length(judul) BETWEEN 3 AND 200),
  tanggal TEXT CHECK (tanggal IS NULL OR tanggal GLOB '[0-9][0-9][0-9][0-9]-[0-1][0-9]-[0-3][0-9]'),
  kunci TEXT UNIQUE CHECK (kunci IS NULL OR (kunci GLOB 'wilayah-dok/?*' AND length(kunci) <= 100)), -- NULL = judul tercatat, berkas belum diunggah
  ukuran INTEGER CHECK (ukuran IS NULL OR ukuran > 0),
  status TEXT NOT NULL DEFAULT 'tayang' CHECK (status IN ('tayang','ditarik')),
  alasan TEXT CHECK (alasan IS NULL OR length(alasan) <= 500),
  muatan_id INTEGER REFERENCES muatan(id),
  diubah INTEGER NOT NULL DEFAULT (unixepoch()),
  oleh INTEGER REFERENCES akun(id) ON DELETE SET NULL,
  CHECK (status = 'tayang' OR alasan IS NOT NULL),
  CHECK ((kunci IS NULL) = (ukuran IS NULL))
);
CREATE INDEX IF NOT EXISTS wilayah_dokumen_prov ON wilayah_dokumen (kode_prov, status, id);

CREATE TABLE IF NOT EXISTS wilayah_jabatan (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  kode_prov TEXT NOT NULL CHECK (length(kode_prov) = 2 AND kode_prov NOT GLOB '*[^0-9]*'),
  nama TEXT NOT NULL CHECK (length(nama) BETWEEN 2 AND 120),
  akun_id INTEGER REFERENCES akun(id) ON DELETE SET NULL,
  jabatan TEXT NOT NULL CHECK (length(jabatan) BETWEEN 2 AND 120),
  bidang TEXT CHECK (bidang IS NULL OR length(bidang) BETWEEN 1 AND 120),
  mulai TEXT NOT NULL CHECK (mulai GLOB '[0-9][0-9][0-9][0-9]-[0-1][0-9]-[0-3][0-9]'),
  selesai TEXT NOT NULL CHECK (selesai GLOB '[0-9][0-9][0-9][0-9]-[0-1][0-9]-[0-3][0-9]'),
  sk_id INTEGER REFERENCES wilayah_dokumen(id),
  tampil INTEGER NOT NULL DEFAULT 1 CHECK (tampil IN (0,1)),
  muatan_id INTEGER REFERENCES muatan(id),
  diubah INTEGER NOT NULL DEFAULT (unixepoch()),
  oleh INTEGER REFERENCES akun(id) ON DELETE SET NULL,
  CHECK (selesai > mulai)
);
CREATE INDEX IF NOT EXISTS wilayah_jabatan_prov ON wilayah_jabatan (kode_prov, tampil);
CREATE INDEX IF NOT EXISTS wilayah_jabatan_selesai ON wilayah_jabatan (selesai);

CREATE TABLE IF NOT EXISTS wilayah_laporan (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  kode_prov TEXT NOT NULL CHECK (length(kode_prov) = 2 AND kode_prov NOT GLOB '*[^0-9]*'),
  akun_id INTEGER REFERENCES akun(id) ON DELETE SET NULL,
  judul TEXT NOT NULL CHECK (length(judul) BETWEEN 3 AND 200),
  tanggal TEXT NOT NULL CHECK (tanggal GLOB '[0-9][0-9][0-9][0-9]-[0-1][0-9]-[0-3][0-9]'),
  tempat TEXT NOT NULL CHECK (length(tempat) BETWEEN 2 AND 160),
  ringkasan TEXT NOT NULL CHECK (length(ringkasan) BETWEEN 10 AND 2000),
  hasil TEXT CHECK (hasil IS NULL OR length(hasil) <= 2000),
  hadir INTEGER CHECK (hadir IS NULL OR hadir BETWEEN 0 AND 100000),
  tindak_lanjut TEXT CHECK (tindak_lanjut IS NULL OR length(tindak_lanjut) <= 1000),
  status TEXT NOT NULL DEFAULT 'menunggu' CHECK (status IN ('menunggu','disetujui','ditolak','ditarik')),
  alasan TEXT CHECK (alasan IS NULL OR length(alasan) <= 500),
  muatan_id INTEGER REFERENCES muatan(id),
  dibuat INTEGER NOT NULL DEFAULT (unixepoch()),
  diputus_pada INTEGER,
  diputus_oleh INTEGER REFERENCES akun(id) ON DELETE SET NULL,
  CHECK (status NOT IN ('ditolak','ditarik') OR alasan IS NOT NULL)
);
CREATE INDEX IF NOT EXISTS wilayah_laporan_prov ON wilayah_laporan (kode_prov, status, tanggal);

CREATE TABLE IF NOT EXISTS wilayah_laporan_berkas (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  laporan_id INTEGER NOT NULL REFERENCES wilayah_laporan(id) ON DELETE CASCADE,
  jenis TEXT NOT NULL CHECK (jenis IN ('foto','dokumen')),
  kunci TEXT NOT NULL UNIQUE CHECK (kunci GLOB 'wilayah-laporan/?*' AND length(kunci) <= 100),
  nama TEXT NOT NULL CHECK (length(nama) BETWEEN 1 AND 80),
  tipe TEXT NOT NULL CHECK (tipe IN ('image/jpeg','image/png','image/webp','application/pdf')),
  ukuran INTEGER NOT NULL CHECK (ukuran > 0),
  izin_tayang INTEGER NOT NULL DEFAULT 0 CHECK (izin_tayang IN (0,1)),
  CHECK (jenis <> 'foto' OR (izin_tayang = 1 AND tipe <> 'application/pdf'))
);
CREATE INDEX IF NOT EXISTS wilayah_laporan_berkas_lap ON wilayah_laporan_berkas (laporan_id);

CREATE TABLE IF NOT EXISTS wilayah_angka (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  kode_prov TEXT NOT NULL CHECK (length(kode_prov) = 2 AND kode_prov NOT GLOB '*[^0-9]*'),
  nama TEXT NOT NULL CHECK (length(nama) BETWEEN 2 AND 160),
  nilai REAL NOT NULL CHECK (typeof(nilai) IN ('real','integer')),
  satuan TEXT NOT NULL CHECK (length(satuan) BETWEEN 1 AND 40),
  tahun INTEGER NOT NULL CHECK (tahun BETWEEN 2000 AND 2100),
  sumber_url TEXT NOT NULL CHECK (sumber_url GLOB 'https://?*' AND length(sumber_url) <= 600),
  status TEXT NOT NULL DEFAULT 'tayang' CHECK (status IN ('tayang','ditarik')),
  muatan_id INTEGER REFERENCES muatan(id),
  diubah INTEGER NOT NULL DEFAULT (unixepoch()),
  oleh INTEGER REFERENCES akun(id) ON DELETE SET NULL,
  UNIQUE (kode_prov, nama, tahun)
);

-- Isu daerah (RANCANGAN-INDUK-100 butir 56): usulan, audiensi, jawaban, hasil. Tanpa nama orang; pihak = lembaga.
CREATE TABLE IF NOT EXISTS wilayah_isu (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  kode_prov TEXT NOT NULL CHECK (length(kode_prov) = 2 AND kode_prov NOT GLOB '*[^0-9]*'),
  judul TEXT NOT NULL CHECK (length(judul) BETWEEN 3 AND 200),
  uraian TEXT NOT NULL CHECK (length(uraian) BETWEEN 10 AND 2000),
  pihak TEXT CHECK (pihak IS NULL OR length(pihak) BETWEEN 2 AND 160),
  tahap TEXT NOT NULL DEFAULT 'usulan' CHECK (tahap IN ('usulan','audiensi','dijawab','selesai')),
  tanggal TEXT NOT NULL CHECK (tanggal GLOB '[0-9][0-9][0-9][0-9]-[0-1][0-9]-[0-3][0-9]'),
  tgl_audiensi TEXT CHECK (tgl_audiensi IS NULL OR tgl_audiensi GLOB '[0-9][0-9][0-9][0-9]-[0-1][0-9]-[0-3][0-9]'),
  jawaban TEXT CHECK (jawaban IS NULL OR length(jawaban) <= 2000),
  hasil TEXT CHECK (hasil IS NULL OR length(hasil) <= 2000),
  status TEXT NOT NULL DEFAULT 'tayang' CHECK (status IN ('tayang','ditarik')),
  alasan TEXT CHECK (alasan IS NULL OR length(alasan) <= 500),
  muatan_id INTEGER REFERENCES muatan(id),
  dibuat INTEGER NOT NULL DEFAULT (unixepoch()),
  diubah INTEGER NOT NULL DEFAULT (unixepoch()),
  oleh INTEGER REFERENCES akun(id) ON DELETE SET NULL,
  CHECK (status = 'tayang' OR alasan IS NOT NULL),
  CHECK (tahap NOT IN ('dijawab','selesai') OR jawaban IS NOT NULL),
  CHECK (tahap <> 'selesai' OR hasil IS NOT NULL)
);
CREATE INDEX IF NOT EXISTS wilayah_isu_prov ON wilayah_isu (kode_prov, status, tanggal);

-- Muat massal (tabel muatan, 0080): nilai meti_wilayah sebelum ditimpa, supaya muatan bisa dibatalkan utuh.
CREATE TABLE IF NOT EXISTS wilayah_muat_asal (
  muatan_id INTEGER NOT NULL REFERENCES muatan(id),
  kode_prov TEXT NOT NULL CHECK (length(kode_prov) = 2 AND kode_prov NOT GLOB '*[^0-9]*'),
  sebelum TEXT CHECK (sebelum IS NULL OR json_valid(sebelum)), -- NULL = baris provinsi belum ada
  PRIMARY KEY (muatan_id, kode_prov)
);
CREATE INDEX IF NOT EXISTS wilayah_jabatan_muatan ON wilayah_jabatan (muatan_id);
CREATE INDEX IF NOT EXISTS wilayah_laporan_muatan ON wilayah_laporan (muatan_id);
