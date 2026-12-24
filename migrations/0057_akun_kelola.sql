-- 0057_akun_kelola.sql: pengajuan ganti surel milik sendiri, masa sandi sementara (72 jam), riwayat gagal masuk per akun. Idempoten.
-- Tabel pendamping (ALTER ADD COLUMN tidak idempoten).
CREATE TABLE IF NOT EXISTS ganti_surel (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  akun_id INTEGER NOT NULL REFERENCES akun(id) ON DELETE CASCADE,
  surel_baru TEXT NOT NULL COLLATE NOCASE
    CHECK (length(surel_baru) BETWEEN 5 AND 120 AND surel_baru GLOB '*?@?*.?*' AND surel_baru NOT GLOB '* *'),
  alasan TEXT NOT NULL CHECK (length(alasan) BETWEEN 5 AND 200),
  status TEXT NOT NULL DEFAULT 'baru' CHECK (status IN ('baru','setuju','tolak','batal')),
  catatan TEXT CHECK (catatan IS NULL OR length(catatan) <= 200),
  dibuat INTEGER NOT NULL DEFAULT (unixepoch()),
  diputus_pada INTEGER,
  diputus_oleh INTEGER REFERENCES akun(id) ON DELETE SET NULL,
  CHECK (status = 'baru' OR diputus_pada IS NOT NULL)
);
CREATE UNIQUE INDEX IF NOT EXISTS ganti_surel_aktif ON ganti_surel (akun_id) WHERE status = 'baru';
CREATE INDEX IF NOT EXISTS ganti_surel_status ON ganti_surel (status, dibuat);
CREATE INDEX IF NOT EXISTS ganti_surel_akun ON ganti_surel (akun_id, dibuat);
CREATE TRIGGER IF NOT EXISTS ganti_surel_batas
BEFORE INSERT ON ganti_surel
WHEN (SELECT count(*) FROM ganti_surel WHERE akun_id = NEW.akun_id AND dibuat > unixepoch() - 2592000) >= 5
BEGIN SELECT RAISE(ABORT, 'batas pengajuan ganti surel tidak boleh dilampaui'); END;

-- Ada baris = sandi akun ini sementara; lewat "sampai" tidak bisa dipakai masuk. Hilang sendiri saat pemilik memasang sandinya.
CREATE TABLE IF NOT EXISTS akun_sandi_sementara (
  akun_id INTEGER PRIMARY KEY REFERENCES akun(id) ON DELETE CASCADE,
  sampai INTEGER NOT NULL
);
CREATE TRIGGER IF NOT EXISTS akun_sandi_sementara_habis
AFTER UPDATE OF sandi ON akun
WHEN NEW.wajib_ganti = 0
BEGIN DELETE FROM akun_sandi_sementara WHERE akun_id = NEW.id; END;

-- Percobaan masuk gagal untuk akun yang ada (disapu sesudah 90 hari). IP hanya hash harian.
CREATE TABLE IF NOT EXISTS masuk_gagal_akun (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  akun_id INTEGER NOT NULL REFERENCES akun(id) ON DELETE CASCADE,
  kapan INTEGER NOT NULL DEFAULT (unixepoch()),
  ip_hash TEXT CHECK (ip_hash IS NULL OR length(ip_hash) = 16)
);
CREATE INDEX IF NOT EXISTS masuk_gagal_akun_waktu ON masuk_gagal_akun (akun_id, kapan);
CREATE INDEX IF NOT EXISTS jejak_siapa ON jejak (siapa, kapan);
