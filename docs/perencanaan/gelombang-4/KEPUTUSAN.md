# KEPUTUSAN: fitur gelombang 4 dan 5

Modul perencanaan `docs/perencanaan/gelombang-4/`, disusun 1 Des 2026 atas perintah pemilik: siapkan penuh sebelum satu baris kode, dan tulis pertanyaan yang belum dijawab, jangan dikarang. Dokumen ini kalah dari `KEPUTUSAN-METI.md` (rantai otoritas di `AGENTS.md` §1) dan menang atas sembilan dokumen lain di folder ini. Hanya dokumen: tidak ada kode, tidak ada commit.

Isi modul: KEPUTUSAN, PRD, ALUR, ALGORITMA, DESAIN-TEKNIS, KEAMANAN-PRIVASI, RENCANA-UJI, TIKET, GLOSARIUM.

## 0. Penomoran dan kode

- Nomor fitur (55 sampai 100) adalah nomor pada daftar pemilik 1 Des 2026. Nomor ini TIDAK sama dengan nomor di `docs/perencanaan/fitur-65/` (di sana 57 = ruang data uji tuntas, 65 = laporan warga, 68 = glosarium interaktif, 70 = buletin mingguan). Kedua daftar tidak diubah; rujukan silang memakai nama fitur, bukan nomor saja (Q-16).
- Kode tiket `G45-nnn`. Kode pertanyaan `Q-nn` (bagian D). Kode keputusan perancang `G-n`. Temuan kode `T-n`.
- Migrasi baru mulai `0045` (0043 terakhir yang jalan; 0044 dipakai gelombang 2 untuk kolom `akun.ics_versi`, pencabutan tautan kalender). Migrasi `0042_akun_tier.sql` yang dirancang di `penyempurnaan-nov/DESAIN-TEKNIS.md` tidak pernah ada; 0042 dipakai `0042_minat_fakta.sql` (lihat T-1).

## A. Diputus pemilik

| No | Keputusan | Sumber |
| --- | --- | --- |
| P-1 | Dua puluh satu fitur disiapkan penuh: 10 terencana (57, 68, 70, 71, 74, 80, 84, 85, 90, 91), 6 baru (65, 66, 81, 94, 96, 100), 5 tertahan (55, 60, 62, 78, 99; hanya pertanyaan dan bawaan aman). | Perintah pemilik 1 Des 2026 |
| P-2 | Fitur 71 (peringatan proyek macet) dikerjakan. Ini mencabut pengecualian K18 ("peringatan dini proyek macet" tidak dipilih sampai pemilik meminta); permintaan ini adalah permintaan itu. | Perintah pemilik 1 Des 2026; K18 |
| P-3 | Yang sudah diputus sebelumnya dan tetap berlaku untuk semua fitur di sini: D19 (seluruh situs di balik login), K15 (tanpa data dummy dan tanpa tombol isi data contoh), K17 (proyek sebagai entitas bersumber, semua data terhubung), K19 dan D20 (akun dan pendaftaran), K24 dan D22 (pembeda anggota), K25 (12 program; peluncuran yang mengikat organisasi menunggu Pengurus Harian), C-21 (tanpa surel otomatis di gelombang ini), C-23 (isi yang dikunci), C-26 (retensi), C-27 (QR verifikasi tanpa login belum dibuka). | `KEPUTUSAN-METI.md` |

## B. Diputus perancang (boleh dibatalkan pemilik)

