-- 0045_org_pengguna.sql (G45-101, fitur 65): akun perusahaan multi-pengguna. Idempoten (IF NOT EXISTS, INSERT OR IGNORE); tanpa ALTER ADD COLUMN.
-- org_anggota: siapa saja yang bertindak atas nama sebuah organisasi (pemilik, pengelola, anggota). Hak organisasi lama (org_klaim 'setuju') tetap sah:
--   hak.orgKlaimSetuju kini menggabungkan org_klaim.setuju UNION org_anggota aktif berperan pemilik atau pengelola (G-8: satu titik, bukan tiap rute).
-- org_undangan: hanya HASH surel dan HASH token yang tersimpan (pola aktivasi_hash); surel mentah penerima tidak pernah masuk D1.
-- org_atur: kategori keanggotaan yang diisi admin (T-11: kategori tidak bisa diturunkan dari kta.jenis) + kursi turunannya (DT 2.1, ALGORITMA 7).
-- Aturan yang bisa dijaga SQL dijaga di sini: pemilik aktif terakhir tidak boleh turun, kursi tidak boleh terlampaui oleh anggota yang diundang.

CREATE TABLE IF NOT EXISTS org_atur (
  organisasi_id TEXT PRIMARY KEY CHECK (length(organisasi_id) BETWEEN 2 AND 60 AND organisasi_id NOT GLOB '*[^A-Za-z0-9_-]*'),
  kategori TEXT CHECK (kategori IS NULL OR kategori IN ('pelajar','individu','ngo','usaha_kecil','usaha_besar','utama')),
  -- kursi = perwakilan(kategori) dari keanggotaan.json, diisi hak.orgAturKategori (uji menyelaraskannya dengan berkas); 1 bila kategori kosong
  kursi INTEGER NOT NULL DEFAULT 1 CHECK (kursi BETWEEN 1 AND 100),
  diatur_oleh INTEGER REFERENCES akun(id) ON DELETE SET NULL,
  diubah INTEGER NOT NULL DEFAULT (unixepoch())
);

CREATE TABLE IF NOT EXISTS org_anggota (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  organisasi_id TEXT NOT NULL CHECK (length(organisasi_id) BETWEEN 2 AND 60 AND organisasi_id NOT GLOB '*[^A-Za-z0-9_-]*'),
  akun_id INTEGER NOT NULL REFERENCES akun(id) ON DELETE CASCADE,
  peran_org TEXT NOT NULL CHECK (peran_org IN ('pemilik','pengelola','anggota')),
  status TEXT NOT NULL DEFAULT 'aktif' CHECK (status IN ('aktif','tertahan','dicabut','keluar')),
  diundang_oleh INTEGER REFERENCES akun(id) ON DELETE SET NULL,
  dibuat INTEGER NOT NULL DEFAULT (unixepoch()),
  diubah INTEGER NOT NULL DEFAULT (unixepoch()),
  selesai_pada INTEGER,
  CHECK (status NOT IN ('dicabut','keluar') OR selesai_pada IS NOT NULL)
);
-- satu baris hidup (aktif atau tertahan) per pasangan organisasi dan akun
CREATE UNIQUE INDEX IF NOT EXISTS org_anggota_hidup ON org_anggota (organisasi_id, akun_id) WHERE status IN ('aktif','tertahan');
CREATE INDEX IF NOT EXISTS org_anggota_akun ON org_anggota (akun_id, status);
CREATE INDEX IF NOT EXISTS org_anggota_org ON org_anggota (organisasi_id, status, peran_org);

