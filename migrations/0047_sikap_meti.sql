-- 0047_sikap_meti.sql (G45-701, fitur 85): sikap resmi METI per isu, berpijak pada naskah yang SUDAH disahkan lewat Portal otorisasi (0036). Idempoten (IF NOT EXISTS); tanpa ALTER.
-- Dua kunci ditegakkan TRIGGER, bukan JS (pola 0036): admin atau super memasukkan (oleh), pengurus atau super yang BUKAN pembuat menyetujui (disetujui_oleh).
-- Sikap hanya boleh berpijak pada naskah berstatus 'disahkan' berjenis 'keputusan' atau 'kajian' (saat dibuat dan saat berlaku). Naskah yang kemudian ditarik tidak mengubah baris ini;
-- kueri baca menggabung status naskah sehingga sikap itu hilang dari tampilan (KPV gelombang 4 s3).
-- Isi beku di luar draf. 'diganti' hanya diisi sistem: trigger AFTER menandai sikap lama ketika entri baru yang menggantikannya menjadi 'berlaku'.
CREATE TABLE IF NOT EXISTS sikap_meti (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ref TEXT NOT NULL UNIQUE CHECK (ref GLOB 'sk-[0-9]*' AND length(ref) BETWEEN 4 AND 24),
  isu TEXT NOT NULL CHECK (length(isu) BETWEEN 1 AND 60 AND isu NOT GLOB '*[^a-z0-9_-]*'),
  judul TEXT NOT NULL CHECK (length(judul) BETWEEN 5 AND 200),
  pernyataan TEXT NOT NULL CHECK (length(pernyataan) BETWEEN 20 AND 600),
  naskah_id INTEGER NOT NULL REFERENCES naskah(id),
  regulasi_ref TEXT CHECK (regulasi_ref IS NULL OR (length(regulasi_ref) BETWEEN 1 AND 80 AND regulasi_ref NOT GLOB '*[^A-Za-z0-9_.:-]*')),
  konsultasi_id TEXT CHECK (konsultasi_id IS NULL OR (length(konsultasi_id) BETWEEN 2 AND 60 AND konsultasi_id NOT GLOB '*[^a-z0-9-]*')),
  berlaku_dari TEXT NOT NULL CHECK (berlaku_dari GLOB '[0-9][0-9][0-9][0-9]-[0-1][0-9]-[0-3][0-9]' AND date(berlaku_dari) = berlaku_dari),
  tinjau_ulang TEXT CHECK (tinjau_ulang IS NULL OR (tinjau_ulang GLOB '[0-9][0-9][0-9][0-9]-[0-1][0-9]-[0-3][0-9]' AND date(tinjau_ulang) = tinjau_ulang AND tinjau_ulang >= berlaku_dari)),
  status TEXT NOT NULL DEFAULT 'draf' CHECK (status IN ('draf','berlaku','diganti','dicabut')),
  menggantikan INTEGER REFERENCES sikap_meti(id),
  alasan_cabut TEXT CHECK (alasan_cabut IS NULL OR length(alasan_cabut) BETWEEN 5 AND 500),
  oleh INTEGER NOT NULL REFERENCES akun(id),
  disetujui_oleh INTEGER REFERENCES akun(id),
  disetujui_pada INTEGER,
  dibuat INTEGER NOT NULL DEFAULT (unixepoch()),
  diubah INTEGER,
  CHECK (status <> 'dicabut' OR alasan_cabut IS NOT NULL),
  CHECK (status = 'draf' OR (disetujui_oleh IS NOT NULL AND disetujui_pada IS NOT NULL)),
  CHECK (status <> 'draf' OR (disetujui_oleh IS NULL AND disetujui_pada IS NULL)),
  CHECK (menggantikan IS NULL OR menggantikan <> id)
);
CREATE INDEX IF NOT EXISTS sikap_meti_isu ON sikap_meti (status, isu, berlaku_dari DESC);
CREATE INDEX IF NOT EXISTS sikap_meti_naskah ON sikap_meti (naskah_id);
CREATE INDEX IF NOT EXISTS sikap_meti_ganti ON sikap_meti (menggantikan) WHERE menggantikan IS NOT NULL;
-- satu penerus hidup per sikap: dua sikap tidak boleh sama-sama menggantikan satu sikap lama yang sama selagi belum dicabut
CREATE UNIQUE INDEX IF NOT EXISTS sikap_meti_penerus ON sikap_meti (menggantikan) WHERE menggantikan IS NOT NULL AND status IN ('draf','berlaku');