| No | Keputusan | Alasan |
| --- | --- | --- |
| G-1 | Dua gelombang. **Gelombang 4** (data dan akses, urut): 65, 68, 70, 57, 71, 84, 85, 81. **Gelombang 5** (pengalaman dan paket): 74, 80, 90, 91, 94, 100, 96, 66. Fitur tertahan tidak punya tiket. | 65 dipakai 68, 74, 80, 91; 96 dipakai 66 dan 94. |
| G-2 | Tabel baru hanya bila tulisan manusia menuntutnya (DT §1 butir 2). Tanpa tabel: 57, 70, 71 (kecuali tinjauan), 74, 81, 84, 90, 91, 96. Tabel baru: 0045 (65), 0046 (68), 0047 (85), 0048 (80), 0049 (94, 100), 0050 (71 tinjauan), 0051 (66, bersyarat Q-05). | Kuota baca D1 5 juta per hari. |
| G-3 | Angka dan skor hasil hitung berlabel Hipotesis atau EST dengan "Cara menghitung" terbuka (D6, C-16). Bobot dan ambang di ALGORITMA ditulis sebagai konstanta tunggal yang bisa diganti pemilik. Tidak ada konstanta tanpa sumber (F4 `fitur-65`). | Aturan pemilik: angka harus bisa dicek. |
| G-4 | Tiap rute baru lewat `src/hak.js` dan terdaftar di `tests/e2e/cakupan.json`; tiap tabel baru punya uji D1 nyata (RENCANA-UJI §2). | RU §1, TEST.md pemilik. |
| G-5 | Surel keluar tidak ada di gelombang ini (C-21, Q-07). Pemberitahuan memakai lonceng (`ikuti`) dan tautan yang disalin manusia (pola D8). | Penyedia surel belum diputus. |
| G-6 | Bahasa: tiap kunci teks ada di `id.json` dan `en.json` bersamaan; teks Indonesia lewat skill `bahasa-indonesia-plain`; kode web klien dirujukkan ke `modern-web-guidance`. | Aturan pemilik global. |
| G-7 | Tiap tiket layar ditutup dengan tautan `http://localhost:<port>/<halaman>` dan tangkapan 1440 dan 375, terang dan gelap. | Aturan pemilik 11 Nov 2026. |
| G-8 | Perubahan yang menyentuh satu titik bersama dilakukan di titik itu, bukan di tiap pemanggil. Contoh: hak akses organisasi diubah di `hak.orgKlaimSetuju` (`src/hak.js`, dipakai `proyek_foto`, `proyek_dana`, `lencana`, `lowongan`), bukan di empat rute. | Akar masalah, bukan gejala. |
| G-9 | 81 dikerjakan sebagai peningkatan fitur yang sudah ada (T-2), bukan modul baru. | Kode sudah memuatnya sebagian. |

## C. Temuan kode yang mengubah rencana

| No | Temuan | Dampak |
| --- | --- | --- |
| T-1 | `akun_tier` (D22, K24) tidak ada di `migrations/`; grep `tier` di `src/` kosong. Tier hari ini hanya terlihat lewat `kta.jenis` (`0017_kta.sql:11`), `pendaftaran.jenis` dan `iuran_bayar` (`0043`). | 65, 70, 91 tidak boleh bergantung pada `akun_tier`; memakai `kta`. Pewarisan tier ke pengguna tambahan menunggu Q-01. |
| T-2 | Banding teks pasal sudah ada: `public/inti/beda_teks.js` (LCS, `pasangPasal:84`), `public/hukum_isi.js:195-225` (beda per pasal dua dokumen), uji `tests/beda_teks.test.mjs`. | 81 memperluas, tidak menulis ulang. |
| T-3 | Pencocokan organisasi ke organisasi sudah ada: `public/inti/cocok_rumus.js` (4 komponen sama bobot), `scripts/pipa/cocok_proyek.mjs`, `public/saya_cocok.js`. Kebutuhan dana proyek sudah ada: `proyek_dana` (`0039:71`). Normalisasi nama pendana: `public/rapor_nama.js:63 namaPendanaBaku`. | 74 menambah pasangan pendana-proyek dengan pola yang sama. |
| T-4 | Rekonsiliasi sebagian ada: `public/data/proyek_rekon.json`, `scripts/pipa/proyek_rekon.mjs`, `public/sy_proyek.js:43`, `public/data/konsistensi.json`, `tests/gerbang-konsistensi-data.test.mjs`. | 57 memperluas dari satu besaran (kapasitas terlacak) ke daftar besaran. |
| T-5 | Konsultasi sebagian ada: `kons_dokumen` dengan `tenggat` (`0024:6`), `src/konsultasi.js:29`, `public/data/konsultasi.json` (satu baris), `scripts/pipa/data_konsultasi.mjs`. Posisi METI ringkas sudah ada sebagai kolom `posisi_ringkas` pada data itu. | 84 dan 85 membangun di atasnya; 85 memakai Portal otorisasi (`naskah`, `0036:5`). |
| T-6 | PWA sebagian: `public/kta.webmanifest` (hanya ikon 192, tanpa service worker). KTA: `src/kta.js:15` token HMAC, `:140` verifikasi tanpa sesi (D24). | 96 dan 66 melanjutkan, bukan dari nol. Ikon 512 dan maskable tidak ada (Q-12). |
| T-7 | `src/surel_keluar.js:53 jalankanPengingat` hanya mengantrekan, tidak mengirim ("TIDAK mengirim apa pun"); tabel `surel_antre` ada (`0041`). | 62 tertahan karena kirim, bukan antrean. |
| T-8 | `src/lalin.js` adalah lalu lintas situs (bot, mesin cari, halaman), bukan keanggotaan. Dipakai ulang hanya untuk `jamWIB` dan `tglWIB` (`:100-101`) dan pola tab statistik di `public/admin_statistik.js`. | 70 menulis fungsi agregat keanggotaan sendiri. |
| T-9 | `public/inti/cari_global.js` membaca `cari_indeks.js:7 JENIS`. | Jenis baru (sikap, konsultasi, lembar fakta) cukup satu entri di sana. |
| T-11 | Kategori keanggotaan (`keanggotaan.json`: pelajar, individu, ngo, usaha_kecil, usaha_besar, utama) tidak sama dengan `kta.jenis` (`individu, utama, biasa, luar biasa, kehormatan`), jadi kursi organisasi tidak bisa diturunkan dari KTA. | Admin mengisi `org_atur.kategori` saat menyetujui klaim (0045). |
| T-10 | `GET /kalender.ics` dilayani Worker dengan token per akun (`src/worker.js:193 icsSah`, `:49` tautan). | Tenggat konsultasi masuk ke sumber ics yang sama (84). |

