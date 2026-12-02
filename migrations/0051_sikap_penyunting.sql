-- 0051_sikap_penyunting.sql (tinjauan keamanan 6622c14, fitur 85): dua kunci sikap juga melarang pengesah yang PERNAH MENYUNTING draf.
-- 0047 hanya melarang pengesah = pembuat; admin lain yang menyunting draf (PATCH) lalu pengesah yang sama-sama bersekongkol tidak tertangkap. Tabel pendamping (bukan ALTER, tidak idempoten):
-- tiap akun yang membuat atau menyunting satu sikap tercatat; trigger menolak pengesahan (draf -> berlaku) oleh akun yang ada di daftar itu. Idempoten (IF NOT EXISTS, INSERT OR IGNORE).
-- Nomor 0051 sebelumnya dicadangkan dompet_pass (Q-05, tahan): bila Q-05 dijawab, dompet memakai nomor berikutnya.
CREATE TABLE IF NOT EXISTS sikap_penyunting (
  sikap_id INTEGER NOT NULL REFERENCES sikap_meti(id) ON DELETE CASCADE,
  oleh INTEGER NOT NULL REFERENCES akun(id) ON DELETE CASCADE,
  waktu INTEGER NOT NULL DEFAULT (unixepoch()),
  PRIMARY KEY (sikap_id, oleh)
);

-- sikap lama: pembuatnya sudah penyunting
INSERT OR IGNORE INTO sikap_penyunting (sikap_id, oleh) SELECT id, oleh FROM sikap_meti;

-- pembuat otomatis tercatat
CREATE TRIGGER IF NOT EXISTS sikap_meti_penyunting_awal
AFTER INSERT ON sikap_meti
BEGIN INSERT OR IGNORE INTO sikap_penyunting (sikap_id, oleh) VALUES (NEW.id, NEW.oleh); END;

-- pengesah tidak boleh pernah membuat atau menyunting draf itu
CREATE TRIGGER IF NOT EXISTS sikap_meti_pengesah_bukan_penyunting
BEFORE UPDATE OF status ON sikap_meti
WHEN OLD.status = 'draf' AND NEW.status = 'berlaku' AND EXISTS (SELECT 1 FROM sikap_penyunting WHERE sikap_id = NEW.id AND oleh = NEW.disetujui_oleh)
BEGIN SELECT RAISE(ABORT, 'pengesah tidak boleh pembuat atau penyunting sikap itu'); END;
