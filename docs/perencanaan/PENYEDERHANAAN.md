# Penyederhanaan sistem

Permintaan pemilik 30 Des 2026: "Sempurnakan sistem. Review semuanya alur, bisnis proses, UI UX, alur informasi. Kalau penyampaian informasi atau struktur yang lebih baik bisa digabung, ditambah, atau dikurangi, silakan", ditambah "metode input yang lebih gampang", "bot scraping data", dan "pastikan data selalu diupdate".

## 1. Fakta yang jadi dasar

Hitungan agregat produksi, 30 Des 2026:

- Satu akun (super). 253 dari 286 tabel kosong: belum ada anggota, pendaftar, tagihan, KTA, acara, surat, atau usulan.
- 611 tampilan halaman dalam 60 hari. Terbanyak: `/masuk` 149, `/` 116, `/tentang` 39, `/direktori` 21.
- 99 butir menu dan 62 tab admin. Sekitar separuh halaman tidak pernah dibuka.

Artinya fitur sudah cukup. Yang kurang: jalan masuk yang jelas, hari pertama yang dituntun, dan pilihan yang lebih sedikit.

## 2. Keputusan

| Kode | Keputusan | Selesai bila |
| --- | --- | --- |
| S-1 | Menu menampilkan satu pintu per keluarga halaman. Saudaranya menjadi tab di atas halaman (subnav), paling banyak enam, kecuali daftar jenis energi. Semua alamat lama tetap hidup. | Butir menu paling banyak 50; tiap halaman lama tetap punya satu rumah di `public/inti/peta_situs.js` |
| S-2 | Tamu hanya melihat menu yang benar-benar bisa ia buka, ditambah Masuk dan Daftar. `/masuk?ke=` menjelaskan halaman apa yang diminta dan cara mendaftar. | Tidak ada tautan di beranda tamu yang mendarat di `/masuk` tanpa penjelasan |
| S-3 | `/daftar` dua langkah dengan kepala, kaki, dan kontak. Hal yang sama tidak ditanya dua kali. Tautan lacak bisa disalin, dikirim ke WhatsApp sendiri, dan diterbitkan ulang oleh admin. Bukti transfer tidak pernah dibuang diam-diam. | Individu: paling banyak lima medan wajib di satu layar |
| S-4 | Tab "Hari ini" memuat kartu Persiapan: tujuh langkah hari pertama, tiap langkah tautan, hilang sesudah semuanya beres. Antrean kerja ikut di tab ini; `?tab=kotak` dialihkan. | Admin baru tahu langkah berikutnya tanpa membaca panduan |
| S-5 | Menu admin membuka kelompok yang sedang dipakai saja. Tab yang belum pernah dipakai masuk lipatan "Lainnya", dan naik sendiri bila ada antrean. | Paling banyak 20 butir terlihat saat pertama dibuka |
| S-6 | Data banyak dimasukkan dengan menempel dari Excel atau Google Sheets: anggota, akun pengurus, jabatan, dan isian data. KTA bisa diterbitkan banyak sekaligus. Tautan aktivasi dikirim sebagai antrean satu per satu dengan penanda terkirim. | 50 anggota selesai dalam satu duduk |
| S-7 | `/saya` satu-satunya beranda pribadi: blok "Yang menunggu Anda" di puncak, tiga tab (Untuk saya, Diikuti, Peluang). `/diikuti` dialihkan ke `/saya#diikuti`, `/pokja` ke `/ruang-kerja#pokja`. | Pekerjaan yang menunggu terlihat tanpa menggulir |
| S-8 | Menu akun paling banyak tujuh butir. Pengaturan sekali pakai pindah ke `/profil-saya`. | Hitungan butir di `public/inti/akun_menu.js` |
| S-9 | "Tambah dari pesan": tempel satu pesan WhatsApp, jenisnya dikenali, formulirnya terisi, pengguna memeriksa lalu menyimpan. Teks mentah tidak dikirim ke server. | Jalan dari tab Hari ini |
| S-10 | Isian yang belum terkirim tersimpan sebagai draf di peramban dan dipulihkan saat formulir dibuka lagi. Sandi, berkas, dan centang persetujuan tidak ikut disimpan. | Menekan Esc tidak menghilangkan isian |
| S-11 | Kolom yang bisa diketahui sistem diisi sistem: tahun iuran sampai tahun depan, tanggal hari ini, nama lembaga dan provinsi dari daftar, judul dan tahun dokumen dari berkasnya. | Tidak ada daftar tahun yang ditulis tangan |
| S-12 | Rekening dan tarif iuran berada di tab Iuran. Satu kartu iuran bagi anggota: bila ada tagihan terbuka, hanya tagihan itu yang bisa dibayar. | Anggota tidak melihat dua jalur bayar sekaligus |
| S-13 | Bot data membangun ulang semua turunan pada tiap putaran memakai daftar yang sama dengan `npm run turunan`. | `tests/segar-turunan.test.mjs` hijau pada PR bot |

