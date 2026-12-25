-- 0078_sponsor.sql (docs/perencanaan/SISTEM-ISIAN.md §2): acara, paket, logo, dan minat sponsor untuk /sponsor. Idempoten; tanpa ALTER.
-- Yang tampil ke tamu hanya status 'terbit'. Minat memuat data pribadi: hanya admin dan super, tidak pernah ke jejak atau kotak masuk.
CREATE TABLE IF NOT EXISTS sponsor_acara (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nama TEXT NOT NULL CHECK (length(nama) BETWEEN 3 AND 160),
  tanggal TEXT CHECK (tanggal IS NULL OR tanggal GLOB '[0-9][0-9][0-9][0-9]-[0-1][0-9]-[0-3][0-9]'),
  tempat TEXT CHECK (tempat IS NULL OR length(tempat) <= 160),
  ringkas TEXT CHECK (ringkas IS NULL OR length(ringkas) <= 1500),
  proposal_kunci TEXT UNIQUE CHECK (proposal_kunci IS NULL OR (proposal_kunci GLOB 'sponsor/?*' AND length(proposal_kunci) <= 80)),
  proposal_nama TEXT CHECK (proposal_nama IS NULL OR length(proposal_nama) <= 160),
  urutan INTEGER NOT NULL DEFAULT 0 CHECK (urutan BETWEEN 0 AND 9999),
  status TEXT NOT NULL DEFAULT 'draf' CHECK (status IN ('draf','terbit','arsip')),
  diubah INTEGER NOT NULL DEFAULT (unixepoch()),
  oleh INTEGER NOT NULL REFERENCES akun(id)
);
CREATE INDEX IF NOT EXISTS sponsor_acara_urut ON sponsor_acara (status, urutan, id);

CREATE TABLE IF NOT EXISTS sponsor_paket (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  acara_id INTEGER REFERENCES sponsor_acara(id),
  nama TEXT NOT NULL CHECK (length(nama) BETWEEN 2 AND 120),
  harga_idr INTEGER CHECK (harga_idr IS NULL OR (typeof(harga_idr) = 'integer' AND harga_idr BETWEEN 0 AND 100000000000)),
  catatan_harga TEXT CHECK (catatan_harga IS NULL OR length(catatan_harga) <= 200),
  manfaat TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(manfaat) AND json_type(manfaat) = 'array' AND json_array_length(manfaat) <= 30 AND length(CAST(manfaat AS BLOB)) <= 8192),
  kuota INTEGER CHECK (kuota IS NULL OR kuota BETWEEN 1 AND 1000),
  urutan INTEGER NOT NULL DEFAULT 0 CHECK (urutan BETWEEN 0 AND 9999),
  status TEXT NOT NULL DEFAULT 'draf' CHECK (status IN ('draf','terbit','arsip')),
  diubah INTEGER NOT NULL DEFAULT (unixepoch()),
  oleh INTEGER NOT NULL REFERENCES akun(id)
);
CREATE INDEX IF NOT EXISTS sponsor_paket_acara ON sponsor_paket (status, acara_id, urutan, id);

CREATE TABLE IF NOT EXISTS sponsor_logo (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nama TEXT NOT NULL CHECK (length(nama) BETWEEN 2 AND 160),
  situs TEXT CHECK (situs IS NULL OR (situs GLOB 'https://?*' AND situs NOT GLOB '* *' AND length(situs) <= 300)),
  logo_kunci TEXT UNIQUE CHECK (logo_kunci IS NULL OR (logo_kunci GLOB 'sponsor/?*' AND length(logo_kunci) <= 80)),
  acara_id INTEGER REFERENCES sponsor_acara(id),
  tahun INTEGER CHECK (tahun IS NULL OR tahun BETWEEN 1999 AND 2100),
  izin_catatan TEXT NOT NULL CHECK (length(trim(izin_catatan)) BETWEEN 5 AND 500),
  urutan INTEGER NOT NULL DEFAULT 0 CHECK (urutan BETWEEN 0 AND 9999),
  status TEXT NOT NULL DEFAULT 'draf' CHECK (status IN ('draf','terbit','arsip')),
  diubah INTEGER NOT NULL DEFAULT (unixepoch()),
  oleh INTEGER NOT NULL REFERENCES akun(id)
);
CREATE INDEX IF NOT EXISTS sponsor_logo_urut ON sponsor_logo (status, urutan, id);

CREATE TABLE IF NOT EXISTS sponsor_minat (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  lembaga TEXT NOT NULL CHECK (length(lembaga) BETWEEN 2 AND 160),
  nama TEXT NOT NULL CHECK (length(nama) BETWEEN 2 AND 120),
  jabatan TEXT CHECK (jabatan IS NULL OR length(jabatan) <= 120),
  surel TEXT NOT NULL CHECK (surel LIKE '%_@_%._%' AND length(surel) <= 160),
  telepon TEXT CHECK (telepon IS NULL OR length(telepon) BETWEEN 5 AND 25),
  acara_id INTEGER REFERENCES sponsor_acara(id),
  paket_id INTEGER REFERENCES sponsor_paket(id),
  bentuk TEXT CHECK (bentuk IS NULL OR length(bentuk) <= 40),
  pesan TEXT CHECK (pesan IS NULL OR length(pesan) <= 2000),
  setuju INTEGER NOT NULL CHECK (setuju = 1),
  status TEXT NOT NULL DEFAULT 'baru' CHECK (status IN ('baru','dihubungi','sepakat','tidak')),
  catatan TEXT CHECK (catatan IS NULL OR length(catatan) <= 1000),
  ip_hash TEXT CHECK (ip_hash IS NULL OR length(ip_hash) <= 64),
  dibuat INTEGER NOT NULL DEFAULT (unixepoch()),
  diubah INTEGER NOT NULL DEFAULT (unixepoch()),
  oleh INTEGER REFERENCES akun(id)
);
CREATE INDEX IF NOT EXISTS sponsor_minat_status ON sponsor_minat (status, dibuat DESC);

CREATE TRIGGER IF NOT EXISTS sponsor_minat_awal
BEFORE INSERT ON sponsor_minat WHEN NEW.status <> 'baru' OR NEW.oleh IS NOT NULL
BEGIN SELECT RAISE(ABORT, 'minat baru tidak boleh berstatus lain'); END;

-- isian pengirim tetap; admin hanya mengubah status dan catatan
CREATE TRIGGER IF NOT EXISTS sponsor_minat_tetap
BEFORE UPDATE OF id, lembaga, nama, jabatan, surel, telepon, acara_id, paket_id, bentuk, pesan, setuju, ip_hash, dibuat ON sponsor_minat
BEGIN SELECT RAISE(ABORT, 'isian pengirim tidak boleh diubah'); END;

CREATE TRIGGER IF NOT EXISTS sponsor_acara_tanpa_hapus
BEFORE DELETE ON sponsor_acara
BEGIN SELECT RAISE(ABORT, 'acara sponsor tidak boleh dihapus, arsipkan'); END;

CREATE TRIGGER IF NOT EXISTS sponsor_paket_tanpa_hapus
BEFORE DELETE ON sponsor_paket
BEGIN SELECT RAISE(ABORT, 'paket sponsor tidak boleh dihapus, arsipkan'); END;
