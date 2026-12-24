-- 0076_media.sql (docs/perencanaan/MEDIA-TULISAN.md): tulisan EBT dari akun mana pun, ditinjau redaksi. Idempoten; tanpa ALTER. D1 hanya lewat src/hak/tulisan.js.
-- Alur: draf -> dikirim -> terbit | perbaikan (kembali ke penulis, lalu dikirim lagi) | ditolak; terbit -> ditarik.
-- Trigger menegakkan transisi, isi beku, dua orang (pemutus bukan penulis; penerbit tak pernah menyunting), alasan, peran pemutus, dan batas 5 kiriman menunggu.
CREATE TABLE IF NOT EXISTS tulisan (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT NOT NULL UNIQUE CHECK (length(slug) BETWEEN 3 AND 100 AND slug NOT GLOB '*[^a-z0-9-]*'),
  judul TEXT NOT NULL CHECK (length(judul) BETWEEN 10 AND 140),
  ringkasan TEXT NOT NULL CHECK (length(ringkasan) BETWEEN 40 AND 300),
  rubrik TEXT NOT NULL CHECK (rubrik IN ('kabar','analisis','opini','penjelasan','cerita','wawancara')),
  isi TEXT NOT NULL CHECK (json_valid(isi) AND length(CAST(isi AS BLOB)) <= 61440),
  topik TEXT CHECK (topik IS NULL OR (length(topik) BETWEEN 2 AND 30 AND topik NOT GLOB '*[^a-z-]*')),
  prov TEXT CHECK (prov IS NULL OR prov GLOB '[0-9][0-9]'),
  kepentingan TEXT CHECK (kepentingan IS NULL OR length(kepentingan) BETWEEN 3 AND 600),
  bantuan_ai INTEGER NOT NULL DEFAULT 0 CHECK (bantuan_ai IN (0, 1)),
  status TEXT NOT NULL DEFAULT 'draf' CHECK (status IN ('draf','dikirim','perbaikan','terbit','ditolak','ditarik')),
  versi INTEGER NOT NULL DEFAULT 0 CHECK (versi >= 0),
  revisi INTEGER NOT NULL DEFAULT 0 CHECK (revisi >= 0),
  alasan TEXT CHECK (alasan IS NULL OR length(alasan) BETWEEN 5 AND 1000),
  oleh INTEGER NOT NULL REFERENCES akun(id),
  penyunting INTEGER REFERENCES akun(id),
  diputus_oleh INTEGER REFERENCES akun(id),
  terbit_pada INTEGER,
  dibuat INTEGER NOT NULL DEFAULT (unixepoch()),
  diubah INTEGER NOT NULL DEFAULT (unixepoch()),
  CHECK (status <> 'terbit' OR (terbit_pada IS NOT NULL AND diputus_oleh IS NOT NULL))
);
CREATE INDEX IF NOT EXISTS tulisan_terbit ON tulisan (status, terbit_pada DESC);
CREATE INDEX IF NOT EXISTS tulisan_rubrik ON tulisan (status, rubrik, terbit_pada DESC);
CREATE INDEX IF NOT EXISTS tulisan_oleh ON tulisan (oleh, status, diubah DESC);
CREATE INDEX IF NOT EXISTS tulisan_antrean ON tulisan (status, diubah);

-- tiap akun redaksi yang pernah menyunting isi; ia tak boleh menerbitkan tulisan itu
CREATE TABLE IF NOT EXISTS tulisan_penyunting (
  tulisan_id INTEGER NOT NULL REFERENCES tulisan(id),
  oleh INTEGER NOT NULL REFERENCES akun(id),
  waktu INTEGER NOT NULL DEFAULT (unixepoch()),
  PRIMARY KEY (tulisan_id, oleh)
);

