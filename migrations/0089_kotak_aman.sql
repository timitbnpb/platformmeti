-- 0089_kotak_aman.sql (KEPUTUSAN-METI E-70): berkas identitas terenkripsi. Isi berkas hanya di R2 dalam bentuk sandi AES-GCM; D1 memuat catatannya.
-- Berkas dihapus otomatis pada hapus_pada. Tiap simpan, buka, dan hapus tercatat di kotak_aman_akses, yang hanya bisa bertambah. Idempoten; tanpa ALTER.
CREATE TABLE IF NOT EXISTS kotak_aman (
  id TEXT PRIMARY KEY CHECK (length(id) = 32 AND id NOT GLOB '*[^0-9a-f]*'),
  akun_id INTEGER NOT NULL REFERENCES akun(id),
  jenis TEXT NOT NULL CHECK (jenis IN ('ktp','npwp','paspor','rekening','lainnya')),
  keperluan TEXT CHECK (keperluan IS NULL OR length(keperluan) BETWEEN 5 AND 200),
  tipe TEXT NOT NULL CHECK (tipe IN ('pdf','jpg','png','webp')),
  ukuran INTEGER NOT NULL CHECK (ukuran BETWEEN 1 AND 5242880),
  hapus_pada INTEGER NOT NULL,
  dihapus INTEGER,
  dibuat INTEGER NOT NULL DEFAULT (unixepoch()),
  CHECK (hapus_pada > dibuat AND hapus_pada <= dibuat + 7776000),
  CHECK (dihapus IS NOT NULL OR keperluan IS NOT NULL)
);
CREATE INDEX IF NOT EXISTS kotak_aman_akun ON kotak_aman (akun_id, dihapus);
CREATE INDEX IF NOT EXISTS kotak_aman_sapu ON kotak_aman (hapus_pada) WHERE dihapus IS NULL;

CREATE TABLE IF NOT EXISTS kotak_aman_akses (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  berkas_id TEXT NOT NULL REFERENCES kotak_aman(id),
  oleh INTEGER REFERENCES akun(id),
  aksi TEXT NOT NULL CHECK (aksi IN ('simpan','buka','hapus','kedaluwarsa')),
  alasan TEXT CHECK (alasan IS NULL OR length(alasan) BETWEEN 10 AND 300),
  pada INTEGER NOT NULL DEFAULT (unixepoch()),
  CHECK (aksi = 'kedaluwarsa' OR oleh IS NOT NULL)
);
CREATE INDEX IF NOT EXISTS kotak_aman_akses_berkas ON kotak_aman_akses (berkas_id, id);
CREATE TRIGGER IF NOT EXISTS kotak_aman_akses_tetap_ubah BEFORE UPDATE ON kotak_aman_akses
BEGIN
  SELECT RAISE(ABORT, 'catatan akses tidak bisa diubah');
END;
CREATE TRIGGER IF NOT EXISTS kotak_aman_akses_tetap_hapus BEFORE DELETE ON kotak_aman_akses
BEGIN
  SELECT RAISE(ABORT, 'catatan akses tidak bisa dihapus');
END;
