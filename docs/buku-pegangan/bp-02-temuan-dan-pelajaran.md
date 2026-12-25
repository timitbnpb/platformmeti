# BP-02 Temuan dan pelajaran

| Nomor | Level | Revisi | Berlaku | Pemilik berkas |
| --- | --- | --- | --- | --- |
| BP-02 | Rujukan | 01 | 25 Des 2026 | Pemegang teknis platform |

Buku ini mencatat kesalahan yang benar-benar terjadi di proyek METI: bug, data salah, kerja terulang, dan masalah rilis, beserta pencegah yang sekarang terpasang. Baca sebelum menyentuh area yang sama. Tiap baris bisa ditelusuri ke commit (`git show <hash>`) atau berkas. Baris baru ditambahkan di akhir kelompoknya dengan bukti yang sama; baris tidak dihapus, hanya statusnya diubah.

Arti status: **Tertutup** = diperbaiki dan dijaga uji atau gerbang. **Diperbaiki** = diperbaiki, belum ada gerbang khusus yang saya temukan. **Terbuka** = belum selesai.

## A. Rilis dan penerbitan

| No | Gejala | Akar masalah | Perbaikan | Pencegah sekarang | Status |
| --- | --- | --- | --- | --- | --- |
| 1 | Workers Builds menolak rilis, gerbang header merah | Baris CSP jadi 3.370 karakter dengan domain berbintang, di atas batas 2.000 karakter Cloudflare | CSP dipendekkan (86e7eb1d) | `tests/gerbang-headers.test.mjs` | Tertutup |
| 2 | `main` tertinggal dari GitHub, push ditolak | Kerja lokal panjang tanpa sering mengambil `origin/main` | Dua penggabungan besar (d5fa5275: 44 commit; 3e9df7df: tujuh commit E-35 sampai E-45) | `scripts/agents/dorong.sh` (belum di-commit saat revisi 01) | Terbuka |
| 3 | Isi yang sama dikerjakan di dua tempat lalu bertabrakan (media anggota, alat 3D, struktur situs) | Dua jalur kerja atas basis berbeda | Fitur dipindah ke struktur GitHub (60ba64af); keputusan E menang bila bertentangan (D26) | Aturan satu pemilik per berkas di `AGENTS.md` | Terbuka |
| 4 | Migrasi bentrok nomor saat digabung | Nomor 0057 dipakai dua cabang | Migrasi kelola akun menjadi 0075 (d5fa5275, 0908fba9) | `tests/migrasi-beku.test.mjs` menuntut awalan nomor unik | Tertutup |
| 5 | Perubahan skema bisa mengubah migrasi yang sudah jalan | Tidak ada pembekuan | Hash migrasi dibekukan (830a4dfc) | `tests/migrasi-beku.test.mjs`, `tests/migrasi-jalur-naik.test.mjs` | Tertutup |
| 6 | Uji merah karena daftar uji migrasi tertinggal dari migrasi baru | Jumlah migrasi ditulis tetap di uji | Uji disesuaikan (d6c6d7c0) | Jalur naik menerapkan semua migrasi satu per satu | Tertutup |
| 7 | Dua sesi menguji commit sama bersamaan, laptop macet (kejadian di Sistem Pabrik, pola diadopsi) | Tidak ada kunci uji | Kait `pre-push` mengunci satu uji per repo dan mengingat pohon yang sudah lolos | `.githooks/pre-push` (belum di-commit saat revisi 01) | Terbuka |
| 8 | Rahasia bisa ikut terdorong ke repo publik | Belum ada pemindaian sebelum push | Pemindai pola kunci dan `.dev.vars` | `.githooks/pindai-rahasia`, `tests/dorong.test.mjs` (belum di-commit) | Terbuka |
| 9 | Riwayat repo membawa berkas besar 29,6 MB, jalur lokal, dan surel penulis commit | Artefak ikut ter-commit sejak awal | `artefak/` dan `raw/` dilepas dari pelacakan (830a4dfc, 3cd93a99); ada `scripts/serah/paket.mjs` | `tests/serah-paket.test.mjs` | Terbuka untuk riwayat lama (`docs/serah-terima/AUDIT-SERAH-TERIMA.md`) |
| 10 | Pesan commit "gas" tidak bisa ditelusuri | Commit cepat tanpa alasan. Per 25 Des 2026 ada 80 commit bersubjek diawali `gas` (`git log --format=%s`) | Belum | Belum ada | Terbuka |

