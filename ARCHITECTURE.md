# Arsitektur

Satu Cloudflare Worker melayani API dan halaman. Aset statis, D1 (basis data SQLite), R2 (penyimpanan berkas), Workers AI, dan Vectorize adalah binding Worker itu (lihat `wrangler.jsonc`).

## Peta folder

| Folder | Isi |
| --- | --- |
| `public/` | sumber layar: halaman HTML di akar, modul JS dan CSS di sebelahnya, `inti/` untuk bagian bersama, `i18n/` kamus, `data/` data terbit, `geo/` peta, `vendor/` pustaka pihak ketiga |
| `src/` | Worker: `worker.js` (pintu masuk) dan satu berkas rute per fitur |
| `src/hak.js`, `src/hak/` | satu-satunya pintu ke D1, beserta pemeriksaan hak |
| `migrations/` | skema D1, berurutan dan hanya ditambah |
| `data/` | masukan pipa: isian kurasi tangan, hasil panen, benih |
| `scripts/panen/` | pengambil data dari internet |
| `scripts/pipa/` | pembangun `public/data/` dari `data/` |
| `scripts/mesin/` | bangun, benih lokal, akun super pertama, uji asap, pemulihan D1 |
| `scripts/hukum/`, `hukum/` | pengolah dan teks peraturan |
| `scripts/wa/` | bot WhatsApp yang berjalan di mesin terpisah |
| `scripts/serah/` | pembuat salinan serah terima |
| `tests/` | uji `node --test`, fixture, dan uji peramban |
| `.github/workflows/` | uji, rilis, panen terjadwal, cadangan D1 |
| `docs/` | perencanaan, operasional, lisensi data |

## Alur permintaan

Semua jalur lewat Worker kecuali `/fonts/*`, `/inti/*`, dan `/i18n/*`, yang dilayani langsung oleh aset statis.

Jalur `/api/*`:

1. Metode tulis (POST, PATCH, PUT, DELETE) wajib lolos pemeriksaan CSRF: kepala `x-pb: 1` dan asal yang sama. Penanda kunjungan cukup asal yang sama; notifikasi pembayaran Midtrans diverifikasi tanda tangannya di rutenya.
2. Sesi dibaca dari kuki `sesi` (HttpOnly, Secure, SameSite=Lax, 14 hari). Sesi tidak sah, akun tidak aktif, atau galat baca diperlakukan sebagai tamu.
3. Tanpa sesi hanya rute di daftar `API_PUBLIK` dan verifikasi bertoken yang terbuka; selain itu 401.
4. Fungsi rute memeriksa peran (`perlu`), memvalidasi masukan, menerapkan batas laju, lalu memanggil `hak.js`.

Jalur halaman: kartu bagikan dan sematan dilayani lebih dulu; tamu yang membuka halaman tertutup dialihkan ke `/masuk`; alamat lama dialihkan 301; `/direktori` dan `/admin` diperiksa lagi (peran); halaman profil diberi judul dari data; sisanya diambil dari aset hasil bangun.

Sekali sehari (cron `0 18 * * *`, UTC) Worker membersihkan data kedaluwarsa, memperbarui rentang IP, mencatat status regulasi, menarik media sosial, mengantrekan pengingat, dan merakit draf buletin. Tidak ada surel yang dikirim otomatis.

## Lapis data

| Lapis | Isi | Ditulis oleh |
| --- | --- | --- |
| `data/` | masukan mentah dan kurasi | pemanen dan penyunting |
| `public/data/` | agregat dan daftar yang dibaca layar | `scripts/pipa/`; berkas yang punya pembuat tidak disunting tangan |
| D1 | akun, sesi, keanggotaan, kiriman pengguna, keputusan, jejak | Worker lewat `hak.js` |
| R2 `BERKAS` | unggahan dan lapis potret yang tertutup | Worker dan skrip unggah |
| Vectorize | indeks tanya data | skrip indeks |

