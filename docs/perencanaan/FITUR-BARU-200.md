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
| ID | Fitur |
| --- | --- |
| B25 | Unduh CSV dan XLSX di setiap tabel, lengkap dengan sumber dan tanggal data |
| B26 | Simpan tampilan tabel (saringan, urutan) dengan nama |
| B27 | Pilih kolom yang tampil |
| B28 | Tautan yang membawa saringan dan urutan |
| B29 | Kutip data: APA, BibTeX, teks biasa |
| B30 | Kartu bagikan per angka sebagai gambar |
| B31 | Satu menu aksi per kartu, menggantikan deretan ikon |
| B32 | Mode cetak A4 untuk semua halaman data |
| B33 | Unduh grafik sebagai PNG dan SVG |
| B34 | Papan pribadi: susun analisis pilihan sendiri |
| B35 | Mode pameran layar penuh yang berganti otomatis |
| B36 | Unduh paket data per provinsi |

### B3 Pencarian (6)
| ID | Fitur |
| --- | --- |
| B37 | Palet pencarian mencakup halaman, analisis, alat, dan angka kunci |
| B38 | Sinonim energi: PLTS, surya, solar panel, fotovoltaik |
| B39 | Jawaban langsung untuk pertanyaan angka di palet |
| B40 | Riwayat pencarian di perangkat, bisa dihapus |
| B41 | Saran saat hasil kosong dan pencatatan kebutuhan data |
| B42 | Lompat cepat dengan papan ketik |

### B4 Integrasi antardata (12)
| ID | Fitur |
| --- | --- |
| B43 | Analisis provinsi tertanam di profil provinsi |
| B44 | Analisis pengembang tertanam di profil organisasi |
| B45 | Proyek serupa menurut teknologi, ukuran, dan wilayah |
| B46 | Gardu, risiko, kawasan industri, dan potensi di profil proyek |
| B47 | Garis waktu gabungan per entitas: berita, regulasi, tahap |
| B48 | Pembanding dua sampai empat proyek |
| B49 | Pembanding dua sampai empat organisasi |
| B50 | Semua halaman yang memakai sebuah kumpulan data |
| B51 | Perubahan antarpotret data: baris baru, berubah, hilang |
| B52 | Riwayat angka kunci dan revisinya |
| B53 | Kalender rilis data resmi |
| B54 | Rapor kelengkapan per entitas dan ajakan melengkapi |

### B5 AI (10)
| ID | Fitur |
| --- | --- |
| B55 | Tanya tentang halaman ini, dengan konteks halaman |
| B56 | Alat data deterministik: angka dihitung kode, bukan model |
| B57 | Pertanyaan lanjutan yang ingat konteks |
| B58 | Rujukan yang bisa diklik di tiap jawaban |
| B59 | Penjelasan grafik dalam satu paragraf dari datanya |
| B60 | Ringkasan mingguan otomatis dari perubahan data |
| B61 | Penjaga suntikan perintah dan penyamaran data pribadi |
| B62 | Plafon dan catatan pemakaian AI |
| B63 | Uji ketepatan 100 lebih pertanyaan |
| B64 | Umpan balik jawaban sebagai bahan uji |

### B6 Bot WhatsApp (6)
| ID | Fitur |
| --- | --- |
| B65 | Tanya angka, proyek, dan regulasi lewat chat |
| B66 | Pertanyaan bebas diteruskan ke Tanya data |
| B67 | Ringkasan Senin pagi ke nomor yang berlangganan |
| B68 | Pengingat agenda dan tenggat |
| B69 | Hanya nomor terdaftar, dengan batas laju |
| B70 | Mode coba tanpa WhatsApp |

### B7 Keandalan dan pengelolaan (10)
| ID | Fitur |
| --- | --- |
| B71 | Pelapor galat peramban tanpa data pribadi |
| B72 | Pantauan kecepatan halaman nyata (LCP, INP, CLS) |
| B73 | Catatan jalannya tugas terjadwal |
| B74 | Papan kesehatan: data basi, galat, tugas gagal |
| B75 | Tren pemakaian di dasbor admin |
| B76 | Muat ulang otomatis saat berkas versi lama sudah tidak ada |
| B77 | Masuk dua langkah untuk admin |
| B78 | Langkah terbit ringkas dengan kamus per halaman |
| B79 | Halaman dibuka lebih dulu saat kursor mendekat |
| B80 | Gerbang keseragaman yang batasnya hanya turun |
