-- 0081 keanggotaan (SURAT-ANGGOTA-UNIT.md): basis anggota di D1, calon, angka resmi, undangan akun, tagihan, hak suara, manfaat mitra, peran, calon pengurus dan SK.
-- Isi hanya lewat layar "Muat data" dan rute admin; tidak ada baris bawaan. muatan(id) dibuat 0080.

CREATE TABLE IF NOT EXISTS anggota_basis (
  id TEXT PRIMARY KEY CHECK (length(id) BETWEEN 1 AND 80),
  no_anggota TEXT,
  nama TEXT NOT NULL CHECK (length(nama) BETWEEN 1 AND 200),
  gelar_depan TEXT, gelar_belakang TEXT,
  jenis TEXT CHECK (jenis IS NULL OR jenis IN ('individu','utama','perusahaan','organisasi','koperasi','baru-registrasi')),
  status TEXT CHECK (status IS NULL OR status IN ('aktif','pasif','nonaktif','tidak-ditemukan','wafat')),
  instansi TEXT, jabatan TEXT,
  surel TEXT COLLATE NOCASE, telepon TEXT, situs TEXT,
  provinsi TEXT, wilayah TEXT,
  tahun_masuk INTEGER CHECK (tahun_masuk IS NULL OR tahun_masuk BETWEEN 1999 AND 2100),
  iuran TEXT NOT NULL DEFAULT '{}' CHECK (json_valid(iuran)),
  kirim TEXT,
  tanda TEXT CHECK (tanda IS NULL OR tanda IN ('ganda','bukan-orang','hapus')),
  ganda_dari TEXT,
  catatan TEXT CHECK (catatan IS NULL OR length(catatan) <= 500),
  akun_id INTEGER REFERENCES akun(id) ON DELETE SET NULL,
  muatan_id INTEGER,
  dijaga INTEGER NOT NULL DEFAULT 0 CHECK (dijaga IN (0,1)),  -- 1 = memuat suntingan admin sebelum D1; muat ulang tidak menimpa
  sebelum TEXT CHECK (sebelum IS NULL OR json_valid(sebelum)), -- isi sebelum muatan terakhir, untuk pembatalan
  dibuat INTEGER NOT NULL DEFAULT (unixepoch()),
  diubah INTEGER                                               -- terisi = disunting admin
);
CREATE INDEX IF NOT EXISTS anggota_basis_no ON anggota_basis (no_anggota);
CREATE INDEX IF NOT EXISTS anggota_basis_surel ON anggota_basis (surel);
CREATE INDEX IF NOT EXISTS anggota_basis_akun ON anggota_basis (akun_id);
CREATE INDEX IF NOT EXISTS anggota_basis_muatan ON anggota_basis (muatan_id);

CREATE TABLE IF NOT EXISTS anggota_calon (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nama TEXT NOT NULL CHECK (length(nama) BETWEEN 2 AND 120),
  gelar_depan TEXT, gelar_belakang TEXT, jabatan TEXT, unit TEXT,
  prioritas TEXT CHECK (prioritas IS NULL OR prioritas IN ('A','B','C','D')),
  no_usulan TEXT, surel TEXT, telepon TEXT,
  status TEXT NOT NULL DEFAULT 'menunggu' CHECK (status IN ('menunggu','dihubungi','mengisi','terdaftar','ditolak')),
  alasan TEXT CHECK (alasan IS NULL OR length(alasan) <= 300),
  tautan_hash TEXT UNIQUE, tautan_sampai INTEGER,
  pendaftaran_id INTEGER,  -- tanpa REFERENCES: 0023 mengganti nama pendaftaran saat migrasi diulang dan rujukannya ikut pindah
  muatan_id INTEGER,
  waktu INTEGER NOT NULL DEFAULT (unixepoch()),
  diubah INTEGER,
  CHECK (status <> 'ditolak' OR alasan IS NOT NULL)
);