## B. Masuk, hak, dan keamanan

| No | Gejala | Akar masalah | Perbaikan | Pencegah sekarang | Status |
| --- | --- | --- | --- | --- | --- |
| 11 | Masuk dengan surel tak terdaftar membalas 500 | `hashPalsu` memakai 210.000 iterasi yang ditolak runtime produksi; lokal lolos | Lewat `hashSandi` yang turun ke 100.000 (0586a3d2) | Uji jalur masuk harus 401, bukan 500 (1e0d613d); `tests/sandi.test.mjs` | Tertutup |
| 12 | Tombol keluar gagal menghapus sesi di sebagian keadaan | Alur keluar bergantung pada respons sukses | Sesi selalu dibersihkan (f42896c7) | `tests/sesi.test.mjs` | Tertutup |
| 13 | Tombol Kembali menampilkan halaman privat dalam keadaan masuk yang basi | Peramban memakai cache riwayat | Keluar ke `/masuk` dengan riwayat diganti dan cek ulang (959a941b) | `tests/sesi.test.mjs` | Tertutup |
| 14 | Halaman akun tanpa menu saat `/api/saya` gagal | Kegagalan jaringan tidak ditangani | Tampilan cadangan (8c60ef50) | Belum ada uji khusus | Diperbaiki |
| 15 | Reset, ganti surel, atau nonaktif bisa kalah dari login yang sedang berjalan | Balapan antara tulis sesi dan perubahan akun | Perubahan akun menang (0908fba9) | `tests/akun-kelola.test.mjs` menyisipkan balapan | Tertutup |
| 16 | Empat bug: cron menghapus batas harian aktif, pembaca badan tanpa batas, orang menyetujui klaim sendiri, admin mencabut sesi super | Aturan ada di layar atau kepala, bukan di satu pintu server | Diperbaiki sekaligus (625c3f8a) | Sel matriks `sesi_admin`, `bacaBody` tunggal, uji D1 lokal | Tertutup |
| 17 | Tujuh temuan tinjauan: supresi statistik bisa dibongkar lewat total dan selisih, persetujuan ulang menghidupkan pemilik lama, opt-out perkenalan bisa ditebak, undangan tetap hidup sesudah pengundang dicabut | Tinjauan baru dilakukan sesudah fitur jadi | f5031322 | `tests/anon.test.mjs`, `tests/skema-0051.test.mjs` | Tertutup |
| 18 | Laju masuk per surel bisa ditembus permintaan paralel | Hitung dan tulis terpisah | Naik atomik sebelum PBKDF2, turun bila berhasil (f5031322) | `tests/sesi-laju-surel.test.mjs` | Tertutup |
| 19 | Admin baru bisa dibuat admin lain | Matriks belum membatasi peran sasaran | Hanya super (02a05f58, D26) | `tests/akun.test.mjs` | Tertutup |
| 20 | Modul D1 menumpuk di satu berkas sehingga hak sulit ditinjau | `src/hak.js` memuat semua | Dipecah jadi pintu plus modul (8d402ba9) | `tests/gerbang-d1.test.mjs` | Tertutup |
| 21 | Potret per peran bisa membocorkan lapis | Belum ada uji isi potret per peran | Uji ditambahkan (1ab854b8) | `tests/direktori.test.mjs` | Tertutup |
| 22 | Akun tidak bisa dihapus permanen | `ON DELETE SET NULL` bertabrakan dengan `CHECK` | Runbook: nonaktifkan, jangan hapus (01afb291) | `docs/perencanaan/OPERASIONAL.md` | Terbuka (perlu migrasi) |