Isi yang sudah ada tidak dibuang. Yang berkurang adalah pintu dan pengulangan.

## 3. Menu baru

| Kelompok | Pintu | Tab di dalamnya |
| --- | --- | --- |
| Teknologi | Ringkasan teknologi | `/teknologi`, `/penerapan` |
| | Tujuh energi terbarukan, lima energi baru dan transisi | masing-masing halaman sendiri |
| | Model 3D | `/alat-3d`, `/jenis-pembangkit` |
| Wilayah | Peta | `/peta` |
| | Provinsi dan kabupaten | `/wilayah`, `/atlas`, `/radar`, `/pemda`, `/potensi` |
| | Cek lokasi | `/cek-lokasi` |
| | Sistem listrik | `/sistem`, `/jaringan`, `/keandalan`, `/kinerja` |
| | Akses energi dan air | `/akses-energi`, `/desa-energi`, `/air-energi` |
| Proyek | Proyek | `/proyek`, `/risiko`, `/berkas-proyek` |
| | Lelang | `/lelang` |
| | Investasi | `/investasi`, `/transaksi`, `/pasar` |
| | Karbon dan listrik hijau | `/karbon`, `/pasar-listrik-hijau` |
| | Industri dan rantai pasok | `/industri`, `/kawasan`, `/rantai-global` |
| Kebijakan | Regulasi | `/regulasi`, `/kebijakan` |
| | Izin dan sertifikasi | `/perizinan`, `/sertifikasi` |
| | Target dan program | `/target`, `/program`, `/kajian-program`, `/jalan-uruguay` |
| | Isu dan sikap | `/isu`, `/dpr-energi`, `/sikap` |
| Pelaku | Direktori | `/direktori`, `/jejaring` |
| | Sektor dan inovasi | `/sektor`, `/korporat`, `/inovasi` |
| | Lowongan hijau | `/kerja` |
| Data | Analisis | `/ruang-analisis`, `/insight`, `/analisis-lima`, `/cerita` |
| | Hitung | `/alat`, `/hitung`, `/kalkulator-dampak` |
| | Peringkat dan banding | `/indeks`, `/banding` |
| | Data terbuka | `/data`, `/dokumen-data`, `/metode` |
| | Pustaka | `/pustaka`, `/topik`, `/pengetahuan`, `/sejarah`, `/setor-dokumen` |
| | Panduan | `/panduan`, `/panduan-proyek`, `/kebutuhan`, `/kenapa` |
| Kabar | Berita | `/berita`, `/siaran-pers`, `/media`, `/diskusi` |
| | Kalender dan acara | `/kalender`, `/acara` |
| | Galeri | `/galeri` |
| METI | Tentang METI | `/tentang`, `/roadmap`, `/produk-meti` |
| | Program dan wilayah | `/program-kerja`, `/meti-wilayah` |
| | Dokumen METI | `/berkas`, `/arsip`, `/ad-art` |
| | Mitra dan sponsor | `/mitra`, `/sponsor` |

`/isi-data` turun dari menu ini dan tetap ada di menu akun. Kelompok akun mendapat subnav "Ruang saya": `/saya`, `/kta`, `/ruang-kerja`, `/pemungutan-suara`, `/direktori-anggota`, `/saran`.

## 4. Kontrak antarmodul

- `public/inti/beranda_peran.js`: `pasangBerandaPeran(wadah, saya)` menggambar blok penuh (dipakai `/saya`). `ringkasMenunggu(saya)` mengembalikan `{ jumlah }`; beranda hanya menulis satu baris "N hal menunggu Anda" ke `/saya`.
- `public/admin_impor_chat.js`: `bukaTempelPesan()` membuka dialog S-9. Tombolnya dipasang di `public/admin_hariini.js`.
- `public/admin_daftar.js`: `pengaturanIuran(wadah)` menggambar kartu rekening dan tarif; dipakai tab Iuran.
- `public/inti/tempel_tabel.js`: `uraiTempelan(teks)` mengubah tempelan Excel atau Sheets menjadi `[[sel, ...], ...]` (tab, titik koma, atau koma; kutip ganda dihormati). Satu pengurai untuk anggota, akun, jabatan, dan isian.
- Teks baru hanya lewat berkas tambalan kamus tiga bahasa; kamus tidak disunting langsung oleh dua orang sekaligus.

## 5. Menunggu pemilik

- Membuka `/tentang` untuk tamu. Peta situs sudah menandainya publik, tetapi gerbang masih menolaknya.
- Nomor WhatsApp sekretariat untuk tombol "Hubungi admin" dan "Lupa sandi".
- Menyalakan bot data dan izin Actions membuat PR (`docs/perencanaan/PANEN-BERKALA.md`).
- Iuran tahunan yang bisa diubah dari layar dan masa tautan aktivasi 14 hari: butuh migrasi atau keputusan keamanan.
