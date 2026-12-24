-- 0068_saran.sql: saran dan masukan pengguna, ditanggapi pengelola. Idempoten. D1 hanya lewat hak.js.
-- Tampil ke pengguna lain hanya bila pengelola menayangkannya; nama pengirim ikut hanya bila ia memilihnya.
CREATE TABLE IF NOT EXISTS saran (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  akun_id INTEGER NOT NULL REFERENCES akun(id) ON DELETE CASCADE,
  jenis TEXT NOT NULL CHECK (jenis IN ('saran','masukan','keluhan','pujian')),
  topik TEXT NOT NULL CHECK (topik IN ('data','fitur','tampilan','organisasi','layanan','lain')),
  judul TEXT NOT NULL CHECK (length(judul) BETWEEN 5 AND 140),
  isi TEXT NOT NULL CHECK (length(isi) BETWEEN 10 AND 2000),
  tampil_nama INTEGER NOT NULL DEFAULT 0 CHECK (tampil_nama IN (0,1)),
  status TEXT NOT NULL DEFAULT 'baru' CHECK (status IN ('baru','ditinjau','dikerjakan','selesai','tidak')),
  tayang INTEGER NOT NULL DEFAULT 0 CHECK (tayang IN (0,1)),
  tanggapan TEXT CHECK (tanggapan IS NULL OR length(tanggapan) <= 1500),
  ditanggapi_pada INTEGER,
  ditanggapi_oleh INTEGER REFERENCES akun(id) ON DELETE SET NULL,
  dibuat INTEGER NOT NULL DEFAULT (unixepoch()),
  CHECK (status NOT IN ('selesai','tidak') OR tanggapan IS NOT NULL)
);
CREATE INDEX IF NOT EXISTS saran_status ON saran (status, id DESC);
CREATE INDEX IF NOT EXISTS saran_akun ON saran (akun_id, id DESC);
CREATE INDEX IF NOT EXISTS saran_tayang ON saran (tayang, id DESC);
CREATE TABLE IF NOT EXISTS saran_dukung (
  saran_id INTEGER NOT NULL REFERENCES saran(id) ON DELETE CASCADE,
  akun_id INTEGER NOT NULL REFERENCES akun(id) ON DELETE CASCADE,
  PRIMARY KEY (saran_id, akun_id)
) WITHOUT ROWID;
