# 200 fitur baru (E-13, E-14)

Di luar `FITUR-200.md`. Dua bagian yang tidak tumpang tindih: 120 analisis (A) dan 80 fitur platform (B).
Status bagian A dihitung dari `public/data/ruang_analisis.json` oleh `tests/ruang-analisis.test.mjs`, bagian B dari kolom bukti. Fitur tanpa bukti berarti belum dibangun.

## A. 120 analisis di /ruang-analisis

48 analisis dasar dan 72 perluasan, terbagi delapan kelompok peta situs: teknologi, wilayah, proyek, kebijakan, pelaku, data, kabar, METI.
Daftar lengkapnya adalah katalog itu sendiri, supaya tidak ada daftar kedua yang basi. Cara menambah: `RUANG-ANALISIS.md`.

## B. 80 fitur platform

### B1 Kotak alat, /alat (24)
Satu alat = satu entri registri + satu rumus murni teruji. Tiap asumsi terlihat, bisa diubah, dan bersumber.

| ID | Fitur | Untuk |
| --- | --- | --- |
| B01 | PLTS atap rumah: daya, produksi, penghematan, balik modal | warga |
| B02 | PLTS atap industri: porsi pemakaian sendiri dan penghematan | industri |
| B03 | PLTS dan baterai di luar jaringan: ukuran panel dan baterai | pemda |
| B04 | Batas harga pembelian Perpres 112/2022 menurut teknologi, kapasitas, lokasi | investor |
| B05 | Biaya listrik rata-rata (LCOE) cepat | investor |
| B06 | Penurunan emisi menurut faktor emisi sistem setempat | semua |
| B07 | Perkiraan nilai kredit karbon | investor |
| B08 | Konversi satuan energi (GWh, SBM, TOE, MMBTU, GJ) | semua |
| B09 | Ganti genset diesel dengan surya dan baterai | pemda |
| B10 | Biaya jalan kendaraan listrik lawan bensin | warga |
| B11 | Kelayakan stasiun pengisian kendaraan listrik | investor |
| B12 | Biogas dari ternak atau limbah cair sawit | desa |
| B13 | Daya mikrohidro dari debit dan tinggi jatuh | desa |
| B14 | Produksi turbin angin dari kecepatan rata-rata | investor |
| B15 | Kebutuhan biomassa untuk cofiring PLTU | industri |
| B16 | Luas lahan dan panel untuk target daya | pemda |
| B17 | Biaya lindung nilai kurs selama masa pinjaman | investor |
| B18 | Cicilan, DSCR, dan utang maksimum | investor |
| B19 | Nilai TKDN gabungan proyek | industri |
| B20 | Daftar periksa dokumen ruang data investor | investor |
| B21 | Daftar periksa uji tuntas lingkungan dan sosial | investor |
| B22 | Kebutuhan REC untuk target listrik terbarukan | industri |
| B23 | Emisi per ton produk untuk ekspor | industri |
| B24 | Target energi terbarukan daerah: tambahan MW per tahun | pemda |

### B2 Tabel, unduhan, dan berbagi (12)
| ID | Fitur | Bukti |
| --- | --- | --- |
| B25 | Unduh CSV dan XLSX di setiap tabel, lengkap dengan sumber dan tanggal data | `public/inti/aksi_menu.js`, `tests/tabel_data.test.mjs` |
| B26 | Simpan tampilan tabel (saringan, urutan) dengan nama | `public/inti/aksi_menu.js` |
| B27 | Pilih kolom yang tampil | `public/inti/aksi_menu.js` |
| B28 | Tautan yang membawa saringan dan urutan | `public/proyek.js`, `public/inti/aksi_menu.js` |
| B29 | Kutip data: APA, BibTeX, teks biasa | `public/inti/tabel_data.js`, `tests/tabel_data.test.mjs` |
| B30 | Kartu bagikan per angka sebagai gambar | `public/inti/aksi_ex.js` |
| B31 | Satu menu aksi per kartu, menggantikan deretan ikon | `public/inti/aksi_menu.js`, `tests/seragam.test.mjs` |
| B32 | Mode cetak A4 untuk semua halaman data | `public/inti/jm.css` |
| B33 | Unduh grafik sebagai PNG dan SVG | `public/inti/aksi_menu.js` |
| B34 | Papan pribadi: susun analisis pilihan sendiri | `public/inti/papan.js`, `tests/papan.test.mjs` |
| B35 | Mode pameran layar penuh yang berganti otomatis | `public/inti/papan_pameran.js` |
| B36 | Unduh paket data per provinsi | `public/inti/paket_provinsi.js` |

### B3 Pencarian (6)
| ID | Fitur | Bukti |
| --- | --- | --- |
| B37 | Palet pencarian mencakup halaman, analisis, alat, dan angka kunci | `public/inti/cari_global.js`, `tests/cari-b37.test.mjs` |
| B38 | Sinonim energi: PLTS, surya, solar panel, fotovoltaik | `public/inti/cari_rumus.js`, `tests/cari-b37.test.mjs` |
| B39 | Jawaban langsung untuk pertanyaan angka di palet | `public/inti/cari_jawab.js`, `tests/cari-b37.test.mjs` |
| B40 | Riwayat pencarian di perangkat, bisa dihapus | `public/inti/cari_riwayat.js` |
| B41 | Saran saat hasil kosong dan pencatatan kebutuhan data | `public/inti/cari_kosong.js` |
| B42 | Lompat cepat dengan papan ketik | `public/inti/pintasan.js` |

