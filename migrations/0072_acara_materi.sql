-- 0072_acara_materi.sql: tarif acara, bukti bayar peserta, materi dan rekaman. Idempoten.
-- tarif NULL = belum diumumkan, 0 = gratis. jumlah bukti = tagihan saat dikirim (dihitung server).
CREATE TABLE IF NOT EXISTS acara_tarif (
  event_id TEXT PRIMARY KEY CHECK (length(event_id) BETWEEN 1 AND 80),
  tarif_anggota INTEGER CHECK (tarif_anggota IS NULL OR tarif_anggota BETWEEN 0 AND 100000000),
  tarif_umum INTEGER CHECK (tarif_umum IS NULL OR tarif_umum BETWEEN 0 AND 100000000),
  oleh INTEGER REFERENCES akun(id) ON DELETE SET NULL,
  diubah INTEGER NOT NULL DEFAULT (unixepoch())
);
CREATE TABLE IF NOT EXISTS acara_bayar (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  event_id TEXT NOT NULL CHECK (length(event_id) BETWEEN 1 AND 80),
  akun_id INTEGER NOT NULL REFERENCES akun(id) ON DELETE CASCADE,
  jumlah INTEGER NOT NULL CHECK (jumlah > 0),
  kunci TEXT NOT NULL CHECK (length(kunci) <= 80),
  tipe TEXT NOT NULL CHECK (tipe IN ('application/pdf','image/jpeg','image/png','image/webp')),
  status TEXT NOT NULL DEFAULT 'baru' CHECK (status IN ('baru','setuju','tolak')),
  alasan TEXT CHECK (alasan IS NULL OR length(alasan) <= 300),
  dibuat INTEGER NOT NULL DEFAULT (unixepoch()),
  diputus_pada INTEGER,
  diputus_oleh INTEGER REFERENCES akun(id) ON DELETE SET NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS acara_bayar_satu ON acara_bayar (event_id, akun_id) WHERE status = 'baru';
CREATE INDEX IF NOT EXISTS acara_bayar_status ON acara_bayar (status, id);
CREATE TABLE IF NOT EXISTS acara_materi (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  event_id TEXT NOT NULL CHECK (length(event_id) BETWEEN 1 AND 80),
  judul TEXT NOT NULL CHECK (length(judul) BETWEEN 3 AND 160),
  jenis TEXT NOT NULL CHECK (jenis IN ('berkas','video')),
  akses TEXT NOT NULL CHECK (akses IN ('peserta','anggota','akun')),
  kunci TEXT CHECK (kunci IS NULL OR length(kunci) <= 80),
  nama TEXT CHECK (nama IS NULL OR length(nama) <= 120),
  tipe TEXT CHECK (tipe IS NULL OR tipe IN ('pdf','pptx')),
  url TEXT CHECK (url IS NULL OR (length(url) <= 300 AND url LIKE 'https://%')),
  oleh INTEGER REFERENCES akun(id) ON DELETE SET NULL,
  dibuat INTEGER NOT NULL DEFAULT (unixepoch()),
  CHECK ((jenis = 'berkas' AND kunci IS NOT NULL AND url IS NULL) OR (jenis = 'video' AND url IS NOT NULL AND kunci IS NULL))
);
CREATE INDEX IF NOT EXISTS acara_materi_event ON acara_materi (event_id, id);