## C. Halaman rusak dan antarmuka

| No | Gejala | Akar masalah | Perbaikan | Pencegah sekarang | Status |
| --- | --- | --- | --- | --- | --- |
| 23 | `/regulasi` kosong | Skip link memberi `<main>` id `isi` yang bentrok dengan `#isi` buatan skrip | Id dipisah (993a1983, faa39246) | Uji asap semua halaman (993a1983) | Tertutup |
| 24 | `/proyek` mati karena `estPil` tidak diimpor; tab Daerah di `/target` juga | Pindah fungsi antar modul tanpa memperbarui impor, `node --check` tidak menangkap | a0c74f4d, 6bbad79c | `tests/gerbang-sintaks-js.test.mjs` | Tertutup |
| 25 | Halaman mati padahal sintaks sah | Pernyataan `import` tersisip di dalam komentar blok | Diperbaiki (c92323f2) | `tests/import-dalam-komentar.test.mjs` | Tertutup |
| 26 | Gambar rusak tetap tampil | `onerror` inline diblokir CSP sehingga tidak pernah jalan | Penangan dipindah ke modul (238425a7) | `tests/gerbang-tanpa-onerror.test.mjs` | Tertutup |
| 27 | Profil yang tidak ada menampilkan halaman kosong, bukan 404 | Rute dinamis tidak memeriksa keberadaan | 404 situs (87b79f64) | `tests/halaman-404.test.mjs` | Tertutup |
| 28 | Peta, batang, dan garis data tidak terlihat di tema gelap | `--brand` gelap hampir sama dengan warna kartu | Token `--isi-data` (33058062) | `tests/warna-isi-data.test.mjs` | Tertutup |
| 29 | Tabel ponsel selebar 1.100 px ke luar layar | Tabel tanpa bentuk ponsel | db006366, 38df3b6b | Uji layar di `tests/e2e-browser/` | Diperbaiki |
| 30 | Cetak A4 bertumpuk; isi unduhan berbeda dari layar | Ekspor memakai jalur data sendiri | Unduhan sama dengan layar (4071c5ef) | `tests/tabel_data.test.mjs` | Tertutup |
| 31 | Teks layar menampilkan nama berkas seperti `proyek.json` | Label teknis bocor ke antarmuka | Memakai nama data (54d8b5f4) | `tests/tanpa-nama-berkas.test.mjs`, `tests/gerbang-teks-internal.test.mjs` | Tertutup |
| 32 | Halaman macet saat data gagal dimuat | Kerangka hantu tanpa jalur gagal | Pesan dan tombol coba lagi (59cd7c86) | Belum ada gerbang umum | Diperbaiki |
| 33 | Halaman melompat saat dimuat; halaman offline tidak pulih | Tata letak baru diketahui setelah data tiba | 00ee5927 | `tests/e2e-browser/pwa.spec.mjs` | Diperbaiki |
| 34 | Berkas hilang tersimpan setahun di cache; skrip per halaman terlalu besar | Cache aset tanpa membedakan 404 | c0249b8d | `tests/bangun.test.mjs`, batas ukuran hanya boleh turun | Tertutup |
| 35 | Halaman terus membengkak diam-diam | Tidak ada anggaran | Potongan data dan impor malas (f5031322, 5f51b7ab) | `tests/anggaran-kinerja.test.mjs`, `tests/e2e-browser/anggaran.spec.mjs`, E-44 | Tertutup |

## D. Isi dan mutu data

