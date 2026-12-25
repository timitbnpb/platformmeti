-- 0060_koreksi_bukti.sql: dokumen bukti dan pengusul untuk usulan koreksi (koreksi_usul, 0056). Idempoten.
-- koreksi_id SENGAJA tanpa FK, sama dengan koreksi_dataset (0056): 0056 membangun ulang koreksi_usul dengan DROP TABLE, FK ON DELETE CASCADE akan ikut menghapus bukti.
CREATE TABLE IF NOT EXISTS koreksi_bukti (
  koreksi_id INTEGER PRIMARY KEY,
  akun_id INTEGER REFERENCES akun(id) ON DELETE SET NULL,
  kunci TEXT NOT NULL UNIQUE CHECK (length(kunci) BETWEEN 10 AND 80),
  nama TEXT NOT NULL CHECK (length(nama) BETWEEN 1 AND 80),
  tipe TEXT NOT NULL CHECK (tipe IN ('application/pdf','image/png','image/jpeg','image/webp')),
  ukuran INTEGER NOT NULL CHECK (ukuran BETWEEN 1 AND 5242880)
);
CREATE INDEX IF NOT EXISTS koreksi_bukti_akun ON koreksi_bukti (akun_id, koreksi_id DESC);
CREATE INDEX IF NOT EXISTS koreksi_usul_entitas ON koreksi_usul (entitas, entitas_id, status);
