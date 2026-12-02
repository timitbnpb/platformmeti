-- 0056_koreksi_dataset.sql (sisa audit, kontrak layar 6a): usulan koreksi publik juga untuk entitas 'dataset' (entitas_id = nama berkas potret di katalog_data.json).
-- CHECK entitas berubah, jadi koreksi_usul dibangun ulang (kolom 0011 yang sama, id dipertahankan; tidak ada FK, view, atau trigger yang merujuk koreksi_usul).
-- Nilai yang tampil di layar saat diusulkan disimpan di tabel pendamping koreksi_dataset (tanpa FK supaya bangun ulang koreksi_usul tidak meng-cascade isinya).
-- Idempoten: bangun ulang menyalin kolom tetap lalu menukar; pendamping IF NOT EXISTS.
CREATE TABLE IF NOT EXISTS koreksi_usul_baru (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  entitas TEXT NOT NULL CHECK (entitas IN ('organisasi','proyek','regulasi','orang','dataset')),
  entitas_id TEXT NOT NULL CHECK (length(entitas_id) BETWEEN 1 AND 80),
  kolom TEXT NOT NULL CHECK (length(kolom) BETWEEN 1 AND 60),
  nilai_usulan TEXT NOT NULL CHECK (length(nilai_usulan) BETWEEN 1 AND 2000),
  alasan TEXT NOT NULL CHECK (length(alasan) BETWEEN 1 AND 1000),
  sumber_url TEXT CHECK (sumber_url IS NULL OR (sumber_url GLOB 'https://*' AND length(sumber_url) <= 600)),
  status TEXT NOT NULL DEFAULT 'baru' CHECK (status IN ('baru','setuju','tolak')),
  catatan_admin TEXT CHECK (catatan_admin IS NULL OR length(catatan_admin) <= 500),
  dibuat_pada INTEGER NOT NULL DEFAULT (unixepoch()),
  diputus_pada INTEGER,
  diputus_oleh INTEGER REFERENCES akun(id) ON DELETE SET NULL,
  CHECK (status = 'baru' OR (diputus_pada IS NOT NULL AND diputus_oleh IS NOT NULL))
);
INSERT OR IGNORE INTO koreksi_usul_baru (id, entitas, entitas_id, kolom, nilai_usulan, alasan, sumber_url, status, catatan_admin, dibuat_pada, diputus_pada, diputus_oleh)
  SELECT id, entitas, entitas_id, kolom, nilai_usulan, alasan, sumber_url, status, catatan_admin, dibuat_pada, diputus_pada, diputus_oleh FROM koreksi_usul;
DROP TABLE koreksi_usul;
ALTER TABLE koreksi_usul_baru RENAME TO koreksi_usul;
CREATE INDEX IF NOT EXISTS koreksi_usul_status ON koreksi_usul (status, dibuat_pada DESC);

CREATE TABLE IF NOT EXISTS koreksi_dataset (
  koreksi_id INTEGER PRIMARY KEY,
  nilai_tampil TEXT NOT NULL CHECK (length(nilai_tampil) BETWEEN 1 AND 500)
);