## D. Pertanyaan terbuka

Tiap pertanyaan punya bawaan; kerja jalan memakai bawaan sampai pemilik menjawab. Lima pertama paling menentukan.

| Kode | Pertanyaan | Bawaan aman | Menahan | Dampak bila berubah |
| --- | --- | --- | --- | --- |
| Q-01 | Pengguna tambahan pada akun perusahaan (65): mewarisi tier perusahaan (akses data pasar rinci menurut C-23) atau tidak? Jumlah kursi mengikuti kapasitas perwakilan di `keanggotaan.json` (pelajar 1, individu 1, ngo 2, usaha kecil 5, usaha besar 5, utama 20)? | Tidak mewarisi tier. Kursi dibatasi sebesar kapasitas perwakilan kategori KTA organisasi; tanpa KTA aktif, batas 1 (pemilik). Hak yang didapat hanya hak organisasi (ajuan, foto, dana, lencana, klub). | 65 tiket pewarisan | Fungsi tier di `hak.js` dan potret per lapis; pendapatan iuran. |
| Q-02 | Peringatan proyek macet (71) menyebut proyek dan pengembang bernama. Siapa boleh melihat: semua yang login, atau pengurus dan kurator saja? Boleh tampil di profil pengembang? | Semua yang login melihat; kata "diduga", label Hipotesis, tanggal data, tombol hak jawab (ajuan status proyek, `org_ajuan`), kurator dapat menyembunyikan lewat tinjauan. Tidak tampil di profil organisasi, hanya di profil proyek dan daftar peringatan. | 71 layar profil organisasi | Risiko pencemaran nama; ambang dan bobot di ALGORITMA §2. |
| Q-03 | Pencocok pendana dan proyek (74): METI menjadi perantara dan itu berpotensi konflik kepentingan (FITUR-200 §6, H01). Boleh menampilkan nama pendana tertentu sebagai "cocok" dan mengantarkan perkenalan lewat 68? | Boleh hanya untuk pendana dari sumber publik (`pendanaan.json`), berlabel "kecocokan data, bukan rekomendasi atau jaminan pendanaan"; perkenalan lewat 68 tanpa imbalan; METI tidak menilai kelayakan proyek. | 74 | Teks label, kebijakan keterlibatan, pelacakan perkenalan. |
| Q-04 | Klub Pembeli Hijau (80) adalah program 12 K25 dan mengikat organisasi (syarat, kode etik). Menunggu Pengurus Harian (C-01). Apa syaratnya dan siapa yang menyetujui? | Klub dibuka sebagai papan minat berkelompok: anggota klub memberi izin nama tampil; tanpa janji beli bersama, tanpa uang lewat platform (sama dengan C-02 `fitur-65`). Teks syarat versi 0 berstatus "draf, menunggu Pengurus Harian" dan tampil begitu. Persetujuan masuk klub oleh admin. | 80 tiket peluncuran | Teks syarat, tabel `klub_anggota` kolom `syarat_versi`. |
| Q-05 | KTA di dompet ponsel (66): Apple Wallet memerlukan keanggotaan Apple Developer (berbayar) dan sertifikat penandatangan; Google Wallet memerlukan akun penerbit dan kunci layanan. Siapa pemegang akun, mau salah satu atau keduanya, siapa menanggung biaya? | Tidak dibangun. Yang jalan: PWA (96), kartu tersimpan offline di perangkat atas persetujuan pengguna, simpan sebagai gambar. Tabel `dompet_pass` (0051) tidak dibuat. | 66 tahap B | Rahasia baru di Cloudflare, rute `/api/kta/dompet/*`. |
| Q-06 | Perkenalan (68): target harus setuju sebelum kontaknya atau kontak pemohon dibagikan? Siapa "sekretariat" yang memutus: pengurus, admin, atau keduanya? | Target setuju lebih dulu (dua arah). Sekretariat tidak pernah membagikan kontak lewat platform; platform hanya mencatat status. Yang memutus: pengurus dan admin (sel matriks `T`). | 68 | Alur ALUR §2, KPV §3. |
| Q-07 | Penyedia surel (C-08, C-21): dibutuhkan untuk undangan 65, perkenalan 68, tenggat 84, pengingat iuran 62. | Tanpa surel keluar. Tautan undangan disalin pemilik organisasi; kabar lewat lonceng. | 65, 68, 84, 62 | Tiket seri surel baru. |
| Q-08 | Masa simpan data baru: perkenalan, undangan, tinjauan macet. | Perkenalan 12 bulan sesudah selesai, undangan 7 hari, tinjauan macet selama proyek aktif, catatan jejak 12 bulan (C-26). | 65, 68, 71 | Pembersih cron `0 18 * * *`. |
| Q-09 | Lembar fakta media (90): boleh diakses akun `tamu` (wartawan) dan boleh dicetak atau disalin? Unduhan berkas? | Semua yang login boleh melihat, menyalin teks kutipan, dan mencetak; tanpa unduhan berkas (F03/F10 batal 7 Nov). Isi hanya angka yang sudah ada di potret. | 90 | Gerbang tier C-23. |
| Q-10 | Sikap resmi (85): siapa berwenang mengesahkan dan mencabut sikap, dan isu apa saja yang tercakup? | Dua kunci naskah: admin memasukkan, pengurus mengesahkan dan mencabut, pengesah bukan pembuat (trigger `0036`). Isu mengikuti `public/data/isu.json` (91 butir) ditambah satu isu "lainnya". | 85 | Trigger baru bila berubah. |
| Q-11 | Sumber panen konsultasi publik (84): kementerian atau lembaga mana yang dipantau dan apakah robots mengizinkan? | Input manual kurator lewat `/admin` (tab Konsultasi) dan `scripts/pipa/data_konsultasi.mjs` yang ada. Panen baru hanya setelah daftar sumber disetujui; aturan panen K21 berlaku. | 84 tiket panen | Bot panen mingguan. |
| Q-12 | Aplikasi terpasang (96): nama pendek, ikon 512 dan maskable, warna tema, dan notifikasi dorong. | Nama "Jaringan METI", ikon dibuat dari logo yang ada di `public/img/` (bila ukuran 512 tidak ada, tiket ikon berhenti dan bertanya), tema `#0A5C47` seperti manifest KTA. Tanpa notifikasi dorong. | 96 ikon | Berkas gambar baru. |
| Q-13 | Statistik keanggotaan (70): METI Wilayah melihat angka provinsinya? Ambang sel kecil? | Pengurus, admin, super melihat semua; wilayah hanya agregat provinsinya; sel di bawah 5 tampil "<5". | 70 | Klausa `prov` dan fungsi supresi. |
| Q-14 | Papan "apa yang baru" (100): siapa menulis catatan rilis dan perlu dua kunci? | Admin menulis dan langsung terbit; bukan naskah resmi METI. | 100 | Tabel `rilis_catatan`. |
| Q-15 | Tur pertama masuk (94): wajib atau boleh dilewati? | Boleh dilewati kapan saja, tampil sekali per akun per versi tur, bisa dibuka lagi dari menu akun. | 94 | Tabel `tur_selesai`. |
| Q-16 | Nomor fitur: daftar 1 Des 2026 berbeda dari `fitur-65`. Benar bahwa keduanya dua daftar terpisah? | Ya, terpisah (bagian 0). | semua | Rujukan silang. |
| Q-17 | Banding peraturan (81): boleh membandingkan draf RUU dari berkas konsultasi (`kons_dokumen.berkas_kunci`) dengan versi berlaku, atau hanya teks di `hukum/` (K22)? | Hanya teks di `hukum/` yang sudah ada di katalog. | 81 tiket draf | Pembaca PDF/DOCX di Worker. |
| Q-18 | Beranda untuk akun `tamu` (91): menampilkan ajakan menjadi anggota? | Satu kartu tenang "Cara menjadi anggota" tanpa hitung mundur atau tekanan; data dasar tetap tampil. | 91 | Teks dan tautan `/daftar`. |
| Q-19 | Ambang anonimitas agregat klub (80) dan statistik (70). | Klub: sel (provinsi, tahun mulai) tampil bila minimal 3 pembeli; statistik: minimal 5. Total nasional selalu tampil. | 80, 70 | Konstanta tunggal `K_ANON_*`. |

