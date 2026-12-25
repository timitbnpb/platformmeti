# Arsip dokumen, berkas resmi, dan galeri acara

Permintaan pemilik 25 Des 2026: satu halaman berkas yang paling sering diminta (profil organisasi, SK, struktur, logo, templat) yang bisa dilihat semua; galeri foto per acara yang fotonya tinggal diunggah admin dan yang ganda ditandai; satu arsip dokumen internal berlabel acara, bidang, wilayah, tahun, dan tingkat akses.

## 1. Keputusan

| Kode | Keputusan |
| --- | --- |
| G-1 | Satu tabel arsip untuk semua berkas. "Berkas resmi" adalah dokumen arsip yang ditandai resmi dan punya versi berlaku; bukan tempat kedua. |
| G-2 | Tingkat akses: semua yang masuk, pengurus, admin, terbatas (akun yang disebut). Bawaan unggahan: admin. Server yang memutuskan, dan nama dokumen yang tidak boleh dilihat tidak pernah ikut dalam hasil cari atau hitungan. |
| G-3 | Versi baru menggantikan versi berlaku tanpa menghapus yang lama. Tautan tetap selalu membuka versi berlaku. SK hanya bisa ditandai resmi bila nomor dan tanggal tanda tangannya diisi. |
| G-4 | Halaman berkas resmi terbuka untuk semua akun: profil organisasi, SK, struktur, logo, templat, AD/ART. Struktur diambil dari data pengurus, templat surat dari modul persuratan, sehingga tidak ada salinan yang basi. Jenis yang belum ada berkasnya tertulis belum tersedia, dan orang bisa memintanya. |
| G-5 | Unggah banyak sekaligus. Berkas yang isinya sama persis dikenali dari sidik SHA-256 sebelum diunggah dan tidak disimpan dua kali. |
| G-6 | Foto yang mirip dikenali dari sidik gambar yang dihitung di peramban. Sistem hanya menandai dan mengelompokkan; admin yang memilih mana yang disimpan. |
| G-7 | Foto diperkecil dan data lokasinya dibuang sebelum disimpan. Foto baru tampil sesudah admin menandai izin tayang. Foto yang memuat anak, dokumen identitas, atau layar chat tidak ditayangkan. |
| G-8 | Pemuatan banyak berkas memakai daftar label: admin memilih folder dan berkas daftar label, sistem mencocokkan lewat sidik berkas, lalu admin memeriksa sebelum menyimpan. Berkas yang ditandai "jangan dimuat" dilewati beserta alasannya. |
| G-9 | KTP, NPWP, paspor, rekening, dan mutasi bank tidak masuk arsip. |
| G-10 | Kotak aman (butir 95) menerima berkas identitas yang memang diperlukan, misalnya untuk rekening wilayah. Isinya disandikan AES-GCM sebelum masuk R2, paling besar 5 MB, paling banyak 10 berkas aktif per akun, dan terhapus sendiri sesudah 7, 30, atau 90 hari pilihan pemilik berkas, atau saat akunnya dinonaktifkan. Pemilik membuka dan menghapus berkasnya sendiri. Admin dan super hanya bisa membuka dengan masuk dua langkah aktif dan alasan tertulis; pemilik melihat siapa yang membuka, kapan, dan alasannya. Catatan akses tidak bisa diubah. `migrations/0089_kotak_aman.sql`, `src/kotak_aman.js`. |

## 2. Data

`migrations/0091_arsip.sql`: `arsip(id, judul, jenis, ringkas, tanggal, tahun, acara, unit, kode_prov, akses, resmi, kode_resmi, nomor, ditandatangani, sumber, muatan_id, status aktif|ditarik)`, `arsip_versi(id, arsip_id, versi, kunci R2, nama, tipe, ukuran, sha256, berlaku, catatan)`, `arsip_akses(arsip_id, akun_id)`, `arsip_minta(id, jenis, akun_id, pesan, status)`, `galeri_album(id, judul, acara, unit, kode_prov, tanggal, status)`, `galeri_foto(id, album_id, kunci, kunci_kecil, sha256 UNIQUE, sidik_gambar, lebar, tinggi, keterangan, kredit, izin belum|tayang|ditolak, izin_catatan, kembar_dari, urutan)`.

## 3. Layar

- `/berkas`: berkas resmi untuk semua akun. `/arsip`: cari, saring acara, bidang, wilayah, tahun, jenis, akses; pratinjau PDF dan gambar.
- `/galeri`: ditambah album per acara. Tab admin Arsip dan Galeri: seret banyak berkas, daftar ganda dan mirip, label massal, izin tayang massal.

Berkas layar: `public/berkas.html` dan `berkas.js`, `public/arsip.html` dan `arsip.js`, `public/galeri_album.js` (tab Album di `/galeri`), `public/admin_arsip.js` (tab admin Arsip: Dokumen, Unggah, Permintaan), `public/admin_galeri_album.js` (tab admin Album galeri), `public/arsip_umum.js`, `public/arsip.css`. Sidik SHA-256 dan olah foto (perkecil ke 2048 dan 480 piksel, sandi ulang JPEG tanpa metadata, sidik gambar 64 bit) dihitung di Worker peramban, `public/inti/sidik.js`. Pratinjau dibuka di tab baru karena CSP situs tidak mengizinkan bingkai dari asal sendiri. Daftar label adalah berkas JSON berisi `[{sha256, judul, jenis, ..., muat?, alasan?}]`; berkas bernama `daftar-label.json` di dalam folder dibaca otomatis.

## 4. Tahap 6 (butir 86 dan 98)

- Nama hampir sama ditandai oleh `public/inti/arsip_pilah.js` (`kunciMirip`): `POST /api/admin/arsip/cocok` mengisi `mirip` dan `mirip_unggahan`; `GET /api/admin/arsip/mirip` memberi kelompok dokumen tersimpan. Hanya tanda, tidak ada yang dihapus otomatis.
- Impor zip obrolan dibongkar di peramban (`bacaZip`); `pilahBerkas` menahan teks obrolan, kontak, identitas, rekening, dan jenis yang tidak diterima. Server hanya menerima nama dan sidik berkas yang lolos, lalu berkasnya. Isi obrolan tidak pernah dikirim.
