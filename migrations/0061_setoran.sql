-- 0061_setoran.sql: dokumen yang disetor pengguna, ditinjau admin. Idempoten (IF NOT EXISTS). D1 hanya lewat src/hak/setoran.js.
-- Alur: menunggu -> disetujui | ditolak (alasan wajib); penyetor boleh menarik (menunggu atau disetujui). Berkas di R2, kunci acak dari server.
CREATE TABLE IF NOT EXISTS setoran (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  akun_id INTEGER NOT NULL REFERENCES akun(id) ON DELETE CASCADE,
  judul TEXT NOT NULL CHECK (length(judul) BETWEEN 3 AND 200),
  jenis TEXT NOT NULL CHECK (jenis IN ('laporan','data','peta','regulasi','kajian','presentasi','lainnya')),
  topik TEXT NOT NULL CHECK (topik IN ('surya','bayu','hidro','panas-bumi','bioenergi','biomassa-sampah','penyimpanan','hidrogen','nuklir')),
  prov TEXT CHECK (prov IS NULL OR (length(prov) = 2 AND prov NOT GLOB '*[^0-9]*')),
  tahun INTEGER NOT NULL CHECK (tahun BETWEEN 2000 AND 2100),
  penerbit TEXT NOT NULL CHECK (length(penerbit) BETWEEN 2 AND 160),
  tautan TEXT CHECK (tautan IS NULL OR length(tautan) <= 600),
  uraian TEXT NOT NULL CHECK (length(uraian) BETWEEN 10 AND 3000),
  kunci TEXT NOT NULL UNIQUE CHECK (length(kunci) BETWEEN 10 AND 80),
  tipe TEXT NOT NULL CHECK (tipe IN ('pdf','docx','xlsx','pptx','csv','png','jpg','webp')),
  ukuran INTEGER NOT NULL CHECK (ukuran BETWEEN 1 AND 20971520),
  hak INTEGER NOT NULL CHECK (hak = 1),
  berbagi TEXT NOT NULL CHECK (berbagi IN ('semua','meti')),
  tampil_nama INTEGER NOT NULL DEFAULT 0 CHECK (tampil_nama IN (0,1)),
  status TEXT NOT NULL DEFAULT 'menunggu' CHECK (status IN ('menunggu','disetujui','ditolak','ditarik')),
  alasan TEXT CHECK (alasan IS NULL OR length(alasan) <= 500),
  dibuat INTEGER NOT NULL DEFAULT (unixepoch()),
  diputus_pada INTEGER,
  diputus_oleh INTEGER REFERENCES akun(id) ON DELETE SET NULL,
  CHECK (status <> 'ditolak' OR alasan IS NOT NULL)
);
CREATE INDEX IF NOT EXISTS setoran_status ON setoran (status, id DESC);
CREATE INDEX IF NOT EXISTS setoran_akun ON setoran (akun_id, id DESC);