CREATE TABLE IF NOT EXISTS org_undangan (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  organisasi_id TEXT NOT NULL CHECK (length(organisasi_id) BETWEEN 2 AND 60 AND organisasi_id NOT GLOB '*[^A-Za-z0-9_-]*'),
  surel_hash TEXT NOT NULL CHECK (length(surel_hash) = 64 AND surel_hash NOT GLOB '*[^0-9a-f]*'),
  peran_org TEXT NOT NULL CHECK (peran_org IN ('pengelola','anggota')),
  token_hash TEXT NOT NULL UNIQUE CHECK (length(token_hash) = 64 AND token_hash NOT GLOB '*[^0-9a-f]*'),
  dibuat_oleh INTEGER REFERENCES akun(id) ON DELETE SET NULL,
  dibuat INTEGER NOT NULL DEFAULT (unixepoch()),
  kedaluwarsa INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'terbuka' CHECK (status IN ('terbuka','diterima','dibatalkan','kedaluwarsa')),
  diterima_oleh INTEGER REFERENCES akun(id) ON DELETE SET NULL,
  CHECK (kedaluwarsa > dibuat),
  CHECK (status <> 'diterima' OR diterima_oleh IS NOT NULL)
);
CREATE INDEX IF NOT EXISTS org_undangan_org ON org_undangan (organisasi_id, status, kedaluwarsa);

-- Isian awal: tiap klaim organisasi yang sudah disetujui admin menjadi satu pemilik aktif (idempoten: tidak menambah bila akun sudah punya baris di organisasi itu).
INSERT OR IGNORE INTO org_anggota (organisasi_id, akun_id, peran_org, status, dibuat, diubah)
SELECT k.organisasi_id, k.akun_id, 'pemilik', 'aktif', COALESCE(k.diputus_pada, k.dibuat), COALESCE(k.diputus_pada, k.dibuat)
FROM org_klaim k
WHERE k.status = 'setuju'
  AND NOT EXISTS (SELECT 1 FROM org_anggota a WHERE a.organisasi_id = k.organisasi_id AND a.akun_id = k.akun_id);

-- Klaim yang disetujui admin SESUDAH migrasi menjadi pemilik lewat hak.orgPutus (satu batch dengan persetujuan). Sengaja BUKAN trigger:
-- D1 meta.changes ikut menghitung baris yang disisipkan trigger, sehingga kontrak orgPutus ({ ubah: 1 }) akan bergeser.

-- Pemilik aktif terakhir tidak boleh diturunkan, dicabut, atau keluar: pindahkan kepemilikan dulu.
CREATE TRIGGER IF NOT EXISTS org_anggota_pemilik_terakhir
BEFORE UPDATE ON org_anggota
WHEN OLD.peran_org = 'pemilik' AND OLD.status = 'aktif' AND (NEW.peran_org <> 'pemilik' OR NEW.status <> 'aktif')
BEGIN
  SELECT RAISE(ABORT, 'pemilik terakhir tidak boleh diturunkan, dicabut, atau keluar; pindahkan kepemilikan dulu')
  WHERE NOT EXISTS (SELECT 1 FROM org_anggota WHERE organisasi_id = OLD.organisasi_id AND peran_org = 'pemilik' AND status = 'aktif' AND id <> OLD.id);
END;

-- Kursi: jumlah baris aktif per organisasi (pemilik ikut dihitung) tidak boleh melebihi org_atur.kursi (bawaan 1) saat anggota non-pemilik masuk atau diaktifkan lagi.
-- Pemilik dikecualikan: ia disahkan admin lewat klaim, bukan lewat undangan.
CREATE TRIGGER IF NOT EXISTS org_anggota_kursi_masuk
BEFORE INSERT ON org_anggota
WHEN NEW.status = 'aktif' AND NEW.peran_org <> 'pemilik'
BEGIN
  SELECT RAISE(ABORT, 'kursi organisasi penuh')
  WHERE (SELECT COUNT(*) FROM org_anggota WHERE organisasi_id = NEW.organisasi_id AND status = 'aktif') >= COALESCE((SELECT kursi FROM org_atur WHERE organisasi_id = NEW.organisasi_id), 1);
END;
CREATE TRIGGER IF NOT EXISTS org_anggota_kursi_aktif
BEFORE UPDATE OF status ON org_anggota
WHEN NEW.status = 'aktif' AND OLD.status <> 'aktif' AND NEW.peran_org <> 'pemilik'
BEGIN
  SELECT RAISE(ABORT, 'kursi organisasi penuh')
  WHERE (SELECT COUNT(*) FROM org_anggota WHERE organisasi_id = NEW.organisasi_id AND status = 'aktif') >= COALESCE((SELECT kursi FROM org_atur WHERE organisasi_id = NEW.organisasi_id), 1);
END;
