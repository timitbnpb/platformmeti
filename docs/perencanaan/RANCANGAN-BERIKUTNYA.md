# Rancangan berikutnya

Disusun 25 Desember 2026 di atas main `5c23a7c4`. Status: urutan disetujui pemilik, belum dieksekusi. Aturan `KEPUTUSAN-METI.md` tetap menang.

Prinsip: isi baru masuk ke halaman yang sudah ada. Halaman baru hanya bila pertanyaannya belum punya rumah. Tiap angka bersumber dan bertanggal; hasil hitungan berlabel EST.

## Gelombang 1: aman dan ringan (dikerjakan dulu)

| No | Pekerjaan | Rancangan | Selesai bila |
| --- | --- | --- | --- |
| 1 | Cadangan harian basis data (skrip selesai 25 Desember 2026, tinggal dinyalakan pemilik) | `cadangan-d1.yml` mengekspor per tabel biasa, melewati tabel pencarian FTS5 dan tabel bayangannya. Indeks pencarian dibangun ulang saat pemulihan. | Satu cadangan dipulihkan ke basis data uji dan jumlah baris tiap tabel sama. Sesudah itu pemilik menyalakan `CADANGAN_AKTIF`. |
| 2 | `/direktori` lebih ringan | Modul tab yang tidak terbuka dimuat saat tabnya dibuka. | Data riset selesai 25 Desember 2026: 1,54 menjadi 1,09 MB. Sisa: dari 100 menjadi paling banyak 90 permintaan. |
| 3 | `/risiko` lebih ringan | Ringkasan dimuat dulu, rincian per provinsi saat dipilih. | Tabel selesai 25 Desember 2026: 1,10 menjadi 0,83 MB (angka lama 2,6 MB sudah usang). Sisanya peta (sekitar 400 KB), dimuat saat didekati. |
| 4 | Satukan grafik dan peta serupa | Daftar grafik yang menjawab pertanyaan sama, pilih satu, sisanya menaut. | Tiap pertanyaan punya satu grafik utama. |
| 5 | Pemantau luar | Layanan luar memeriksa `/api/status` tiap 5 menit dan memberi tahu pengurus. | Pemberitahuan uji sampai. |

## Gelombang 2: isi yang menjawab keputusan

### 6. Neraca energi: potensi, terpasang, kekurangan
- Rumah: `/potensi`, tab Neraca.
- Status: sudah dibuat sesi Grauda Eagle (853e642e), menunggu digabung ke main. Tidak dibuat ulang.
- Pertanyaan: berapa yang ada, berapa yang sudah dipakai, apa yang kurang, dan daerah mana didahulukan?
- Isi per provinsi dan energi: potensi MW, terpasang MW, target RUPTL, selisih, perkiraan investasi, perkiraan tenaga kerja, jumlah pembangkit.
- Gambar: batang potensi lawan terpasang, dan peta selisih. Klik provinsi membuka daftar proyeknya.
- Prioritas: skor dari selisih, biaya, kesiapan jaringan, dan akses listrik; bobot bisa digeser pengguna.

### 7. Energi terbarukan untuk pusat data
- Rumah: `/industri`, bagian Pusat data; denah 3D pusat data sudah ada.
- Isi: kebutuhan daya per ukuran, pilihan pasokan (beli dari PLN, panel atap, PLTS dengan baterai, sertifikat hijau), biaya per kWh, dan lokasi yang cocok.
- Alat: masukkan MW dan target persen hijau, keluar kebutuhan PLTS, baterai, lahan, biaya, dan emisi.

### 8. Kesediaan membayar listrik per kWh
- Rumah: `/kebutuhan`.
- Isi: tarif sekarang, biaya pasok, dan hasil survei kesediaan membayar per kelompok (rumah tangga, usaha kecil, industri, desa tanpa listrik).
- Gambar: rentang per kelompok dibanding biaya tiap energi. Kelompok tanpa survei Indonesia ditulis kosong.

