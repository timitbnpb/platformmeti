-- 0086_sekretariat.sql (docs/perencanaan/SURAT-ANGGOTA-UNIT.md §7): surat serial, wewenang dan persetujuan Ketua Umum, kode verifikasi,
-- perwakilan, barang, akun resmi, laporan triwulan. Idempoten, tanpa ALTER. D1 hanya lewat src/hak/sekretariat.js.
-- Tanpa FOREIGN KEY ke srt_keluar/srt_masuk: pembatalan muat surat lama (0080) boleh menghapus barisnya.

CREATE TABLE IF NOT EXISTS srt_serial (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  perihal TEXT NOT NULL CHECK (length(perihal) BETWEEN 1 AND 300),
  oleh INTEGER NOT NULL REFERENCES akun(id),
  dibuat INTEGER NOT NULL DEFAULT (unixepoch())
);
CREATE TABLE IF NOT EXISTS srt_serial_surat (
  serial_id INTEGER NOT NULL REFERENCES srt_serial(id),
  keluar_id INTEGER NOT NULL UNIQUE,
  PRIMARY KEY (serial_id, keluar_id)
) WITHOUT ROWID;

CREATE TABLE IF NOT EXISTS srt_wewenang (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  jenis TEXT NOT NULL CHECK (jenis IN ('utama','pengganti')),
  akun_id INTEGER NOT NULL REFERENCES akun(id),
  mulai TEXT NOT NULL CHECK (mulai GLOB '[0-9][0-9][0-9][0-9]-[0-1][0-9]-[0-3][0-9]'),
  selesai TEXT CHECK (selesai IS NULL OR selesai GLOB '[0-9][0-9][0-9][0-9]-[0-1][0-9]-[0-3][0-9]'),
  alasan TEXT CHECK (alasan IS NULL OR length(alasan) <= 300),
  dibuat_oleh INTEGER NOT NULL REFERENCES akun(id),
  dibuat INTEGER NOT NULL DEFAULT (unixepoch()),
  dicabut INTEGER,
  CHECK (selesai IS NULL OR selesai >= mulai),
  CHECK (jenis = 'utama' OR selesai IS NOT NULL)
);
CREATE TRIGGER IF NOT EXISTS srt_wewenang_tetap BEFORE UPDATE ON srt_wewenang
WHEN OLD.dicabut IS NOT NULL OR NEW.jenis <> OLD.jenis OR NEW.akun_id <> OLD.akun_id OR NEW.mulai <> OLD.mulai OR NEW.selesai IS NOT OLD.selesai
BEGIN SELECT RAISE(ABORT, 'wewenang tidak boleh diubah, hanya dicabut'); END;
CREATE TRIGGER IF NOT EXISTS srt_wewenang_utuh BEFORE DELETE ON srt_wewenang
BEGIN SELECT RAISE(ABORT, 'wewenang tidak boleh dihapus'); END;

-- Keputusan atas satu versi surat; surat yang disunting (versi baru) wajib disetujui lagi.
CREATE TABLE IF NOT EXISTS srt_setuju (
  keluar_id INTEGER NOT NULL,
  versi INTEGER NOT NULL,
  putusan TEXT NOT NULL CHECK (putusan IN ('setuju','tolak')),
  oleh INTEGER NOT NULL REFERENCES akun(id),
  sebagai TEXT NOT NULL CHECK (sebagai IN ('utama','pengganti')),
  wewenang_id INTEGER NOT NULL REFERENCES srt_wewenang(id),
  catatan TEXT CHECK (catatan IS NULL OR length(catatan) <= 500),
  waktu INTEGER NOT NULL DEFAULT (unixepoch()),
  PRIMARY KEY (keluar_id, versi),
  CHECK (putusan = 'setuju' OR length(trim(COALESCE(catatan, ''))) > 0)
) WITHOUT ROWID;
-- Pemutus harus pemegang wewenang hari ini (WIB) dan bukan pembuat atau penulis surat.
CREATE TRIGGER IF NOT EXISTS srt_setuju_sah BEFORE INSERT ON srt_setuju
WHEN EXISTS (SELECT 1 FROM srt_keluar k WHERE k.id = NEW.keluar_id AND (k.pembuat = NEW.oleh OR k.penyunting = NEW.oleh))
  OR NOT EXISTS (SELECT 1 FROM srt_wewenang w WHERE w.id = NEW.wewenang_id AND w.akun_id = NEW.oleh AND w.jenis = NEW.sebagai AND w.dicabut IS NULL
    AND date('now', '+7 hours') >= w.mulai AND (w.selesai IS NULL OR date('now', '+7 hours') <= w.selesai))
