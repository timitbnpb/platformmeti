-- 0049_rilis_tur.sql (G45-1401, fitur 94 tur dan 100 apa yang baru). Idempoten (IF NOT EXISTS); tanpa ALTER.
-- rilis_catatan: catatan rilis yang ditulis admin atau super (draf lalu terbit). tautan HANYA jalur dalam situs (mencegah tautan phishing; KPV gelombang 4 s3).
-- baru_lihat: kapan akun terakhir membuka /baru (satu baris per akun). tur_selesai: tur yang sudah selesai atau dilewati per akun dan versi (versi baru tampil lagi).
CREATE TABLE IF NOT EXISTS rilis_catatan (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  jenis TEXT NOT NULL CHECK (jenis IN ('fitur','data','dokumen')),
  judul TEXT NOT NULL CHECK (length(judul) BETWEEN 3 AND 120),
  isi TEXT NOT NULL CHECK (length(isi) BETWEEN 1 AND 600),
  tautan TEXT CHECK (tautan IS NULL OR (length(tautan) BETWEEN 2 AND 200 AND tautan GLOB '/*' AND tautan NOT GLOB '//*' AND tautan NOT GLOB '*[^a-z0-9/_#?=&.-]*')),
  judul_en TEXT CHECK (judul_en IS NULL OR length(judul_en) BETWEEN 3 AND 120),
  isi_en TEXT CHECK (isi_en IS NULL OR length(isi_en) BETWEEN 1 AND 600),
  status TEXT NOT NULL DEFAULT 'draf' CHECK (status IN ('draf','terbit')),
  oleh INTEGER REFERENCES akun(id) ON DELETE SET NULL,
  terbit_pada INTEGER,
  dibuat INTEGER NOT NULL DEFAULT (unixepoch()),
  CHECK (status <> 'terbit' OR terbit_pada IS NOT NULL),
  CHECK ((judul_en IS NULL) = (isi_en IS NULL))
);
CREATE INDEX IF NOT EXISTS rilis_catatan_terbit ON rilis_catatan (status, terbit_pada DESC);

CREATE TABLE IF NOT EXISTS baru_lihat (
  akun_id INTEGER PRIMARY KEY REFERENCES akun(id) ON DELETE CASCADE,
  waktu INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS tur_selesai (
  akun_id INTEGER NOT NULL REFERENCES akun(id) ON DELETE CASCADE,
  tur TEXT NOT NULL CHECK (length(tur) BETWEEN 1 AND 30 AND tur NOT GLOB '*[^a-z0-9_-]*'),
  versi INTEGER NOT NULL CHECK (versi BETWEEN 1 AND 1000),
  hasil TEXT NOT NULL CHECK (hasil IN ('selesai','lewati')),
  waktu INTEGER NOT NULL DEFAULT (unixepoch()),
  PRIMARY KEY (akun_id, tur)
);