CREATE TABLE IF NOT EXISTS tulisan_sumber (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  tulisan_id INTEGER NOT NULL REFERENCES tulisan(id),
  judul TEXT NOT NULL CHECK (length(judul) BETWEEN 3 AND 200),
  penerbit TEXT NOT NULL CHECK (length(penerbit) BETWEEN 2 AND 120),
  url TEXT NOT NULL CHECK (url GLOB 'https://?*' AND url NOT GLOB '* *' AND length(url) <= 500),
  tanggal TEXT NOT NULL CHECK (tanggal GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]')
);
CREATE INDEX IF NOT EXISTS tulisan_sumber_induk ON tulisan_sumber (tulisan_id, id);

-- isi beku tiap kali dikirim atau diterbitkan
CREATE TABLE IF NOT EXISTS tulisan_versi (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  tulisan_id INTEGER NOT NULL REFERENCES tulisan(id),
  versi INTEGER NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('dikirim','terbit')),
  judul TEXT NOT NULL,
  ringkasan TEXT NOT NULL,
  rubrik TEXT NOT NULL,
  isi TEXT NOT NULL,
  kepentingan TEXT,
  sumber TEXT NOT NULL,
  waktu INTEGER NOT NULL DEFAULT (unixepoch()),
  UNIQUE (tulisan_id, versi, status)
);

-- catatan redaksi (alasan keputusan) dan koreksi publik bertanggal
CREATE TABLE IF NOT EXISTS tulisan_catatan (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  tulisan_id INTEGER NOT NULL REFERENCES tulisan(id),
  jenis TEXT NOT NULL CHECK (jenis IN ('perbaikan','tolak','tarik','koreksi')),
  isi TEXT NOT NULL CHECK (length(isi) BETWEEN 5 AND 1000),
  oleh INTEGER NOT NULL REFERENCES akun(id),
  waktu INTEGER NOT NULL DEFAULT (unixepoch())
);
CREATE INDEX IF NOT EXISTS tulisan_catatan_induk ON tulisan_catatan (tulisan_id, id);

CREATE TRIGGER IF NOT EXISTS tulisan_awal
BEFORE INSERT ON tulisan WHEN NEW.status <> 'draf' OR NEW.versi <> 0
BEGIN SELECT RAISE(ABORT, 'tulisan baru tidak boleh selain draf'); END;

CREATE TRIGGER IF NOT EXISTS tulisan_tetap
BEFORE UPDATE OF id, slug, oleh, dibuat ON tulisan
WHEN NEW.id IS NOT OLD.id OR NEW.slug IS NOT OLD.slug OR NEW.oleh IS NOT OLD.oleh OR NEW.dibuat IS NOT OLD.dibuat
BEGIN SELECT RAISE(ABORT, 'identitas tulisan tidak boleh diubah'); END;

-- simpan atas naskah basi ditolak: tiap simpan isi menaikkan revisi tepat satu dari revisi yang dibaca klien (membatalkan seluruh batch, sumber ikut utuh)
CREATE TRIGGER IF NOT EXISTS tulisan_revisi
BEFORE UPDATE OF revisi ON tulisan WHEN NEW.revisi <> OLD.revisi + 1
BEGIN SELECT RAISE(ABORT, 'revisi basi tidak boleh menimpa'); END;

CREATE TRIGGER IF NOT EXISTS tulisan_tanpa_hapus
BEFORE DELETE ON tulisan
BEGIN SELECT RAISE(ABORT, 'tulisan tidak boleh dihapus'); END;

CREATE TRIGGER IF NOT EXISTS tulisan_transisi
BEFORE UPDATE OF status ON tulisan
WHEN NEW.status <> OLD.status AND NOT (
  (OLD.status IN ('draf','perbaikan') AND NEW.status = 'dikirim') OR
  (OLD.status = 'dikirim' AND NEW.status IN ('terbit','perbaikan','ditolak')) OR
  (OLD.status = 'terbit' AND NEW.status = 'ditarik'))
BEGIN SELECT RAISE(ABORT, 'perpindahan status tidak boleh'); END;

