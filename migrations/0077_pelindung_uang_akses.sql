-- 0077_pelindung_uang_akses.sql: trigger pelindung tabel uang dan akses (audit A2, 25 Des 2026). Idempoten.
-- Aturan yang sudah ditegakkan kode (src/hak/) kini juga ditegakkan basis data. Penghapusan berantai dari induk tetap boleh.

-- kas sudah append-only (0071); INSERT OR REPLACE menghapus baris lama tanpa memicu trigger hapus, jadi ditutup di sini.
CREATE TRIGGER IF NOT EXISTS kas_tanpa_timpa BEFORE INSERT ON kas
WHEN EXISTS (SELECT 1 FROM kas WHERE id = NEW.id)
BEGIN SELECT RAISE(ABORT, 'kas tidak boleh ditimpa'); END;

-- pembayaran iuran: pokoknya tetap, status hanya beranjak dari 'menunggu', masa berlaku ditulis sekali, baris lunas tidak dihapus.
CREATE TRIGGER IF NOT EXISTS iuran_bayar_pokok BEFORE UPDATE OF id, akun_id, kta_id, jalur, order_id, bukti_kunci, bukti_tipe, jenis, gross, dibuat ON iuran_bayar
WHEN NEW.id IS NOT OLD.id OR NEW.akun_id IS NOT OLD.akun_id OR NEW.kta_id IS NOT OLD.kta_id OR NEW.jalur IS NOT OLD.jalur OR NEW.order_id IS NOT OLD.order_id
  OR NEW.bukti_kunci IS NOT OLD.bukti_kunci OR NEW.bukti_tipe IS NOT OLD.bukti_tipe OR NEW.jenis IS NOT OLD.jenis OR NEW.gross IS NOT OLD.gross OR NEW.dibuat IS NOT OLD.dibuat
BEGIN SELECT RAISE(ABORT, 'iuran_bayar tidak boleh diubah pokoknya'); END;
CREATE TRIGGER IF NOT EXISTS iuran_bayar_putus BEFORE UPDATE OF status ON iuran_bayar
WHEN OLD.status <> 'menunggu' AND NEW.status IS NOT OLD.status
BEGIN SELECT RAISE(ABORT, 'iuran_bayar tidak boleh: sudah diputus'); END;
CREATE TRIGGER IF NOT EXISTS iuran_bayar_masa BEFORE UPDATE OF berlaku_sampai ON iuran_bayar
WHEN OLD.berlaku_sampai IS NOT NULL AND NEW.berlaku_sampai IS NOT OLD.berlaku_sampai
BEGIN SELECT RAISE(ABORT, 'iuran_bayar tidak boleh: masa berlaku sudah tercatat'); END;
CREATE TRIGGER IF NOT EXISTS iuran_bayar_lunas_utuh BEFORE DELETE ON iuran_bayar
WHEN OLD.status = 'lunas' AND EXISTS (SELECT 1 FROM akun WHERE id = OLD.akun_id) AND EXISTS (SELECT 1 FROM kta WHERE id = OLD.kta_id)
BEGIN SELECT RAISE(ABORT, 'iuran_bayar tidak boleh dihapus: sudah lunas'); END;

-- pembayaran pendaftaran lewat gerbang bayar.
CREATE TRIGGER IF NOT EXISTS pembayaran_online_pokok BEFORE UPDATE OF order_id, pendaftaran_id, gross, dibuat ON pembayaran_online
WHEN NEW.order_id IS NOT OLD.order_id OR NEW.pendaftaran_id IS NOT OLD.pendaftaran_id OR NEW.gross IS NOT OLD.gross OR NEW.dibuat IS NOT OLD.dibuat
BEGIN SELECT RAISE(ABORT, 'pembayaran_online tidak boleh diubah pokoknya'); END;
CREATE TRIGGER IF NOT EXISTS pembayaran_online_putus BEFORE UPDATE OF status ON pembayaran_online
WHEN OLD.status <> 'tertunda' AND NEW.status IS NOT OLD.status
BEGIN SELECT RAISE(ABORT, 'pembayaran_online tidak boleh: sudah diputus'); END;
CREATE TRIGGER IF NOT EXISTS pembayaran_online_lunas_utuh BEFORE DELETE ON pembayaran_online
WHEN OLD.status = 'lunas' AND EXISTS (SELECT 1 FROM pendaftaran WHERE id = OLD.pendaftaran_id)
BEGIN SELECT RAISE(ABORT, 'pembayaran_online tidak boleh dihapus: sudah lunas'); END;