BEGIN SELECT RAISE(ABORT, 'persetujuan tidak boleh: bukan pemegang wewenang hari ini atau surat sendiri'); END;
CREATE TRIGGER IF NOT EXISTS srt_setuju_tetap BEFORE UPDATE ON srt_setuju
BEGIN SELECT RAISE(ABORT, 'persetujuan tidak boleh diubah'); END;
CREATE TRIGGER IF NOT EXISTS srt_setuju_utuh BEFORE DELETE ON srt_setuju
BEGIN SELECT RAISE(ABORT, 'persetujuan tidak boleh dihapus'); END;
-- Begitu Ketua Umum ditetapkan, surat deret KU dan SK baru boleh bernomor sesudah disetujui. Masa habis tidak mematikan syarat ini.
CREATE TRIGGER IF NOT EXISTS srt_keluar_persetujuan BEFORE UPDATE ON srt_keluar
WHEN OLD.status = 'diperiksa' AND NEW.status = 'bernomor' AND OLD.deret IN ('KU','SK')
  AND EXISTS (SELECT 1 FROM srt_wewenang w WHERE w.jenis = 'utama' AND w.dicabut IS NULL AND w.mulai <= date('now', '+7 hours'))
  AND NOT EXISTS (SELECT 1 FROM srt_setuju s WHERE s.keluar_id = OLD.id AND s.versi = OLD.versi AND s.putusan = 'setuju')
BEGIN SELECT RAISE(ABORT, 'surat tidak boleh diberi nomor sebelum disetujui'); END;

CREATE TABLE IF NOT EXISTS srt_kode (
  keluar_id INTEGER PRIMARY KEY,
  kode TEXT NOT NULL UNIQUE CHECK (length(kode) = 32 AND kode NOT GLOB '*[^0-9a-f]*'),
  oleh INTEGER REFERENCES akun(id) ON DELETE SET NULL,
  dibuat INTEGER NOT NULL DEFAULT (unixepoch())
);

CREATE TABLE IF NOT EXISTS srt_wakil (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  judul TEXT NOT NULL CHECK (length(judul) BETWEEN 3 AND 200),
  masuk_id INTEGER,
  tanggal TEXT NOT NULL CHECK (tanggal GLOB '[0-9][0-9][0-9][0-9]-[0-1][0-9]-[0-3][0-9]'),
  selesai TEXT CHECK (selesai IS NULL OR selesai GLOB '[0-9][0-9][0-9][0-9]-[0-1][0-9]-[0-3][0-9]'),
  jam TEXT CHECK (jam IS NULL OR jam GLOB '[0-2][0-9]:[0-5][0-9]'),
  zona TEXT NOT NULL DEFAULT 'WIB' CHECK (zona IN ('WIB','WITA','WIT')),
  tempat TEXT CHECK (tempat IS NULL OR length(tempat) <= 200),
  batas_jawab TEXT CHECK (batas_jawab IS NULL OR batas_jawab GLOB '[0-9][0-9][0-9][0-9]-[0-1][0-9]-[0-3][0-9]'),
  wakil_akun INTEGER REFERENCES akun(id) ON DELETE SET NULL,
  wakil_nama TEXT CHECK (wakil_nama IS NULL OR length(wakil_nama) <= 160),
  cadangan_akun INTEGER REFERENCES akun(id) ON DELETE SET NULL,
  cadangan_nama TEXT CHECK (cadangan_nama IS NULL OR length(cadangan_nama) <= 160),
  tugas_id INTEGER,
  laporan TEXT CHECK (laporan IS NULL OR length(laporan) <= 4000),
  laporan_oleh INTEGER REFERENCES akun(id) ON DELETE SET NULL,
  laporan_pada INTEGER,
  status TEXT NOT NULL DEFAULT 'rencana' CHECK (status IN ('rencana','ditugaskan','selesai','batal')),
  oleh INTEGER NOT NULL REFERENCES akun(id),
  dibuat INTEGER NOT NULL DEFAULT (unixepoch()),
  diubah INTEGER,
  CHECK (selesai IS NULL OR selesai >= tanggal),
  CHECK (status <> 'selesai' OR length(trim(COALESCE(laporan, ''))) > 0)
);
CREATE INDEX IF NOT EXISTS srt_wakil_tanggal ON srt_wakil (tanggal);

