-- 0082 unit (SURAT-ANGGOTA-UNIT.md): profil unit, pimpinan unit, program kerja, AD/ART, kewajiban organisasi.
-- Tidak ada baris bawaan: isi internal hanya lewat layar "Muat data" dan rute admin. muatan(id) dibuat 0080. D1 hanya lewat src/hak/*.

CREATE TABLE IF NOT EXISTS unit_profil (
  kode TEXT PRIMARY KEY CHECK (length(kode) BETWEEN 2 AND 30 AND kode NOT GLOB '*[^a-z-]*'),
  ringkas TEXT CHECK (ringkas IS NULL OR length(ringkas) <= 1500),
  tugas TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(tugas) AND length(tugas) <= 8000),
  fokus TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(fokus) AND length(fokus) <= 8000),
  kontak_url TEXT CHECK (kontak_url IS NULL OR (kontak_url GLOB 'https://?*' AND length(kontak_url) <= 300)),
  foto_kunci TEXT CHECK (foto_kunci IS NULL OR (foto_kunci GLOB 'unit/?*' AND length(foto_kunci) <= 80)),
  status TEXT NOT NULL DEFAULT 'draf' CHECK (status IN ('draf','terbit')),
  diubah INTEGER NOT NULL DEFAULT (unixepoch()),
  oleh INTEGER REFERENCES akun(id) ON DELETE SET NULL
);

-- Ketua dan wakil unit yang ditunjuk admin: hanya mereka (selain admin) yang boleh memperbarui program unitnya.
CREATE TABLE IF NOT EXISTS unit_pimpinan (
  unit TEXT NOT NULL CHECK (length(unit) BETWEEN 2 AND 30),
  akun_id INTEGER NOT NULL REFERENCES akun(id) ON DELETE CASCADE,
  jabatan TEXT NOT NULL CHECK (jabatan IN ('ketua','wakil')),
  dibuat INTEGER NOT NULL DEFAULT (unixepoch()),
  oleh INTEGER REFERENCES akun(id) ON DELETE SET NULL,
  PRIMARY KEY (unit, akun_id)
) WITHOUT ROWID;
CREATE INDEX IF NOT EXISTS unit_pimpinan_akun ON unit_pimpinan (akun_id);

CREATE TABLE IF NOT EXISTS proker (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  unit TEXT NOT NULL CHECK (length(unit) BETWEEN 2 AND 30),
  judul TEXT NOT NULL CHECK (length(judul) BETWEEN 3 AND 200),
  target TEXT CHECK (target IS NULL OR length(target) <= 1000),
  ukuran TEXT CHECK (ukuran IS NULL OR length(ukuran) <= 500),
  mulai TEXT CHECK (mulai IS NULL OR mulai GLOB '[0-9][0-9][0-9][0-9]-[0-1][0-9]-[0-3][0-9]'),
  selesai TEXT CHECK (selesai IS NULL OR selesai GLOB '[0-9][0-9][0-9][0-9]-[0-1][0-9]-[0-3][0-9]'),
  status TEXT NOT NULL DEFAULT 'usulan' CHECK (status IN ('usulan','disahkan','berjalan','selesai','tertunda','batal')),
  kemajuan INTEGER NOT NULL DEFAULT 0 CHECK (kemajuan BETWEEN 0 AND 100),
  catatan TEXT CHECK (catatan IS NULL OR length(catatan) <= 1000),
  muatan_id INTEGER,
  waktu INTEGER NOT NULL DEFAULT (unixepoch()),
  diubah INTEGER,                                    -- terisi = sudah disunting; muatan batal tidak menghapusnya
  oleh INTEGER REFERENCES akun(id) ON DELETE SET NULL,
  CHECK (mulai IS NULL OR selesai IS NULL OR selesai >= mulai)
);
CREATE INDEX IF NOT EXISTS proker_unit ON proker (unit, status);
CREATE INDEX IF NOT EXISTS proker_muatan ON proker (muatan_id);

CREATE TABLE IF NOT EXISTS proker_bukti (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  proker_id INTEGER NOT NULL REFERENCES proker(id),
  jenis TEXT NOT NULL CHECK (jenis IN ('tautan','berkas')),
  url TEXT CHECK (url IS NULL OR (url GLOB 'https://?*' AND length(url) <= 600)),
  kunci TEXT UNIQUE CHECK (kunci IS NULL OR (kunci GLOB 'proker/?*' AND length(kunci) <= 80)),
  nama TEXT NOT NULL CHECK (length(nama) BETWEEN 1 AND 160),
  tanggal TEXT CHECK (tanggal IS NULL OR tanggal GLOB '[0-9][0-9][0-9][0-9]-[0-1][0-9]-[0-3][0-9]'),
  keterangan TEXT CHECK (keterangan IS NULL OR length(keterangan) <= 500),
  oleh INTEGER REFERENCES akun(id) ON DELETE SET NULL,
  dibuat INTEGER NOT NULL DEFAULT (unixepoch()),
  CHECK ((jenis = 'tautan') = (url IS NOT NULL)),
  CHECK ((jenis = 'berkas') = (kunci IS NOT NULL))
);
CREATE INDEX IF NOT EXISTS proker_bukti_proker ON proker_bukti (proker_id);

CREATE TABLE IF NOT EXISTS proker_riwayat (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  proker_id INTEGER NOT NULL REFERENCES proker(id),
  dari TEXT,
  ke TEXT NOT NULL,
  kemajuan INTEGER NOT NULL,
  catatan TEXT,
  oleh INTEGER,                                      -- id akun tanpa FK: riwayat tidak tersentuh cascade
  waktu INTEGER NOT NULL DEFAULT (unixepoch())
);
CREATE INDEX IF NOT EXISTS proker_riwayat_proker ON proker_riwayat (proker_id);
CREATE TRIGGER IF NOT EXISTS proker_riwayat_tetap BEFORE UPDATE ON proker_riwayat BEGIN SELECT RAISE(ABORT, 'proker_riwayat tidak boleh diubah'); END;
CREATE TRIGGER IF NOT EXISTS proker_riwayat_utuh BEFORE DELETE ON proker_riwayat BEGIN SELECT RAISE(ABORT, 'proker_riwayat tidak boleh dihapus'); END;

CREATE TABLE IF NOT EXISTS adart_versi (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  judul TEXT NOT NULL CHECK (length(judul) BETWEEN 3 AND 200),
  tahun INTEGER CHECK (tahun IS NULL OR tahun BETWEEN 1999 AND 2100),
  status TEXT NOT NULL DEFAULT 'draf' CHECK (status IN ('draf','berlaku','lama')),
  keterangan TEXT CHECK (keterangan IS NULL OR length(keterangan) <= 1000),
  muatan_id INTEGER,
  diubah INTEGER
);
CREATE UNIQUE INDEX IF NOT EXISTS adart_versi_berlaku ON adart_versi (status) WHERE status = 'berlaku';

CREATE TABLE IF NOT EXISTS adart_pasal (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  versi_id INTEGER NOT NULL REFERENCES adart_versi(id),
  bagian TEXT NOT NULL CHECK (bagian IN ('AD','ART')),
  bab TEXT CHECK (bab IS NULL OR length(bab) <= 160),
  pasal INTEGER NOT NULL CHECK (pasal BETWEEN 1 AND 300),
  judul TEXT CHECK (judul IS NULL OR length(judul) <= 200),
  isi TEXT NOT NULL CHECK (length(isi) BETWEEN 1 AND 12000),
  urut INTEGER NOT NULL DEFAULT 0,
  muatan_id INTEGER,
  diubah INTEGER,
  UNIQUE (versi_id, bagian, pasal)
);

CREATE TABLE IF NOT EXISTS adart_catatan (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  versi_id INTEGER NOT NULL REFERENCES adart_versi(id),
  judul TEXT NOT NULL CHECK (length(judul) BETWEEN 3 AND 200),
  uraian TEXT NOT NULL CHECK (length(uraian) BETWEEN 3 AND 3000),
  pasal TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(pasal) AND length(pasal) <= 1000),
  status TEXT NOT NULL DEFAULT 'terbuka' CHECK (status IN ('terbuka','selesai')),
  putusan TEXT CHECK (putusan IS NULL OR length(putusan) <= 2000),
  muatan_id INTEGER,
  diubah INTEGER
);
CREATE INDEX IF NOT EXISTS adart_catatan_versi ON adart_catatan (versi_id);

CREATE TABLE IF NOT EXISTS kewajiban (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  kode TEXT NOT NULL CHECK (kode IN ('munas','pleno','gabungan','rakernas','tutup-buku','laporan-tahunan','laporan-triwulan','lain')),
  judul TEXT NOT NULL CHECK (length(judul) BETWEEN 3 AND 200),
  dasar TEXT CHECK (dasar IS NULL OR length(dasar) <= 300),
  aturan TEXT NOT NULL DEFAULT '{}' CHECK (json_valid(aturan) AND length(aturan) <= 300),
  tanggal TEXT CHECK (tanggal IS NULL OR tanggal GLOB '[0-9][0-9][0-9][0-9]-[0-1][0-9]-[0-3][0-9]'),  -- jadwal pelaksanaan
  selesai TEXT CHECK (selesai IS NULL OR selesai GLOB '[0-9][0-9][0-9][0-9]-[0-1][0-9]-[0-3][0-9]'),  -- kapan dipenuhi
  status TEXT NOT NULL DEFAULT 'terbuka' CHECK (status IN ('terbuka','selesai','batal')),
  bukti TEXT CHECK (bukti IS NULL OR length(bukti) <= 600),
  muatan_id INTEGER,
  diubah INTEGER
);