-- sikap baru selalu draf, naskah harus sah, penggantian hanya atas sikap yang sedang berlaku
CREATE TRIGGER IF NOT EXISTS sikap_meti_masuk
BEFORE INSERT ON sikap_meti
WHEN NEW.status <> 'draf' OR NEW.disetujui_oleh IS NOT NULL OR NEW.disetujui_pada IS NOT NULL OR NEW.alasan_cabut IS NOT NULL
BEGIN SELECT RAISE(ABORT, 'sikap baru harus berstatus draf tanpa pengesahan'); END;

CREATE TRIGGER IF NOT EXISTS sikap_meti_naskah_sah_masuk
BEFORE INSERT ON sikap_meti
WHEN NOT EXISTS (SELECT 1 FROM naskah WHERE id = NEW.naskah_id AND status = 'disahkan' AND jenis IN ('keputusan','kajian'))
BEGIN SELECT RAISE(ABORT, 'sikap hanya boleh berpijak pada naskah keputusan atau kajian yang sudah disahkan'); END;

CREATE TRIGGER IF NOT EXISTS sikap_meti_ganti_masuk
BEFORE INSERT ON sikap_meti
WHEN NEW.menggantikan IS NOT NULL AND NOT EXISTS (SELECT 1 FROM sikap_meti WHERE id = NEW.menggantikan AND status = 'berlaku')
BEGIN SELECT RAISE(ABORT, 'hanya sikap yang sedang berlaku yang dapat digantikan'); END;

-- pembuat hanya admin atau super yang aktif
CREATE TRIGGER IF NOT EXISTS sikap_meti_pembuat
BEFORE INSERT ON sikap_meti
WHEN NOT EXISTS (SELECT 1 FROM akun WHERE id = NEW.oleh AND peran IN ('admin','super') AND status = 'aktif')
BEGIN SELECT RAISE(ABORT, 'sikap hanya boleh dimasukkan oleh admin atau super'); END;

-- transisi: draf -> berlaku; berlaku -> dicabut; berlaku -> diganti (hanya bila penggantinya sudah berlaku). Lainnya (termasuk keluar dari dicabut dan diganti) ditolak.
CREATE TRIGGER IF NOT EXISTS sikap_meti_transisi
BEFORE UPDATE OF status ON sikap_meti
WHEN NEW.status <> OLD.status AND NOT (
  (OLD.status = 'draf' AND NEW.status = 'berlaku')
  OR (OLD.status = 'berlaku' AND NEW.status = 'dicabut')
  OR (OLD.status = 'berlaku' AND NEW.status = 'diganti' AND EXISTS (SELECT 1 FROM sikap_meti n WHERE n.menggantikan = OLD.id AND n.status = 'berlaku')))
BEGIN SELECT RAISE(ABORT, 'transisi status sikap tidak boleh begitu'); END;

-- dua kunci: menjadi berlaku wajib disetujui_oleh terisi, bukan pembuat, berperan pengurus atau super yang aktif; naskah harus masih sah
CREATE TRIGGER IF NOT EXISTS sikap_meti_dua_kunci
BEFORE UPDATE ON sikap_meti
WHEN NEW.status = 'berlaku' AND OLD.status = 'draf' AND (
  NEW.disetujui_oleh IS NULL OR NEW.disetujui_oleh = NEW.oleh
  OR NOT EXISTS (SELECT 1 FROM akun WHERE id = NEW.disetujui_oleh AND peran IN ('pengurus','super') AND status = 'aktif'))
