-- 0079_wilayah_admin.sql: pengumuman yang hanya untuk satu provinsi, dibuat admin METI Wilayah (docs/perencanaan/ADMIN-WILAYAH.md). Idempoten.
-- Tabel pendamping, bukan kolom baru: pengumuman (0065) beku dan ALTER ADD COLUMN tidak idempoten. Baris di sini = pengumuman hanya untuk provinsi itu.
CREATE TABLE IF NOT EXISTS pengumuman_prov (
  pengumuman_id INTEGER PRIMARY KEY REFERENCES pengumuman(id) ON DELETE CASCADE,
  kode_prov TEXT NOT NULL CHECK (length(kode_prov) = 2 AND kode_prov NOT GLOB '*[^0-9]*')
);
CREATE INDEX IF NOT EXISTS pengumuman_prov_kode ON pengumuman_prov (kode_prov, pengumuman_id);

CREATE TRIGGER IF NOT EXISTS pengumuman_prov_tetap
BEFORE UPDATE ON pengumuman_prov
BEGIN SELECT RAISE(ABORT, 'provinsi pengumuman tidak boleh diubah'); END;

-- 0074 hanya mengizinkan admin pusat menayangkan acara. Sekarang juga admin METI Wilayah, khusus acara di provinsinya sendiri; syarat lain tetap.
DROP TRIGGER IF EXISTS event_usul_tayang;
CREATE TRIGGER IF NOT EXISTS event_usul_tayang BEFORE UPDATE ON event_usul
WHEN NEW.status = 'tayang' AND OLD.status <> 'tayang' AND (OLD.status <> 'menunggu' OR NEW.diputus_oleh IS NULL OR NEW.diputus_oleh = OLD.akun_id OR NEW.akun_id <> OLD.akun_id
  OR NOT EXISTS (SELECT 1 FROM akun a LEFT JOIN wilayah_akun w ON w.akun_id = a.id WHERE a.id = NEW.diputus_oleh AND a.status = 'aktif'
    AND (a.peran IN ('admin','super') OR COALESCE(w.kode_prov, CASE WHEN a.peran = 'wilayah' THEN a.cakupan_prov END) = OLD.prov)))
BEGIN SELECT RAISE(ABORT, 'event_usul tidak boleh: persetujuan tidak sah'); END;
