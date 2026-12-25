-- 0066_suara.sql: pemungutan suara satu orang satu suara (pemilu METI, keputusan, jajak pendapat). Idempoten. D1 hanya lewat hak.js.
-- Rahasia: suara_pemilih mencatat SIAPA yang sudah memilih, suara_kertas mencatat APA yang dipilih; tidak ada kolom, waktu, atau nomor urut yang menghubungkan keduanya.
-- Keduanya WITHOUT ROWID (rowid membocorkan urutan). Dua kunci: penyusun dan pengesah wajib admin yang berbeda. Sesudah disahkan isinya beku.
CREATE TABLE IF NOT EXISTS suara_acara (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  jenis TEXT NOT NULL CHECK (jenis IN ('pemilu','keputusan','jajak')),
  judul TEXT NOT NULL CHECK (length(judul) BETWEEN 5 AND 160),
  uraian TEXT NOT NULL CHECK (length(uraian) BETWEEN 10 AND 4000),
  pemilih TEXT NOT NULL CHECK (pemilih IN ('anggota','akun')),
  maks_pilihan INTEGER NOT NULL DEFAULT 1 CHECK (maks_pilihan BETWEEN 1 AND 20),
  kuorum INTEGER CHECK (kuorum IS NULL OR kuorum BETWEEN 1 AND 100),
  mulai INTEGER NOT NULL,
  selesai INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'draf' CHECK (status IN ('draf','sah','batal')),
  alasan TEXT CHECK (alasan IS NULL OR length(alasan) BETWEEN 5 AND 500),
  dpt_pada INTEGER,
  dibuat INTEGER NOT NULL DEFAULT (unixepoch()),
  dibuat_oleh INTEGER NOT NULL REFERENCES akun(id),
  disahkan_pada INTEGER,
  disahkan_oleh INTEGER REFERENCES akun(id),
  CHECK (selesai > mulai),
  CHECK (jenis <> 'pemilu' OR pemilih = 'anggota'),
  CHECK (status <> 'sah' OR (disahkan_oleh IS NOT NULL AND disahkan_pada IS NOT NULL AND dpt_pada IS NOT NULL)),
  CHECK (disahkan_oleh IS NULL OR disahkan_oleh <> dibuat_oleh),
  CHECK (status <> 'batal' OR alasan IS NOT NULL)
);
CREATE TABLE IF NOT EXISTS suara_calon (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  acara_id INTEGER NOT NULL REFERENCES suara_acara(id),
  urut INTEGER NOT NULL CHECK (urut BETWEEN 1 AND 30),
  nama TEXT NOT NULL CHECK (length(nama) BETWEEN 1 AND 160),
  uraian TEXT CHECK (uraian IS NULL OR length(uraian) <= 1500),
  UNIQUE (acara_id, urut)
);
-- Daftar pemilih tetap. anggota_kunci unik per acara: satu keanggotaan tidak bisa memilih lewat dua akun.
CREATE TABLE IF NOT EXISTS suara_pemilih (
  acara_id INTEGER NOT NULL REFERENCES suara_acara(id),
  akun_id INTEGER NOT NULL REFERENCES akun(id),
  anggota_kunci TEXT NOT NULL CHECK (length(anggota_kunci) BETWEEN 1 AND 90),
  sudah INTEGER NOT NULL DEFAULT 0 CHECK (sudah IN (0,1)),
  PRIMARY KEY (acara_id, akun_id),
  UNIQUE (acara_id, anggota_kunci)
) WITHOUT ROWID;
CREATE INDEX IF NOT EXISTS suara_pemilih_akun ON suara_pemilih (akun_id, acara_id);
-- Kertas suara: kunci acak dari server; pilihan = larik id calon ([] = abstain).
CREATE TABLE IF NOT EXISTS suara_kertas (
  kode TEXT PRIMARY KEY CHECK (length(kode) = 24 AND kode NOT GLOB '*[^0-9a-f]*'),
  acara_id INTEGER NOT NULL REFERENCES suara_acara(id),
  pilihan TEXT NOT NULL CHECK (json_valid(pilihan) AND json_type(pilihan) = 'array' AND length(pilihan) <= 400)
) WITHOUT ROWID;
CREATE INDEX IF NOT EXISTS suara_kertas_acara ON suara_kertas (acara_id);

CREATE TRIGGER IF NOT EXISTS suara_kertas_masuk
BEFORE INSERT ON suara_kertas
WHEN NOT EXISTS (SELECT 1 FROM suara_acara WHERE id = NEW.acara_id AND status = 'sah' AND unixepoch() >= mulai AND unixepoch() < selesai)
  OR json_array_length(NEW.pilihan) > (SELECT maks_pilihan FROM suara_acara WHERE id = NEW.acara_id)
  OR EXISTS (SELECT 1 FROM json_each(NEW.pilihan) j WHERE NOT EXISTS (SELECT 1 FROM suara_calon c WHERE c.id = j.value AND c.acara_id = NEW.acara_id))
  OR (SELECT COUNT(*) FROM json_each(NEW.pilihan)) <> (SELECT COUNT(DISTINCT value) FROM json_each(NEW.pilihan))
  OR (SELECT COUNT(*) FROM suara_kertas WHERE acara_id = NEW.acara_id) >= (SELECT COUNT(*) FROM suara_pemilih WHERE acara_id = NEW.acara_id AND sudah = 1)