BEGIN SELECT RAISE(ABORT, 'pengesah sikap harus pengurus atau super dan bukan pembuatnya'); END;

CREATE TRIGGER IF NOT EXISTS sikap_meti_naskah_sah_berlaku
BEFORE UPDATE OF status ON sikap_meti
WHEN NEW.status = 'berlaku' AND OLD.status = 'draf' AND NOT EXISTS (SELECT 1 FROM naskah WHERE id = NEW.naskah_id AND status = 'disahkan' AND jenis IN ('keputusan','kajian'))
BEGIN SELECT RAISE(ABORT, 'naskah sikap tidak lagi sah'); END;

-- pengesahan tetap sesudah ditetapkan
CREATE TRIGGER IF NOT EXISTS sikap_meti_sah_tetap
BEFORE UPDATE ON sikap_meti
WHEN OLD.status <> 'draf' AND (NEW.disetujui_oleh IS NOT OLD.disetujui_oleh OR NEW.disetujui_pada IS NOT OLD.disetujui_pada)
BEGIN SELECT RAISE(ABORT, 'pengesahan sikap tidak boleh diubah'); END;

-- isi beku di luar draf; pembuat dan ref tak pernah berubah
CREATE TRIGGER IF NOT EXISTS sikap_meti_isi_beku
BEFORE UPDATE ON sikap_meti
WHEN (OLD.status <> 'draf' AND (NEW.isu IS NOT OLD.isu OR NEW.judul IS NOT OLD.judul OR NEW.pernyataan IS NOT OLD.pernyataan OR NEW.naskah_id IS NOT OLD.naskah_id
    OR NEW.regulasi_ref IS NOT OLD.regulasi_ref OR NEW.konsultasi_id IS NOT OLD.konsultasi_id OR NEW.berlaku_dari IS NOT OLD.berlaku_dari
    OR NEW.tinjau_ulang IS NOT OLD.tinjau_ulang OR NEW.menggantikan IS NOT OLD.menggantikan))
  OR NEW.ref IS NOT OLD.ref OR NEW.oleh IS NOT OLD.oleh
BEGIN SELECT RAISE(ABORT, 'isi sikap tidak boleh disunting pada status ini'); END;

-- alasan cabut hanya terisi saat dicabut dan tak berubah lagi
CREATE TRIGGER IF NOT EXISTS sikap_meti_alasan_cabut
BEFORE UPDATE OF alasan_cabut ON sikap_meti
WHEN NEW.alasan_cabut IS NOT OLD.alasan_cabut AND NOT (OLD.status = 'berlaku' AND NEW.status = 'dicabut' AND OLD.alasan_cabut IS NULL)
BEGIN SELECT RAISE(ABORT, 'alasan cabut hanya diisi saat sikap dicabut'); END;

-- hanya draf yang boleh dihapus
CREATE TRIGGER IF NOT EXISTS sikap_meti_tanpa_hapus
BEFORE DELETE ON sikap_meti
WHEN OLD.status <> 'draf'
BEGIN SELECT RAISE(ABORT, 'sikap yang pernah berlaku tidak boleh dihapus'); END;

-- sistem: entri baru yang menggantikan menjadi berlaku -> sikap lama menjadi diganti
CREATE TRIGGER IF NOT EXISTS sikap_meti_tandai_diganti
AFTER UPDATE OF status ON sikap_meti
WHEN NEW.status = 'berlaku' AND OLD.status = 'draf' AND NEW.menggantikan IS NOT NULL
BEGIN
  UPDATE sikap_meti SET status = 'diganti', diubah = unixepoch() WHERE id = NEW.menggantikan AND status = 'berlaku';
END;
