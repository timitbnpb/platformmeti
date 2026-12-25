-- 0084_ruang_acara.sql (docs/perencanaan/RUANG-ACARA-WILAYAH.md §2): ruang acara, panitia, agenda, undangan, risalah, kerja sama, pengingat. Idempoten; tanpa ALTER. D1 hanya lewat src/hak/*.
-- Pendaftaran, tiket, hadir, sertifikat, survei memakai modul acara dengan id 'ruang-<kode>' (R-3). muatan(id) dibuat 0080; tanpa FOREIGN KEY.
-- mulai/selesai: 'YYYY-MM-DD' atau 'YYYY-MM-DDTHH:MM' waktu setempat menurut zona.

CREATE TABLE IF NOT EXISTS acara_ruang (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  kode TEXT NOT NULL UNIQUE CHECK (length(kode) BETWEEN 2 AND 60 AND kode NOT GLOB '*[^a-z0-9-]*'),
  nama TEXT NOT NULL CHECK (length(nama) BETWEEN 3 AND 160),
  templat TEXT NOT NULL CHECK (templat IN ('rakernas','munas','konferensi','seminar','pelantikan','rapat','turnamen')),
  induk_id INTEGER REFERENCES acara_ruang(id) ON DELETE SET NULL,
  tema TEXT CHECK (tema IS NULL OR length(tema) <= 200),
  ringkas TEXT CHECK (ringkas IS NULL OR length(ringkas) <= 2000),
  mulai TEXT CHECK (mulai IS NULL OR mulai GLOB '[0-9][0-9][0-9][0-9]-[0-1][0-9]-[0-3][0-9]*'),
  selesai TEXT CHECK (selesai IS NULL OR selesai GLOB '[0-9][0-9][0-9][0-9]-[0-1][0-9]-[0-3][0-9]*'),
  zona TEXT NOT NULL DEFAULT 'WIB' CHECK (zona IN ('WIB','WITA','WIT')),
  tempat TEXT CHECK (tempat IS NULL OR length(tempat) <= 200),
  ruang_rapat TEXT CHECK (ruang_rapat IS NULL OR length(trim(ruang_rapat)) BETWEEN 2 AND 80),
  pilihan TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(pilihan) AND length(pilihan) <= 8000),
  tautan_daring TEXT CHECK (tautan_daring IS NULL OR (tautan_daring GLOB 'https://?*' AND length(tautan_daring) <= 600)),
  batas_jawab TEXT CHECK (batas_jawab IS NULL OR batas_jawab GLOB '[0-9][0-9][0-9][0-9]-[0-1][0-9]-[0-3][0-9]'),
  kuorum INTEGER CHECK (kuorum IS NULL OR kuorum BETWEEN 1 AND 100000),
  kuota_wilayah TEXT NOT NULL DEFAULT '{}' CHECK (json_valid(kuota_wilayah) AND length(kuota_wilayah) <= 2000),
  pasca_ringkasan TEXT CHECK (pasca_ringkasan IS NULL OR length(pasca_ringkasan) <= 4000),
  pasca_tindak TEXT CHECK (pasca_tindak IS NULL OR length(pasca_tindak) <= 4000),
  status TEXT NOT NULL DEFAULT 'rancangan' CHECK (status IN ('rancangan','dikonfirmasi','berlangsung','selesai','batal')),
  akses TEXT NOT NULL DEFAULT 'panitia' CHECK (akses IN ('panitia','pengurus','anggota','semua')),
  bagian TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(bagian) AND length(bagian) <= 1000),
  muatan_id INTEGER,
  dibuat INTEGER NOT NULL DEFAULT (unixepoch()),
  diubah INTEGER,
  oleh INTEGER REFERENCES akun(id) ON DELETE SET NULL,
  CHECK (status NOT IN ('dikonfirmasi','berlangsung') OR mulai IS NOT NULL),
  CHECK (mulai IS NULL OR selesai IS NULL OR selesai >= substr(mulai, 1, length(selesai)))
);

-- Butir 12: satu ruang rapat tidak dipakai dua acara pada waktu yang beririsan. Tanggal tanpa jam = sehari penuh; tanpa selesai = sampai akhir hari mulai.
CREATE TRIGGER IF NOT EXISTS acara_ruang_rapat_baru BEFORE INSERT ON acara_ruang
WHEN NEW.ruang_rapat IS NOT NULL AND NEW.mulai IS NOT NULL AND NEW.status <> 'batal' AND EXISTS (SELECT 1 FROM acara_ruang x
  WHERE x.ruang_rapat IS NOT NULL AND x.mulai IS NOT NULL AND x.status <> 'batal' AND lower(trim(x.ruang_rapat)) = lower(trim(NEW.ruang_rapat))
  AND CASE WHEN length(x.mulai) = 10 THEN x.mulai || 'T00:00' ELSE x.mulai END
    < CASE WHEN NEW.selesai IS NULL THEN substr(NEW.mulai, 1, 10) || 'T23:59' WHEN length(NEW.selesai) = 10 THEN NEW.selesai || 'T23:59' ELSE NEW.selesai END
  AND CASE WHEN length(NEW.mulai) = 10 THEN NEW.mulai || 'T00:00' ELSE NEW.mulai END
    < CASE WHEN x.selesai IS NULL THEN substr(x.mulai, 1, 10) || 'T23:59' WHEN length(x.selesai) = 10 THEN x.selesai || 'T23:59' ELSE x.selesai END)
BEGIN SELECT RAISE(ABORT, 'ruang rapat bentrok'); END;
CREATE TRIGGER IF NOT EXISTS acara_ruang_rapat_ubah BEFORE UPDATE OF ruang_rapat, mulai, selesai, status ON acara_ruang
WHEN NEW.ruang_rapat IS NOT NULL AND NEW.mulai IS NOT NULL AND NEW.status <> 'batal' AND EXISTS (SELECT 1 FROM acara_ruang x
  WHERE x.id <> NEW.id AND x.ruang_rapat IS NOT NULL AND x.mulai IS NOT NULL AND x.status <> 'batal' AND lower(trim(x.ruang_rapat)) = lower(trim(NEW.ruang_rapat))
  AND CASE WHEN length(x.mulai) = 10 THEN x.mulai || 'T00:00' ELSE x.mulai END
    < CASE WHEN NEW.selesai IS NULL THEN substr(NEW.mulai, 1, 10) || 'T23:59' WHEN length(NEW.selesai) = 10 THEN NEW.selesai || 'T23:59' ELSE NEW.selesai END
  AND CASE WHEN length(NEW.mulai) = 10 THEN NEW.mulai || 'T00:00' ELSE NEW.mulai END
    < CASE WHEN x.selesai IS NULL THEN substr(x.mulai, 1, 10) || 'T23:59' WHEN length(x.selesai) = 10 THEN x.selesai || 'T23:59' ELSE x.selesai END)
BEGIN SELECT RAISE(ABORT, 'ruang rapat bentrok'); END;

CREATE TABLE IF NOT EXISTS acara_tim (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ruang_id INTEGER NOT NULL REFERENCES acara_ruang(id) ON DELETE CASCADE,
  akun_id INTEGER NOT NULL REFERENCES akun(id) ON DELETE CASCADE,
  nama TEXT CHECK (nama IS NULL OR length(nama) <= 160),
  tugas TEXT CHECK (tugas IS NULL OR length(tugas) <= 200),
  hak TEXT NOT NULL DEFAULT 'lihat' CHECK (hak IN ('kelola','keuangan','lihat')),
  muatan_id INTEGER, diubah INTEGER,
  UNIQUE (ruang_id, akun_id)
);

CREATE TABLE IF NOT EXISTS acara_sesi (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ruang_id INTEGER NOT NULL REFERENCES acara_ruang(id) ON DELETE CASCADE,
  mulai TEXT CHECK (mulai IS NULL OR length(mulai) BETWEEN 10 AND 16),
  selesai TEXT CHECK (selesai IS NULL OR length(selesai) BETWEEN 10 AND 16),
  judul TEXT NOT NULL CHECK (length(judul) BETWEEN 2 AND 200),
  jenis TEXT CHECK (jenis IS NULL OR length(jenis) <= 40),
  tempat TEXT CHECK (tempat IS NULL OR length(tempat) <= 200),
  moderator TEXT CHECK (moderator IS NULL OR length(moderator) <= 160),
  urut INTEGER NOT NULL DEFAULT 0 CHECK (urut BETWEEN 0 AND 9999),
  muatan_id INTEGER, diubah INTEGER
);
CREATE INDEX IF NOT EXISTS acara_sesi_ruang ON acara_sesi (ruang_id, mulai);

CREATE TABLE IF NOT EXISTS acara_pembicara (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ruang_id INTEGER NOT NULL REFERENCES acara_ruang(id) ON DELETE CASCADE,
  sesi_id INTEGER REFERENCES acara_sesi(id) ON DELETE SET NULL,
  nama TEXT NOT NULL CHECK (length(nama) BETWEEN 2 AND 160),
  peran TEXT CHECK (peran IS NULL OR length(peran) <= 80),
  instansi TEXT CHECK (instansi IS NULL OR length(instansi) <= 160),
  status TEXT NOT NULL DEFAULT 'diusulkan' CHECK (status IN ('diusulkan','diundang','pasti','hadir','batal')),
  muatan_id INTEGER, diubah INTEGER
);
CREATE INDEX IF NOT EXISTS acara_pembicara_ruang ON acara_pembicara (ruang_id);

CREATE TABLE IF NOT EXISTS acara_kursi (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ruang_id INTEGER NOT NULL REFERENCES acara_ruang(id) ON DELETE CASCADE,
  blok TEXT NOT NULL CHECK (length(blok) BETWEEN 1 AND 20),
  nomor INTEGER NOT NULL CHECK (nomor BETWEEN 1 AND 9999),
  UNIQUE (ruang_id, blok, nomor)
);

CREATE TABLE IF NOT EXISTS acara_undangan (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ruang_id INTEGER NOT NULL REFERENCES acara_ruang(id) ON DELETE CASCADE,
  kelompok TEXT NOT NULL CHECK (length(kelompok) BETWEEN 1 AND 60),
  akun_id INTEGER REFERENCES akun(id) ON DELETE CASCADE,
  nama TEXT CHECK (nama IS NULL OR length(nama) <= 160),
  instansi TEXT CHECK (instansi IS NULL OR length(instansi) <= 160),
  kode_prov TEXT CHECK (kode_prov IS NULL OR kode_prov GLOB '[0-9][0-9]'),
  jawaban TEXT NOT NULL DEFAULT 'belum' CHECK (jawaban IN ('belum','hadir','tidak','wakil')),
  wakil TEXT CHECK (wakil IS NULL OR length(wakil) <= 160),
  kursi_id INTEGER UNIQUE REFERENCES acara_kursi(id) ON DELETE SET NULL,
  ditahan INTEGER NOT NULL DEFAULT 0 CHECK (ditahan IN (0, 1)),
  syarat TEXT CHECK (syarat IS NULL OR length(syarat) <= 300),
  syarat_bukti TEXT CHECK (syarat_bukti IS NULL OR length(syarat_bukti) <= 300),
  muatan_id INTEGER, diubah INTEGER,
  CHECK (akun_id IS NOT NULL OR nama IS NOT NULL),
  -- butir 60: undangan bersyarat ditahan sampai ada bukti syaratnya terpenuhi; yang ditahan belum bisa dijawab atau diberi kursi
  CHECK (ditahan = 1 OR syarat IS NULL OR length(trim(COALESCE(syarat_bukti, ''))) > 0),
  CHECK (ditahan = 0 OR (jawaban = 'belum' AND kursi_id IS NULL)),
  UNIQUE (ruang_id, akun_id)
);
CREATE INDEX IF NOT EXISTS acara_undangan_akun ON acara_undangan (akun_id);

CREATE TABLE IF NOT EXISTS acara_tugas (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ruang_id INTEGER NOT NULL REFERENCES acara_ruang(id) ON DELETE CASCADE,
  judul TEXT NOT NULL CHECK (length(judul) BETWEEN 2 AND 200),
  pj TEXT CHECK (pj IS NULL OR length(pj) <= 160),
  hari_sebelum INTEGER CHECK (hari_sebelum IS NULL OR hari_sebelum BETWEEN -365 AND 730),
  tenggat TEXT CHECK (tenggat IS NULL OR tenggat GLOB '[0-9][0-9][0-9][0-9]-[0-1][0-9]-[0-3][0-9]'),
  status TEXT NOT NULL DEFAULT 'belum' CHECK (status IN ('belum','dikerjakan','selesai','batal')),
  muatan_id INTEGER, diubah INTEGER
);
CREATE INDEX IF NOT EXISTS acara_tugas_ruang ON acara_tugas (ruang_id, tenggat);

CREATE TABLE IF NOT EXISTS acara_dokumen (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ruang_id INTEGER NOT NULL REFERENCES acara_ruang(id) ON DELETE CASCADE,
  jenis TEXT NOT NULL CHECK (jenis IN ('bahan','materi','laporan','foto')),
  judul TEXT NOT NULL CHECK (length(judul) BETWEEN 2 AND 160),
  versi INTEGER NOT NULL CHECK (versi >= 1),
  akses TEXT NOT NULL DEFAULT 'panitia' CHECK (akses IN ('panitia','peserta','semua')),
  kunci TEXT NOT NULL UNIQUE CHECK (kunci GLOB 'ruang/?*'),
  nama TEXT NOT NULL CHECK (length(nama) BETWEEN 1 AND 160),
  tipe TEXT NOT NULL CHECK (tipe IN ('pdf','pptx','docx','xlsx','png','jpg','webp')),
  ukuran INTEGER NOT NULL CHECK (ukuran BETWEEN 1 AND 20971520),
  oleh INTEGER REFERENCES akun(id) ON DELETE SET NULL,
  dibuat INTEGER NOT NULL DEFAULT (unixepoch()),
  UNIQUE (ruang_id, judul, versi)
);

-- oleh dan akun_id penanda tangan tanpa FK: catatan pengesahan tidak tersentuh cascade.
CREATE TABLE IF NOT EXISTS acara_risalah (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ruang_id INTEGER NOT NULL REFERENCES acara_ruang(id),
  revisi INTEGER NOT NULL CHECK (revisi >= 1),
  isi TEXT NOT NULL CHECK (length(isi) BETWEEN 10 AND 40000),
  status TEXT NOT NULL DEFAULT 'draf' CHECK (status IN ('draf','diajukan','sah','direvisi')),
  sidik TEXT CHECK (sidik IS NULL OR (length(sidik) = 64 AND sidik NOT GLOB '*[^0-9a-f]*')),
  oleh INTEGER,
  dibuat INTEGER NOT NULL DEFAULT (unixepoch()),
  sah_pada INTEGER,
  UNIQUE (ruang_id, revisi),
  CHECK (status = 'draf' OR sidik IS NOT NULL)
);
-- paling banyak satu revisi terbuka per ruang
CREATE UNIQUE INDEX IF NOT EXISTS acara_risalah_terbuka ON acara_risalah (ruang_id) WHERE status IN ('draf','diajukan');
CREATE TABLE IF NOT EXISTS acara_risalah_sah (
  risalah_id INTEGER NOT NULL REFERENCES acara_risalah(id),
  akun_id INTEGER NOT NULL,
  putusan TEXT CHECK (putusan IS NULL OR putusan IN ('setuju','keberatan')),
  alasan TEXT CHECK (alasan IS NULL OR length(alasan) <= 1000),
  waktu INTEGER,
  PRIMARY KEY (risalah_id, akun_id),
  CHECK (putusan IS NOT 'keberatan' OR length(trim(COALESCE(alasan, ''))) > 0)
);
CREATE TRIGGER IF NOT EXISTS acara_risalah_beku BEFORE UPDATE ON acara_risalah
WHEN OLD.status IN ('sah','direvisi') OR (OLD.status = 'diajukan' AND (NEW.isi IS NOT OLD.isi OR NEW.sidik IS NOT OLD.sidik OR NEW.revisi <> OLD.revisi OR NEW.status = 'draf'))
BEGIN SELECT RAISE(ABORT, 'risalah yang diajukan atau sah tidak boleh diubah'); END;
CREATE TRIGGER IF NOT EXISTS acara_risalah_tanpa_hapus BEFORE DELETE ON acara_risalah
BEGIN SELECT RAISE(ABORT, 'risalah tidak boleh dihapus'); END;
CREATE TRIGGER IF NOT EXISTS acara_risalah_putusan_tetap BEFORE UPDATE ON acara_risalah_sah
WHEN OLD.putusan IS NOT NULL
BEGIN SELECT RAISE(ABORT, 'putusan tidak boleh diubah'); END;
CREATE TRIGGER IF NOT EXISTS acara_risalah_sah_utuh BEFORE DELETE ON acara_risalah_sah
BEGIN SELECT RAISE(ABORT, 'putusan tidak boleh dihapus'); END;

CREATE TABLE IF NOT EXISTS acara_setoran (
  ruang_id INTEGER NOT NULL REFERENCES acara_ruang(id) ON DELETE CASCADE,
  unit TEXT NOT NULL CHECK (length(unit) BETWEEN 2 AND 30),
  status TEXT NOT NULL DEFAULT 'belum' CHECK (status IN ('belum','disetor','perbaikan','siap')),
  catatan TEXT CHECK (catatan IS NULL OR length(catatan) <= 1000),
  oleh INTEGER REFERENCES akun(id) ON DELETE SET NULL,
  diubah INTEGER NOT NULL DEFAULT (unixepoch()),
  PRIMARY KEY (ruang_id, unit),
  CHECK (status <> 'perbaikan' OR length(trim(COALESCE(catatan, ''))) > 0)
);

CREATE TABLE IF NOT EXISTS acara_sponsor (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ruang_id INTEGER NOT NULL REFERENCES acara_ruang(id) ON DELETE CASCADE,
  nama TEXT NOT NULL CHECK (length(nama) BETWEEN 2 AND 160),
  paket TEXT CHECK (paket IS NULL OR length(paket) <= 120),
  nilai_idr INTEGER CHECK (nilai_idr IS NULL OR nilai_idr BETWEEN 0 AND 1000000000000),
  status TEXT NOT NULL DEFAULT 'prospek' CHECK (status IN ('prospek','dihubungi','berminat','pasti','lunas','batal')),
  kontak TEXT CHECK (kontak IS NULL OR length(kontak) <= 200),
  catatan TEXT CHECK (catatan IS NULL OR length(catatan) <= 1000),
  minat_id INTEGER UNIQUE, -- sponsor_minat(id) dari /sponsor
  muatan_id INTEGER, diubah INTEGER
);
CREATE INDEX IF NOT EXISTS acara_sponsor_ruang ON acara_sponsor (ruang_id, status);

CREATE TABLE IF NOT EXISTS acara_booth (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ruang_id INTEGER NOT NULL REFERENCES acara_ruang(id) ON DELETE CASCADE,
  nomor TEXT NOT NULL CHECK (length(nomor) BETWEEN 1 AND 20),
  ukuran TEXT CHECK (ukuran IS NULL OR length(ukuran) <= 40),
  nilai_idr INTEGER CHECK (nilai_idr IS NULL OR nilai_idr BETWEEN 0 AND 1000000000000),
  status TEXT NOT NULL DEFAULT 'kosong' CHECK (status IN ('kosong','dipesan','pasti','lunas')),
  sponsor_id INTEGER REFERENCES acara_sponsor(id) ON DELETE SET NULL,
  catatan TEXT CHECK (catatan IS NULL OR length(catatan) <= 1000),
  muatan_id INTEGER, diubah INTEGER,
  UNIQUE (ruang_id, nomor)
);

CREATE TABLE IF NOT EXISTS acara_kewajiban (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ruang_id INTEGER NOT NULL REFERENCES acara_ruang(id) ON DELETE CASCADE,
  sponsor_id INTEGER NOT NULL REFERENCES acara_sponsor(id) ON DELETE CASCADE,
  uraian TEXT NOT NULL CHECK (length(uraian) BETWEEN 2 AND 300),
  tenggat TEXT CHECK (tenggat IS NULL OR tenggat GLOB '[0-9][0-9][0-9][0-9]-[0-1][0-9]-[0-3][0-9]'),
  status TEXT NOT NULL DEFAULT 'belum' CHECK (status IN ('belum','dikerjakan','terpenuhi','batal')),
  bukti TEXT CHECK (bukti IS NULL OR length(bukti) <= 600),
  muatan_id INTEGER, diubah INTEGER,
  CHECK (status <> 'terpenuhi' OR length(trim(COALESCE(bukti, ''))) > 0)
);
CREATE INDEX IF NOT EXISTS acara_kewajiban_ruang ON acara_kewajiban (ruang_id, tenggat);

-- R-8: yang belum terbukti ditandatangani tetap 'belum_dipastikan'. Tindak lanjut 30 dan 90 hari dihitung dari tanggal tanda tangan.
CREATE TABLE IF NOT EXISTS acara_mou (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ruang_id INTEGER NOT NULL REFERENCES acara_ruang(id) ON DELETE CASCADE,
  pihak TEXT NOT NULL CHECK (length(pihak) BETWEEN 2 AND 300),
  perihal TEXT CHECK (perihal IS NULL OR length(perihal) <= 300),
  status TEXT NOT NULL DEFAULT 'belum_dipastikan' CHECK (status IN ('belum_dipastikan','draf','ditandatangani','batal')),
  tanggal_ttd TEXT CHECK (tanggal_ttd IS NULL OR tanggal_ttd GLOB '[0-9][0-9][0-9][0-9]-[0-1][0-9]-[0-3][0-9]'),
  bukti TEXT CHECK (bukti IS NULL OR length(bukti) <= 600),
  tindak_30 TEXT CHECK (tindak_30 IS NULL OR length(tindak_30) <= 1000),
  tindak_90 TEXT CHECK (tindak_90 IS NULL OR length(tindak_90) <= 1000),
  muatan_id INTEGER, diubah INTEGER,
  CHECK (status <> 'ditandatangani' OR (tanggal_ttd IS NOT NULL AND length(trim(COALESCE(bukti, ''))) > 0))
);

CREATE TABLE IF NOT EXISTS acara_rekomendasi (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ruang_id INTEGER NOT NULL REFERENCES acara_ruang(id) ON DELETE CASCADE,
  sesi_id INTEGER REFERENCES acara_sesi(id) ON DELETE SET NULL,
  isi TEXT NOT NULL CHECK (length(isi) BETWEEN 5 AND 4000),
  status TEXT NOT NULL DEFAULT 'usulan' CHECK (status IN ('usulan','disahkan','ditolak')),
  urut INTEGER NOT NULL DEFAULT 0 CHECK (urut BETWEEN 0 AND 9999),
  muatan_id INTEGER, diubah INTEGER
);

-- Butir 69 (E-69): kriteria dan bobot terkunci begitu nilai pertama masuk; satu lembar nilai per penilai per calon, tulis sekali; mundur tercatat beralasan.
CREATE TABLE IF NOT EXISTS acara_kriteria (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ruang_id INTEGER NOT NULL REFERENCES acara_ruang(id),
  nama TEXT NOT NULL CHECK (length(nama) BETWEEN 2 AND 160),
  bobot INTEGER NOT NULL CHECK (bobot BETWEEN 1 AND 100),
  urut INTEGER NOT NULL DEFAULT 0 CHECK (urut BETWEEN 0 AND 9999),
  dikunci INTEGER, diubah INTEGER
);
CREATE INDEX IF NOT EXISTS acara_kriteria_ruang ON acara_kriteria (ruang_id);
CREATE TABLE IF NOT EXISTS acara_calon (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ruang_id INTEGER NOT NULL REFERENCES acara_ruang(id) ON DELETE CASCADE,
  nama TEXT NOT NULL CHECK (length(nama) BETWEEN 2 AND 160),
  keterangan TEXT CHECK (keterangan IS NULL OR length(keterangan) <= 300),
  diubah INTEGER,
  UNIQUE (ruang_id, nama)
);
CREATE TABLE IF NOT EXISTS acara_penilai (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ruang_id INTEGER NOT NULL REFERENCES acara_ruang(id) ON DELETE CASCADE,
  akun_id INTEGER NOT NULL REFERENCES akun(id) ON DELETE CASCADE,
  diubah INTEGER,
  UNIQUE (ruang_id, akun_id)
);
CREATE INDEX IF NOT EXISTS acara_penilai_akun ON acara_penilai (akun_id);
CREATE TABLE IF NOT EXISTS acara_nilai (
  kriteria_id INTEGER NOT NULL REFERENCES acara_kriteria(id),
  penilai_id INTEGER NOT NULL REFERENCES acara_penilai(id) ON DELETE CASCADE,
  calon_id INTEGER NOT NULL REFERENCES acara_calon(id) ON DELETE CASCADE,
  skor INTEGER NOT NULL CHECK (skor BETWEEN 0 AND 100),
  waktu INTEGER NOT NULL DEFAULT (unixepoch()),
  PRIMARY KEY (penilai_id, calon_id, kriteria_id)
);
CREATE TABLE IF NOT EXISTS acara_mundur (
  penilai_id INTEGER NOT NULL REFERENCES acara_penilai(id) ON DELETE CASCADE,
  calon_id INTEGER NOT NULL REFERENCES acara_calon(id) ON DELETE CASCADE,
  alasan TEXT NOT NULL CHECK (length(trim(alasan)) BETWEEN 3 AND 300),
  waktu INTEGER NOT NULL DEFAULT (unixepoch()),
  PRIMARY KEY (penilai_id, calon_id)
);
CREATE TRIGGER IF NOT EXISTS acara_kriteria_kunci_baru BEFORE INSERT ON acara_kriteria
WHEN EXISTS (SELECT 1 FROM acara_kriteria WHERE ruang_id = NEW.ruang_id AND dikunci IS NOT NULL)
BEGIN SELECT RAISE(ABORT, 'kriteria terkunci'); END;
CREATE TRIGGER IF NOT EXISTS acara_kriteria_kunci_ubah BEFORE UPDATE ON acara_kriteria
WHEN OLD.dikunci IS NOT NULL
BEGIN SELECT RAISE(ABORT, 'kriteria terkunci'); END;
CREATE TRIGGER IF NOT EXISTS acara_kriteria_kunci_hapus BEFORE DELETE ON acara_kriteria
WHEN OLD.dikunci IS NOT NULL
BEGIN SELECT RAISE(ABORT, 'kriteria terkunci'); END;
-- nilai hanya masuk bila bobot ruang itu berjumlah 100, penilai dan calon dari ruang yang sama, dan penilai tidak mundur dari calon itu
CREATE TRIGGER IF NOT EXISTS acara_nilai_sah BEFORE INSERT ON acara_nilai
WHEN (SELECT SUM(k.bobot) FROM acara_kriteria k WHERE k.ruang_id = (SELECT ruang_id FROM acara_kriteria WHERE id = NEW.kriteria_id)) IS NOT 100
  OR (SELECT ruang_id FROM acara_penilai WHERE id = NEW.penilai_id) IS NOT (SELECT ruang_id FROM acara_kriteria WHERE id = NEW.kriteria_id)
  OR (SELECT ruang_id FROM acara_calon WHERE id = NEW.calon_id) IS NOT (SELECT ruang_id FROM acara_kriteria WHERE id = NEW.kriteria_id)
  OR EXISTS (SELECT 1 FROM acara_mundur m WHERE m.penilai_id = NEW.penilai_id AND m.calon_id = NEW.calon_id)
BEGIN SELECT RAISE(ABORT, 'nilai tidak sah'); END;
CREATE TRIGGER IF NOT EXISTS acara_nilai_kunci AFTER INSERT ON acara_nilai
BEGIN UPDATE acara_kriteria SET dikunci = unixepoch() WHERE dikunci IS NULL AND ruang_id = (SELECT ruang_id FROM acara_kriteria WHERE id = NEW.kriteria_id); END;
CREATE TRIGGER IF NOT EXISTS acara_nilai_tetap BEFORE UPDATE ON acara_nilai
BEGIN SELECT RAISE(ABORT, 'nilai tidak boleh diubah'); END;
CREATE TRIGGER IF NOT EXISTS acara_mundur_sah BEFORE INSERT ON acara_mundur
WHEN EXISTS (SELECT 1 FROM acara_nilai n WHERE n.penilai_id = NEW.penilai_id AND n.calon_id = NEW.calon_id)
  OR (SELECT ruang_id FROM acara_penilai WHERE id = NEW.penilai_id) IS NOT (SELECT ruang_id FROM acara_calon WHERE id = NEW.calon_id)
BEGIN SELECT RAISE(ABORT, 'mundur tidak sah'); END;

-- Butir 76 (E-69): temu pihak proyek dan pihak pemodal. Hanya admin acara dan kedua pihak yang membaca; jadwal berubah = jawaban kedua pihak kembali 'belum'.
CREATE TABLE IF NOT EXISTS acara_temu (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ruang_id INTEGER NOT NULL REFERENCES acara_ruang(id),
  proyek TEXT NOT NULL CHECK (length(proyek) BETWEEN 2 AND 200),
  proyek_akun INTEGER NOT NULL REFERENCES akun(id) ON DELETE CASCADE,
  pemodal TEXT NOT NULL CHECK (length(pemodal) BETWEEN 2 AND 200),
  pemodal_akun INTEGER NOT NULL REFERENCES akun(id) ON DELETE CASCADE,
  jadwal TEXT CHECK (jadwal IS NULL OR (length(jadwal) BETWEEN 10 AND 16 AND jadwal GLOB '[0-9][0-9][0-9][0-9]-[0-1][0-9]-[0-3][0-9]*')),
  tempat TEXT CHECK (tempat IS NULL OR length(tempat) <= 200),
  jawab_proyek TEXT NOT NULL DEFAULT 'belum' CHECK (jawab_proyek IN ('belum','setuju','tolak')),
  jawab_pemodal TEXT NOT NULL DEFAULT 'belum' CHECK (jawab_pemodal IN ('belum','setuju','tolak')),
  catatan_proyek TEXT CHECK (catatan_proyek IS NULL OR length(catatan_proyek) <= 300),
  catatan_pemodal TEXT CHECK (catatan_pemodal IS NULL OR length(catatan_pemodal) <= 300),
  hasil TEXT CHECK (hasil IS NULL OR length(hasil) <= 1000),
  dibuat INTEGER NOT NULL DEFAULT (unixepoch()), diubah INTEGER,
  CHECK (proyek_akun <> pemodal_akun)
);
CREATE INDEX IF NOT EXISTS acara_temu_ruang ON acara_temu (ruang_id);
CREATE INDEX IF NOT EXISTS acara_temu_proyek ON acara_temu (proyek_akun);
CREATE INDEX IF NOT EXISTS acara_temu_pemodal ON acara_temu (pemodal_akun);
CREATE TRIGGER IF NOT EXISTS acara_temu_jadwal_baru AFTER UPDATE OF jadwal ON acara_temu
WHEN NEW.jadwal IS NOT OLD.jadwal
BEGIN UPDATE acara_temu SET jawab_proyek = 'belum', jawab_pemodal = 'belum', catatan_proyek = NULL, catatan_pemodal = NULL WHERE id = NEW.id; END;

-- R-9: UNIQUE = tiap pengingat paling banyak sekali per saluran. Jadwal acara diubah = baris ruang itu dihapus oleh server.
CREATE TABLE IF NOT EXISTS pengingat (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  akun_id INTEGER NOT NULL REFERENCES akun(id) ON DELETE CASCADE,
  sumber TEXT NOT NULL DEFAULT 'ruang' CHECK (sumber IN ('ruang')),
  sumber_id INTEGER NOT NULL,
  jenis TEXT NOT NULL CHECK (jenis IN ('h7','h1','j2','jawab')),
  kirim_pada INTEGER NOT NULL,
  saluran TEXT NOT NULL CHECK (saluran IN ('situs','surel','wa')),
  status TEXT NOT NULL CHECK (status IN ('antre','terkirim','gagal')),
  terkirim_pada INTEGER,
  UNIQUE (akun_id, sumber, sumber_id, jenis, saluran)
);
CREATE INDEX IF NOT EXISTS pengingat_antre ON pengingat (saluran, status, kirim_pada);

CREATE TABLE IF NOT EXISTS pengingat_atur (
  akun_id INTEGER PRIMARY KEY REFERENCES akun(id) ON DELETE CASCADE,
  situs INTEGER NOT NULL DEFAULT 1 CHECK (situs IN (0, 1)),
  surel INTEGER NOT NULL DEFAULT 0 CHECK (surel IN (0, 1)),
  wa INTEGER NOT NULL DEFAULT 0 CHECK (wa IN (0, 1)),
  wa_nomor TEXT CHECK (wa_nomor IS NULL OR (wa_nomor GLOB '62[0-9]*' AND wa_nomor NOT GLOB '*[^0-9]*' AND length(wa_nomor) BETWEEN 10 AND 16)),
  ics_hash TEXT UNIQUE CHECK (ics_hash IS NULL OR length(ics_hash) = 64)
);
