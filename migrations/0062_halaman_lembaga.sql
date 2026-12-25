-- 0062: halaman lembaga buatan organisasi dan METI Wilayah (draf, versi terbit, berkas di R2). Idempoten.
-- Draf ditinjau admin; versi terbit lama tetap tampil selama draf baru menunggu. versi naik tiap simpan supaya admin tidak menyetujui isi yang belum ia baca.
CREATE TABLE IF NOT EXISTS halaman_draf (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  jenis TEXT NOT NULL CHECK (jenis IN ('organisasi','wilayah')),
  ref TEXT NOT NULL CHECK (length(ref) BETWEEN 2 AND 60 AND ref NOT GLOB '*[^A-Za-z0-9_-]*'),
  isi TEXT NOT NULL CHECK (length(CAST(isi AS BLOB)) <= 40960),
  status TEXT NOT NULL DEFAULT 'draf' CHECK (status IN ('draf','menunggu','disetujui','ditolak')),
  versi INTEGER NOT NULL DEFAULT 1,
  catatan TEXT CHECK (catatan IS NULL OR length(catatan) <= 500),
  penyunting INTEGER REFERENCES akun(id) ON DELETE SET NULL,
  pengirim INTEGER REFERENCES akun(id) ON DELETE SET NULL,
  dikirim_pada INTEGER,
  diputus_pada INTEGER,
  diputus_oleh INTEGER REFERENCES akun(id) ON DELETE SET NULL,
  diubah INTEGER NOT NULL DEFAULT (unixepoch()),
  UNIQUE (jenis, ref)
);
CREATE INDEX IF NOT EXISTS halaman_draf_status ON halaman_draf (status, dikirim_pada);

CREATE TABLE IF NOT EXISTS halaman_terbit (
  jenis TEXT NOT NULL CHECK (jenis IN ('organisasi','wilayah')),
  ref TEXT NOT NULL CHECK (length(ref) BETWEEN 2 AND 60),
  isi TEXT NOT NULL CHECK (length(CAST(isi AS BLOB)) <= 40960),
  terbit_pada INTEGER NOT NULL DEFAULT (unixepoch()),
  disetujui_oleh INTEGER REFERENCES akun(id) ON DELETE SET NULL,
  PRIMARY KEY (jenis, ref)
) WITHOUT ROWID;

CREATE TABLE IF NOT EXISTS halaman_berkas (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  jenis TEXT NOT NULL CHECK (jenis IN ('organisasi','wilayah')),
  ref TEXT NOT NULL CHECK (length(ref) BETWEEN 2 AND 60),
  akun_id INTEGER REFERENCES akun(id) ON DELETE SET NULL,
  kunci TEXT NOT NULL UNIQUE CHECK (length(kunci) BETWEEN 10 AND 120),
  tipe TEXT NOT NULL CHECK (tipe IN ('image/jpeg','image/png','image/webp','application/pdf')),
  ukuran INTEGER NOT NULL CHECK (ukuran BETWEEN 1 AND 5242880),
  nama TEXT NOT NULL CHECK (length(nama) BETWEEN 1 AND 80),
  dibuat INTEGER NOT NULL DEFAULT (unixepoch())
);
CREATE INDEX IF NOT EXISTS halaman_berkas_halaman ON halaman_berkas (jenis, ref);
