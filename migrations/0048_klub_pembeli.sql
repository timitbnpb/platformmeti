-- 0048_klub_pembeli.sql (G45-1101, fitur 80): keanggotaan Klub Pembeli Hijau per ORGANISASI. Idempoten (IF NOT EXISTS); tanpa ALTER.
-- Tanpa transaksi, harga, atau kontrak. Pendaftar harus punya hak organisasi (dicek fungsi hak.js, bukan SQL). Syarat versi 0 = draf (Q-04).
-- Satu organisasi punya paling banyak satu baris hidup (menunggu atau aktif); keluar dan ditolak boleh berulang kali (riwayat).
CREATE TABLE IF NOT EXISTS klub_anggota (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  organisasi_id TEXT NOT NULL CHECK (length(organisasi_id) BETWEEN 2 AND 60 AND organisasi_id NOT GLOB '*[^A-Za-z0-9_-]*'),
  akun_id INTEGER NOT NULL REFERENCES akun(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'menunggu' CHECK (status IN ('menunggu','aktif','ditolak','keluar')),
  tampil_nama INTEGER NOT NULL DEFAULT 0 CHECK (tampil_nama IN (0,1)),
  syarat_versi INTEGER NOT NULL DEFAULT 0 CHECK (syarat_versi BETWEEN 0 AND 1000),
  alasan TEXT CHECK (alasan IS NULL OR length(alasan) BETWEEN 3 AND 500),
  dibuat INTEGER NOT NULL DEFAULT (unixepoch()),
  diputus_oleh INTEGER REFERENCES akun(id) ON DELETE SET NULL,
  diputus_pada INTEGER,
  CHECK (status <> 'ditolak' OR alasan IS NOT NULL),
  CHECK (status IN ('menunggu','keluar') OR diputus_pada IS NOT NULL)
);
CREATE UNIQUE INDEX IF NOT EXISTS klub_anggota_hidup ON klub_anggota (organisasi_id) WHERE status IN ('menunggu','aktif');
CREATE INDEX IF NOT EXISTS klub_anggota_status ON klub_anggota (status, dibuat DESC);
CREATE INDEX IF NOT EXISTS klub_anggota_akun ON klub_anggota (akun_id);