-- bukti bayar acara.
CREATE TRIGGER IF NOT EXISTS acara_bayar_pokok BEFORE UPDATE OF id, event_id, akun_id, jumlah, kunci, tipe, dibuat ON acara_bayar
WHEN NEW.id IS NOT OLD.id OR NEW.event_id IS NOT OLD.event_id OR NEW.akun_id IS NOT OLD.akun_id OR NEW.jumlah IS NOT OLD.jumlah
  OR NEW.kunci IS NOT OLD.kunci OR NEW.tipe IS NOT OLD.tipe OR NEW.dibuat IS NOT OLD.dibuat
BEGIN SELECT RAISE(ABORT, 'acara_bayar tidak boleh diubah pokoknya'); END;
CREATE TRIGGER IF NOT EXISTS acara_bayar_putus BEFORE UPDATE OF status ON acara_bayar
WHEN OLD.status <> 'baru' AND NEW.status IS NOT OLD.status
BEGIN SELECT RAISE(ABORT, 'acara_bayar tidak boleh: sudah diputus'); END;
CREATE TRIGGER IF NOT EXISTS acara_bayar_setuju_utuh BEFORE DELETE ON acara_bayar
WHEN OLD.status = 'setuju' AND EXISTS (SELECT 1 FROM akun WHERE id = OLD.akun_id)
BEGIN SELECT RAISE(ABORT, 'acara_bayar tidak boleh dihapus: sudah disetujui'); END;

-- sesi: tidak bisa dipindah ke akun lain atau diperpanjang.
CREATE TRIGGER IF NOT EXISTS sesi_tetap BEFORE UPDATE ON sesi
WHEN NEW.id_hash IS NOT OLD.id_hash OR NEW.akun_id IS NOT OLD.akun_id OR NEW.sampai > OLD.sampai
BEGIN SELECT RAISE(ABORT, 'sesi tidak boleh dipindah atau diperpanjang'); END;

-- masuk dua langkah yang aktif: hanya bisa dicabut (hapus baris), tidak bisa dimatikan, diganti rahasianya, atau diputar ulang kodenya.
CREATE TRIGGER IF NOT EXISTS akun_totp_tetap BEFORE UPDATE ON akun_totp
WHEN NEW.akun_id IS NOT OLD.akun_id OR (OLD.aktif = 1 AND (NEW.aktif IS NOT 1 OR NEW.rahasia_enc IS NOT OLD.rahasia_enc OR NEW.langkah_terakhir < OLD.langkah_terakhir))
BEGIN SELECT RAISE(ABORT, 'akun_totp tidak boleh diubah saat aktif'); END;

-- INSERT OR REPLACE menghapus baris lama tanpa memicu trigger ubah/hapus: kunci yang sudah ada ditolak sebelum disisipkan (seperti kas_tanpa_timpa).
CREATE TRIGGER IF NOT EXISTS iuran_bayar_tanpa_timpa BEFORE INSERT ON iuran_bayar
WHEN EXISTS (SELECT 1 FROM iuran_bayar WHERE id = NEW.id OR order_id = NEW.order_id)
BEGIN SELECT RAISE(ABORT, 'iuran_bayar tidak boleh ditimpa'); END;
CREATE TRIGGER IF NOT EXISTS pembayaran_online_tanpa_timpa BEFORE INSERT ON pembayaran_online
WHEN EXISTS (SELECT 1 FROM pembayaran_online WHERE order_id = NEW.order_id)
BEGIN SELECT RAISE(ABORT, 'pembayaran_online tidak boleh ditimpa'); END;
CREATE TRIGGER IF NOT EXISTS acara_bayar_tanpa_timpa BEFORE INSERT ON acara_bayar
WHEN EXISTS (SELECT 1 FROM acara_bayar WHERE id = NEW.id)
BEGIN SELECT RAISE(ABORT, 'acara_bayar tidak boleh ditimpa'); END;
CREATE TRIGGER IF NOT EXISTS sesi_tanpa_timpa BEFORE INSERT ON sesi
WHEN EXISTS (SELECT 1 FROM sesi WHERE id_hash = NEW.id_hash)
BEGIN SELECT RAISE(ABORT, 'sesi tidak boleh ditimpa'); END;
-- hanya yang aktif: penyiapan ulang (aktif = 0) sah. BEFORE INSERT juga terpicu oleh ON CONFLICT DO UPDATE, jadi totpSiapkan tidak menyisipkan bila sudah aktif.
CREATE TRIGGER IF NOT EXISTS akun_totp_tanpa_timpa BEFORE INSERT ON akun_totp
WHEN EXISTS (SELECT 1 FROM akun_totp WHERE akun_id = NEW.akun_id AND aktif = 1)
BEGIN SELECT RAISE(ABORT, 'akun_totp tidak boleh ditimpa saat aktif'); END;

