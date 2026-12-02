# Runbook operasional

Dijalankan pemilik. Tanpa rahasia dan tanpa id akun di berkas ini. Repo publik.

## (a) Rilis bergerbang

Hari ini deploy lewat Workers Builds di dasbor (tiap push ke `main` tayang tanpa menunggu uji). Rilis bergerbang menggantinya: deploy hanya sesudah `npm run uji` lulus, lalu `npm run uji:live`.

Mengaktifkan, urut:
1. Repo, Settings, Secrets and variables, Actions, Secrets: isi `CLOUDFLARE_API_TOKEN` (izin Workers Scripts edit, D1 edit, Workers R2 edit; bukan token global) dan `CLOUDFLARE_ACCOUNT_ID`.
2. Dasbor Cloudflare, Workers & Pages, `platformmeti`, Settings, Builds: putuskan (Disconnect) koneksi git agar tidak ada dua jalur deploy.
3. Repo, Variables: setel `RILIS_AKTIF` = `true`.
4. Uji dengan satu push kecil; lihat workflow `rilis` hijau dan `uji:live` lulus.

Mematikan: ubah `RILIS_AKTIF` menjadi bukan `true`, sambungkan lagi Workers Builds bila perlu.

## (b) Cadangan dan latihan pulih

Workflow `cadangan-d1` mengekspor D1 produksi (dipicu tangan lewat Run workflow; jadwal harian belum dipasang karena jatah cron workflow penuh, lihat komentar di berkasnya) ke R2 bucket `jaringan-meti-cadangan` (kunci `d1/jaringan-meti-<waktu>.sql.gz`). Tanpa artefak GitHub, tanpa cache: ekspor berisi data pribadi dan repo ini publik.

Mengaktifkan:
1. `npx wrangler r2 bucket create jaringan-meti-cadangan` (bucket privat, jangan sambungkan domain publik).
2. Retensi 30 hari: `npx wrangler r2 bucket lifecycle add jaringan-meti-cadangan hapus-30-hari d1/ --expire-days 30`.
3. Pakai secrets yang sama dengan bagian (a), lalu setel variabel `CADANGAN_AKTIF` = `true`. Percobaan tangan: Actions, `cadangan-d1`, Run workflow.

Latihan pulih tiap bulan (catat tanggal dan hasilnya):
1. Pilih satu kunci di dasbor R2.
2. Pastikan basis pratinjau kosong (buat ulang bila perlu).
3. `node scripts/mesin/pulih_d1.mjs --kunci=d1/<nama>.sql.gz`. Skrip menolak target selain `jaringan-meti-pratinjau`.
4. Cocokkan jumlah baris tabel inti dengan produksi lewat `npx wrangler d1 execute jaringan-meti-pratinjau --remote --command "select count(*) from akun"`. Cadangan tanpa latihan pulih belum dihitung cadangan.

## (c) Rollback

Kode salah tayang: `npx wrangler rollback` (versi sebelumnya), atau `npx wrangler rollback <id-versi>`; daftar versi: `npx wrangler versions list`. Id versi aktif juga tampil di `/api/status`. Rollback tidak membalik skema D1: karena itu migrasi harus kompatibel mundur (bagian d).

## (d) Migrasi produksi sebelum kode

Urutan wajib bila rilis memuat berkas baru di `migrations/`:
1. `npx wrangler d1 migrations list jaringan-meti --remote` (lihat yang belum terterap).
2. Ambil cadangan tangan: Actions, `cadangan-d1`, Run workflow (atau `npx wrangler d1 export jaringan-meti --remote --output=<berkas di luar repo>`; hapus sesudahnya).
3. `npx wrangler d1 migrations apply jaringan-meti --remote`.
4. Baru dorong kode ke `main`. Kode lama harus tetap jalan di skema baru (tambah kolom/tabel dulu, buang belakangan).

## (e) Insiden

1. Tenangkan dulu: catat jam mulai dan gejala. Jangan hapus log.
2. Kode penyebabnya: rollback (bagian c). Data rusak: hentikan tulis bila bisa, ambil cadangan terbaru, latih pulih ke pratinjau dulu, baru putuskan.
3. Dugaan kebocoran rahasia: cabut dan ganti token di dasbor Cloudflare lebih dulu, baru selidiki. Cabut sesi dengan mengganti rahasia penanda sesi bila akun terdampak.
4. Data pribadi terdampak: ikuti `docs/perencanaan/KEAMANAN-PRIVASI.md` untuk pemberitahuan.
5. Sesudahnya: tulis kronologi singkat dan satu uji yang akan menangkap kasus serupa.

## (f) Akun tidak pernah dihapus

Akun dinonaktifkan (`status = 'nonaktif'`), bukan dihapus. Belasan tabel keputusan (koreksi, koreksi_usul, klaim, kiriman, jejaring, lencana, perkenalan, dan lainnya) memasang `ON DELETE SET NULL` pada kolom pemutus sekaligus CHECK yang mewajibkan kolom itu terisi setelah diputus. Menghapus akun yang pernah memutus sesuatu akan GAGAL di D1. Tidak ada rute di `src/` yang menghapus akun (diperiksa 2 Des 2026). Bila kelak perlu penghapusan akun (misalnya permintaan hapus data pribadi UU PDP), siapkan dulu migrasi bangun ulang per tabel yang melonggarkan CHECK ke `diputus_pada IS NOT NULL`, lalu uji jalur naik, baru buka rutenya.