Alur data publik: panen atau kurasi ke `data/`, pipa membangun `public/data/`, uji membandingkan berkas terbit dengan hasil bangun ulang, lalu rilis. `data/rangkai.json` mendaftar urutan skrip pipa; `scripts/pipa/rangkai.mjs` menjalankannya. Panen terjadwal di GitHub Actions membuka pull request, tidak mendorong ke `main`.

## Hak akses

Peran: publik (tamu), anggota, pengurus, kurator, wilayah, admin, super. Matriks per jenis data ada di `MATRIKS` (`src/hak/inti.js`) dan harus sama persis dengan [KEAMANAN-PRIVASI.md](docs/perencanaan/KEAMANAN-PRIVASI.md) bagian 1; `tests/s-worker-matriks.test.mjs` menjaganya. Sebagian aturan (pemilik baris, keanggotaan pokja, pengelola organisasi, KTA aktif) diperiksa di fungsi domain `src/hak/`, karena tidak muat dalam satu sel matriks. Menyembunyikan tombol di layar bukan pengaman; penolakan terjadi di Worker.

## Invarian

Sebagian besar dijaga uji `tests/gerbang-*.test.mjs`; uji yang merah berarti kodenya yang diperbaiki.

- Hanya `src/hak.js` dan `src/hak/` yang menyentuh D1; modul lain hanya mengimpor `./hak.js`.
- Nilai SQL selalu lewat `.bind()`; perubahan data staf dicatat di tabel `jejak`. Suara pemilihan sengaja tidak dijejak demi kerahasiaan.
- Tabel yang belum dimigrasi menghasilkan 503 untuk fitur itu, bukan galat seluruh situs.
- Tidak ada data dummy di produksi; data contoh hanya lewat `seed_lokal.mjs` dan fixture uji.
- Teks layar ada di `public/i18n/` (Indonesia dan Inggris wajib, Mandarin sebagian).
- Kebijakan keamanan konten tidak mengizinkan skrip sebaris; kepala keamanan di `public/_headers` sama dengan milik Worker.
- Angka utama nasional dan jumlah proyek berasal dari satu sumber masing-masing (keputusan E-36 dan E-37).

## Menambah halaman

1. Buat `public/<nama>.html`, `public/<nama>.js`, dan bila perlu `public/<nama>.css`, dengan meniru halaman sejenis. Modul bertab memakai `public/inti/modul.js`.
2. Daftarkan di `public/inti/peta_situs.js` (satu rumah per halaman; menu, subnav, dan pencarian membacanya dari sana).
3. Tambahkan teks dengan `node scripts/mesin/gabung_i18n.mjs <berkas.json>`, format `{"id":{},"en":{},"zh":{}}`, termasuk label `ps.h.<nama>`.
4. Jalankan `npm run uji`.

## Menambah rute atau modul server

1. Buat `src/<fitur>.js` yang mengekspor `rute` (`"GET /api/..."`), lalu gabungkan di `src/worker.js`.
2. Akses D1 di `src/hak/<fitur>.js` dan ekspor ulang lewat `src/hak.js`.
3. Skema baru masuk berkas baru di `migrations/`; kode lama harus tetap jalan di skema baru.
4. Tambahkan jenis datanya ke `MATRIKS`, ke KEAMANAN-PRIVASI.md bagian 1, dan ke salinan di `tests/hak.test.mjs`.

## Menambah data

1. Simpan masukan di `data/` beserta sumber dan tanggal ambil.
2. Tulis atau perluas skrip di `scripts/pipa/`; keluarannya ke `public/data/` dan hasilnya sama bila dijalankan ulang.
3. Daftarkan di `data/rangkai.json`, dan tambahkan uji yang membandingkan berkas terbit dengan hasil bangun.
4. Catat lisensi sumbernya di `docs/serah-terima/LISENSI-DATA.md`.
