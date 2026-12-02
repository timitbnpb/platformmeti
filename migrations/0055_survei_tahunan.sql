-- 0055_survei_tahunan.sql (sisa audit 69): survei anggota tahunan. SATU jawaban per akun per tahun (PRIMARY KEY; ubah = upsert di tahun berjalan).
-- Isian terstruktur saja, TANPA teks bebas (tidak ada ruang untuk data pribadi). Tahun diturunkan server (WIB). Daftar pilihan dijaga Worker (hak.SURVEI_TAHUNAN).
-- Tidak pernah dibaca per baris oleh siapa pun selain pemiliknya; pengurus, admin, super hanya menerima agregat bersupresi (src/anon.js, sel < 5 ditekan).
-- Idempoten (IF NOT EXISTS).
CREATE TABLE IF NOT EXISTS survei_tahunan (
  akun_id INTEGER NOT NULL REFERENCES akun(id) ON DELETE CASCADE,
  tahun INTEGER NOT NULL CHECK (tahun BETWEEN 2024 AND 2100),
  kepuasan INTEGER NOT NULL CHECK (kepuasan BETWEEN 1 AND 5),
  rekomendasi INTEGER NOT NULL CHECK (rekomendasi BETWEEN 0 AND 10),
  tantangan TEXT NOT NULL CHECK (length(tantangan) BETWEEN 2 AND 20 AND tantangan NOT GLOB '*[^a-z_]*'),
  manfaat TEXT NOT NULL CHECK (json_valid(manfaat) AND json_type(manfaat) = 'array' AND json_array_length(manfaat) BETWEEN 1 AND 3 AND length(manfaat) <= 120),
  prioritas TEXT NOT NULL CHECK (json_valid(prioritas) AND json_type(prioritas) = 'array' AND json_array_length(prioritas) BETWEEN 1 AND 3 AND length(prioritas) <= 120),
  dibuat INTEGER NOT NULL DEFAULT (unixepoch()),
  diubah INTEGER NOT NULL DEFAULT (unixepoch()),
  PRIMARY KEY (akun_id, tahun)
) WITHOUT ROWID;
CREATE INDEX IF NOT EXISTS survei_tahunan_tahun ON survei_tahunan (tahun);
