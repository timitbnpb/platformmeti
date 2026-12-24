-- 0074_event_usul.sql: event buatan anggota dan perusahaan, tayang sesudah disetujui admin, plus undangan ke anggota. Idempoten. D1 hanya lewat hak.js.
-- slug selalu berawalan "u-" (kalender.json tidak memakainya) dan dipakai sebagai event_id di event_atur, event_daftar, acara_tarif, acara_materi.
CREATE TABLE IF NOT EXISTS event_usul (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT NOT NULL UNIQUE CHECK (length(slug) BETWEEN 12 AND 79 AND slug GLOB 'u-*' AND slug NOT GLOB '*[^a-z0-9-]*'),
  akun_id INTEGER NOT NULL REFERENCES akun(id) ON DELETE CASCADE,
  organisasi_id TEXT CHECK (organisasi_id IS NULL OR (length(organisasi_id) BETWEEN 2 AND 60 AND organisasi_id NOT GLOB '*[^A-Za-z0-9_-]*')),
  organisasi_nama TEXT CHECK (organisasi_nama IS NULL OR length(organisasi_nama) BETWEEN 1 AND 160),
  judul TEXT NOT NULL CHECK (length(judul) BETWEEN 5 AND 140),
  jenis TEXT NOT NULL CHECK (jenis IN ('seminar','konferensi','audiensi','lokakarya')),
  tanggal TEXT NOT NULL CHECK (tanggal GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'),
  akhir TEXT NOT NULL CHECK (akhir GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'),
  jam_mulai TEXT CHECK (jam_mulai IS NULL OR jam_mulai GLOB '[0-2][0-9]:[0-5][0-9]'),
  jam_selesai TEXT CHECK (jam_selesai IS NULL OR jam_selesai GLOB '[0-2][0-9]:[0-5][0-9]'),
  mode TEXT NOT NULL CHECK (mode IN ('tatap_muka','daring','keduanya')),
  lokasi TEXT CHECK (lokasi IS NULL OR length(lokasi) BETWEEN 3 AND 200),
  prov TEXT CHECK (prov IS NULL OR prov GLOB '[0-9][0-9]'),
  tautan TEXT CHECK (tautan IS NULL OR (length(tautan) <= 600 AND tautan GLOB 'https://?*')),
  uraian TEXT NOT NULL CHECK (length(uraian) BETWEEN 10 AND 2000),
  terlihat TEXT NOT NULL DEFAULT 'akun' CHECK (terlihat IN ('akun','undangan')),
  poster TEXT CHECK (poster IS NULL OR length(poster) BETWEEN 10 AND 120),
  poster_tipe TEXT CHECK (poster_tipe IS NULL OR poster_tipe IN ('image/jpeg','image/png','image/webp')),
  kuota INTEGER CHECK (kuota IS NULL OR kuota BETWEEN 1 AND 100000),
  status TEXT NOT NULL DEFAULT 'draf' CHECK (status IN ('draf','menunggu','tayang','ditolak','batal')),
  versi INTEGER NOT NULL DEFAULT 1,           -- naik tiap isi berubah: admin tidak menyetujui isi yang belum ia baca
  alasan TEXT CHECK (alasan IS NULL OR length(alasan) <= 500),
  diputus_oleh INTEGER REFERENCES akun(id) ON DELETE SET NULL,
  diputus_pada INTEGER,
  dikirim_pada INTEGER,
  dibuat INTEGER NOT NULL DEFAULT (unixepoch()),
  diubah INTEGER NOT NULL DEFAULT (unixepoch()),
  CHECK (akhir >= tanggal),
  CHECK ((organisasi_id IS NULL) = (organisasi_nama IS NULL)),
  CHECK ((poster IS NULL) = (poster_tipe IS NULL)),
  CHECK (mode = 'daring' OR lokasi IS NOT NULL),
  CHECK (mode = 'tatap_muka' OR tautan IS NOT NULL),
  CHECK (status <> 'ditolak' OR alasan IS NOT NULL)
);
CREATE INDEX IF NOT EXISTS event_usul_status ON event_usul (status, tanggal);
CREATE INDEX IF NOT EXISTS event_usul_akun ON event_usul (akun_id, id DESC);

CREATE TABLE IF NOT EXISTS event_undang (
  event_usul_id INTEGER NOT NULL REFERENCES event_usul(id) ON DELETE CASCADE,
  akun_id INTEGER NOT NULL REFERENCES akun(id) ON DELETE CASCADE,
  dibuat INTEGER NOT NULL DEFAULT (unixepoch()),
  dibaca INTEGER,
  jawaban TEXT CHECK (jawaban IS NULL OR jawaban IN ('ikut','tidak')),
  UNIQUE (event_usul_id, akun_id)
);
CREATE INDEX IF NOT EXISTS event_undang_akun ON event_undang (akun_id, dibaca);

CREATE TRIGGER IF NOT EXISTS event_usul_awal BEFORE INSERT ON event_usul WHEN NEW.status <> 'draf'
BEGIN SELECT RAISE(ABORT, 'event_usul tidak boleh: harus mulai dari draf'); END;

-- Tayang hanya dari menunggu, oleh admin aktif selain pembuatnya.
CREATE TRIGGER IF NOT EXISTS event_usul_tayang BEFORE UPDATE ON event_usul
WHEN NEW.status = 'tayang' AND OLD.status <> 'tayang' AND (OLD.status <> 'menunggu' OR NEW.diputus_oleh IS NULL OR NEW.diputus_oleh = OLD.akun_id OR NEW.akun_id <> OLD.akun_id
  OR NOT EXISTS (SELECT 1 FROM akun WHERE id = NEW.diputus_oleh AND status = 'aktif' AND peran IN ('admin','super')))
BEGIN SELECT RAISE(ABORT, 'event_usul tidak boleh: persetujuan tidak sah'); END;

-- Isi yang sudah tayang tidak bisa berubah diam-diam; isi baru harus lewat 'menunggu' lagi.
CREATE TRIGGER IF NOT EXISTS event_usul_isi_tetap BEFORE UPDATE ON event_usul
WHEN OLD.status = 'tayang' AND NEW.status = 'tayang' AND (NEW.versi <> OLD.versi OR NEW.akun_id <> OLD.akun_id OR NEW.organisasi_id IS NOT OLD.organisasi_id OR NEW.organisasi_nama IS NOT OLD.organisasi_nama
  OR NEW.judul <> OLD.judul OR NEW.jenis <> OLD.jenis OR NEW.tanggal <> OLD.tanggal OR NEW.akhir <> OLD.akhir OR NEW.jam_mulai IS NOT OLD.jam_mulai OR NEW.jam_selesai IS NOT OLD.jam_selesai
  OR NEW.mode <> OLD.mode OR NEW.lokasi IS NOT OLD.lokasi OR NEW.prov IS NOT OLD.prov OR NEW.tautan IS NOT OLD.tautan OR NEW.uraian <> OLD.uraian OR NEW.terlihat <> OLD.terlihat OR NEW.poster IS NOT OLD.poster)
BEGIN SELECT RAISE(ABORT, 'event_usul tidak boleh: isi yang tayang harus ditinjau lagi'); END;

CREATE TRIGGER IF NOT EXISTS event_usul_slug_tetap BEFORE UPDATE OF slug ON event_usul WHEN NEW.slug <> OLD.slug
BEGIN SELECT RAISE(ABORT, 'event_usul tidak boleh: slug tetap'); END;

-- Undangan hanya untuk event yang tayang, bukan pembuatnya, paling banyak 200 per event.
CREATE TRIGGER IF NOT EXISTS event_undang_sah BEFORE INSERT ON event_undang
WHEN NOT EXISTS (SELECT 1 FROM event_usul WHERE id = NEW.event_usul_id AND status = 'tayang' AND akun_id <> NEW.akun_id)
  OR (SELECT COUNT(*) FROM event_undang WHERE event_usul_id = NEW.event_usul_id) >= 200
BEGIN SELECT RAISE(ABORT, 'event_undang tidak boleh: event belum tayang atau undangan penuh'); END;