BEGIN SELECT RAISE(ABORT, 'suara_kertas tidak boleh: di luar masa, pilihan tidak sah, atau melebihi pemilih yang memilih'); END;
CREATE TRIGGER IF NOT EXISTS suara_kertas_tetap
BEFORE UPDATE ON suara_kertas
BEGIN SELECT RAISE(ABORT, 'suara_kertas tidak boleh diubah'); END;
CREATE TRIGGER IF NOT EXISTS suara_kertas_utuh
BEFORE DELETE ON suara_kertas
BEGIN SELECT RAISE(ABORT, 'suara_kertas tidak boleh dihapus'); END;

CREATE TRIGGER IF NOT EXISTS suara_pemilih_masuk
BEFORE INSERT ON suara_pemilih
WHEN NEW.sudah <> 0 OR NOT EXISTS (SELECT 1 FROM suara_acara WHERE id = NEW.acara_id AND status = 'draf')
BEGIN SELECT RAISE(ABORT, 'suara_pemilih tidak boleh: daftar pemilih sudah beku'); END;
CREATE TRIGGER IF NOT EXISTS suara_pemilih_keluar
BEFORE DELETE ON suara_pemilih
WHEN NOT EXISTS (SELECT 1 FROM suara_acara WHERE id = OLD.acara_id AND status = 'draf')
BEGIN SELECT RAISE(ABORT, 'suara_pemilih tidak boleh: daftar pemilih sudah beku'); END;
CREATE TRIGGER IF NOT EXISTS suara_pemilih_sekali
BEFORE UPDATE ON suara_pemilih
WHEN OLD.sudah = 1 OR NEW.sudah <> 1 OR NEW.acara_id <> OLD.acara_id OR NEW.akun_id <> OLD.akun_id OR NEW.anggota_kunci <> OLD.anggota_kunci
  OR NOT EXISTS (SELECT 1 FROM suara_acara WHERE id = OLD.acara_id AND status = 'sah' AND unixepoch() >= mulai AND unixepoch() < selesai)
BEGIN SELECT RAISE(ABORT, 'suara_pemilih tidak boleh: sudah memilih atau di luar masa'); END;

CREATE TRIGGER IF NOT EXISTS suara_calon_masuk
BEFORE INSERT ON suara_calon
WHEN NOT EXISTS (SELECT 1 FROM suara_acara WHERE id = NEW.acara_id AND status = 'draf')
BEGIN SELECT RAISE(ABORT, 'suara_calon tidak boleh: acara sudah beku'); END;
CREATE TRIGGER IF NOT EXISTS suara_calon_ubah
BEFORE UPDATE ON suara_calon
WHEN NOT EXISTS (SELECT 1 FROM suara_acara WHERE id = OLD.acara_id AND status = 'draf')
BEGIN SELECT RAISE(ABORT, 'suara_calon tidak boleh: acara sudah beku'); END;
CREATE TRIGGER IF NOT EXISTS suara_calon_hapus
BEFORE DELETE ON suara_calon
WHEN NOT EXISTS (SELECT 1 FROM suara_acara WHERE id = OLD.acara_id AND status = 'draf')
BEGIN SELECT RAISE(ABORT, 'suara_calon tidak boleh: acara sudah beku'); END;

-- Acara: draf -> sah | batal; sah -> batal (beralasan). Isi beku sesudah sah; acara tidak pernah dihapus.
CREATE TRIGGER IF NOT EXISTS suara_acara_beku
BEFORE UPDATE ON suara_acara
WHEN OLD.status = 'batal' OR (OLD.status = 'sah' AND (NEW.status <> 'batal' OR NEW.judul <> OLD.judul OR NEW.uraian <> OLD.uraian OR NEW.mulai <> OLD.mulai OR NEW.selesai <> OLD.selesai
  OR NEW.maks_pilihan <> OLD.maks_pilihan OR NEW.kuorum IS NOT OLD.kuorum OR NEW.pemilih <> OLD.pemilih OR NEW.jenis <> OLD.jenis OR unixepoch() >= OLD.selesai))
BEGIN SELECT RAISE(ABORT, 'suara_acara tidak boleh: sudah beku'); END;
CREATE TRIGGER IF NOT EXISTS suara_acara_utuh
BEFORE DELETE ON suara_acara
BEGIN SELECT RAISE(ABORT, 'suara_acara tidak boleh dihapus'); END;