CREATE TRIGGER IF NOT EXISTS tulisan_beku
BEFORE UPDATE ON tulisan
WHEN OLD.status NOT IN ('draf','perbaikan') AND (
  NEW.status = OLD.status OR NEW.judul IS NOT OLD.judul OR NEW.ringkasan IS NOT OLD.ringkasan OR NEW.rubrik IS NOT OLD.rubrik
  OR NEW.isi IS NOT OLD.isi OR NEW.topik IS NOT OLD.topik OR NEW.prov IS NOT OLD.prov OR NEW.kepentingan IS NOT OLD.kepentingan
  OR NEW.bantuan_ai IS NOT OLD.bantuan_ai OR NEW.versi IS NOT OLD.versi OR NEW.penyunting IS NOT OLD.penyunting)
BEGIN SELECT RAISE(ABORT, 'isi tulisan beku tidak boleh diubah'); END;

CREATE TRIGGER IF NOT EXISTS tulisan_kirim
BEFORE UPDATE OF status ON tulisan
WHEN NEW.status = 'dikirim' AND OLD.status <> 'dikirim'
BEGIN
  SELECT RAISE(ABORT, 'versi kiriman harus ke versi berikutnya') WHERE NEW.versi <> OLD.versi + 1;
  SELECT RAISE(ABORT, 'tidak boleh dikirim tanpa pernyataan kepentingan') WHERE NEW.kepentingan IS NULL;
  SELECT RAISE(ABORT, 'rubrik ini tidak boleh dikirim tanpa sumber')
    WHERE NEW.rubrik IN ('kabar','analisis','penjelasan') AND NOT EXISTS (SELECT 1 FROM tulisan_sumber WHERE tulisan_id = NEW.id);
  SELECT RAISE(ABORT, 'tidak boleh lebih dari 5 kiriman menunggu')
    WHERE (SELECT count(*) FROM tulisan WHERE oleh = NEW.oleh AND status = 'dikirim') >= 5;
END;

CREATE TRIGGER IF NOT EXISTS tulisan_putus
BEFORE UPDATE OF status ON tulisan
WHEN NEW.status IN ('terbit','perbaikan','ditolak','ditarik') AND NEW.status <> OLD.status
BEGIN
  SELECT RAISE(ABORT, 'penulis tidak boleh memutus tulisannya sendiri') WHERE NEW.diputus_oleh IS NULL OR NEW.diputus_oleh = NEW.oleh;
  SELECT RAISE(ABORT, 'peran ini tidak boleh memutus') WHERE NOT EXISTS (
    SELECT 1 FROM akun WHERE id = NEW.diputus_oleh AND status = 'aktif'
    AND (peran IN ('kurator','pengurus','super') OR (peran = 'admin' AND NEW.status = 'perbaikan')));
  SELECT RAISE(ABORT, 'penyunting tidak boleh menerbitkan')
    WHERE NEW.status = 'terbit' AND EXISTS (SELECT 1 FROM tulisan_penyunting WHERE tulisan_id = NEW.id AND oleh = NEW.diputus_oleh);
  SELECT RAISE(ABORT, 'keputusan ini tidak boleh tanpa alasan') WHERE NEW.status <> 'terbit' AND (NEW.alasan IS NULL OR length(trim(NEW.alasan)) < 5);
END;

CREATE TRIGGER IF NOT EXISTS tulisan_catat_penyunting
AFTER UPDATE OF penyunting ON tulisan WHEN NEW.penyunting IS NOT NULL
BEGIN INSERT OR IGNORE INTO tulisan_penyunting (tulisan_id, oleh) VALUES (NEW.id, NEW.penyunting); END;

CREATE TRIGGER IF NOT EXISTS tulisan_bekukan_versi
AFTER UPDATE OF status ON tulisan WHEN NEW.status IN ('dikirim','terbit') AND NEW.status <> OLD.status
BEGIN
  INSERT INTO tulisan_versi (tulisan_id, versi, status, judul, ringkasan, rubrik, isi, kepentingan, sumber)
  VALUES (NEW.id, NEW.versi, NEW.status, NEW.judul, NEW.ringkasan, NEW.rubrik, NEW.isi, NEW.kepentingan,
    (SELECT json_group_array(json_object('judul', judul, 'penerbit', penerbit, 'url', url, 'tanggal', tanggal)) FROM tulisan_sumber WHERE tulisan_id = NEW.id));
