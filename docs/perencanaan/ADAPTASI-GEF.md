# ADAPTASI-GEF: fitur Garuda-Eagle Forum yang dibawa ke Platform METI

Perintah pemilik 24 Des 2026: *"apa aja yang ada di garuda eagle forum yang bisa dibuatkan di platform METI. Buat semuanya yang relevan dan bisa mengembangkan"*, lalu *"gas semua yang relevan, langsung bangun"*. Keputusan K27. Turunan ARSITEKTUR-INFORMASI: satu benda satu rumah, jadi hampir semua fitur menjadi bagian halaman yang sudah ada. Hanya `/cerita` halaman baru (sudah direncanakan, JM-F08).

## 1. Fitur dan rumahnya

| Kode | Fitur | Rumah | Data (sudah ada di `public/data`) |
| --- | --- | --- | --- |
| GM-01 | Cerita data gulir: galeri dan pembaca, satu gagasan per panel, beku bertanggal | `/cerita`, `/cerita#<slug>` | sejarah, target_realisasi, wilayah, jetp_cipp, rantai_pasok, kapasitas_tren |
| GM-02 | Garis waktu berlajur dengan zoom dekade | `/sejarah` | sejarah |
| GM-03 | Balapan kapasitas per teknologi 2000-2025 | `/sejarah` | kapasitas_tren |
| GM-04 | Rapor triwulanan: enam bidang, arah dihitung aturan terbuka | `/target#rapor` | rapor/*, target_realisasi, proyek, regulasi |
| GM-05 | Angka kunci dengan deret mini, selisih tahunan, jangkar, koreksi | `/insight#ringkasan` | ringkasan_eksekutif, kapasitas_tren |
| GM-06 | Tahukah Anda | beranda, 404 | ringkasan_eksekutif |
| GM-07 | Banding 2 sampai 4 negara | `/asean` | global/negara_pembanding, lelang_dunia, pabrik_dunia, kebijakan_dagang |
| GM-08 | Skenario bea AS atas modul surya | `/rantai-global?tab=kebijakan` | global/kebijakan_dagang |
| GM-09 | Pabrik baru dan pindah ke Indonesia | `/rantai-global?tab=pabrik` | global/radar_rantai, rantai_plts |
| GM-10 | Jalur masuk investasi per teknologi dan asal investor | `/investasi` | izin_kontrak, insentif, perizinan_provinsi, panduan |
| GM-11 | Peringkat pemberi dana dan matriks instrumen x teknologi | `/investasi` pembiayaan | pendanaan_internasional, pendanaan |
| GM-12 | Daftar centang tersimpan dan cetak per panduan | `/panduan` | panduan |
| GM-13 | Kontras tinggi dan ukuran huruf | kaki semua halaman | tidak perlu |
| GM-14 | Pantau resmi: satu umpan dari sumber pemerintah | `/kebijakan` | regulasi, amdal, tender, lelang, dpr_energi, siaran_pers |
| GM-15 | Matriks program x teknologi | `/kebijakan` | kebijakan_info, regulasi |
| GM-16 | Peta panas isu kebijakan per teknologi, skor dihitung | `/risiko` | isu, regulasi, proyek |
| GM-17 | Poster PNG 1080x1350 per provinsi dan teknologi | `/wilayah/:kode`, laporan `/topik` | wilayah, topik/dasar-* |
| GM-18 | Treemap kapasitas | `/sistem` atau `/peta#wilayah` | wilayah |
| GM-19 | Kematangan teknologi berkembang, ukuran mentah | `/teknologi` | energi_baru |
| GM-21 | Linimasa pimpinan lembaga | profil `/o/<id>` | orang |
| GM-26 | Gerbang kontras, sintaks JS, tautan internal; pemantau situs dan pemeriksa tautan luar mingguan | `tests/`, `.github/workflows/` | tidak perlu |

## 2. Tidak dibawa

| Fitur GEF | Alasan |
| --- | --- |
| Ringkas 30 detik, insight, kuadran, jejaring tokoh, rantai pasok | METI sudah punya dan lebih lengkap |
| Duta besar, kunjungan, remitansi, penerbangan, negara bagian, FARA | konteks bilateral, bukan energi |
| Unduhan data terbuka, kartu OG | dibatalkan pemilik 7 Nov 2026 |
| API baca publik, sitemap | situs wajib login (D19) |
| CRM klien | riwayat organisasi sudah mencatatnya (C-17) |
| Peta kunjungan | baru 3 audiensi tercatat, peta akan kosong |
| Lapor kesalahan, umur data dan log perubahan, profil kabupaten, PWA, pertemuan lewat sekretariat, alur terbit naskah | sudah ada di `main` sejak 2 Des 2026 |
| Matriks peran lembaga | 0 dari 124 peran pelaksana punya sumber |
| Sankey pemilik | 185 dari 548 proyek tanpa pemilik; tabel pemain sudah menjawab |
| Beasiswa, studi kasus, komoditas mineral | datanya belum ada di METI; menunggu panen bersumber |
| Agenda strategis, risiko politik berskor editorial, komitmen integritas | menyatakan sikap METI; isinya harus dari pengurus |
| Kalkulator tumpukan modal | porsi di GEF taksiran tanpa sumber; model keuangan METI sudah menampung utang lunak dan hibah |

## 3. Kontrak pengerja

0. Versi acuan `main` adalah 45f2fce (2 Des 2026). `/lembar` (lembar fakta provinsi dan teknologi), `/banding`, `/rekonsiliasi`, `/baru` sudah ada. GM-17: poster memakai angka yang sama dengan `/lembar`, tombolnya juga dipasang di `/lembar`, dan tidak menyusun angka kedua. GM-11: peringkat pemberi sudah ada di `keuangan_hijau.js`; yang ditambah hanya daftar komitmen per pemberi dan matriks. GM-10: tanpa batas kepemilikan asing sampai pasalnya ada di regulasi METI. GM-14: hanya sumber pemerintah, siaran pers METI dan berita tidak masuk.

1. Baca bagian ini, `docs/ATURAN-PEMILIK.md` bagian 1 sampai 4 dan 7, lalu berkas milikmu. Acuan perilaku dari GEF, tetapi rupa, komponen, dan token memakai METI: `seksi()`, `tabel()`, `sumber()`, `muatTeks()`/`tt()` di `info_kerangka.js`, `grafik.js`, `.jm-*`.
2. Sentuh hanya berkas milikmu. Teks baru masuk `/data/teks_<nama>.json` (id dan en, kunci sama). `muatTeks` memegang SATU kamus per halaman: cek dulu modul lain di halaman itu tidak memakainya. Bila terpaksa memakai `t()`, tulis kunci ke `public/i18n/_tambahan/<kode>.json` berbentuk `{ "id": {}, "en": {} }`; induk yang menggabungkan.
3. `public/i18n/id.json`, `en.json`, `public/inti/jm.css`, `src/worker.js`, `ikon.svg` milik induk. Butuh perubahan di sana: sebut di laporan.
4. Angka hanya dari data bersumber dan tampil dengan tanggal. Turunan berlabel EST, skor berlabel Hipotesis dengan rumus terbuka. Kosong tampil "-", bukan nol. Data yang tidak ada TIDAK dikarang: bagian itu tidak dibuat dan dilaporkan.
5. Larangan: progress bar, kapital penuh, panah teks, garis bawah tautan, em dash, titik tengah, `style=`, `onclick=`, CDN, `innerHTML` tanpa `esc()`.
6. Kontrol: chrome berubah seketika, isi berat lewat `nanti()`. Target sentuh 44px. Papan ketik dan `prefers-reduced-motion` berfungsi. Data berat dimuat saat bagian dibuka.
7. Rumus dan saringan ditaruh di modul murni (tanpa DOM) dengan satu berkas uji `tests/<nama>.test.mjs` yang memakai data nyata dan juga menguji masukan salah.

## 4. Seratus poin (perintah pemilik 25 Des 2026)

Poin 1 sampai 24 adalah GM-01 sampai GM-19 dan pecahan GM-26. Poin 25 sampai 100 disusun dari 132 calon berbukti; 56 calon ditolak. Kolom paket = pemilik berkas.

| No | Poin | Paket |
| --- | --- | --- |
| 1 | Cerita data /cerita | GM |
| 2 | Garis waktu berlajur /sejarah | GM |
| 3 | Balapan kapasitas /sejarah | GM |
| 4 | Rapor triwulanan /target | GM |
| 5 | Angka kunci berderet /insight | GM |
| 6 | Tahukah Anda di beranda dan 404 | GM |
| 7 | Banding negara /asean | GM |
| 8 | Skenario bea AS /rantai-global | GM |
| 9 | Pabrik baru dan status fasilitas /rantai-global | GM |
| 10 | Jalur masuk /investasi | GM |
| 11 | Komitmen pemberi dana dan matriks instrumen /investasi | GM |
| 12 | Daftar centang dan cetak /panduan | GM |
| 13 | Kontras tinggi dan ukuran huruf | GM |
| 14 | Pantau resmi /kebijakan | GM |
| 15 | Matriks program x teknologi /kebijakan | GM |
| 16 | Peta panas isu /risiko | GM |
| 17 | Poster PNG provinsi dan teknologi | GM |
| 18 | Treemap kapasitas /sistem | GM |
| 19 | Kematangan teknologi /teknologi | GM |
| 20 | Gerbang sintaks JS | GM |
| 21 | Gerbang kontras token dan 23 pasangan diperbaiki | GM |
| 22 | Gerbang tautan internal dan 4 tautan mati diperbaiki | GM |
| 23 | Pemantau situs terjadwal | GM |
| 24 | Pemeriksa tautan luar mingguan | GM |
| 25 | Teks nilai batang SVG tidak terpotong; tambah ekspor sebar dan gantt | grafik-inti |
| 26 | GM-21: linimasa pimpinan lembaga di /o/<id> | grafik-inti |
| 27 | Dumbbell desa maju dan mandiri 2023 ke 2024 per provinsi | grafik-inti |
| 28 | Sebar desa non-PLN lawan desa tertinggal per provinsi | grafik-inti |
| 29 | Treemap kapasitas: pilih teknologi dan klik petak ke profil provinsi | grafik-inti |
| 30 | ton/hari tidak lagi dijumlahkan sebagai MW | angka-proyek |
| 31 | 'Pendanaan tercatat' menjumlah semua proyek tanpa yang batal | angka-proyek |
| 32 | Pembiayaan multilateral tanpa teknologi tidak dihitung sebagai proyek beroperasi | angka-proyek |
| 33 | Satu angka 'proyek terlacak' di beranda, /proyek, /lembar, /insight | angka-proyek |
| 34 | Data berat beranda bawah dimuat saat digulir | angka-proyek |
| 35 | Tiga tautan ke seksi yang tidak ada diperbaiki | angka-proyek |
| 36 | Batang bertumpuk status per teknologi di /proyek | angka-proyek |
| 37 | Kolom MW target COD per tahun per teknologi di /proyek | angka-proyek |
| 38 | Matriks empat triwulan x enam bidang di rapor | angka-proyek |
| 39 | Pembiayaan luar negeri fosil lawan EBT per periode | investasi |
| 40 | Batang kupon per penerbitan hijau | investasi |
| 41 | Komitmen pendanaan internasional energi per tahun | investasi |
| 42 | Komitmen per tahun untuk pemberi dana terpilih | investasi |
| 43 | Status komitmen diterjemahkan | investasi |
| 44 | MW peluang per provinsi bertumpuk teknologi | investasi |
| 45 | Jumlah proyek per kelas ukuran dan teknologi | investasi |
| 46 | Pilihan jalur masuk tersimpan di URL | investasi |
| 47 | Uji potret segar /investasi hijau kembali | investasi |
| 48 | 10 proyek penerbit kredit karbon terbesar | karbon-industri |
| 49 | Jumlah proyek registri per status | karbon-industri |
| 50 | Garis unit tersedia lawan dipensiunkan IDXCarbon | karbon-industri |
| 51 | Jumlah proyek per jenis bendera integritas | karbon-industri |
| 52 | MW captive kumulatif menurut tahun mulai per industri | karbon-industri |
| 53 | Daya tersedia lawan kebutuhan KEK | karbon-industri |
| 54 | Serapan kerja per teknologi | karbon-industri |
| 55 | Dumbbell target RUED 2025 lawan realisasi provinsi | asean-rantai |
| 56 | Bauran listrik per sumber 10 negara ASEAN | asean-rantai |
| 57 | Intensitas karbon listrik per negara | asean-rantai |
| 58 | Tren dan kapasitas 2 sampai 4 negara di banding | asean-rantai |
| 59 | Impor komponen 10 tahun dan pangsa Tiongkok | asean-rantai |
| 60 | Dokumen pustaka per tahun terbit | asean-rantai |
| 61 | Dokumen pustaka per kepakaran | asean-rantai |
| 62 | Perda energi per provinsi | regulasi-kebijakan |
| 63 | Topik regulasi x status | regulasi-kebijakan |
| 64 | Peta panas topik x tahun sejak 2017 | regulasi-kebijakan |
| 65 | Pengumuman AMDAL dan UKL-UPL per triwulan | regulasi-kebijakan |
| 66 | Jumlah butir pantau resmi per bulan pada tab aktif | regulasi-kebijakan |
| 67 | Deret penurunan emisi ketenagalistrikan 2020-2024 | regulasi-kebijakan |
| 68 | Kapasitas terpasang per penduduk per provinsi | wilayah-profil |
| 69 | Bauran EBT terpasang per provinsi | wilayah-profil |
| 70 | Peringkat emisi pembangkit per provinsi | wilayah-profil |
| 71 | Rencana tambahan EBT RUPTL per tahun di profil provinsi | wilayah-profil |
| 72 | Status desa provinsi dibanding nasional | wilayah-profil |
| 73 | Posisi kapasitas proyek di antara proyek sejenis | wilayah-profil |
| 74 | Komitmen pendanaan tertaut tampil di profil proyek | wilayah-profil |
| 75 | Tombol Bandingkan di profil organisasi, proyek, provinsi | wilayah-profil |
| 76 | Data profil organisasi diambil paralel | wilayah-profil |
| 77 | Peristiwa isu per triwulan | isu-cerita |
| 78 | Kekuatan bukti per tema isu | isu-cerita |
| 79 | Peta kursi Komisi XII per provinsi dapil | isu-cerita |
| 80 | Status proyek per program nasional | isu-cerita |
| 81 | Publikasi METI per tahun | isu-cerita |
| 82 | Cerita keenam: emisi pembangkitan dan harga modul | isu-cerita |
| 83 | Tautan ke panel cerita dan tombol bagikan | isu-cerita |
| 84 | Hasil cari kawasan dan sistem membuka profilnya | cari-rangka |
| 85 | 514 kabupaten/kota bisa dicari | cari-rangka |
| 86 | Indeks halaman dibangun ulang, seksi baru masuk, dijaga uji | cari-rangka |
| 87 | /sikap punya pintu masuk anggota | cari-rangka |
| 88 | Tautan seksi menggulir setelah isi termuat | cari-rangka |
| 89 | Kepala situs mode Inggris tidak meluber di 1440 px | cari-rangka |
| 90 | Katalog data sesuai jumlah berkas | cari-rangka |
| 91 | Label kartu tabel ponsel tidak menimpa angka | ponsel-muat |
| 92 | Urut tabel tersedia di ponsel | ponsel-muat |
| 93 | Batang HTML di 375 px tidak meluber | ponsel-muat |
| 94 | Tab gagal muat menampilkan galat dan tombol Ulang berfungsi | ponsel-muat |
| 95 | Fokus papan ketik bertahan setelah urut atau pindah halaman | ponsel-muat |
| 96 | en dan zh tidak mengunduh id.json | ponsel-muat |
| 97 | Indeks nama organisasi kecil untuk penautan | ponsel-muat |
| 98 | Definisi istilah diunduh saat disentuh | ponsel-muat |
| 99 | Nilai uang direktori berdesimal dan bersatuan sesuai bahasa | ponsel-muat |
| 100 | Data dwibahasa modul topik jatuh ke Inggris pada mode Mandarin | ponsel-muat |
