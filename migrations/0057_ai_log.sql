-- 0057_ai_log.sql: catatan pemakaian Workers AI (satu baris per panggilan, lewat src/ai_pintu.js). Idempoten; tanpa ALTER.
-- TIDAK menyimpan pertanyaan, jawaban, atau akun: hanya sidik (16 hex) dan panjang masukan. Retensi 90 hari (dibuang saat menulis).
CREATE TABLE IF NOT EXISTS ai_log (
  id INTEGER PRIMARY KEY,
  waktu INTEGER NOT NULL DEFAULT (unixepoch()),
  fitur TEXT NOT NULL CHECK (length(fitur) BETWEEN 1 AND 30),
  model TEXT NOT NULL CHECK (length(model) <= 80),
  ms INTEGER NOT NULL DEFAULT 0,
  ok INTEGER NOT NULL CHECK (ok IN (0,1)),
  sidik TEXT CHECK (sidik IS NULL OR length(sidik) = 16),
  panjang INTEGER,
  sah INTEGER,
  dibuang INTEGER
);
CREATE INDEX IF NOT EXISTS ai_log_waktu ON ai_log (waktu);