-- klaim organisasi dan orang: subjek tetap, ditolak bersifat final, tidak bisa kembali ke 'baru', tidak bisa menyetujui milik sendiri.
CREATE TRIGGER IF NOT EXISTS org_klaim_tetap BEFORE UPDATE ON org_klaim
WHEN NEW.akun_id IS NOT OLD.akun_id OR NEW.organisasi_id IS NOT OLD.organisasi_id
  OR (NEW.status IS NOT OLD.status AND (OLD.status = 'tolak' OR NEW.status = 'baru' OR (NEW.status = 'setuju' AND NEW.diputus_oleh IS NEW.akun_id)))
BEGIN SELECT RAISE(ABORT, 'org_klaim tidak boleh: perubahan tidak sah'); END;
CREATE TRIGGER IF NOT EXISTS orang_klaim_tetap BEFORE UPDATE ON orang_klaim
WHEN NEW.akun_id IS NOT OLD.akun_id OR NEW.orang_id IS NOT OLD.orang_id
  OR (NEW.status IS NOT OLD.status AND (OLD.status = 'tolak' OR NEW.status = 'baru' OR (NEW.status = 'setuju' AND NEW.diputus_oleh IS NEW.akun_id)))
BEGIN SELECT RAISE(ABORT, 'orang_klaim tidak boleh: perubahan tidak sah'); END;
-- pemutus tidak bisa diganti tanpa keputusan baru, tidak bisa menyetujui milik sendiri (juga lewat sisip), baris tidak bisa ditimpa.
CREATE TRIGGER IF NOT EXISTS org_klaim_pemutus BEFORE UPDATE OF diputus_oleh ON org_klaim
WHEN NEW.diputus_oleh IS NOT NULL AND NEW.diputus_oleh IS NOT OLD.diputus_oleh
  AND ((NEW.status = 'setuju' AND NEW.diputus_oleh = NEW.akun_id) OR (OLD.status <> 'baru' AND NEW.status IS OLD.status))
BEGIN SELECT RAISE(ABORT, 'org_klaim tidak boleh: pemutus tidak sah'); END;
CREATE TRIGGER IF NOT EXISTS org_klaim_sisip BEFORE INSERT ON org_klaim
WHEN (NEW.status = 'setuju' AND NEW.diputus_oleh IS NEW.akun_id) OR EXISTS (SELECT 1 FROM org_klaim WHERE id = NEW.id)
BEGIN SELECT RAISE(ABORT, 'org_klaim tidak boleh: sisipan tidak sah'); END;
-- pemutus tidak bisa diganti tanpa keputusan baru, tidak bisa menyetujui milik sendiri (juga lewat sisip), baris tidak bisa ditimpa.
CREATE TRIGGER IF NOT EXISTS orang_klaim_pemutus BEFORE UPDATE OF diputus_oleh ON orang_klaim
WHEN NEW.diputus_oleh IS NOT NULL AND NEW.diputus_oleh IS NOT OLD.diputus_oleh
  AND ((NEW.status = 'setuju' AND NEW.diputus_oleh = NEW.akun_id) OR (OLD.status <> 'baru' AND NEW.status IS OLD.status))
BEGIN SELECT RAISE(ABORT, 'orang_klaim tidak boleh: pemutus tidak sah'); END;
CREATE TRIGGER IF NOT EXISTS orang_klaim_sisip BEFORE INSERT ON orang_klaim
WHEN (NEW.status = 'setuju' AND NEW.diputus_oleh IS NEW.akun_id) OR EXISTS (SELECT 1 FROM orang_klaim WHERE id = NEW.id)
BEGIN SELECT RAISE(ABORT, 'orang_klaim tidak boleh: sisipan tidak sah'); END;
