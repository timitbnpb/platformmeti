# Klasifikasi informasi: siapa boleh melihat apa

Permintaan pemilik 24 Des 2026: "mulai kategorikan apa informasi yang bisa diliat secara publik apa yang bis secara internal". Sumber tunggalnya `public/inti/lapis.js`; tampilannya di `/admin?tab=lapis`; `tests/lapis.test.mjs` membandingkannya dengan gerbang server.

## Lapis

| Lapis | Siapa |
| --- | --- |
| Publik | Bisa dibuka tanpa akun |
| Akun terdaftar | Siapa pun yang sudah masuk |
| Anggota METI | Pemegang KTA yang masih berlaku |
| Pengelola | Staf, METI Wilayah, atau pemilik halaman |
| Admin | Hanya admin dan admin utama |

Dua sifat khusus untuk data: **Pemiliknya sendiri** (kotak masuk, kontak) dan **Rahasia untuk semua** (pilihan di pemungutan suara).

## Jenis data

| Data | Berlaku sekarang | Memuat data orang |
| --- | --- | --- |
| Angka agregat di beranda | Publik | Tidak |
| Profil organisasi METI | Publik | Tidak |
| Hasil pindai QR kartu anggota dan sertifikat | Publik | Tidak |
| Proyek dan pembangkit | Akun terdaftar | Tidak |
| Regulasi dan dokumen kebijakan | Akun terdaftar | Tidak |
| Harga, tarif, dan pasar | Akun terdaftar | Tidak |
| Berita dan siaran pers | Akun terdaftar | Tidak |
| Profil lembaga dan perusahaan | Akun terdaftar | Tidak |
| Nama, jabatan, dan afiliasi tokoh dari sumber publik | Akun terdaftar | Ya |
| Komentar dan diskusi | Akun terdaftar | Ya |
| Dokumen setoran yang disetujui untuk semua akun | Akun terdaftar | Tidak |
| Hasil pemungutan suara | Akun terdaftar | Tidak |
| Direktori anggota yang bersedia tampil | Anggota METI | Ya |
| Materi dan rekaman acara khusus anggota | Anggota METI | Tidak |
| Dokumen setoran khusus METI | Pengelola | Tidak |
| Naskah dan pernyataan sebelum disahkan | Pengelola | Tidak |
| Data kerja METI Wilayah | Pengelola | Tidak |
| Berkas pendaftaran anggota | Admin | Ya |
| Iuran dan bukti bayar | Admin | Ya |
| Buku kas | Admin | Tidak |
| Jejak perubahan | Admin | Ya |
| Trafik situs | Admin | Tidak |
| Isi kotak masuk | Pemiliknya sendiri | Ya |
| Surel dan nomor telepon | Pemiliknya sendiri | Ya |
| Pilihan tiap pemilih | Rahasia untuk semua | Ya |

## Usulan dibuka untuk umum

Belum dibuka. Keputusan D19 (seluruh situs wajib masuk) dan E-02 (ringkasan publik hanya angka agregat) tetap berlaku sampai pemilik memutuskan per halaman.

| Halaman | Alamat |
| --- | --- |
| Apa yang baru | `/baru` |
| Regulasi | `/regulasi` |
| Target dan realisasi | `/target` |
| Pusat data pasar | `/pasar` |
| Metode | `/metode` |
| Jawaban per kebutuhan | `/kebutuhan` |
| Panduan | `/panduan` |
| Sejarah | `/sejarah` |
| Siaran pers | `/siaran-pers` |
| Kalender acara | `/kalender` |
| Produk METI | `/produk-meti` |
| METI Wilayah | `/meti-wilayah` |

Alasannya sama untuk semua: isinya angka agregat, dokumen resmi, atau informasi organisasi, tanpa data orang.

## Halaman yang lebih sempit daripada akun terdaftar

| Halaman | Lapis |
| --- | --- |
| Direktori anggota | Anggota METI |
| Admin | Admin |
| Otorisasi | Pengelola |
| Portal pengurus | Pengelola |
| Kelola METI Wilayah | Pengelola |
| Kelola halaman | Pengelola |