END;

CREATE TRIGGER IF NOT EXISTS tulisan_catat_alasan
AFTER UPDATE OF status ON tulisan WHEN NEW.status IN ('perbaikan','ditolak','ditarik') AND NEW.status <> OLD.status
BEGIN
  INSERT INTO tulisan_catatan (tulisan_id, jenis, isi, oleh)
  VALUES (NEW.id, CASE NEW.status WHEN 'perbaikan' THEN 'perbaikan' WHEN 'ditolak' THEN 'tolak' ELSE 'tarik' END, NEW.alasan, NEW.diputus_oleh);
END;

CREATE TRIGGER IF NOT EXISTS tulisan_koreksi_sah
BEFORE INSERT ON tulisan_catatan WHEN NEW.jenis = 'koreksi' AND NOT EXISTS (
  SELECT 1 FROM tulisan t JOIN akun a ON a.id = NEW.oleh
  WHERE t.id = NEW.tulisan_id AND t.status = 'terbit' AND t.oleh <> NEW.oleh AND a.status = 'aktif' AND a.peran IN ('kurator','pengurus','super'))
BEGIN SELECT RAISE(ABORT, 'koreksi tidak boleh di sini'); END;

CREATE TRIGGER IF NOT EXISTS tulisan_sumber_tambah
BEFORE INSERT ON tulisan_sumber WHEN (SELECT status FROM tulisan WHERE id = NEW.tulisan_id) NOT IN ('draf','perbaikan')
BEGIN SELECT RAISE(ABORT, 'sumber tulisan beku tidak boleh diubah'); END;

CREATE TRIGGER IF NOT EXISTS tulisan_sumber_ubah
BEFORE UPDATE ON tulisan_sumber
BEGIN SELECT RAISE(ABORT, 'sumber tidak boleh disunting di tempat'); END;

CREATE TRIGGER IF NOT EXISTS tulisan_sumber_hapus
BEFORE DELETE ON tulisan_sumber WHEN (SELECT status FROM tulisan WHERE id = OLD.tulisan_id) NOT IN ('draf','perbaikan')
BEGIN SELECT RAISE(ABORT, 'sumber tulisan beku tidak boleh dihapus'); END;

CREATE TRIGGER IF NOT EXISTS tulisan_versi_tanpa_ubah
BEFORE UPDATE ON tulisan_versi
BEGIN SELECT RAISE(ABORT, 'versi tidak boleh diubah'); END;

CREATE TRIGGER IF NOT EXISTS tulisan_versi_tanpa_hapus
BEFORE DELETE ON tulisan_versi
BEGIN SELECT RAISE(ABORT, 'versi tidak boleh dihapus'); END;

CREATE TRIGGER IF NOT EXISTS tulisan_catatan_tanpa_ubah
BEFORE UPDATE ON tulisan_catatan
BEGIN SELECT RAISE(ABORT, 'catatan tidak boleh diubah'); END;

CREATE TRIGGER IF NOT EXISTS tulisan_catatan_tanpa_hapus
BEFORE DELETE ON tulisan_catatan
BEGIN SELECT RAISE(ABORT, 'catatan tidak boleh dihapus'); END;

CREATE TRIGGER IF NOT EXISTS tulisan_penyunting_tanpa_ubah
BEFORE UPDATE ON tulisan_penyunting
BEGIN SELECT RAISE(ABORT, 'daftar penyunting tidak boleh diubah'); END;

CREATE TRIGGER IF NOT EXISTS tulisan_penyunting_tanpa_hapus
BEFORE DELETE ON tulisan_penyunting
BEGIN SELECT RAISE(ABORT, 'daftar penyunting tidak boleh dihapus'); END;