| No | Gejala | Akar masalah | Perbaikan | Pencegah sekarang | Status |
| --- | --- | --- | --- | --- | --- |
| 36 | Kolom kosong dihitung nol sehingga skor dan status menyesatkan | Data tidak ada disamakan dengan nilai nol | 3db8f897, d6b28e34 | `tests/alat.test.mjs`, `tests/basis_angka.test.mjs` | Tertutup |
| 37 | Angka berbasis berbeda dipakai seolah sama (kapasitas, bauran, horizon) | Tidak ada label basis, tahun, sumber; banyak sumber | 59cd7c86, 3db8f897; E-36 mengunci angka kapasitas | `tests/basis_angka.test.mjs`, `tests/gerbang-konsistensi-data.test.mjs` | Terbuka untuk butir ulasan yang belum dikerjakan |
| 38 | Kurs berbeda antarmodul | Angka kurs ditulis di banyak tempat | Satu sumber `public/data/pasar.json` | `tests/kurs-satu-sumber.test.mjs` | Tertutup |
| 39 | Daftar proyek berisi salah urai RUPTL dan proyek kembar | Panen gabungan tanpa dedup yang cukup | d43e92b6, E-37 satu daftar proyek | `tests/proyek-mutu.test.mjs`, `tests/proyek_terpadu.test.mjs`, `data/proyek_koreksi.json` | Tertutup |
| 40 | Titik proyek berada di luar provinsinya; risiko dihitung dari titik pusat provinsi | Koordinat tidak divalidasi | 12 titik ditarik, skor tak dihitung dari titik pusat (d43e92b6) | `tests/proyek_terpadu.test.mjs` | Tertutup |
| 41 | Orang dan nama proyek tercatat ganda | Alias tidak disatukan | d43e92b6 | `tests/orang-alias.test.mjs`, `tests/nama_proyek_ulang.test.mjs` | Tertutup |
| 42 | 243 butir PSN dan 69 barang TKDN bukan energi ikut tampil | Panen tidak menyaring sektor | 8e2c5e5f, 5cc365b7 | `tests/tkdn_katalog.test.mjs`, `tests/produk_global.test.mjs` | Tertutup |
| 43 | Regulasi non-energi membanjiri daftar | Cakupan tidak ditetapkan | 3abc3ff8, E-43 | `tests/regulasi_koreksi.test.mjs` | Tertutup |
| 44 | Status UU dan Perpres lama tertulis berlaku, UU 30/2007 tidak ada | Status panen tidak diperiksa ke naskah | Koreksi regulasi | `tests/regulasi_koreksi.test.mjs`; lihat `docs/perencanaan/ULASAN-ISI.md` butir 4 | Perlu dicek |
| 45 | Catatan perubahan data membandingkan dengan versi yang salah | Basis pembanding bukan versi terbit terakhir | 6e90b472 | `tests/b51-b53.test.mjs` | Tertutup |
| 46 | Sumber Antara tidak boleh dipakai tetapi masih muncul | Panen otomatis menarik ulang | e48fc63b, 830a4dfc | `tests/s-pipa-bersih.test.mjs` | Tertutup |
| 47 | Catatan kerja internal tampil ke pengguna | Teks pengembang ikut masuk data | E-38 | `tests/gerbang-teks-internal.test.mjs` | Tertutup |
| 48 | Data berhenti beberapa minggu sementara panel menulis "segar" | Umur dihitung dari tanggal bangun, bukan hari ini | Belum penuh; panen dijalankan lagi (d43e92b6) | Tab Kesegaran; ulasan 25 Des 2026 nomor 1 | Terbuka |
| 49 | Pernyataan "data belum ada" padahal datanya ada di repo (RUED, PJBL, REC, RE100) | Teks celah tidak ikut data | Sebagian | Belum ada gerbang | Terbuka (`ULASAN-ISI.md`) |
| 50 | Pertanyaan mengingkari dijawab terbalik pada Tanya data | Pencocokan kata tidak membaca negasi | d6b28e34 | `tests/alat.test.mjs` | Tertutup |