### B4 Integrasi antardata (12)
| ID | Fitur | Bukti |
| --- | --- | --- |
| B43 | Analisis provinsi tertanam di profil provinsi | `public/inti/terpadu.js`, `tests/terpadu.test.mjs` |
| B44 | Analisis pengembang tertanam di profil organisasi | `public/inti/terpadu.js`, `tests/terpadu.test.mjs` |
| B45 | Proyek serupa menurut teknologi, ukuran, dan wilayah | `public/inti/terpadu.js`, `tests/terpadu.test.mjs` |
| B46 | Gardu, risiko, kawasan industri, dan potensi di profil proyek | `public/inti/terpadu.js`, `tests/terpadu.test.mjs` |
| B47 | Garis waktu gabungan per entitas: berita, regulasi, tahap | `public/inti/terpadu.js`, `tests/terpadu.test.mjs` |
| B48 | Pembanding dua sampai empat proyek | `public/banding.js` |
| B49 | Pembanding dua sampai empat organisasi | `public/banding.js` |
| B50 | Semua halaman yang memakai sebuah kumpulan data | `public/inti/terpadu.js`, `tests/terpadu.test.mjs` |
| B51 | Perubahan antarpotret data: baris baru, berubah, hilang | `scripts/pipa/beda_potret.mjs`, `tests/b51-b53.test.mjs` |
| B52 | Riwayat angka kunci dan revisinya | `public/data_kesegaran.js`, `tests/b51-b53.test.mjs` |
| B53 | Kalender rilis data resmi | `scripts/pipa/kalender_rilis.mjs`, `tests/b51-b53.test.mjs` |
| B54 | Rapor kelengkapan per entitas dan ajakan melengkapi | `public/inti/terpadu.js`, `tests/terpadu.test.mjs` |

### B5 AI (10)
| ID | Fitur | Bukti |
| --- | --- | --- |
| B55 | Tanya tentang halaman ini, dengan konteks halaman | `public/inti/tanya_hal.js`, `tests/tanya-halaman.test.mjs` |
| B56 | Alat data deterministik: angka dihitung kode, bukan model | `src/tanya_alat.js`, `tests/tanya-uji60.test.mjs` |
| B57 | Pertanyaan lanjutan yang ingat konteks | `src/tanya.js`, `tests/tanya-rute.test.mjs` |
| B58 | Rujukan yang bisa diklik di tiap jawaban | `public/inti/tanya_kartu.js`, `tests/tanya.test.mjs` |
| B59 | Penjelasan grafik dalam satu paragraf dari datanya | `public/inti/tanya_hal.js`, `tests/tanya-halaman.test.mjs` |
| B60 | Ringkasan mingguan otomatis dari perubahan data | `public/saya_ringkas.js`, `tests/tanya-halaman.test.mjs` |
| B61 | Penjaga suntikan perintah dan penyamaran data pribadi | `src/tanya.js`, `tests/tanya.test.mjs` |
| B62 | Plafon dan catatan pemakaian AI | `src/ai_pintu.js` |
| B63 | Uji ketepatan 100 lebih pertanyaan | `tests/tanya-uji60.test.mjs` |
| B64 | Umpan balik jawaban sebagai bahan uji | `src/hak/ai.js`, `tests/tanya-nilai.test.mjs` |

### B6 Bot WhatsApp (6)
| ID | Fitur | Bukti |
| --- | --- | --- |
| B65 | Tanya angka, proyek, dan regulasi lewat chat | `src/wa.js`, `tests/wa-bot.test.mjs` |
| B66 | Pertanyaan bebas diteruskan ke Tanya data | `src/wa.js`, `tests/wa-bot.test.mjs` |
| B67 | Ringkasan Senin pagi ke nomor yang berlangganan | `scripts/wa/perintah.mjs`, `tests/wa-bot.test.mjs` |
| B68 | Pengingat agenda dan tenggat | `src/wa.js`, `tests/wa-bot.test.mjs` |
| B69 | Hanya nomor terdaftar, dengan batas laju | `scripts/wa/perintah.mjs`, `tests/wa-bot.test.mjs` |
| B70 | Mode coba tanpa WhatsApp | `scripts/wa/coba.mjs` |

### B7 Keandalan dan pengelolaan (10)
| ID | Fitur | Bukti |
| --- | --- | --- |
| B71 | Pelapor galat peramban tanpa data pribadi | `public/inti/pantau.js`, `tests/kesehatan.test.mjs` |
| B72 | Pantauan kecepatan halaman nyata (LCP, INP, CLS) | `public/inti/pantau.js`, `tests/kesehatan.test.mjs` |
| B73 | Catatan jalannya tugas terjadwal | `src/kesehatan.js`, `tests/kesehatan.test.mjs` |
| B74 | Papan kesehatan: data basi, galat, tugas gagal | `public/admin_kesehatan.js` |
| B75 | Tren pemakaian di dasbor admin | `public/inti/statistik.js` |
| B76 | Muat ulang otomatis saat berkas versi lama sudah tidak ada | `public/inti/pantau.js` |
| B77 | Masuk dua langkah untuk admin | `public/profil_totp.js` |
| B78 | Langkah terbit ringkas dengan kamus per halaman | `scripts/mesin/bangun.mjs`, `tests/bangun.test.mjs` |
| B79 | Halaman dibuka lebih dulu saat kursor mendekat | `public/spekulasi.json` |
| B80 | Gerbang keseragaman yang batasnya hanya turun | `tests/seragam.test.mjs` |
