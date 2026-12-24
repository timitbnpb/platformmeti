# Media: tulisan tentang EBT

Permintaan pemilik 25 Des 2026: halaman berisi tulisan seperti blog, siapa pun bisa mengirim tulisan tentang EBT, dan tampilannya seperti media (Kompas, Jakarta Post). Dokumen ini kontrak untuk pembangun; gaya bahasa mengikuti `GAYA-TULIS.md`.

## Halaman

| Rute | Isi |
| --- | --- |
| `/media` | Halaman depan: satu tulisan utama, deretan terbaru, lalu kelompok per rubrik; saring rubrik, teknologi, provinsi, penulis; paginasi bernomor |
| `/media/<slug>` | Baca tulisan: judul, ringkasan, penulis dan lembaganya, tanggal terbit dan tanggal ubah, waktu baca, gambar utama berkredit, isi, grafik dari data situs, daftar sumber, catatan koreksi, tulisan terkait, tombol salin dan bagikan |
| `/media/tulis` | Editor pengirim: simpan draf, pratinjau, kirim ke redaksi, status dan catatan redaksi |
| `/otorisasi` tab Redaksi | Antrean, bandingkan versi, minta perbaikan, terbitkan, tolak, tarik |

Rubrik: kabar, analisis, opini, penjelasan, cerita lapangan, wawancara. Opini selalu berlabel "Pendapat penulis, bukan sikap METI".

## Aturan isi

1. Penulis memakai nama asli dari profil dan mengisi pernyataan kepentingan (mis. bekerja di pengembang proyek yang ditulis). Pernyataan tampil di bawah tulisan.
2. Rubrik kabar, analisis, dan penjelasan wajib punya sedikitnya satu sumber bertautan. Opini boleh tanpa sumber, kecuali memuat angka.
3. Gambar wajib berkredit dan pernyataan hak pakai.
4. Tulisan yang dibantu AI wajib menyebutkannya. Editor memperlihatkan temuan `periksa_tulisan` sebagai saran, tidak memblokir kiriman orang.
5. Kesalahan fakta diperbaiki dengan catatan koreksi bertanggal yang ikut tampil. Isi tulisan terbit tidak diganti diam-diam.
6. Tulisan awal buatan redaksi memakai nama "Redaksi METI" dan terbit hanya setelah disetujui orang, sama seperti tulisan lain.

## Data

Migrasi baru `0076_media.sql`, idempoten, tanpa ALTER. Dijalankan pemilik di produksi.

- `tulisan`: `id`, `slug` unik, `judul` (10 sampai 140), `ringkasan` (40 sampai 300), `rubrik`, `isi` (JSON blok, maks 60 KB), `topik`, `prov`, `kepentingan`, `bantuan_ai` (0/1), `status`, `versi`, `revisi` (naik tiap simpan isi; PATCH wajib membawa revisi yang dibaca, basi = 409), `oleh`, `penyunting`, `terbit_pada`, `dibuat`, `diubah`.
- `tulisan_versi`: isi beku tiap kali dikirim atau diterbitkan; hanya bisa ditambah.
- `tulisan_sumber`: judul, penerbit, url `https`, tanggal.
- `tulisan_catatan`: catatan redaksi dan koreksi; hanya bisa ditambah.

Blok isi: `paragraf`, `subjudul`, `kutipan`, `daftar`, `gambar`, `grafik` (kode grafik dari daftar putih situs, bukan kode bebas). Tautan hanya `https` atau jalur internal. Tidak ada HTML dari pengirim di mana pun; semua dirender lewat `esc()`.

## Alur status

`draf` ke `dikirim` ke `terbit`, dengan cabang `perbaikan` (kembali ke penulis) dan `ditolak`; `terbit` bisa menjadi `ditarik`. Trigger menegakkan: hanya transisi itu yang sah, penerbit bukan penulis dan bukan penyunting isi, tolak dan perbaikan dan tarik wajib beralasan, isi yang `dikirim` atau `terbit` beku.

## Hak

| Tindakan | tamu bertier akun, anggota | wilayah | kurator | admin | pengurus, super |
| --- | --- | --- | --- | --- | --- |
| tulis, ubah draf sendiri, kirim | ya | ya | ya | ya | ya |
| baca kiriman orang lain | tidak | tidak | ya | ya | ya |
| minta perbaikan, sunting | tidak | tidak | ya | ya | ya |
| terbitkan, tolak, tarik | tidak | tidak | ya | tidak | ya |

Tidak seorang pun menerbitkan tulisannya sendiri. Akses D1 hanya lewat `src/hak/tulisan.js`. Batas laju: 5 kiriman menunggu per akun, 20 simpan draf per 10 menit. Semua perubahan status masuk `jejak`.

## Uji wajib

Integrasi D1 lokal, bukan mock: tiap transisi salah ditolak trigger, penulis tidak bisa menerbitkan miliknya, isi beku tidak bisa diubah, orang lain tidak bisa membaca draf, blok tak dikenal dan tautan `javascript:` ditolak, dua permintaan terbit serentak hanya satu yang berhasil.

## Tahap

1. Tabel, hak, rute, uji.
2. Halaman depan, baca, editor, tab Redaksi.
3. Tulisan awal sebagai draf redaksi: satu tulisan arah energi Indonesia, satu per energi (surya, bayu, hidro, panas bumi, bioenergi, energi laut), satu tentang lanskap ASEAN.

## Akses

Diputuskan pemilik 25 Des 2026: media tetap wajib login, sesuai D19, tanpa pengecualian rute. Siapa pun bisa membaca dan menulis lewat akun gratis bertier `tamu` (D22). Tombol bagikan menyalin tautan; penerima yang belum masuk diarahkan ke `/masuk` lalu kembali ke tulisan itu.