## E. Proses kerja

| No | Gejala | Akar masalah | Perbaikan | Pencegah sekarang | Status |
| --- | --- | --- | --- | --- | --- |
| 51 | Fitur yang sama muncul di banyak halaman (tujuh halaman tumpang tindih, dua halaman program) | Halaman ditambah tanpa mencari yang sudah ada | Digabung dengan alihan 301 (fdb650f8, 8e2c5e5f, e095af45) | `tests/rute-gabung.test.mjs`, E-41 maksimum enam tab | Tertutup |
| 52 | Utang CSS bertambah tiap halaman baru | Tidak ada batas | Utang dicatat dan hanya boleh turun | `tests/seragam.test.mjs` | Tertutup |
| 53 | Masukan template HTML tanpa escape menumpuk | Banyak berkas menyisipkan variabel mentah | Daftar sisa dibekukan dan menyusut | `tests/gerbang-innerhtml.test.mjs` | Tertutup untuk tambahan baru |
| 54 | Rute API baru tanpa uji hak | Cakupan tidak diwajibkan | Semua rute didaftarkan (e712880a, 23 ke 241 rute saat itu) | `tests/gerbang-cakupan-rute.test.mjs` | Tertutup |
| 55 | Dokumen keamanan dan buku lama berbeda dengan kode | Dokumen tidak diperbarui bersama kode | Disamakan sebagian (1ab854b8, cf1924b2) | Aturan: kode menang; buku ini diberi revisi | Terbuka |
| 56 | Uji yang membuat repo sementara menulis ke repo asli saat dijalankan dari kait | git mengekspor `GIT_DIR` ke kait | `unset GIT_DIR GIT_INDEX_FILE GIT_WORK_TREE GIT_PREFIX` sebelum menguji | `.githooks/pre-push` (belum di-commit) | Terbuka |
| 57 | Uji dorong membaca folder kerja berisi kerja setengah jadi sesi lain, dan salinan uji di Documents ikut diunggah iCloud sampai disk penuh (kejadian di Sistem Pabrik, pola diadopsi) | Uji jalan di folder kerja, bukan atas commit yang didorong | Uji atas salinan bersih commit di folder sementara | `.githooks/pre-push` (belum di-commit) | Terbuka |

## Pola yang berulang

1. **Lokal lolos, produksi gagal** (nomor 1 dan 11): batas platform tidak ada di uji lokal. Tambahkan uji atas batas itu begitu ditemukan.
2. **Pindah kode, impor atau id tertinggal** (nomor 23 sampai 25): gerbang statis lebih murah daripada uji layar.
3. **Kosong dianggap nol** (nomor 36, 49): tampilkan "belum ada data", jangan angka.
4. **Dua sumber untuk satu angka** (nomor 37, 38, 39): satu sumber, sisanya turunan.
5. **Server tidak mengunci aturan** (nomor 16, 17, 19): aturan hak selalu di `src/hak/**` dan diuji dengan peran salah.
6. **Kerja menumpuk sebelum disatukan** (nomor 2 sampai 4): ambil `origin/main` sering dan dorong kecil-kecil.

## Belum diputus

- Apakah pesan commit seperti "gas" dilarang oleh kait atau cukup aturan tulis.
- Apakah riwayat git lama dibersihkan sebelum serah terima penuh (`docs/serah-terima/AUDIT-SERAH-TERIMA.md`).
- Repo belum punya berkas `LICENSE`.

## Perlu dicek

- Baris 2, 7, 8, 56, 57 bergantung pada berkas `.githooks/` dan `scripts/agents/dorong.sh` yang belum di-commit saat revisi ini ditulis. Perbarui status sesudah di-commit.
- Baris 44 belum saya bandingkan ulang dengan berkas regulasi terbaru.
- Hash commit diambil dari `git log` cabang `buku-pegangan`; bila riwayat ditulis ulang, hash berubah.
