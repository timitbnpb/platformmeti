-- 0090_pengetahuan_mitra.sql (docs/perencanaan/PENGETAHUAN-MITRA.md K-1, K-2, K-10, K-11, K-12): naskah kebijakan dan izin penulisnya, kliping, mitra dan hubungannya, permintaan kerja sama masuk. Idempoten; tanpa ALTER.
-- D1 hanya lewat src/hak/naskah_kebijakan.js dan src/hak/mitra.js. muatan_id menunjuk muatan(id) milik 0080, tanpa FOREIGN KEY (sama dengan 0081 dan 0091).
-- diubah NULL = baris belum disunting sejak dimuat; pembatalan muatan hanya menghapus baris seperti itu.

CREATE TABLE IF NOT EXISTS naskah_kebijakan (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  judul TEXT NOT NULL CHECK (length(judul) BETWEEN 5 AND 300),
  jenis TEXT NOT NULL CHECK (jenis IN ('naskah_kebijakan','kajian','kertas_kerja')),
  asal TEXT NOT NULL CHECK (asal IN ('pusat','bidang','wilayah','komite','institute','energi_muda')),
  asal_rinci TEXT CHECK (asal_rinci IS NULL OR length(asal_rinci) BETWEEN 1 AND 120),
  kode_prov TEXT CHECK (kode_prov IS NULL OR kode_prov GLOB '[0-9][0-9]'),
  penulis TEXT NOT NULL CHECK (length(penulis) BETWEEN 2 AND 300),
  kedudukan TEXT NOT NULL DEFAULT 'pandangan_penulis' CHECK (kedudukan IN ('pandangan_penulis','posisi_resmi')),
  ringkas TEXT CHECK (ringkas IS NULL OR length(ringkas) <= 2000),
  tema TEXT CHECK (tema IS NULL OR length(tema) BETWEEN 1 AND 80),
  bahasa TEXT NOT NULL DEFAULT 'id' CHECK (bahasa IN ('id','en')),
  tanggal TEXT CHECK (tanggal IS NULL OR tanggal GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'),
  -- jalur berkas di arsip sekretariat: petunjuk untuk admin, tidak pernah keluar ke peran lain
  berkas_jalur TEXT CHECK (berkas_jalur IS NULL OR length(berkas_jalur) BETWEEN 1 AND 300),
  berkas_kunci TEXT UNIQUE,
  berkas_nama TEXT CHECK (berkas_nama IS NULL OR length(berkas_nama) BETWEEN 1 AND 200),
  berkas_ukuran INTEGER CHECK (berkas_ukuran IS NULL OR berkas_ukuran > 0),
  -- nomor seri diberikan server saat izin tayang pertama tercatat dan tidak pernah berubah (RANCANGAN-INDUK-100 butir 78)
  seri_tahun INTEGER CHECK (seri_tahun IS NULL OR seri_tahun BETWEEN 2000 AND 2100),
  seri_urut INTEGER CHECK (seri_urut IS NULL OR seri_urut >= 1),
  status TEXT NOT NULL DEFAULT 'aktif' CHECK (status IN ('aktif','ditarik')),
  muatan_id INTEGER,
  oleh INTEGER NOT NULL REFERENCES akun(id),
  dibuat INTEGER NOT NULL DEFAULT (unixepoch()),
  diubah INTEGER,
  CHECK ((seri_tahun IS NULL) = (seri_urut IS NULL)),
  CHECK ((berkas_kunci IS NULL) = (berkas_nama IS NULL))
);
CREATE UNIQUE INDEX IF NOT EXISTS naskah_kebijakan_seri ON naskah_kebijakan (seri_tahun, seri_urut) WHERE seri_tahun IS NOT NULL;
CREATE INDEX IF NOT EXISTS naskah_kebijakan_saring ON naskah_kebijakan (status, asal, jenis);
CREATE INDEX IF NOT EXISTS naskah_kebijakan_muatan ON naskah_kebijakan (muatan_id);

-- Catatan izin penulis: hanya bertambah. Izin yang berlaku = baris terakhir; tanpa baris = belum ada izin.
CREATE TABLE IF NOT EXISTS naskah_izin (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  naskah_id INTEGER NOT NULL REFERENCES naskah_kebijakan(id),
  status TEXT NOT NULL CHECK (status IN ('diberikan','ditolak','dicabut')),
  bukti TEXT NOT NULL CHECK (length(bukti) BETWEEN 5 AND 500),
  tanggal TEXT NOT NULL CHECK (tanggal GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'),
  oleh INTEGER NOT NULL REFERENCES akun(id),
  dibuat INTEGER NOT NULL DEFAULT (unixepoch())
);
CREATE INDEX IF NOT EXISTS naskah_izin_naskah ON naskah_izin (naskah_id, id);
CREATE TRIGGER IF NOT EXISTS naskah_izin_tetap_ubah BEFORE UPDATE ON naskah_izin
BEGIN
  SELECT RAISE(ABORT, 'naskah_izin hanya bertambah');
END;
CREATE TRIGGER IF NOT EXISTS naskah_izin_tetap_hapus BEFORE DELETE ON naskah_izin
BEGIN
  SELECT RAISE(ABORT, 'naskah_izin hanya bertambah');
END;
-- Naskah yang sudah punya catatan izin tidak dihapus (pembatalan muatan pun tidak).
CREATE TRIGGER IF NOT EXISTS naskah_kebijakan_berizin BEFORE DELETE ON naskah_kebijakan
WHEN EXISTS (SELECT 1 FROM naskah_izin WHERE naskah_id = OLD.id)
BEGIN
  SELECT RAISE(ABORT, 'naskah berizin tidak dihapus');
END;

-- Kliping (K-2): tautan saja. Isi berita tidak disimpan.
CREATE TABLE IF NOT EXISTS kliping (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  judul TEXT NOT NULL CHECK (length(judul) BETWEEN 5 AND 300),
  media TEXT NOT NULL CHECK (length(media) BETWEEN 2 AND 80),
  url TEXT NOT NULL UNIQUE CHECK (url LIKE 'https://%' AND length(url) <= 600 AND instr(lower(url), 'antaranews') = 0),
  tanggal TEXT CHECK (tanggal IS NULL OR tanggal GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'),
  kegiatan TEXT NOT NULL CHECK (length(kegiatan) BETWEEN 3 AND 160),
  acara TEXT CHECK (acara IS NULL OR (length(acara) BETWEEN 1 AND 120 AND acara NOT GLOB '*[^a-z0-9_.-]*')),
  status TEXT NOT NULL DEFAULT 'tayang' CHECK (status IN ('tayang','sembunyi')),
  muatan_id INTEGER,
  oleh INTEGER NOT NULL REFERENCES akun(id),
  dibuat INTEGER NOT NULL DEFAULT (unixepoch()),
  diubah INTEGER
);
CREATE INDEX IF NOT EXISTS kliping_kegiatan ON kliping (status, kegiatan, tanggal);
CREATE INDEX IF NOT EXISTS kliping_acara ON kliping (acara) WHERE acara IS NOT NULL;
CREATE INDEX IF NOT EXISTS kliping_muatan ON kliping (muatan_id);

-- Mitra (K-10): lembaga. Logo hanya tersaji bila izinnya tercatat.
CREATE TABLE IF NOT EXISTS mitra (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nama TEXT NOT NULL CHECK (length(nama) BETWEEN 2 AND 160),
  kunci TEXT NOT NULL UNIQUE CHECK (length(kunci) BETWEEN 2 AND 160),
  negara TEXT CHECK (negara IS NULL OR length(negara) BETWEEN 2 AND 60),
  situs TEXT CHECK (situs IS NULL OR (situs LIKE 'https://%' AND length(situs) <= 300)),
  ringkas TEXT CHECK (ringkas IS NULL OR length(ringkas) <= 600),
  logo_kunci TEXT UNIQUE,
  logo_izin TEXT CHECK (logo_izin IS NULL OR length(logo_izin) BETWEEN 5 AND 500),
  status TEXT NOT NULL DEFAULT 'draf' CHECK (status IN ('draf','terbit','arsip')),
  muatan_id INTEGER,
  oleh INTEGER NOT NULL REFERENCES akun(id),
  dibuat INTEGER NOT NULL DEFAULT (unixepoch()),
  diubah INTEGER,
  CHECK (logo_kunci IS NULL OR logo_izin IS NOT NULL)
);
CREATE INDEX IF NOT EXISTS mitra_muatan ON mitra (muatan_id);

-- Hubungan (K-10, K-12). Tampil publik hanya bila berjenis dan terbukti di sumber terbuka atau disahkan admin.
-- Pertemuan atau undangan saja = status penjajakan, tampil internal, tanpa jenis.
CREATE TABLE IF NOT EXISTS mitra_hubungan (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  mitra_id INTEGER NOT NULL REFERENCES mitra(id),
  jenis TEXT CHECK (jenis IS NULL OR jenis IN ('nota_kesepahaman','kerja_sama_acara','sponsor','dukungan','anggota_lembaga')),
  lingkup TEXT NOT NULL DEFAULT 'nasional' CHECK (lingkup IN ('nasional','internasional')),
  bentuk TEXT CHECK (bentuk IS NULL OR length(bentuk) <= 600),
  tujuan TEXT CHECK (tujuan IS NULL OR length(tujuan) <= 600),
  kegiatan TEXT CHECK (kegiatan IS NULL OR length(kegiatan) <= 1000),
  mulai TEXT CHECK (mulai IS NULL OR mulai GLOB '[0-9][0-9][0-9][0-9]' OR mulai GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]' OR mulai GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'),
  status TEXT NOT NULL DEFAULT 'penjajakan' CHECK (status IN ('penjajakan','berjalan','selesai','berhenti')),
  bukti_url TEXT CHECK (bukti_url IS NULL OR (bukti_url LIKE 'https://%' AND length(bukti_url) <= 600 AND instr(lower(bukti_url), 'antaranews') = 0)),
  bukti_catatan TEXT CHECK (bukti_catatan IS NULL OR length(bukti_catatan) <= 500),
  bukti_periksa TEXT CHECK (bukti_periksa IS NULL OR bukti_periksa GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'),
  sah INTEGER NOT NULL DEFAULT 0 CHECK (sah IN (0, 1)),
  tampil TEXT NOT NULL DEFAULT 'internal' CHECK (tampil IN ('publik','internal')),
  muatan_id INTEGER,
  oleh INTEGER NOT NULL REFERENCES akun(id),
  dibuat INTEGER NOT NULL DEFAULT (unixepoch()),
  diubah INTEGER,
  CHECK (jenis IS NOT NULL OR status = 'penjajakan'),
  CHECK (tampil = 'internal' OR (jenis IS NOT NULL AND (bukti_url IS NOT NULL OR sah = 1)))
);
CREATE INDEX IF NOT EXISTS mitra_hubungan_mitra ON mitra_hubungan (mitra_id);
CREATE INDEX IF NOT EXISTS mitra_hubungan_muatan ON mitra_hubungan (muatan_id);

-- Permintaan kerja sama masuk (K-11): penanggung jawab dan batas jawab. Isinya data pribadi, tidak pernah masuk jejak.
CREATE TABLE IF NOT EXISTS mitra_masuk (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  lembaga TEXT NOT NULL CHECK (length(lembaga) BETWEEN 2 AND 160),
  nama TEXT NOT NULL CHECK (length(nama) BETWEEN 2 AND 120),
  jabatan TEXT CHECK (jabatan IS NULL OR length(jabatan) <= 120),
  surel TEXT NOT NULL CHECK (length(surel) BETWEEN 5 AND 160),
  telepon TEXT CHECK (telepon IS NULL OR length(telepon) BETWEEN 6 AND 20),
  negara TEXT CHECK (negara IS NULL OR length(negara) BETWEEN 2 AND 60),
  bentuk TEXT NOT NULL CHECK (bentuk IN ('nota_kesepahaman','kerja_sama_acara','sponsor','dukungan','anggota_lembaga','lainnya')),
  pesan TEXT NOT NULL CHECK (length(pesan) BETWEEN 10 AND 2000),
  setuju INTEGER NOT NULL CHECK (setuju = 1),
  akun_id INTEGER REFERENCES akun(id),
  ip_hash TEXT CHECK (ip_hash IS NULL OR length(ip_hash) = 16),
  status TEXT NOT NULL DEFAULT 'baru' CHECK (status IN ('baru','ditinjau','dijawab','ditolak','selesai')),
  penanggung_jawab INTEGER REFERENCES akun(id),
  batas_jawab INTEGER NOT NULL DEFAULT (unixepoch() + 604800),
  catatan TEXT CHECK (catatan IS NULL OR length(catatan) <= 1000),
  dibuat INTEGER NOT NULL DEFAULT (unixepoch()),
  diubah INTEGER
);
CREATE INDEX IF NOT EXISTS mitra_masuk_antre ON mitra_masuk (status, batas_jawab);

CREATE TABLE IF NOT EXISTS mitra_masuk_riwayat (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  masuk_id INTEGER NOT NULL REFERENCES mitra_masuk(id),
  status TEXT NOT NULL CHECK (status IN ('baru','ditinjau','dijawab','ditolak','selesai')),
  penanggung_jawab INTEGER REFERENCES akun(id),
  batas_jawab INTEGER NOT NULL,
  oleh INTEGER REFERENCES akun(id),
  dibuat INTEGER NOT NULL DEFAULT (unixepoch())
);
CREATE INDEX IF NOT EXISTS mitra_masuk_riwayat_masuk ON mitra_masuk_riwayat (masuk_id, id);
CREATE TRIGGER IF NOT EXISTS mitra_masuk_riwayat_tetap_ubah BEFORE UPDATE ON mitra_masuk_riwayat
BEGIN
  SELECT RAISE(ABORT, 'mitra_masuk_riwayat hanya bertambah');
END;
CREATE TRIGGER IF NOT EXISTS mitra_masuk_riwayat_tetap_hapus BEFORE DELETE ON mitra_masuk_riwayat
BEGIN
  SELECT RAISE(ABORT, 'mitra_masuk_riwayat hanya bertambah');
END;
