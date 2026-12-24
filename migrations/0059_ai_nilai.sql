-- 0059_ai_nilai.sql: jempol naik/turun untuk jawaban Tanya (B64). Idempoten; tanpa ALTER.
-- TIDAK menyimpan pertanyaan, jawaban, atau akun: hanya sidik (16 hex, sama dengan ai_log) dan pilihan tetap. Retensi 1 tahun (dibuang saat menulis).
CREATE TABLE IF NOT EXISTS ai_nilai (
  id INTEGER PRIMARY KEY,
  waktu INTEGER NOT NULL DEFAULT (unixepoch()),
  sidik TEXT NOT NULL CHECK (length(sidik) = 16),
  naik INTEGER NOT NULL CHECK (naik IN (0,1)),
  alasan TEXT CHECK (alasan IS NULL OR alasan IN ('salah','tak_relevan','kurang','usang','sulit')),
  mode TEXT CHECK (mode IS NULL OR mode IN ('data','vektor','kata')),
  alat TEXT CHECK (alat IS NULL OR length(alat) <= 30),
  jalur TEXT CHECK (jalur IS NULL OR length(jalur) <= 60)
);
CREATE INDEX IF NOT EXISTS ai_nilai_waktu ON ai_nilai (waktu);