### 9. Pasar dan pajak karbon, hulu ke hilir
- Rumah: `/karbon`.
- Isi: alur dari hitung emisi, verifikasi, registri, bursa, sampai pembeli; siapa mengerjakan apa; harga dan volume bursa; tarif pajak; perbandingan negara.
- Alat: masukkan emisi dan batasnya, keluar biaya pajak dibanding biaya membeli kredit.

### 10. Kajian reaktor mikro
- Rumah: `/nuklir`.
- Isi: jenis dan ukuran, tahap kematangan, perizinan BAPETEN, bahan bakar dan limbah, biaya dibanding diesel di pulau, daftar syarat sebelum layak dipertimbangkan.
- Nada: tidak memihak; yang belum terbukti ditulis belum terbukti.

## Gelombang 3: panduan proyek ujung ke ujung

Sedang dikerjakan sesi Grauda Eagle di `/panduan-proyek`. Rancangan ini hanya memastikan isinya lengkap; tidak dibuat dua kali.

| No | Bagian | Isi |
| --- | --- | --- |
| 11 | Cara membuat per energi | Tahap dari survei sampai operasi: lama, biaya, keluaran, dan izin tiap tahap. |
| 12 | FEPCOM | Pembiayaan, rekayasa, pengadaan, konstruksi, operasi, dan perawatan: siapa mengerjakan, siapa menanggung risiko, contoh perusahaan Indonesia. |
| 13 | Konsorsium dengan perusahaan asing | Bentuk kerja sama, porsi saham, alih teknologi, TKDN, penyelesaian sengketa; contoh PSEL. |
| 14 | Glosarium proyek | Istilah teknis, keuangan, dan hukum yang muncul sebagai penjelasan di teks. |
| 15 | Penghubung | Tiap tahap menaut ke izin, alat hitung, Berkas Proyek, model 3D, dan direktori pelaku. |

## Gelombang 4: dari informasi menjadi alat

| No | Alat | Rancangan |
| --- | --- | --- |
| 16 | Berkas proyek sendiri | Pengguna memilih energi, lokasi, dan ukuran; platform mengisi 11 bagian Berkas Proyek, lalu diunduh PDF dan Excel. |
| 17 | Banding lokasi | Dua sampai empat kabupaten berdampingan: sumber daya, jaringan, lahan, risiko, dan biaya. |
| 18 | Cari mitra | Dari kebutuhan proyek ke pemasok, pendana, dan pakar yang cocok beserta alasannya. |
| 19 | Pantau perubahan | Pengguna mengikuti topik dan menerima ringkasan saat aturan, tarif, atau proyek berubah. |
| 20 | Nama komponen di denah 3D | Saat denah diurai, nama komponen muncul, bukan hanya nama mesinnya. |

## Urutan dan ketergantungan

1. Nomor 1 lebih dulu dari semuanya: tanpa cadangan yang terbukti bisa dipulihkan, tidak ada perubahan basis data baru.
2. Nomor 2 dan 3 sebelum menambah isi ke kedua halaman itu.
3. Nomor 6 menjadi sumber angka untuk 7, 16, dan 17.
4. Nomor 11 sampai 15 menunggu hasil sesi Grauda Eagle, lalu 16 dibangun di atasnya.
5. Nomor 18 dan 19 menyentuh akun dan data anggota: periksa hak akses dan privasi dulu.

## Aturan pengerjaan

- Satu gelombang satu push; paling banyak satu sesi memegang satu berkas.
- Tiap nomor membawa uji, sumber, tiga bahasa, dan pemeriksaan di lebar 375 dan 1440.
- Tiap laporan memuat angka waktu muat sebelum dan sesudah.

## Yang perlu diputuskan pemilik

1. Diputuskan 25 Desember 2026: urutan disetujui pemilik. Mulai dari cadangan harian (nomor 1), lalu Neraca energi (nomor 6).
2. Nomor 16 terbuka untuk semua anggota atau hanya tier tertentu: usulan semua anggota.
3. Nomor 5 memakai layanan luar yang mana, karena perlu akun pemilik.