CREATE TABLE IF NOT EXISTS anggota_angka (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  tanggal TEXT NOT NULL,
  terdaftar INTEGER NOT NULL CHECK (terdaftar >= 0),
  aktif INTEGER NOT NULL CHECK (aktif >= 0 AND aktif <= terdaftar),
  rinci TEXT NOT NULL DEFAULT '{}' CHECK (json_valid(rinci)),
  definisi TEXT NOT NULL CHECK (length(definisi) BETWEEN 20 AND 1000),
  oleh INTEGER REFERENCES akun(id) ON DELETE SET NULL,
  dibuat INTEGER NOT NULL DEFAULT (unixepoch())
);

-- Status undangan akun massal: belum dikirim, dikirim, dibuka; "aktif" dibaca dari akun.status.
CREATE TABLE IF NOT EXISTS anggota_undangan (
  akun_id INTEGER PRIMARY KEY REFERENCES akun(id) ON DELETE CASCADE,
  dibuat INTEGER NOT NULL DEFAULT (unixepoch()),
  dikirim_pada INTEGER, dibuka_pada INTEGER,
  kali INTEGER NOT NULL DEFAULT 1,
  oleh INTEGER REFERENCES akun(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS iuran_tagihan (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nomor TEXT NOT NULL UNIQUE,
  anggota_id TEXT NOT NULL,
  akun_id INTEGER REFERENCES akun(id) ON DELETE SET NULL,
  tahun INTEGER NOT NULL CHECK (tahun BETWEEN 2020 AND 2100),
  kategori TEXT NOT NULL,
  nominal INTEGER NOT NULL CHECK (nominal > 0),
  jatuh_tempo TEXT CHECK (jatuh_tempo IS NULL OR jatuh_tempo GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'),
  status TEXT NOT NULL DEFAULT 'terbuka' CHECK (status IN ('terbuka','menunggu','lunas','dibatalkan')),
  bayar_id INTEGER,
  bukti_kunci TEXT,
  dibayar_pada TEXT CHECK (dibayar_pada IS NULL OR dibayar_pada GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'),
  catatan TEXT CHECK (catatan IS NULL OR length(catatan) <= 300),
  dibuat INTEGER NOT NULL DEFAULT (unixepoch()),
  UNIQUE (anggota_id, tahun)
);
CREATE INDEX IF NOT EXISTS iuran_tagihan_akun ON iuran_tagihan (akun_id);

CREATE TABLE IF NOT EXISTS iuran_teguran (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  anggota_id TEXT NOT NULL,
  tahun INTEGER NOT NULL CHECK (tahun BETWEEN 2020 AND 2100),
  ke INTEGER NOT NULL CHECK (ke IN (1,2)),
  tanggal TEXT NOT NULL CHECK (tanggal GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'),
  cara TEXT NOT NULL CHECK (length(cara) BETWEEN 3 AND 80),
  oleh INTEGER REFERENCES akun(id) ON DELETE SET NULL,
  UNIQUE (anggota_id, tahun, ke)
);

-- Pengaturan hak suara: 'keterangan' (bawaan, tanpa baris) atau 'tegakkan' (hanya super).
CREATE TABLE IF NOT EXISTS anggota_atur (
  kunci TEXT PRIMARY KEY CHECK (kunci IN ('hak_suara')),
  nilai TEXT NOT NULL CHECK (nilai IN ('keterangan','tegakkan')),
  diubah INTEGER NOT NULL DEFAULT (unixepoch()),
  oleh INTEGER REFERENCES akun(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS manfaat_mitra (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nama TEXT CHECK (nama IS NULL OR length(nama) <= 160),
  situs TEXT CHECK (situs IS NULL OR (situs GLOB 'https://*' AND length(situs) <= 200)),
  logo_kunci TEXT,
  jenis TEXT NOT NULL DEFAULT 'semua' CHECK (jenis IN ('semua','individu','utama','perusahaan','organisasi','koperasi')),
  judul TEXT NOT NULL CHECK (length(judul) BETWEEN 3 AND 160),
  isi TEXT CHECK (isi IS NULL OR length(isi) <= 2000),
  potongan TEXT CHECK (potongan IS NULL OR length(potongan) <= 80),
  syarat TEXT CHECK (syarat IS NULL OR length(syarat) <= 1000),
  cara_pakai TEXT CHECK (cara_pakai IS NULL OR length(cara_pakai) <= 1000),
  mulai TEXT CHECK (mulai IS NULL OR mulai GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'),
  selesai TEXT CHECK (selesai IS NULL OR selesai GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'),
  status TEXT NOT NULL DEFAULT 'draf' CHECK (status IN ('draf','terbit','arsip'))
);

CREATE TABLE IF NOT EXISTS anggota_peran (
  akun_id INTEGER NOT NULL REFERENCES akun(id) ON DELETE CASCADE,
  peran TEXT NOT NULL CHECK (peran IN ('penyedia-teknologi','pengembang','pembeli','pemberi-dana','kontraktor','konsultan','periset','pelatih','pemerintah','komunitas')),
  uraian TEXT CHECK (uraian IS NULL OR length(uraian) <= 500),
  teknologi TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(teknologi)),
  wilayah TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(wilayah)),
  mencari TEXT CHECK (mencari IS NULL OR length(mencari) <= 300),
  tampil INTEGER NOT NULL DEFAULT 0 CHECK (tampil IN (0,1)),
  PRIMARY KEY (akun_id, peran)
);

CREATE TABLE IF NOT EXISTS calon_pengurus (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  akun_id INTEGER NOT NULL REFERENCES akun(id) ON DELETE CASCADE,
  lingkup TEXT NOT NULL CHECK (lingkup IN ('pusat','wilayah','muda','institute','komite')),
  unit TEXT CHECK (unit IS NULL OR length(unit) <= 80),
  kode_prov TEXT CHECK (kode_prov IS NULL OR kode_prov GLOB '[0-9][0-9]'),
  jabatan TEXT NOT NULL CHECK (length(jabatan) BETWEEN 2 AND 120),
  alasan TEXT NOT NULL CHECK (length(alasan) BETWEEN 10 AND 1000),
  komitmen TEXT CHECK (komitmen IS NULL OR length(komitmen) <= 500),
  status TEXT NOT NULL DEFAULT 'diajukan' CHECK (status IN ('diajukan','ditinjau','diterima','masuk_sk','ditolak','ditarik')),
  catatan TEXT CHECK (catatan IS NULL OR length(catatan) <= 500),
  sk_id INTEGER,
  waktu INTEGER NOT NULL DEFAULT (unixepoch()),
  CHECK (status <> 'masuk_sk' OR sk_id IS NOT NULL)
);
CREATE UNIQUE INDEX IF NOT EXISTS calon_pengurus_satu ON calon_pengurus (akun_id, lingkup, COALESCE(unit, ''), jabatan) WHERE status IN ('diajukan','ditinjau','diterima');

-- sk_id menunjuk srt_keluar (0080) berjenis SK.
CREATE TABLE IF NOT EXISTS sk_orang (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  sk_id INTEGER NOT NULL,
  nama TEXT NOT NULL CHECK (length(nama) BETWEEN 2 AND 160),
  akun_id INTEGER REFERENCES akun(id) ON DELETE SET NULL,
  jabatan TEXT NOT NULL CHECK (length(jabatan) BETWEEN 2 AND 120),
  unit TEXT CHECK (unit IS NULL OR length(unit) <= 80),
  mulai TEXT CHECK (mulai IS NULL OR mulai GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'),
  selesai TEXT CHECK (selesai IS NULL OR selesai GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'),
  komitmen_pada INTEGER,
  UNIQUE (sk_id, nama, jabatan)
);
CREATE INDEX IF NOT EXISTS sk_orang_akun ON sk_orang (akun_id);
