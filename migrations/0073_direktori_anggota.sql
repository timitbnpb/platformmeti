-- 0073_direktori_anggota.sql: direktori anggota sukarela (bawaan mati) dan sertifikat kompetensi. Idempoten.
-- Kolom daftar disimpan sebagai JSON; nilai tertutup diperiksa rute.
CREATE TABLE IF NOT EXISTS dir_profil (
  akun_id INTEGER PRIMARY KEY REFERENCES akun(id) ON DELETE CASCADE,
  ikut INTEGER NOT NULL DEFAULT 0 CHECK (ikut IN (0,1)),
  subsektor TEXT NOT NULL DEFAULT '[]' CHECK (length(subsektor) <= 300),
  keahlian TEXT NOT NULL DEFAULT '[]' CHECK (length(keahlian) <= 400),
  provinsi TEXT CHECK (provinsi IS NULL OR provinsi GLOB '[0-9][0-9]'),
  peran TEXT NOT NULL DEFAULT '[]' CHECK (length(peran) <= 200),
  cari_peran TEXT NOT NULL DEFAULT '[]' CHECK (length(cari_peran) <= 200),
  cari_subsektor TEXT NOT NULL DEFAULT '[]' CHECK (length(cari_subsektor) <= 300),
  cari TEXT CHECK (cari IS NULL OR length(cari) <= 300),
  diubah INTEGER NOT NULL DEFAULT (unixepoch())
);
CREATE TABLE IF NOT EXISTS dir_sertifikat (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  akun_id INTEGER NOT NULL REFERENCES akun(id) ON DELETE CASCADE,
  nama TEXT NOT NULL CHECK (length(nama) BETWEEN 3 AND 160),
  penerbit TEXT NOT NULL CHECK (length(penerbit) BETWEEN 2 AND 160),
  nomor TEXT NOT NULL CHECK (length(nomor) BETWEEN 1 AND 60),
  berlaku_sampai TEXT CHECK (berlaku_sampai IS NULL OR berlaku_sampai GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'),
  status TEXT NOT NULL DEFAULT 'belum' CHECK (status IN ('belum','diperiksa','ditolak')),
  diperiksa_oleh INTEGER REFERENCES akun(id) ON DELETE SET NULL,
  diperiksa_pada INTEGER,
  dibuat INTEGER NOT NULL DEFAULT (unixepoch())
);
CREATE INDEX IF NOT EXISTS dir_sertifikat_akun ON dir_sertifikat (akun_id);
CREATE INDEX IF NOT EXISTS dir_sertifikat_status ON dir_sertifikat (status, id);
