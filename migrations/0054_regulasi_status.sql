-- 0054_regulasi_status.sql (sisa audit 83): status terakhir yang tercatat untuk regulasi yang DIIKUTI (potret regulasi.json).
-- Cron harian membandingkan potret dengan baris ini; status berbeda = status_lama diisi, berubah_pada = saat itu (butir lonceng pengikut).
-- Baris pertama sebuah regulasi hanya garis dasar (berubah_pada NULL, tanpa butir). Tanpa data pribadi. Idempoten (IF NOT EXISTS).
CREATE TABLE IF NOT EXISTS regulasi_status (
  ref TEXT PRIMARY KEY CHECK (length(ref) BETWEEN 1 AND 80 AND ref NOT GLOB '*[^A-Za-z0-9_.:-]*'),
  status TEXT NOT NULL CHECK (length(status) BETWEEN 1 AND 30),
  status_lama TEXT CHECK (status_lama IS NULL OR length(status_lama) BETWEEN 1 AND 30),
  berubah_pada INTEGER,
  diperiksa INTEGER NOT NULL DEFAULT (unixepoch()),
  CHECK ((status_lama IS NULL) = (berubah_pada IS NULL))
) WITHOUT ROWID;
CREATE INDEX IF NOT EXISTS regulasi_status_berubah ON regulasi_status (berubah_pada);
