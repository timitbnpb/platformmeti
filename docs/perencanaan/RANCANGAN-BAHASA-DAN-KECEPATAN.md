# Rancangan bahasa dan kecepatan muat

Disetujui pemilik 25 Desember 2026, dipakai apa adanya. **Eksekusi menunggu aba-aba pemilik.** Sasaran: 2 sampai 3 kali lebih cepat di halaman berat, bukan 10 kali di semua halaman.

## Sudah dikerjakan, belum di-commit

- Bahasa: sekitar 1.100 teks Indonesia dan 1.170 teks Inggris dirapikan. Mandarin naik dari 9.667 ke 27.902 teks. Penanda "needs review" dipertahankan (C-14).
- `organisasi.ringkas.json` (59 KB) menggantikan berkas utuh (234 KB). Halaman yang memuat berkas utuh sejak awal turun dari 27 ke 4.
- Logo 41 ke 11 KB (118 halaman). Batas provinsi 132 ke 100 KB saat dibangun, berkas sumber tetap utuh.
- `riset.json` (412 KB) di `/direktori` dimuat saat tab Riset dibuka.
- Panel Terkait dan risiko sektor di halaman teknologi dimuat saat pembaca mendekat (`saatDekat` di `public/inti/umum.js`).
- Pemeriksaan di peramban: 11 halaman dibuka dengan bahasa Indonesia, `/angin` juga dengan Inggris dan Mandarin. Tidak ada galat skrip pada 11 halaman itu. Waktu muat belum diukur ulang.

## Rancangan percepatan

| Urutan | Pekerjaan | Sasaran |
| --- | --- | --- |
| 1 | Peta dimuat saat hampir terlihat | maplibre 209 KB di 12 halaman, belum termasuk huruf dan ubin |
| 2 | `/akses-energi` mengambil 3 aturan saja, bukan `hukum/katalog.json` | 363 KB |
| 3 | Versi ringkas regulasi, proyek, dan berita | 45 sampai 74 KB per berkas, masing-masing di 18 sampai 20 halaman |
| 4 | `/jaringan` dimuat bertahap | 2,6 MB, halaman terberat |
| 5 | Foto besar dibuat beberapa ukuran | sampai 231 KB per foto |
| 6 | Halaman berikutnya disiapkan saat tautan disorot | perpindahan halaman |
| 7 | Batas ukuran unduhan per halaman di uji otomatis | mencegah berat lagi |

Sisa dari pekerjaan yang sudah jalan: `/metode` masih mengunduh kamus penuh (418 KB) walau `met.ds.*` sudah diperbaiki; cari kunci lain yang luput.

## Rancangan bahasa

1. Samakan istilah: "sandi" atau "kata sandi", "Event" atau "Acara".
2. Luruskan teks yang isinya beda antarbahasa. Periksa `beranda.src.bauran`, `pu.pengantar`, dan terjemahan PLTGB sebagai biogas (`wp.jenis.pltgb`, `dd.j.pltgb`, `kn2.celah.7`, `sp2.kapp.narasi`).
3. Sapu teks di dalam data, mulai dari 26 berkas `public/data/teks_*.json`.
4. Minta penutur Inggris dan Mandarin meninjau halaman utama sebelum penanda "needs review" dilepas.

## Urutan eksekusi

1. Ukur waktu muat dan bandingkan dengan `riset/muat-halaman-sebelum.json` (ponsel, 4G, CPU 4x, server lokal).
2. Bereskan uji yang gagal per 25 Desember: `wa.*` dan `wk.title` (halaman wilayah, dikerjakan sesi lain), serta `panas_bumi_modul.test.mjs` (data WKP, penyebab belum ditelusuri).
3. Commit hasil yang sudah jadi dengan jalur spesifik. Folder kerja juga berisi perubahan sesi lain.
4. Percepatan 1 sampai 3, lalu bahasa 1 dan 2.
5. Percepatan 4 sampai 7, lalu bahasa 3 dan 4.
