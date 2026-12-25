# KEPUTUSAN: uang proyek (Modul B)

Pemilik, 25 Des 2026: "Uang dulu. Modul B didahulukan: biaya per MW, harga listrik, kelayakan, dan pendana".

| Kode | Keputusan |
| --- | --- |
| UP-1 | Tidak ada halaman atau menu baru. Semua masuk ke `/investasi`, profil proyek, dan `/lelang` yang sudah ada. |
| UP-2 | Satu berkas bukti, `public/data/uang_proyek.json`, dibangun skrip dari data yang ada. Layar tidak menghitung ulang. |
| UP-3 | Biaya per MW hanya dihitung bila investasi dan kapasitas memakai lingkup yang sama (unit yang sama, sama-sama MW listrik). Selain itu tampil "tidak bisa dibandingkan" beserta alasannya. |
| UP-4 | Nilai tengah tampil bila ada paling sedikit 5 proyek. Di bawah itu hanya titik per proyek. |
| UP-5 | Rupiah diubah ke dolar dengan kurs rata-rata tahun sumbernya, bukan kurs hari ini. Tahun tidak diketahui: tidak ikut nilai tengah. |
| UP-6 | Harga dari sumber lama tetap tampil dengan tahun dan tanda "harga awal", dan tidak dicampur dengan harga kontrak terbaru. |
| UP-7 | Hasil kelayakan tetap berlabel hipotesis, bukan saran investasi. |
| UP-8 | Lelang dan tender dipegang sesi lain; modul ini hanya membaca datanya. |

## Menunggu pemilik

1. Harga jual listrik per proyek terlihat oleh semua akun masuk, atau pengurus saja? Bawaan: semua akun masuk, karena sumbernya terbuka.
2. Bolehkah anggota mengirim biaya proyeknya tanpa nama, untuk memperkuat nilai tengah? Bawaan: belum dibuka.
