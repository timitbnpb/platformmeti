-- 0063_surat.sql: kontak langsung antar-akun dan kotak masuk. Idempoten (IF NOT EXISTS); tanpa ALTER.
-- Kontak (surel, telepon) tidak pernah disimpan di sini. Penerima = satu akun ATAU satu lembaga (semua pengelola aktifnya).
CREATE TABLE IF NOT EXISTS surat_percakapan (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  pembuat INTEGER NOT NULL REFERENCES akun(id) ON DELETE CASCADE,
  tujuan_akun INTEGER REFERENCES akun(id) ON DELETE CASCADE,
  tujuan_org TEXT CHECK (tujuan_org IS NULL OR (length(tujuan_org) BETWEEN 2 AND 60 AND tujuan_org NOT GLOB '*[^A-Za-z0-9_-]*')),
  status TEXT NOT NULL DEFAULT 'permintaan' CHECK (status IN ('permintaan','aktif','ditolak','diblokir','ditutup')),
  pemutus TEXT CHECK (pemutus IS NULL OR pemutus IN ('pembuat','tujuan')),
  dibuat INTEGER NOT NULL DEFAULT (unixepoch()),
  diubah INTEGER NOT NULL DEFAULT (unixepoch()),
  CHECK ((tujuan_akun IS NULL) <> (tujuan_org IS NULL)),
  CHECK (tujuan_akun IS NULL OR tujuan_akun <> pembuat)
);
CREATE UNIQUE INDEX IF NOT EXISTS surat_pasang_akun ON surat_percakapan (min(pembuat, tujuan_akun), max(pembuat, tujuan_akun)) WHERE tujuan_akun IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS surat_pasang_org ON surat_percakapan (pembuat, tujuan_org) WHERE tujuan_org IS NOT NULL;
CREATE INDEX IF NOT EXISTS surat_tujuan_akun ON surat_percakapan (tujuan_akun, diubah);
CREATE INDEX IF NOT EXISTS surat_tujuan_org ON surat_percakapan (tujuan_org, diubah);
CREATE INDEX IF NOT EXISTS surat_pembuat ON surat_percakapan (pembuat, diubah);

CREATE TABLE IF NOT EXISTS surat_pesan (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  percakapan_id INTEGER NOT NULL REFERENCES surat_percakapan(id) ON DELETE CASCADE,
  akun_id INTEGER REFERENCES akun(id) ON DELETE SET NULL,
  sisi TEXT NOT NULL CHECK (sisi IN ('pembuat','tujuan')),
  isi TEXT NOT NULL CHECK (length(isi) BETWEEN 1 AND 2000),
  lampiran TEXT CHECK (lampiran IS NULL OR (json_valid(lampiran) AND length(lampiran) <= 500)),
  waktu INTEGER NOT NULL DEFAULT (unixepoch())
);
CREATE INDEX IF NOT EXISTS surat_pesan_urut ON surat_pesan (percakapan_id, id);

-- keadaan per akun: pesan terakhir yang sudah dibaca dan arsip
CREATE TABLE IF NOT EXISTS surat_keadaan (
  percakapan_id INTEGER NOT NULL REFERENCES surat_percakapan(id) ON DELETE CASCADE,
  akun_id INTEGER NOT NULL REFERENCES akun(id) ON DELETE CASCADE,
  dibaca INTEGER NOT NULL DEFAULT 0,
  arsip INTEGER NOT NULL DEFAULT 0 CHECK (arsip IN (0,1)),
  PRIMARY KEY (percakapan_id, akun_id)
);

CREATE TABLE IF NOT EXISTS surat_pilihan (
  akun_id INTEGER PRIMARY KEY REFERENCES akun(id) ON DELETE CASCADE,
  terima TEXT NOT NULL DEFAULT 'semua' CHECK (terima IN ('semua','sekretariat','tidak')),
  diubah INTEGER NOT NULL DEFAULT (unixepoch())
);

-- penghentian sementara hak kirim, hanya oleh admin
CREATE TABLE IF NOT EXISTS surat_henti (
  akun_id INTEGER PRIMARY KEY REFERENCES akun(id) ON DELETE CASCADE,
  sampai INTEGER NOT NULL,
  oleh INTEGER REFERENCES akun(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS surat_lapor (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  pesan_id INTEGER NOT NULL REFERENCES surat_pesan(id) ON DELETE CASCADE,
  percakapan_id INTEGER NOT NULL REFERENCES surat_percakapan(id) ON DELETE CASCADE,
  pelapor INTEGER NOT NULL REFERENCES akun(id) ON DELETE CASCADE,
  alasan TEXT NOT NULL CHECK (length(alasan) BETWEEN 3 AND 500),
  status TEXT NOT NULL DEFAULT 'baru' CHECK (status IN ('baru','ditindak','diabaikan')),
  diputus_oleh INTEGER REFERENCES akun(id) ON DELETE SET NULL,
  diputus_pada INTEGER,
  dibuat INTEGER NOT NULL DEFAULT (unixepoch()),
  UNIQUE (pesan_id, pelapor)
);
CREATE INDEX IF NOT EXISTS surat_lapor_antrean ON surat_lapor (status, id);
