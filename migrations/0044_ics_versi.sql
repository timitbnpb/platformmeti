-- Pencabutan tautan kalender ICS per akun (tinjauan keamanan 23). Tabel pendamping, bukan ALTER ADD COLUMN pada akun (tidak idempoten).
-- Tanpa baris = versi 0 (token lama id.hmac tetap sah); naik versi = semua tautan lama mati.
CREATE TABLE IF NOT EXISTS akun_ics (
  akun_id INTEGER PRIMARY KEY REFERENCES akun(id) ON DELETE CASCADE,
  versi INTEGER NOT NULL DEFAULT 0 CHECK (versi BETWEEN 0 AND 1000000)
);
