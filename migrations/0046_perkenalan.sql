-- 0046_perkenalan.sql (G45-201, fitur 68): permintaan perkenalan antar-pihak lewat sekretariat. Idempoten (IF NOT EXISTS); tanpa ALTER.
-- Platform TIDAK membagikan kontak: tabel ini hanya mencatat status. Kolom jawab_via menandai kanal di luar platform (tanpa isi percakapan).
-- Aturan yang bisa dijaga SQL dijaga di sini: transisi status hanya yang sah (peta ALUR 2), ditolak wajib alasan, pesan dan tujuan beku sesudah 'baru', kuota aktif maksimal 3 per pemohon.
-- Kuota bulanan (5) dan opt-out dijaga hak.js (butuh waktu dan tabel lain).

CREATE TABLE IF NOT EXISTS perkenalan (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  dari_akun INTEGER NOT NULL REFERENCES akun(id) ON DELETE CASCADE,
  ke_jenis TEXT NOT NULL CHECK (ke_jenis IN ('orang','organisasi')),
  ke_ref TEXT NOT NULL CHECK (length(ke_ref) BETWEEN 2 AND 60 AND ke_ref NOT GLOB '*[^A-Za-z0-9_-]*'),
  ke_nama TEXT NOT NULL CHECK (length(ke_nama) BETWEEN 1 AND 120),
  tujuan TEXT NOT NULL CHECK (tujuan IN ('kerja_sama','pendanaan','pasokan','riset','lain')),
  rujukan TEXT CHECK (rujukan IS NULL OR (length(rujukan) BETWEEN 2 AND 60 AND rujukan NOT GLOB '*[^A-Za-z0-9_-]*')),
  pesan TEXT NOT NULL CHECK (length(pesan) BETWEEN 20 AND 500),
  status TEXT NOT NULL DEFAULT 'baru' CHECK (status IN ('baru','ditinjau','menunggu_target','disetujui_target','diteruskan','selesai','ditolak','ditolak_target','ditarik','kedaluwarsa')),
  alasan TEXT CHECK (alasan IS NULL OR length(alasan) <= 500),
  jawab_via TEXT CHECK (jawab_via IS NULL OR jawab_via IN ('telepon','surel','tatap_muka','platform')),
  target_akun INTEGER REFERENCES akun(id) ON DELETE SET NULL,
  dibuat INTEGER NOT NULL DEFAULT (unixepoch()),
  diubah INTEGER NOT NULL DEFAULT (unixepoch()),
  diputus_oleh INTEGER REFERENCES akun(id) ON DELETE SET NULL,
  diputus_pada INTEGER,
  -- setiap status selain awal/tarik/sapuan/menunggu target dicatat siapa yang memutus
  CHECK (status IN ('baru','ditarik','kedaluwarsa','menunggu_target') OR diputus_oleh IS NOT NULL),
  CHECK (status <> 'ditolak' OR (alasan IS NOT NULL AND length(trim(alasan)) >= 3))
);
CREATE INDEX IF NOT EXISTS perkenalan_pemohon ON perkenalan (dari_akun, status, dibuat);
CREATE INDEX IF NOT EXISTS perkenalan_target ON perkenalan (target_akun, status);
CREATE INDEX IF NOT EXISTS perkenalan_antrean ON perkenalan (status, diubah);
-- satu permintaan hidup per pemohon dan sasaran (mencegah menumpuk ke pihak yang sama)
CREATE UNIQUE INDEX IF NOT EXISTS perkenalan_hidup ON perkenalan (dari_akun, ke_jenis, ke_ref)
  WHERE status IN ('baru','ditinjau','menunggu_target','disetujui_target','diteruskan');

CREATE TABLE IF NOT EXISTS perkenalan_pilihan (
  akun_id INTEGER PRIMARY KEY REFERENCES akun(id) ON DELETE CASCADE,
  terima INTEGER NOT NULL DEFAULT 1 CHECK (terima IN (0,1)),
  diubah INTEGER NOT NULL DEFAULT (unixepoch())
);

-- Transisi status: baru -> ditinjau | ditolak | ditarik | kedaluwarsa; ditinjau -> menunggu_target | disetujui_target | ditolak_target (target tanpa akun, dicatat sekretariat) | ditolak | ditarik | kedaluwarsa;
-- menunggu_target -> disetujui_target | ditolak_target | ditolak | ditarik | kedaluwarsa; disetujui_target -> diteruskan | ditarik | kedaluwarsa; diteruskan -> selesai | kedaluwarsa. Status akhir tidak bergerak lagi.
CREATE TRIGGER IF NOT EXISTS perkenalan_transisi
BEFORE UPDATE OF status ON perkenalan
WHEN NEW.status <> OLD.status AND NOT (
  (OLD.status = 'baru' AND NEW.status IN ('ditinjau','ditolak','ditarik','kedaluwarsa'))
  OR (OLD.status = 'ditinjau' AND NEW.status IN ('menunggu_target','disetujui_target','ditolak_target','ditolak','ditarik','kedaluwarsa'))
  OR (OLD.status = 'menunggu_target' AND NEW.status IN ('disetujui_target','ditolak_target','ditolak','ditarik','kedaluwarsa'))
  OR (OLD.status = 'disetujui_target' AND NEW.status IN ('diteruskan','ditarik','kedaluwarsa'))
  OR (OLD.status = 'diteruskan' AND NEW.status IN ('selesai','kedaluwarsa')))
BEGIN SELECT RAISE(ABORT, 'transisi status perkenalan tidak boleh begitu'); END;

-- pesan, pemohon, sasaran, tujuan, rujukan beku begitu permintaan keluar dari 'baru'
CREATE TRIGGER IF NOT EXISTS perkenalan_isi_beku
BEFORE UPDATE ON perkenalan
WHEN OLD.status <> 'baru' AND (NEW.pesan IS NOT OLD.pesan OR NEW.dari_akun IS NOT OLD.dari_akun OR NEW.ke_jenis IS NOT OLD.ke_jenis OR NEW.ke_ref IS NOT OLD.ke_ref
  OR NEW.tujuan IS NOT OLD.tujuan OR NEW.rujukan IS NOT OLD.rujukan)
BEGIN SELECT RAISE(ABORT, 'isi perkenalan tidak boleh diubah sesudah ditinjau'); END;

-- kuota aktif: maksimal 3 permintaan belum selesai per pemohon
CREATE TRIGGER IF NOT EXISTS perkenalan_kuota_aktif
BEFORE INSERT ON perkenalan
WHEN (SELECT COUNT(*) FROM perkenalan WHERE dari_akun = NEW.dari_akun AND status IN ('baru','ditinjau','menunggu_target','disetujui_target','diteruskan')) >= 3
BEGIN SELECT RAISE(ABORT, 'kuota perkenalan aktif penuh'); END;

-- permintaan baru selalu berstatus baru
CREATE TRIGGER IF NOT EXISTS perkenalan_masuk_baru
BEFORE INSERT ON perkenalan
WHEN NEW.status <> 'baru'
BEGIN SELECT RAISE(ABORT, 'perkenalan baru harus berstatus baru'); END;
