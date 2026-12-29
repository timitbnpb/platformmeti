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

### Dorong cepat: `npm run dorong`

Dari `main`, satu perintah untuk menyamakan, mendorong, dan memastikan situs tayang. Polanya dari Sistem Pabrik.

1. Mengambil `origin/main`. Bila `main` di sini tertinggal, commit GitHub digabung dulu. Bila bentrok, penggabungan dibatalkan utuh dan nama berkasnya disebut.
2. Menahan push bila ada migrasi baru yang belum diterapkan di produksi (bagian d).
3. `.githooks/pre-push` memindai rahasia, lalu menjalankan hanya uji yang membaca berkas yang berubah, di salinan bersih. Bila ragu, semua uji jalan. Push pertama di komputer baru selalu penuh karena catatan ujinya belum ada. Memaksa penuh: `UJI_PENUH=1 npm run dorong`.
4. Push yang terputus dicoba sekali lagi lewat HTTP/1.1.
5. Menunggu Workers Builds selesai, lalu memeriksa `/api/status`. Tiga jawaban 5xx berarti versi sebelumnya dipasang kembali.

Bila gagal di langkah mana pun: `docs/perencanaan/RANJAU-DEPLOY.md`.

Memeriksa tanpa mendorong: `npm run dorong -- periksa`. Bila Workers Builds mati: `npm run dorong -- terbit` (menerbitkan `origin/main` dari komputer ini). Uji penuh tetap jalan di CI. Penjaga: `tests/dorong.test.mjs`.

## (b) Cadangan dan latihan pulih

Workflow `cadangan-d1` mengekspor D1 produksi (tiap `panen-harian` selesai di `main`, atau tangan lewat Run workflow) ke R2 bucket `jaringan-meti-cadangan` (kunci `d1/jaringan-meti-<waktu>.sql.gz`). Tanpa artefak GitHub, tanpa cache: ekspor berisi data pribadi dan repo ini publik.

Ekspor dikerjakan `scripts/mesin/cadangkan_d1.mjs`, bukan `wrangler d1 export` polos: ekspor penuh ditolak karena ada tabel pencarian FTS5. Skrip mengekspor per tabel, menyusun ulang indeks pencarian, lalu memulihkan hasilnya ke SQLite di memori. Cadangan hanya diunggah bila jumlah baris tiap tabel cocok dengan produksi. Tabel FTS5 baru wajib didaftarkan di `ISI_ULANG`; tanpa itu cadangan gagal.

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
2. Ambil cadangan tangan: Actions, `cadangan-d1`, Run workflow (atau `node scripts/mesin/cadangkan_d1.mjs --keluar=<berkas .sql di luar repo>`; hapus sesudahnya).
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

## (g) Tahan gangguan: apa yang tetap jalan

Kode: `src/tahan.js`, `src/worker.js`, `public/gangguan.html`. Uji: `tests/tahan-gangguan.test.mjs`.

| Yang mati | Yang terjadi pada situs | Pulihnya |
| --- | --- | --- |
| D1 (basis data) | Orang yang membuka situs dalam 2 jam terakhir tetap bisa membaca halaman dan data statis, dengan pita pemberitahuan. Layar kelola, direktori, data orang, dan semua isian dijawab 503. Orang lain melihat halaman gangguan, bukan halaman masuk, dan tidak dikeluarkan dari akunnya | Sendiri. Halaman gangguan memeriksa `/api/status` tiap 15 detik |
| D1 lambat | Pemeriksaan sesi dibatasi 4 detik; sesudah dua gagal beruntun D1 tidak dicoba selama 10 detik | Sendiri |
| Workers AI atau Vectorize | Tanya jatuh ke pencarian kata; ringkasan AI tidak dibuat | Sendiri |
| R2 | Berkas unggahan dan foto tidak tampil; halaman dan data statis tetap jalan | Sendiri |
| Jaringan pengguna | Baca yang gagal diulang sekali. Isian tidak pernah diulang sendiri karena bisa tercatat dua kali. Tanpa internet: halaman luring dan KTA tersimpan | Sendiri |
| Rilis rusak | `npm run dorong` memeriksa situs sesudah tayang dan memasang kembali versi sebelumnya bila tiga kali 5xx. `rilis.yml` juga begitu bila uji asap gagal | Sendiri |
| Satu tugas terjadwal | Tugas lain tetap jalan; kegagalan tercatat di layar pantau admin | Putaran berikutnya |
| Domain `metiires.or.id` | Alamat `workers.dev` tetap hidup | Tangan: perbaiki DNS |
| Seluruh Cloudflare | Situs mati. Tidak ada penyedia kedua | Tunggu Cloudflare |

Kuki `jaga` adalah tanda tangan HMAC atas satu sesi, berumur 2 jam, dan hanya dibaca saat D1 galat. Risikonya: akun yang dinonaktifkan kurang dari 2 jam sebelum D1 mati masih bisa membaca halaman statis selama gangguan itu. Ia tidak mendapat hak peran, data orang, atau isian apa pun. Umurnya di `UMUR_JAGA`.

Data D1 rusak atau terhapus: `npx wrangler d1 time-travel info jaringan-meti`, lalu `npx wrangler d1 time-travel restore jaringan-meti --timestamp=<waktu>`. Pemulihan menimpa seluruh basis data, jadi ambil cadangan dulu (bagian b).

Yang masih harus dinyalakan pemilik:
1. Cadangan harian: variabel repo `CADANGAN_AKTIF` bernilai `true` dan bucket cadangan (bagian b). Selama mati, satu-satunya cadangan adalah time travel D1.
2. Pemantau dari luar tiap beberapa menit ke `/api/status`. `pantau.yml` hanya jalan sekali sehari, jadi gangguan siang hari baru diketahui dari laporan orang.