### Tertahan putusan pemilik (tanpa tiket)

| Kode | Fitur | Pertanyaan | Bawaan aman |
| --- | --- | --- | --- |
| Q-20 | 55 unduh CSV | Untuk tier mana (C-23), data apa, berapa baris per hari, bagaimana atribusi, dan sumber berlisensi bersyarat (GEM, IRENA ODbL, data nonkomersial C-24) mana yang dikecualikan? K04/F10 dibatalkan 7 Nov: dicabut? | Tidak ada unduhan baru. Yang sudah ada tidak berubah (CSV pembanding `/banding`, CSV KTA di admin). Tidak ada tombol di layar. |
| Q-21 | 60 API mitra bertoken | Siapa mitra, token per organisasi atau per orang, kuota, lisensi data, ketentuan layanan, biaya? | Tidak dibangun (JM-G03 tetap backlog). Bila kelak dibuka, identitas token mengikuti akun perusahaan 65 dan setiap panggilan tercatat. |
| Q-22 | 62 pengingat iuran otomatis | Penyedia surel (Q-07), jadwal (misalnya H-30, H-7, H+7), batas kirim, teks, persetujuan penerima menurut UU PDP? | Tidak ada kiriman otomatis. Admin melihat daftar "jatuh tempo 30 hari" di statistik 70 dan mengirim sendiri. Anggota melihat masa berlaku di `/kta` dan beranda (91). |
| Q-23 | 78 registri pemasang terpercaya | Kriteria, kode etik, asesor, cara mencabut, tanggung jawab hukum, bukti dua kunci (C-28), dan verifikasi QR tanpa login (C-27)? Mengikat organisasi, jadi menunggu Pengurus Harian (K25 program 3). | Tidak dibangun. Klaim dan lencana verifikasi organisasi yang ada (`lencana`, `0041`) tidak diubah dan tidak disebut "terpercaya". |
| Q-24 | 99 bahasa Mandarin | Penerjemah dan peninjau penutur, cakupan (antarmuka saja atau data), font CJK dan ukurannya, siapa audiensnya, dan gerbang `i18n-guard` tiga bahasa? | Disembunyikan: hanya Indonesia dan Inggris (K8). Tidak ada kunci `zh.json`, tidak ada tombol. |

## E. Perubahan yang diminta ke dokumen induk (pemilik menyetujui dulu)

Tidak ada berkas induk yang diubah oleh modul ini. Bila pemilik menyetujui, tiket G45-901 sampai G45-904 (TIKET §Z) menambahkan: baris C-30 sampai C-33 di `KEPUTUSAN-METI.md` (hasil Q-01, Q-02, Q-03, Q-04), baris matriks baru di `KEAMANAN-PRIVASI.md` §1, bagian rute di `DESAIN-TEKNIS.md` §4.3, dan pencabutan K18 butir "peringatan dini proyek macet" (P-2).
