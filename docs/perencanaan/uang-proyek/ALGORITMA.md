# ALGORITMA

## 1. Memilih nilai investasi

Urutan: dokumen resmi atau pendana, laporan perusahaan, berita. Pada tingkat yang sama, tanggal terbaru menang. Rencana dan nota kesepahaman tidak dipakai bila ada nilai kontrak atau realisasi.

## 2. Memilih kapasitas

1. `mw_lingkup`, yaitu kapasitas yang disebut sumber investasi itu sendiri.
2. Kapasitas proyek, hanya bila sumber menyebut nilai untuk seluruh proyek.
3. Selain itu kosong, alasan `lingkup-tidak-jelas`.

Ton per hari tidak pernah diubah ke MW. MWp dan MWac disimpan apa adanya dan tidak dicampur dalam satu nilai tengah.

## 3. Biaya per MW

`usd_per_mw = nilai_usd / mw`. Rupiah: `nilai_idr / kurs_rata2[tahun_sumber]`. Nilai yang aslinya dolar dipakai apa adanya, tanpa penyesuaian inflasi, dan tahunnya ditampilkan.

Nilai tengah dihitung terpisah untuk MWp dan MW.

Baris tanpa teknologi pembangkit (pinjaman kebijakan, jaringan, program) tidak masuk hitungan sama sekali.

Status tiap baris: `terhitung`, `lingkup-tidak-jelas`, `satuan-bukan-mw`, `tahun-tidak-jelas`, `termasuk-baterai`, atau `perlu-periksa`.

Pinjaman, program, dan sasaran donasi (`bukan-biaya` di `data/uang/lingkup.json`) bukan nilai investasi dan tidak ditampilkan sebagai itu.

`perlu-periksa` bila hasil kurang dari sepertiga atau lebih dari tiga kali titik tengah katalog `biaya_bangun.json`. Baris itu tampil dengan tanda dan tidak ikut nilai tengah sampai admin memeriksanya.

## 4. Ringkasan teknologi

Paling sedikit 5 baris `terhitung`: nilai tengah, kuartil bawah, kuartil atas, dan jumlah. Kurang dari 5: jumlah saja. Rata-rata tidak dipakai karena mudah tertarik angka ekstrem.

## 5. Tangga harga

Semua dalam sen USD per kWh. Anak tangga yang datanya kosong tetap terlihat dengan tulisan "belum ada data". Tiap anak tangga membawa tahun; beda lebih dari 3 tahun diberi peringatan.

## 6. Proyek serupa

Syarat: teknologi sama dan ukuran antara setengah sampai dua kali. Urutan: provinsi sama, pulau sama, lalu tahun terdekat. Maksimum 5.

## 7. Pendana yang cocok

Memakai `bobot_cocok` yang sudah ada di `investasi.json`. Tambahannya hanya bukti: daftar proyek yang pernah didanai dengan teknologi sama.