CREATE TABLE IF NOT EXISTS sek_barang (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nama TEXT NOT NULL UNIQUE COLLATE NOCASE CHECK (length(nama) BETWEEN 2 AND 160),
  satuan TEXT NOT NULL CHECK (length(satuan) BETWEEN 1 AND 30),
  catatan TEXT CHECK (catatan IS NULL OR length(catatan) <= 500),
  dibuat INTEGER NOT NULL DEFAULT (unixepoch())
);
-- Stok = jumlah mutasi. Mutasi tidak diubah atau dihapus; salah catat diperbaiki dengan mutasi lawan.
CREATE TABLE IF NOT EXISTS sek_mutasi (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  barang_id INTEGER NOT NULL REFERENCES sek_barang(id),
  jenis TEXT NOT NULL CHECK (jenis IN ('masuk','keluar')),
  jumlah INTEGER NOT NULL CHECK (jumlah BETWEEN 1 AND 1000000),
  penerima TEXT CHECK (penerima IS NULL OR length(penerima) <= 160),
  tanggal TEXT NOT NULL CHECK (tanggal GLOB '[0-9][0-9][0-9][0-9]-[0-1][0-9]-[0-3][0-9]'),
  catatan TEXT CHECK (catatan IS NULL OR length(catatan) <= 500),
  oleh INTEGER NOT NULL REFERENCES akun(id),
  dibuat INTEGER NOT NULL DEFAULT (unixepoch()),
  CHECK (jenis = 'masuk' OR length(trim(COALESCE(penerima, ''))) > 0)
);
CREATE INDEX IF NOT EXISTS sek_mutasi_barang ON sek_mutasi (barang_id, id);
CREATE TRIGGER IF NOT EXISTS sek_mutasi_stok BEFORE INSERT ON sek_mutasi
WHEN NEW.jenis = 'keluar' AND NEW.jumlah > (SELECT COALESCE(SUM(CASE jenis WHEN 'masuk' THEN jumlah ELSE -jumlah END), 0) FROM sek_mutasi WHERE barang_id = NEW.barang_id)
BEGIN SELECT RAISE(ABORT, 'stok tidak boleh minus'); END;
CREATE TRIGGER IF NOT EXISTS sek_mutasi_tetap BEFORE UPDATE ON sek_mutasi
BEGIN SELECT RAISE(ABORT, 'mutasi tidak boleh diubah'); END;
CREATE TRIGGER IF NOT EXISTS sek_mutasi_utuh BEFORE DELETE ON sek_mutasi
BEGIN SELECT RAISE(ABORT, 'mutasi tidak boleh dihapus'); END;

-- Akun resmi: tidak ada kolom sandi, kode pemulihan, atau token.
CREATE TABLE IF NOT EXISTS sek_akun (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  layanan TEXT NOT NULL CHECK (length(layanan) BETWEEN 2 AND 80),
  pengenal TEXT NOT NULL CHECK (length(pengenal) BETWEEN 2 AND 160),
  url TEXT CHECK (url IS NULL OR (url GLOB 'https://?*' AND length(url) <= 300)),
  pemegang TEXT NOT NULL CHECK (length(pemegang) BETWEEN 2 AND 160),
  cadangan TEXT CHECK (cadangan IS NULL OR length(cadangan) <= 160),
  dua_langkah TEXT NOT NULL DEFAULT 'belum' CHECK (dua_langkah IN ('belum','aplikasi','kunci','sms','surel')),
  pemulihan TEXT CHECK (pemulihan IS NULL OR length(pemulihan) <= 2000),
  catatan TEXT CHECK (catatan IS NULL OR length(catatan) <= 500),
  diperiksa TEXT CHECK (diperiksa IS NULL OR diperiksa GLOB '[0-9][0-9][0-9][0-9]-[0-1][0-9]-[0-3][0-9]'),
  aktif INTEGER NOT NULL DEFAULT 1 CHECK (aktif IN (0,1)),
  oleh INTEGER REFERENCES akun(id) ON DELETE SET NULL,
  diubah INTEGER NOT NULL DEFAULT (unixepoch())
);

CREATE TABLE IF NOT EXISTS sek_laporan (
  tahun INTEGER NOT NULL CHECK (tahun BETWEEN 2020 AND 2100),
  triwulan INTEGER NOT NULL CHECK (triwulan BETWEEN 1 AND 4),
  isi TEXT NOT NULL CHECK (length(isi) BETWEEN 1 AND 40000),
  status TEXT NOT NULL DEFAULT 'draf' CHECK (status IN ('draf','terbit')),
  oleh INTEGER REFERENCES akun(id) ON DELETE SET NULL,
  diubah INTEGER NOT NULL DEFAULT (unixepoch()),
  PRIMARY KEY (tahun, triwulan)
) WITHOUT ROWID;
CREATE TRIGGER IF NOT EXISTS sek_laporan_terbit BEFORE UPDATE ON sek_laporan WHEN OLD.status = 'terbit'
BEGIN SELECT RAISE(ABORT, 'laporan terbit tidak boleh ditimpa'); END;
