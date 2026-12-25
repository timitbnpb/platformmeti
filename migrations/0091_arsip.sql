-- 0091_arsip.sql (docs/perencanaan/ARSIP-GALERI.md): arsip dokumen berversi dan berhak akses, permintaan berkas resmi, album foto acara. Idempoten; tanpa ALTER. D1 hanya lewat src/hak/arsip.js dan src/hak/galeri_album.js.
-- muatan_id menunjuk muatan(id) milik 0080; sengaja tanpa FOREIGN KEY supaya berkas ini berdiri sendiri (sama dengan 0081).
CREATE TABLE IF NOT EXISTS arsip (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  judul TEXT NOT NULL CHECK (length(judul) BETWEEN 3 AND 200),
  jenis TEXT NOT NULL CHECK (jenis IN ('profil','sk','struktur','logo','templat','adart','surat','notulen','laporan','materi','data','foto','lainnya')),
  ringkas TEXT CHECK (ringkas IS NULL OR length(ringkas) <= 1000),
  tanggal TEXT CHECK (tanggal IS NULL OR tanggal GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'),
  tahun INTEGER CHECK (tahun IS NULL OR tahun BETWEEN 1990 AND 2100),
  acara TEXT CHECK (acara IS NULL OR length(acara) <= 160),
  unit TEXT CHECK (unit IS NULL OR length(unit) <= 80),
  kode_prov TEXT CHECK (kode_prov IS NULL OR kode_prov GLOB '[0-9][0-9]'),
  akses TEXT NOT NULL DEFAULT 'admin' CHECK (akses IN ('semua','pengurus','admin','terbatas')),
  resmi INTEGER NOT NULL DEFAULT 0 CHECK (resmi IN (0, 1)),
  kode_resmi TEXT CHECK (kode_resmi IS NULL OR (length(kode_resmi) BETWEEN 2 AND 60 AND kode_resmi NOT GLOB '*[^a-z0-9-]*')),
  nomor TEXT CHECK (nomor IS NULL OR length(nomor) BETWEEN 1 AND 120),
  ditandatangani TEXT CHECK (ditandatangani IS NULL OR ditandatangani GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'),
  sumber TEXT CHECK (sumber IS NULL OR length(sumber) <= 200),
  muatan_id INTEGER,
  status TEXT NOT NULL DEFAULT 'aktif' CHECK (status IN ('aktif','ditarik')),
  oleh INTEGER NOT NULL REFERENCES akun(id),
  dibuat INTEGER NOT NULL DEFAULT (unixepoch()),
  diubah INTEGER NOT NULL DEFAULT (unixepoch()),
  CHECK (resmi = 0 OR kode_resmi IS NOT NULL),
  CHECK (resmi = 0 OR jenis <> 'sk' OR (nomor IS NOT NULL AND ditandatangani IS NOT NULL))
);
CREATE UNIQUE INDEX IF NOT EXISTS arsip_kode_resmi ON arsip (kode_resmi) WHERE resmi = 1 AND status = 'aktif';
CREATE INDEX IF NOT EXISTS arsip_saring ON arsip (status, akses, jenis, tahun);

CREATE TABLE IF NOT EXISTS arsip_versi (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  arsip_id INTEGER NOT NULL REFERENCES arsip(id),
  versi INTEGER NOT NULL CHECK (versi >= 1),
  kunci TEXT NOT NULL UNIQUE,
  nama TEXT NOT NULL CHECK (length(nama) BETWEEN 1 AND 200),
  tipe TEXT NOT NULL CHECK (tipe IN ('pdf','pptx','docx','xlsx','csv','png','jpg','webp','svg')),
  ukuran INTEGER NOT NULL CHECK (ukuran > 0),
  sha256 TEXT NOT NULL UNIQUE CHECK (length(sha256) = 64 AND sha256 NOT GLOB '*[^0-9a-f]*'),
  berlaku INTEGER NOT NULL DEFAULT 1 CHECK (berlaku IN (0, 1)),
  catatan TEXT CHECK (catatan IS NULL OR length(catatan) <= 500),
  oleh INTEGER NOT NULL REFERENCES akun(id),
  dibuat INTEGER NOT NULL DEFAULT (unixepoch()),
  UNIQUE (arsip_id, versi)
);
CREATE UNIQUE INDEX IF NOT EXISTS arsip_versi_berlaku ON arsip_versi (arsip_id) WHERE berlaku = 1;

CREATE TABLE IF NOT EXISTS arsip_akses (
  arsip_id INTEGER NOT NULL REFERENCES arsip(id),
  akun_id INTEGER NOT NULL REFERENCES akun(id),
  PRIMARY KEY (arsip_id, akun_id)
);

CREATE TABLE IF NOT EXISTS arsip_minta (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  jenis TEXT NOT NULL CHECK (jenis IN ('profil','sk','struktur','logo','templat','adart')),
  akun_id INTEGER NOT NULL REFERENCES akun(id),
  pesan TEXT CHECK (pesan IS NULL OR length(pesan) <= 500),
  status TEXT NOT NULL DEFAULT 'baru' CHECK (status IN ('baru','dipenuhi','ditolak')),
  dibuat INTEGER NOT NULL DEFAULT (unixepoch())
);
CREATE UNIQUE INDEX IF NOT EXISTS arsip_minta_satu ON arsip_minta (akun_id, jenis) WHERE status = 'baru';

CREATE TABLE IF NOT EXISTS galeri_album (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  judul TEXT NOT NULL CHECK (length(judul) BETWEEN 3 AND 160),
  acara TEXT CHECK (acara IS NULL OR length(acara) <= 160),
  unit TEXT CHECK (unit IS NULL OR length(unit) <= 80),
  kode_prov TEXT CHECK (kode_prov IS NULL OR kode_prov GLOB '[0-9][0-9]'),
  tanggal TEXT CHECK (tanggal IS NULL OR tanggal GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'),
  kategori TEXT NOT NULL DEFAULT 'lainnya' CHECK (kategori IN ('pelantikan','seminar','pameran','rapat','kunjungan','publikasi','lainnya')),
  status TEXT NOT NULL DEFAULT 'aktif' CHECK (status IN ('aktif','ditarik')),
  oleh INTEGER NOT NULL REFERENCES akun(id),
  dibuat INTEGER NOT NULL DEFAULT (unixepoch())
);

CREATE TABLE IF NOT EXISTS galeri_foto (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  album_id INTEGER NOT NULL REFERENCES galeri_album(id),
  kunci TEXT NOT NULL UNIQUE,
  kunci_kecil TEXT NOT NULL UNIQUE,
  sha256 TEXT NOT NULL UNIQUE CHECK (length(sha256) = 64 AND sha256 NOT GLOB '*[^0-9a-f]*'),
  sidik_gambar TEXT CHECK (sidik_gambar IS NULL OR (length(sidik_gambar) = 16 AND sidik_gambar NOT GLOB '*[^0-9a-f]*')),
  lebar INTEGER NOT NULL CHECK (lebar BETWEEN 1 AND 4096),
  tinggi INTEGER NOT NULL CHECK (tinggi BETWEEN 1 AND 4096),
  keterangan TEXT CHECK (keterangan IS NULL OR length(keterangan) <= 300),
  kredit TEXT CHECK (kredit IS NULL OR length(kredit) <= 120),
  izin TEXT NOT NULL DEFAULT 'belum' CHECK (izin IN ('belum','tayang','ditolak')),
  izin_catatan TEXT CHECK (izin_catatan IS NULL OR length(izin_catatan) <= 300),
  kembar_dari INTEGER REFERENCES galeri_foto(id) ON DELETE SET NULL,
  urutan INTEGER NOT NULL DEFAULT 0 CHECK (urutan BETWEEN 0 AND 9999),
  oleh INTEGER NOT NULL REFERENCES akun(id),
  dibuat INTEGER NOT NULL DEFAULT (unixepoch())
);
CREATE INDEX IF NOT EXISTS galeri_foto_album ON galeri_foto (album_id, izin, urutan, id);
