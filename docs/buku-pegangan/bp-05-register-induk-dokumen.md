# BP-05 Register Induk Dokumen

| Nomor | Level | Revisi | Berlaku | Pemilik berkas |
| --- | --- | --- | --- | --- |
| BP-05 | L1 | 01 | 25 Des 2026 | Pengelola repo Platform METI |

Daftar semua dokumen di repo berikut nomor, guna, level, status, dan penggantinya. Dipakai sebelum membaca dokumen lama (cek dulu masih berlaku atau tidak), sebelum menulis dokumen baru (cek rumahnya sudah ada atau belum), dan saat merevisi. Bentuknya meniru register dokumen Sistem Pabrik butir BP-05.

## 1. Level, status, dan urutan menang

| Level | Arti |
| --- | --- |
| L0 | keputusan: pemilik atau modul; mengikat |
| L1 | standar: aturan yang harus dipenuhi pekerjaan apa pun |
| L2 | rancangan: apa yang dibangun dan bagaimana |
| L3 | kerja dan riwayat: tiket, catatan, riset, laporan, rencana gelombang, instruksi agent |

| Status | Arti |
| --- | --- |
| berlaku | boleh dipakai sebagai dasar |
| sebagian basi | dipakai untuk bagian yang belum berubah; periksa ke keputusan E dan kode |
| digantikan | jangan dipakai; baca penggantinya |
| arsip | catatan sejarah atau pekerjaan yang sudah selesai; tidak mengatur apa pun |

Bila bertentangan: kata pemilik terbaru, lalu `KEPUTUSAN-METI.md` (bagian E menang atas D dan K lama), lalu kode yang berjalan, lalu dokumen lain. Rantai di antara dokumen perencanaan paket awal tertulis di `AGENTS.md` dan `KEPUTUSAN-METI.md`: KEPUTUSAN, GRAND-DESIGN, riset, PRD, ALUR, ALGORITMA, DESIGN-SYSTEM, DESAIN-TEKNIS, KEAMANAN-PRIVASI, RENCANA-UJI, TIKET.

Singkatan di tabel: KM = `KEPUTUSAN-METI.md`.

## 2. Aturan nomor, revisi, dan pembaruan

**Nomor.** Buku Pegangan `BP-NN`. Dokumen lain memakai awalan menurut kelompok: `KP` keputusan, `PR` paket rancangan awal, `FT` kontrak fitur, `RC` rencana dan usul, `OP` operasi, `F65`, `G4`, `NOV` modul, `R` riset (nomor berkasnya), `AK` akar repo, `ST` serah terima, `AG` agent, `DT` catatan data. Nomor tidak dipakai ulang; dokumen baru mengambil nomor berikutnya di kelompoknya. Kode keputusan (K, D, E, C) dan kode tiket (`JM-`, `F65-`, `G45-`, `KJ-`) tetap seperti di sumbernya.

**Revisi.** Buku Pegangan memakai revisi dua angka di kepalanya; naik tiap isi berubah maknanya, tanggal berlaku ikut diganti, riwayatnya cukup dari git. Dokumen lain tidak bernomor revisi: perubahan dicatat oleh commit.

**Kapan diperbarui.**

| Kejadian | Yang diperbarui |
| --- | --- |
| Pemilik memutuskan sesuatu | KM (baris baru, sebut yang diubah), lalu BP-00 dan dokumen yang kalah diberi status di register ini |
| Halaman baru, digabung, atau dihapus | BP-03, `public/inti/peta_situs.js` |
| Token atau komponen berubah | BP-07 |
| Rute, migrasi, workflow, binding, skrip berubah | BP-10 |
| Jenis data atau hak berubah | `KEAMANAN-PRIVASI.md` bagian 1, `MATRIKS`, BP-09 |
| Sumber data baru | `docs/serah-terima/LISENSI-DATA.md`, BP-04, BP-06 |
| Dokumen dibuat, dipindah, atau tidak berlaku | register ini |
| Akhir kuartal | baca ulang status semua baris |

Dokumen baru hanya dibuat bila tidak ada rumah yang cocok. Semua dokumen: tanpa rahasia, `account_id`, atau data pribadi (repo publik), dan mengikuti `GAYA-TULIS.md`.

## 3. Buku Pegangan

Set `docs/buku-pegangan/`, revisi 01. Dijaga `tests/buku-pegangan.test.mjs`.

| Nomor | Judul dan berkas | Guna | Level | Status | Alasan | Pengganti |
| --- | --- | --- | --- | --- | --- | --- |
| BP-00 | BP-00 Buku Pegangan Platform METI (`docs/buku-pegangan/bp-00-buku-pegangan-meti.md`) | Buku Pegangan: induk keputusan, selera, standar | L0 | berlaku | revisi 01 | - |
| BP-01 | BP-01 Rujukan dari Buku Pegangan Lain (`docs/buku-pegangan/bp-01-rujukan-dari-buku-pegangan-lain.md`) | Yang diambil dan ditolak dari sumber lain | L0 | berlaku | revisi 01 | - |
| BP-02 | BP-02 Temuan dan pelajaran (`docs/buku-pegangan/bp-02-temuan-dan-pelajaran.md`) | Temuan dan pelajaran | L1 | berlaku | revisi 01 | - |
| BP-03 | BP-03 Katalog halaman (`docs/buku-pegangan/bp-03-katalog-halaman.md`) | Katalog halaman | L2 | berlaku | revisi 01 | - |
| BP-04 | BP-04 Register Regulasi, Standar, dan Lisensi Data (`docs/buku-pegangan/bp-04-register-regulasi-standar-lisensi.md`) | Register regulasi, standar, dan lisensi data | L0 | berlaku | revisi 01 | - |
| BP-05 | BP-05 Register Induk Dokumen (`docs/buku-pegangan/bp-05-register-induk-dokumen.md`) | Register induk dokumen | L1 | berlaku | revisi 01 | - |
| BP-06 | BP-06 Pedoman Data (`docs/buku-pegangan/bp-06-pedoman-data.md`) | Pedoman data | L0 | berlaku | revisi 01 | - |
| BP-07 | BP-07 Design System Platform Jaringan METI (`docs/buku-pegangan/bp-07-design-system.md`) | Design system | L1 | berlaku | revisi 01 | - |
| BP-08 | BP-08 Pedoman Mata Pemilik (`docs/buku-pegangan/bp-08-pedoman-mata-pemilik.md`) | Pedoman mata pemilik | L1 | berlaku | revisi 01 | - |
| BP-09 | BP-09 Peran, hak, privasi, dan kerja admin (`docs/buku-pegangan/bp-09-peran-hak-privasi-admin.md`) | Peran, hak, privasi, kerja admin | L1 | berlaku | revisi 01 | - |
| BP-10 | BP-10 Operasi dan Infrastruktur (`docs/buku-pegangan/bp-10-operasi-dan-infrastruktur.md`) | Operasi dan infrastruktur | L1 | berlaku | revisi 01 | - |
| BL-01 | Buku Pegangan METI (lama) (`docs/buku-pegangan/buku-pegangan-utama.html`) | Buku lama satu halaman, versi 11 Nov | L3 | digantikan | ditulis sebelum keputusan E dan sebagian besar kode | BP-00 |
| BL-02 | Sistem Desain METI (lama) (`docs/buku-pegangan/sistem-desain.html`) | Contoh visual sistem desain lama | L3 | digantikan | palet lama; E-08 memakai `tema.css` | BP-07 |
| BL-03 | Sistem Rencana METI (lama) (`docs/buku-pegangan/sistem-rencana.html`) | Gambaran rencana sistem lama | L3 | digantikan | rencana sebelum dibangun | BP-03, BP-10 |

## 4. Keputusan, standar, dan selera

| Nomor | Judul dan berkas | Guna | Level | Status | Alasan | Pengganti |
| --- | --- | --- | --- | --- | --- | --- |
| KP-01 | Keputusan pemilik: Platform Jaringan METI (7 Nov 2026) (`docs/perencanaan/KEPUTUSAN-METI.md`) | Keputusan pemilik K, D, C, E | L0 | berlaku | sumber tertinggi; bagian A sampai D sebagian diubah bagian E di berkas yang sama | - |
| KP-02 | Aturan dan selera pemilik (dihimpun untuk platformmeti) (`docs/ATURAN-PEMILIK.md`) | Aturan dan selera pemilik lintas proyek | L1 | berlaku | dihimpun 7 Nov; aturan warna dan domain yang sudah diubah kalah dari KM | BP-08 untuk ringkasannya |
| KP-03 | Gaya tulis situs (`docs/perencanaan/GAYA-TULIS.md`) | Gaya tulis teks layar | L1 | berlaku | dijaga `tests/gerbang-tulisan.test.mjs` | - |
| KP-04 | Klasifikasi informasi: siapa boleh melihat apa (`docs/perencanaan/KLASIFIKASI-INFORMASI.md`) | Siapa boleh melihat apa | L1 | berlaku | sumber `public/inti/lapis.js`, diuji `tests/lapis.test.mjs` | - |

## 5. Paket rancangan awal (7 Nov 2026)

Ditulis sebelum kode. Banyak rinciannya sudah berubah: tombol dummy dibatalkan (K15), `public/` kini dibangun ke `dist/` (E-21 mengubah D4), menu memakai taksonomi baru (E-05), dan beranda publik dibuka (E-02).

| Nomor | Judul dan berkas | Guna | Level | Status | Alasan | Pengganti |
| --- | --- | --- | --- | --- | --- | --- |
| PR-01 | Grand Design: Platform Jaringan METI (`docs/perencanaan/GRAND-DESIGN.md`) | Masalah, sasaran, pilar | L2 | sebagian basi | arah masih dipakai; situs ini kini menggantikan metiires.or.id (E-04) | KM bagian E |
| PR-02 | PRD: Platform Jaringan METI (/, /direktori, /admin) (`docs/perencanaan/PRD.md`) | Fitur dan kriteria terima | L2 | sebagian basi | masih menyebut tombol dummy; banyak halaman sesudahnya tidak ada di sini | BP-03 |
| PR-03 | ALUR: Platform Jaringan METI (`docs/perencanaan/ALUR.md`) | Alur pengguna langkah demi langkah | L2 | sebagian basi | alur akun dasar masih sama; alur dummy batal | BP-09 |
| PR-04 | ALGORITMA: Platform Jaringan METI (`docs/perencanaan/ALGORITMA.md`) | Rumus, bobot, ambang, enum | L2 | sebagian basi | rumus baru ada di `public/inti/*_rumus.js` | - |
| PR-05 | DESIGN-SYSTEM: Platform Jaringan METI (`docs/perencanaan/DESIGN-SYSTEM.md`) | Token dan komponen | L2 | sebagian basi | token dan komponen tertinggal dari kode; E-08 `tema.css` menang | BP-07 |
| PR-06 | DESAIN-TEKNIS: Platform Jaringan METI (`docs/perencanaan/DESAIN-TEKNIS.md`) | Arsitektur, skema, API, ADR | L2 | sebagian basi | kolom `dummy` dan `src/dummy.js` tidak pernah berlaku; tabel dan rute kini jauh lebih banyak | BP-10 |
| PR-07 | KEAMANAN-PRIVASI: Platform Jaringan METI (`docs/perencanaan/KEAMANAN-PRIVASI.md`) | Matriks hak, data pribadi, header, rahasia | L1 | berlaku | bagian 1 harus sama dengan `MATRIKS`, dijaga `tests/s-worker-matriks.test.mjs` | - |
| PR-08 | INFRASTRUKTUR: Platform Jaringan METI (`docs/perencanaan/INFRASTRUKTUR.md`) | Rencana infrastruktur, CI, operasi | L2 | sebagian basi | ditulis sebelum kode: menyebut `env.staging` (kode memakai `pratinjau`) dan tidak memakai Vectorize (kode memakai) | BP-10 |
| PR-09 | RENCANA-UJI: Platform Jaringan METI (`docs/perencanaan/RENCANA-UJI.md`) | Lapisan uji dan gerbang | L2 | sebagian basi | gerbang dummy batal; daftar gerbang nyata ada di `tests/` | BP-10 bagian 9 |
| PR-10 | TIKET: Platform Jaringan METI (`docs/perencanaan/TIKET.md`) | Tiket JM dan urutannya | L3 | arsip | catatan pelaksanaan; papan status bukan keadaan kini | - |
| PR-11 | GLOSARIUM: Platform Jaringan METI (`docs/perencanaan/GLOSARIUM.md`) | Istilah baku | L2 | sebagian basi | istilah fitur baru belum masuk; E-07 memakai energi terbarukan | - |
| PR-12 | ARSITEKTUR-INFORMASI: Platform Jaringan METI (`docs/perencanaan/ARSITEKTUR-INFORMASI.md`) | Peta MECE: satu benda satu rumah | L2 | sebagian basi | prinsip berlaku; daftar halaman dan menu diganti E-05 dan E-06 | BP-03, `public/inti/peta_situs.js` |
| PR-13 | SKEMA-POTRET: bentuk JSON yang dibaca layar (`docs/perencanaan/SKEMA-POTRET.md`) | Bentuk JSON potret per lapis | L2 | sebagian basi | potret masih dibuat `scripts/pipa/potret.mjs`; E-45 menambah jalur berkas terbitan | BP-06 |
| OP-01 | Runbook operasional (`docs/perencanaan/OPERASIONAL.md`) | Runbook pemilik: rilis, cadangan, rollback, migrasi, insiden | L1 | sebagian basi | bagian (b) menyebut cadangan harian belum dipasang, padahal workflow sudah terpicu harian | BP-10 |

## 6. Kontrak fitur

| Nomor | Judul dan berkas | Guna | Level | Status | Alasan | Pengganti |
| --- | --- | --- | --- | --- | --- | --- |
| FT-01 | ADAPTASI-GEF: fitur Garuda-Eagle Forum yang dibawa ke Platform METI (`docs/perencanaan/ADAPTASI-GEF.md`) | Fitur dari Garuda-Eagle Forum (K27) | L2 | arsip | perintah 24 Des sudah dibangun | - |
| FT-02 | Brief: Alat EBT dalam 3D (/alat-3d) (`docs/perencanaan/ALAT-3D.md`) | Model 3D alat energi terbarukan | L2 | berlaku | kontrak `/alat-3d` | - |
| FT-03 | Alat hitung EBT (/hitung) (`docs/perencanaan/ALAT-HITUNG.md`) | Dua puluh alat hitung | L2 | berlaku | kontrak `/hitung` | - |
| FT-04 | Lima analisis besar (E-19), halaman /analisis-lima (`docs/perencanaan/ANALISIS-LIMA.md`) | Lima analisis (E-19) | L2 | berlaku | diuji `tests/analisis-lima.test.mjs` | - |
| FT-05 | Bot WhatsApp METI (E-18) (`docs/perencanaan/BOT-WA.md`) | Bot WhatsApp (E-18) | L2 | berlaku | kode ada, belum dipasang | - |
| FT-06 | Kembaran Jaringan: kontrak fitur (`docs/perencanaan/KEMBARAN-JARINGAN.md`) | Kembaran jaringan listrik | L2 | berlaku | keputusan D-KJ dan D-KJ2 | - |
| FT-07 | Media: tulisan tentang EBT (`docs/perencanaan/MEDIA-TULISAN.md`) | Media tulisan dan redaksi | L2 | berlaku | migrasi 0076 sesuai kontrak | - |
| FT-08 | Langganan newsletter METI (`docs/perencanaan/NEWSLETTER.md`) | Langganan newsletter | L2 | berlaku | pengiriman surel tetap belum ada (K19) | - |
| FT-09 | Ruang analisis: cara menambah analisis (`docs/perencanaan/RUANG-ANALISIS.md`) | Cara menambah analisis | L1 | berlaku | pedoman `/ruang-analisis` | - |
| FT-10 | Tanya data: cara kerja (24 Des 2026) (`docs/perencanaan/TANYA-AI.md`) | Cara kerja Tanya data | L2 | berlaku | E-17 | - |
| FT-11 | Topik mendalam: kerangka A sampai Z (`docs/perencanaan/TOPIK-MENDALAM.md`) | Kerangka bab topik A sampai Z | L2 | sebagian basi | sebagian topik kini dialihkan ke modul energi (`src/alih_tek.js`, E-10) | BP-03 |
| FT-12 | Skema data topik mendalam (kontrak cetakan /topik) (`docs/perencanaan/TOPIK-SKEMA.md`) | Skema data cetakan `/topik` | L2 | sebagian basi | sama dengan FT-11 | - |
| FT-13 | Dataset baru (panen A, B, C, J, K, L), 8 Nov 2026 (`docs/perencanaan/DATA-BARU.md`) | Dataset panen A, B, C, J, K, L | L3 | sebagian basi | potret keadaan 8 Nov; dataset sesudahnya tidak tercatat | BP-06 |
| FT-15 | Peta 500 poin lanjutan ke halaman (`docs/perencanaan/PETA-500-POIN.md`) | Poin 51 sampai 150 ke `/pengetahuan` | L3 | berlaku | data `public/data/pengetahuan/*-lanjut.json`, diuji `tests/pengetahuan-lanjut.test.mjs` | - |
| FT-14 | Peta 300 poin ke halaman (`docs/perencanaan/PETA-300-POIN.md`) | Peta 300 poin ke halaman | L3 | berlaku | data `public/data/poin300.json`, diuji `tests/poin300.test.mjs` | - |

## 7. Rencana, usul, dan ulasan

Daftar usul bukan perintah bangun. Yang belum diputus pemilik tetap usul.

| Nomor | Judul dan berkas | Guna | Level | Status | Alasan | Pengganti |
| --- | --- | --- | --- | --- | --- | --- |
| RC-01 | Visi: Direktori METI sebagai pusat data EBT Indonesia (`docs/perencanaan/VISI-PUSAT-DATA.md`) | Visi pusat data | L2 | sebagian basi | arah berlaku; daftar yang sudah ada berhenti di 8 Nov | BP-00 |
| RC-02 | Fitur strategis Direktori METI (`docs/perencanaan/FITUR-STRATEGIS.md`) | Fitur strategis dan gelombang | L3 | sebagian basi | status per 7 Nov | FT dan BP-03 |
| RC-03 | FITUR-200: 200 fitur dan informasi strategis untuk Direktori METI (`docs/perencanaan/FITUR-200.md`) | 200 fitur usulan | L3 | sebagian basi | sebagian sudah dibangun tanpa tanda di berkas | - |
| RC-04 | 200 fitur baru (E-13, E-14) (`docs/perencanaan/FITUR-BARU-200.md`) | 120 analisis dan 80 fitur (E-13, E-14) | L3 | berlaku | status bagian A dihitung uji, bagian B dari kolom bukti | - |
| RC-05 | Brainstorm akhir per halaman (`docs/perencanaan/BRAINSTORM-AKHIR.md`) | Usul per halaman | L3 | digantikan | dirangkum ke plan utama | RC-07 |
| RC-06 | Rencana akhir Direktori METI (`docs/perencanaan/RENCANA-AKHIR.md`) | Rencana bergelombang 8 Nov | L3 | digantikan | RC-07 menyatakan menggantikannya | RC-07 |
| RC-07 | Plan utama 5 jam (8 Nov 2026 malam) (`docs/perencanaan/PLAN-UTAMA.md`) | Rencana satu sesi 8 Nov | L3 | arsip | sesi selesai | - |
| RC-08 | Yang ditiru dari 1001startup.id untuk Direktori METI (`docs/perencanaan/TIRU-1001STARTUP.md`) | Pola yang ditiru | L3 | arsip | analisis 8 Nov | BP-01 |
| RC-09 | Program 24 Des 2026: kontrak kerja bersama (`docs/perencanaan/PROGRAM-24-DES.md`) | Kontrak kerja sesi 24 Des | L3 | sebagian basi | sesi selesai; kontrak layar dan data masih dirujuk | BP-07, BP-06 |
| RC-10 | Rencana platform EBT serba ada (`docs/perencanaan/PLATFORM-LENGKAP.md`) | Daftar kerja 25 Des | L3 | berlaku | pekerjaan berjalan | - |
| RC-11 | Ulasan isi platform (25 Desember 2026) (`docs/perencanaan/ULASAN-ISI.md`) | Temuan ulasan isi 25 Des | L3 | berlaku | daftar temuan; periksa tiap butir ke kode sebelum mengerjakan | BP-02 |

## 8. Modul 65 fitur (`fitur-65/`, 15 Nov 2026)

Rute F65 ada di `src/`, migrasi 0038 sampai 0044.

| Nomor | Judul dan berkas | Guna | Level | Status | Alasan | Pengganti |
| --- | --- | --- | --- | --- | --- | --- |
| F65-01 | ALGORITMA: 65 fitur pilihan pemilik (`docs/perencanaan/fitur-65/ALGORITMA.md`) | Rumus modul | L2 | arsip | fitur sudah dibangun; baca untuk alasan, keadaan kini dari kode | - |
| F65-02 | ALUR: 65 fitur pilihan pemilik (`docs/perencanaan/fitur-65/ALUR.md`) | Alur modul | L2 | arsip | fitur sudah dibangun; baca untuk alasan, keadaan kini dari kode | - |
| F65-03 | CATATAN G2 AKHIR: delapan perbaikan tinjauan, F65-213 sampai F65-216 (`docs/perencanaan/fitur-65/CATATAN-G2-AKHIR.md`) | Catatan pelaksanaan | L3 | arsip | catatan pengerja | - |
| F65-04 | CATATAN G2 EVENT: F65-201 sampai F65-204 (`docs/perencanaan/fitur-65/CATATAN-G2-EVENT.md`) | Catatan pelaksanaan | L3 | arsip | catatan pengerja | - |
| F65-05 | CATATAN G2 JEJARING: F65-209 sampai F65-212 (`docs/perencanaan/fitur-65/CATATAN-G2-JEJARING.md`) | Catatan pelaksanaan | L3 | arsip | catatan pengerja | - |
| F65-06 | CATATAN G2 KIRIMAN: F65-205 sampai F65-208 (`docs/perencanaan/fitur-65/CATATAN-G2-KIRIMAN.md`) | Catatan pelaksanaan | L3 | arsip | catatan pengerja | - |
| F65-07 | CATATAN G3: ringkasan mesin per peraturan, rekap judul harian, perpanjangan iuran (`docs/perencanaan/fitur-65/CATATAN-G3-AI-IURAN.md`) | Catatan pelaksanaan | L3 | arsip | catatan pengerja | - |
| F65-08 | CATATAN G3: papan minat, minat stan, cek fakta, sertifikasi isian sendiri (`docs/perencanaan/fitur-65/CATATAN-G3-MINAT.md`) | Catatan pelaksanaan | L3 | arsip | catatan pengerja | - |
| F65-09 | DESAIN-TEKNIS: 65 fitur pilihan pemilik (`docs/perencanaan/fitur-65/DESAIN-TEKNIS.md`) | Skema dan rute modul | L2 | arsip | fitur sudah dibangun; baca untuk alasan, keadaan kini dari kode | - |
| F65-10 | DESIGN-SYSTEM: 65 fitur pilihan pemilik (`docs/perencanaan/fitur-65/DESIGN-SYSTEM.md`) | Komponen modul | L2 | arsip | fitur sudah dibangun; baca untuk alasan, keadaan kini dari kode | - |
| F65-11 | GLOSARIUM: 65 fitur pilihan pemilik (`docs/perencanaan/fitur-65/GLOSARIUM.md`) | Istilah modul | L2 | arsip | fitur sudah dibangun; baca untuk alasan, keadaan kini dari kode | - |
| F65-12 | KEAMANAN-PRIVASI: 65 fitur pilihan pemilik (`docs/perencanaan/fitur-65/KEAMANAN-PRIVASI.md`) | Hak dan data pribadi modul | L1 | berlaku | tambahan atas PR-07 | - |
| F65-13 | KEPUTUSAN: 65 fitur pilihan pemilik (`docs/perencanaan/fitur-65/KEPUTUSAN.md`) | Keputusan modul | L0 | berlaku | berlaku dalam modulnya, kalah dari KM | - |
| F65-14 | PRD: 65 fitur pilihan pemilik (`docs/perencanaan/fitur-65/PRD.md`) | Fitur dan kriteria terima modul | L2 | arsip | fitur sudah dibangun; baca untuk alasan, keadaan kini dari kode | - |
| F65-15 | RENCANA-UJI: 65 fitur pilihan pemilik (`docs/perencanaan/fitur-65/RENCANA-UJI.md`) | Uji modul | L2 | arsip | fitur sudah dibangun; baca untuk alasan, keadaan kini dari kode | - |
| F65-16 | RISET: 65 fitur pilihan pemilik (`docs/perencanaan/fitur-65/RISET.md`) | Riset modul | L2 | arsip | fitur sudah dibangun; baca untuk alasan, keadaan kini dari kode | - |
| F65-17 | TIKET: 65 fitur pilihan pemilik (`docs/perencanaan/fitur-65/TIKET.md`) | Tiket modul | L3 | arsip | pekerjaan selesai | - |

## 9. Modul gelombang 4 dan 5 (`gelombang-4/`, 1 Des 2026)

Migrasi 0045 sampai 0051 berasal dari modul ini.

| Nomor | Judul dan berkas | Guna | Level | Status | Alasan | Pengganti |
| --- | --- | --- | --- | --- | --- | --- |
| G4-01 | ALGORITMA: rumus gelombang 4 dan 5 (`docs/perencanaan/gelombang-4/ALGORITMA.md`) | Rumus modul | L2 | arsip | fitur sudah dibangun; baca untuk alasan, keadaan kini dari kode | - |
| G4-02 | ALUR: fitur gelombang 4 dan 5 (`docs/perencanaan/gelombang-4/ALUR.md`) | Alur modul | L2 | arsip | fitur sudah dibangun; baca untuk alasan, keadaan kini dari kode | - |
| G4-03 | DESAIN-TEKNIS: gelombang 4 dan 5 (`docs/perencanaan/gelombang-4/DESAIN-TEKNIS.md`) | Skema dan rute modul | L2 | arsip | fitur sudah dibangun; baca untuk alasan, keadaan kini dari kode | - |
| G4-04 | GLOSARIUM: gelombang 4 dan 5 (`docs/perencanaan/gelombang-4/GLOSARIUM.md`) | Istilah modul | L2 | arsip | fitur sudah dibangun; baca untuk alasan, keadaan kini dari kode | - |
| G4-05 | KEAMANAN-PRIVASI: gelombang 4 dan 5 (`docs/perencanaan/gelombang-4/KEAMANAN-PRIVASI.md`) | Hak dan data pribadi modul | L1 | berlaku | tambahan atas PR-07 | - |
| G4-06 | KEPUTUSAN: fitur gelombang 4 dan 5 (`docs/perencanaan/gelombang-4/KEPUTUSAN.md`) | Keputusan modul | L0 | berlaku | berlaku dalam modulnya, kalah dari KM; memuat pertanyaan terbuka | - |
| G4-07 | LAPORAN-BACKEND: gelombang 4 (seri worker) (`docs/perencanaan/gelombang-4/LAPORAN-BACKEND.md`) | Penilaian dampak PDP dan kontrak rute | L3 | berlaku | satu-satunya catatan penilaian dampak per seri | - |
| G4-08 | PRD: fitur gelombang 4 dan 5 (`docs/perencanaan/gelombang-4/PRD.md`) | Fitur dan kriteria terima modul | L2 | arsip | fitur sudah dibangun; baca untuk alasan, keadaan kini dari kode | - |
| G4-09 | RENCANA-UJI: gelombang 4 dan 5 (`docs/perencanaan/gelombang-4/RENCANA-UJI.md`) | Uji modul | L2 | arsip | fitur sudah dibangun; baca untuk alasan, keadaan kini dari kode | - |
| G4-10 | TIKET: gelombang 4 dan 5 (`docs/perencanaan/gelombang-4/TIKET.md`) | Tiket modul | L3 | arsip | catatan pelaksanaan | - |

## 10. Modul penyempurnaan November (`penyempurnaan-nov/`, 11 Nov 2026)

Kode `FN-` dan `JM-S/T/U/L/W/N/M`. Papan status di tiketnya tidak diperbarui: workflow panen, `hukum/`, dan portal wilayah sudah ada di repo.

| Nomor | Judul dan berkas | Guna | Level | Status | Alasan | Pengganti |
| --- | --- | --- | --- | --- | --- | --- |
| NOV-01 | ALGORITMA penyempurnaan November 2026 (`docs/perencanaan/penyempurnaan-nov/ALGORITMA.md`) | Rumus modul | L2 | sebagian basi | sebagian besar dibangun; E-02, E-05, dan E-08 mengubah sebagian | KM bagian E |
| NOV-02 | ALUR: penyempurnaan November 2026 (`docs/perencanaan/penyempurnaan-nov/ALUR.md`) | Alur modul | L2 | sebagian basi | sebagian besar dibangun; E-02, E-05, dan E-08 mengubah sebagian | KM bagian E |
| NOV-03 | DESAIN-TEKNIS penyempurnaan November 2026 (`docs/perencanaan/penyempurnaan-nov/DESAIN-TEKNIS.md`) | Skema dan rute modul | L2 | sebagian basi | sebagian besar dibangun; E-02, E-05, dan E-08 mengubah sebagian | KM bagian E |
| NOV-04 | DESIGN-SYSTEM penyempurnaan November 2026 (`docs/perencanaan/penyempurnaan-nov/DESIGN-SYSTEM.md`) | Komponen modul | L2 | sebagian basi | sebagian besar dibangun; E-02, E-05, dan E-08 mengubah sebagian | KM bagian E |
| NOV-05 | GLOSARIUM: penyempurnaan November 2026 (`docs/perencanaan/penyempurnaan-nov/GLOSARIUM.md`) | Istilah modul | L2 | sebagian basi | sebagian besar dibangun; E-02, E-05, dan E-08 mengubah sebagian | KM bagian E |
| NOV-06 | KEAMANAN-PRIVASI penyempurnaan November 2026 (`docs/perencanaan/penyempurnaan-nov/KEAMANAN-PRIVASI.md`) | Hak dan data pribadi modul | L1 | berlaku | tambahan atas PR-07 | - |
| NOV-07 | PRD: penyempurnaan November 2026 (`docs/perencanaan/penyempurnaan-nov/PRD.md`) | Fitur dan kriteria terima modul | L2 | sebagian basi | sebagian besar dibangun; E-02, E-05, dan E-08 mengubah sebagian | KM bagian E |
| NOV-08 | RENCANA-UJI penyempurnaan November 2026 (`docs/perencanaan/penyempurnaan-nov/RENCANA-UJI.md`) | Uji modul | L2 | sebagian basi | sebagian besar dibangun; E-02, E-05, dan E-08 mengubah sebagian | KM bagian E |
| NOV-09 | RISET: penyempurnaan November 2026 (`docs/perencanaan/penyempurnaan-nov/RISET.md`) | Riset modul | L3 | arsip | riset dasar modul | - |
| NOV-10 | TIKET penyempurnaan November 2026 (`docs/perencanaan/penyempurnaan-nov/TIKET.md`) | Tiket modul | L3 | arsip | papan status tidak diperbarui | - |

## 11. Riset (`riset/`)

Nomor yang kosong (R14, R16, R17, R22) tidak punya berkas.

| Nomor | Judul dan berkas | Guna | Level | Status | Alasan | Pengganti |
| --- | --- | --- | --- | --- | --- | --- |
| R1 | Riset: Direktori Jaringan Kebencanaan (repo poskokarhutla) untuk ditiru ke METI (`docs/perencanaan/riset/R1-DIREKTORI-ASAL.md`) | Direktori asal untuk diporting | L3 | arsip | riset dasar; angka dan kuota perlu diperiksa ulang | - |
| R2 | Pola paket dokumen perencanaan pemilik (diekstrak dari repo poskokarhutla) (`docs/perencanaan/riset/R2-POLA-DOKUMEN.md`) | Pola paket dokumen | L3 | arsip | riset dasar; angka dan kuota perlu diperiksa ulang | - |
| R3 | Riset METI untuk Direktori Jaringan Energi Terbarukan (`docs/perencanaan/riset/R3-ORGANISASI-METI.md`) | Organisasi METI | L3 | arsip | riset dasar; angka dan kuota perlu diperiksa ulang | - |
| R4 | Riset situs resmi METI (metiires.or.id) (`docs/perencanaan/riset/R4-SITUS-METI.md`) | Situs resmi METI | L3 | arsip | riset dasar; angka dan kuota perlu diperiksa ulang | - |
| R5 | Riset desain METI untuk platform web (direktori jaringan energi terbarukan) (`docs/perencanaan/riset/R5-DESAIN-METI.md`) | Desain METI | L3 | arsip | riset dasar; angka dan kuota perlu diperiksa ulang | - |
| R6 | Riset pembanding: Platform Jaringan METI (`docs/perencanaan/riset/R6-PEMBANDING.md`) | Pembanding dan kuota | L3 | arsip | riset dasar; angka dan kuota perlu diperiksa ulang | - |
| R7 | Riset repo neraca-papua sebagai rujukan Platform Jaringan METI (`docs/perencanaan/riset/R7-NERACA-PAPUA.md`) | Repo neraca-papua | L3 | arsip | riset dasar; angka dan kuota perlu diperiksa ulang | - |
| R8 | Riset sumber data publik: Direktori Jaringan Energi Terbarukan Indonesia (METI) (`docs/perencanaan/riset/R8-SUMBER-DATA.md`) | Sumber data publik | L3 | arsip | riset dasar; angka dan kuota perlu diperiksa ulang | - |
| R9 | Bedah 1001startup.id untuk pola "Platform Jaringan METI" (`docs/perencanaan/riset/R9-1001STARTUP.md`) | Bedah 1001startup.id | L3 | arsip | riset dasar; angka dan kuota perlu diperiksa ulang | - |
| R10 | R10. Praktik terbaik dari repo poskokarhutla untuk Jaringan METI (`docs/perencanaan/riset/R10-PRAKTIK-POSKOKARHUTLA.md`) | Praktik poskokarhutla | L3 | arsip | riset dasar; angka dan kuota perlu diperiksa ulang | - |
| R11 | R11. Praktik terbaik dari repo Pangantara untuk Jaringan METI (`docs/perencanaan/riset/R11-PRAKTIK-PANGANTARA.md`) | Praktik pangantara | L3 | arsip | riset dasar; angka dan kuota perlu diperiksa ulang | - |
| R12 | R12. Praktik terbaik (dan jebakan) dari repo neraca-papua untuk Platform Jaringan METI (`docs/perencanaan/riset/R12-PRAKTIK-NERACA-PAPUA.md`) | Praktik neraca-papua | L3 | arsip | riset dasar; angka dan kuota perlu diperiksa ulang | - |
| R13 | R13. Panen fakta energi dari 1001startup.id (`docs/perencanaan/riset/R13-PANEN-1001.md`) | Panen 1001startup.id | L3 | arsip | catatan panen pada tanggalnya | - |
| R15 | R15: Direktori Regulasi EBET (tiket JM-D06) (`docs/perencanaan/riset/R15-DIREKTORI-REGULASI-EBET.md`) | Direktori regulasi | L3 | arsip | catatan panen pada tanggalnya | - |
| R18 | R18: Inventaris proyek EBT Indonesia dan rekomendasi visualisasi (`docs/perencanaan/riset/R18-PROYEK-EBT.md`) | Inventaris proyek | L3 | arsip | catatan panen pada tanggalnya | - |
| R19 | R19: Direktori perusahaan EBET Indonesia (7 Nov 2026) (`docs/perencanaan/riset/R19-DIREKTORI-PERUSAHAAN.md`) | Direktori perusahaan | L3 | arsip | catatan panen pada tanggalnya | - |
| R20 | R20: Direktori lembaga EBET (7 Nov 2026) (`docs/perencanaan/riset/R20-DIREKTORI-LEMBAGA.md`) | Direktori lembaga | L3 | arsip | catatan panen pada tanggalnya | - |
| R21 | R21 Panen akar rumput EBET (7 Nov 2026) (`docs/perencanaan/riset/R21-AKAR-RUMPUT.md`) | Panen akar rumput | L3 | arsip | catatan panen pada tanggalnya | - |
| R23 | R23: Panen wilayah (provinsi dan ASEAN), 7 November 2026 (`docs/perencanaan/riset/R23-WILAYAH.md`) | Panen wilayah | L3 | arsip | catatan panen pada tanggalnya | - |
| R24 | R24: Panen korporasi dan keuangan EBET (`docs/perencanaan/riset/R24-KORPORASI-KEUANGAN.md`) | Panen korporasi dan keuangan | L3 | arsip | catatan panen pada tanggalnya | - |
| R25 | R25. Panen lanjutan: proyek, orang, inovasi (7 Nov 2026) (`docs/perencanaan/riset/R25-PROYEK-ORANG-INOVASI.md`) | Panen proyek, orang, inovasi | L3 | arsip | catatan panen pada tanggalnya | - |
| R26 | R26: Sumber tambahan (karbon, atlas surya, outlook; 7 Nov 2026) (`docs/perencanaan/riset/R26-SUMBER-TAMBAHAN.md`) | Sumber tambahan | L3 | arsip | catatan panen pada tanggalnya | - |

## 12. Akar repo dan serah terima

| Nomor | Judul dan berkas | Guna | Level | Status | Alasan | Pengganti |
| --- | --- | --- | --- | --- | --- | --- |
| AK-01 | Platform Jaringan METI (`README.md`) | Pintu masuk repo | L2 | berlaku | 25 Des | - |
| AK-02 | Arsitektur (`ARCHITECTURE.md`) | Letak bagian dan cara menambah | L1 | berlaku | 25 Des, sesuai kode | BP-10 untuk rincian |
| AK-03 | Cara berkontribusi (`CONTRIBUTING.md`) | Syarat perubahan | L1 | berlaku | 25 Des | - |
| AK-04 | Keamanan (`SECURITY.md`) | Cara melapor celah | L1 | berlaku | 25 Des | - |
| AK-05 | Riwayat perubahan (`CHANGELOG.md`) | Riwayat rilis | L3 | berlaku | tanggal 1.0.0 lihat Perlu dicek | - |
| AK-06 | AGENTS.md: Platform Jaringan METI (`AGENTS.md`) | Router agent, otoritas, kebijakan model, batas mati | L1 | berlaku | dibaca tiap sesi agent | - |
| AK-07 | CLAUDE.md: Platform Jaringan METI (`CLAUDE.md`) | Penunjuk ke AGENTS.md | L1 | berlaku | ringkas | - |
| ST-01 | Audit Serah Terima: Platform Jaringan METI (`docs/serah-terima/AUDIT-SERAH-TERIMA.md`) | Audit kesiapan serah terima | L3 | sebagian basi | keadaan 8 Nov: dokumen penerima, runbook, dan cadangan yang disebut belum ada kini sudah ada; temuan kepemilikan dan lisensi belum ditutup | BP-10, BP-02 |
| ST-02 | Lisensi Data Pihak Ketiga (`docs/serah-terima/LISENSI-DATA.md`) | Lisensi data pihak ketiga | L1 | berlaku | 8 Nov; sumber baru sesudahnya perlu ditambah | BP-04 untuk registernya |

## 13. Definisi agent (`.claude/agents/`)

Ubah di `scripts/agents/roster.json`, lalu `npm run agents:build`; periksa dengan `npm run agents:check`. Model tiap agent tertulis di kepala berkasnya.

| Nomor | Judul dan berkas | Guna | Level | Status | Alasan | Pengganti |
| --- | --- | --- | --- | --- | --- | --- |
| AG-01 | gerbang (`.claude/agents/gerbang.md`) | Pengerja uji dan gerbang: tests/** (node:test), cakupan.json, fixture, gerbang statis, uji integrasi D1 lokal. | L3 | berlaku | dibangkitkan atau disuntik dari `scripts/agents/roster.json` | - |
| AG-02 | guard-api (`.claude/agents/guard-api.md`) | Memastikan setiap rute /api/* punya gerbang peran yang benar dan lewat hak.js. | L3 | berlaku | dibangkitkan atau disuntik dari `scripts/agents/roster.json` | - |
| AG-03 | hak-auditor (`.claude/agents/hak-auditor.md`) | Memeriksa RLS tiruan: matriks hak, jalur D1 hanya lewat hak.js, sel matriks ada ujinya. | L3 | berlaku | dibangkitkan atau disuntik dari `scripts/agents/roster.json` | - |
| AG-04 | higiene-repo (`.claude/agents/higiene-repo.md`) | Memeriksa higiene repo publik: rahasia, berkas terlarang, data pribadi, id akun, em dash. | L3 | berlaku | dibangkitkan atau disuntik dari `scripts/agents/roster.json` | - |
| AG-05 | i18n-guard (`.claude/agents/i18n-guard.md`) | Memeriksa dwibahasa: kunci id.json dan en.json setara, tak ada teks tertanam di JS. | L3 | berlaku | dibangkitkan atau disuntik dari `scripts/agents/roster.json` | - |
| AG-06 | inp-reviewer (`.claude/agents/inp-reviewer.md`) | Pengulas INP: klik, tab, paginasi, sort yang membekukan layar di public/**. | L3 | berlaku | dibangkitkan atau disuntik dari `scripts/agents/roster.json` | - |
| AG-07 | layar (`.claude/agents/layar.md`) | Pengerja layar: HTML, vanilla JS, dan CSS di public/** (direktori, sensus, admin, masuk, i18n, taksonomi, algo). | L3 | berlaku | dibangkitkan atau disuntik dari `scripts/agents/roster.json` | - |
| AG-08 | mekanik (`.claude/agents/mekanik.md`) | Mekanik repo: package.json, wrangler.jsonc, CI uji, settings Claude, mesin agent. | L3 | berlaku | dibangkitkan atau disuntik dari `scripts/agents/roster.json` | - |
| AG-09 | migrasi-idempoten (`.claude/agents/migrasi-idempoten.md`) | Memeriksa migrasi D1 idempoten, tidak menyunting yang sudah jalan, dan tabel hak aman. | L3 | berlaku | dibangkitkan atau disuntik dari `scripts/agents/roster.json` | - |
| AG-10 | migrasi (`.claude/agents/migrasi.md`) | Pengerja migrasi D1: migrations/0001..0099, idempoten, trigger append-only, CHECK, FTS5. | L3 | berlaku | dibangkitkan atau disuntik dari `scripts/agents/roster.json` | - |
| AG-11 | peninjau-bersih (`.claude/agents/peninjau-bersih.md`) | Verifier konteks bersih: membandingkan hasil kerja dengan tiket dan dokumen tanpa riwayat pengerjanya. | L3 | berlaku | dibangkitkan atau disuntik dari `scripts/agents/roster.json` | - |
| AG-12 | penulis-gerbang (`.claude/agents/penulis-gerbang.md`) | Memeriksa cakupan: tiap aturan baru punya gerbang mekanis, tiap rute/fungsi/skrip terdaftar di cakupan.json. | L3 | berlaku | dibangkitkan atau disuntik dari `scripts/agents/roster.json` | - |
| AG-13 | perf-reviewer (`.claude/agents/perf-reviewer.md`) | Pengulas kinerja: kuota D1 (baca 5 juta/hari), CPU Worker, ukuran potret, cache tepi. | L3 | berlaku | dibangkitkan atau disuntik dari `scripts/agents/roster.json` | - |
| AG-14 | pipa (`.claude/agents/pipa.md`) | Pengerja pipeline data: panen per sumber, sambung, hubung, skor, potret per lapis, gerbang unggah, workflow panen. | L3 | berlaku | dibangkitkan atau disuntik dari `scripts/agents/roster.json` | - |
| AG-15 | security-reviewer (`.claude/agents/security-reviewer.md`) | Pengulas keamanan: sesi, sandi PBKDF2, CSRF, CSP, penyisipan HTML, potret per lapis, data pribadi. | L3 | berlaku | dibangkitkan atau disuntik dari `scripts/agents/roster.json` | - |
| AG-16 | selera-angka (`.claude/agents/selera-angka.md`) | Memeriksa angka yang tampil: sumber, tanggal, label EST, format ID/EN, tidak ada angka tanpa asal. | L3 | berlaku | dibangkitkan atau disuntik dari `scripts/agents/roster.json` | - |
| AG-17 | validasi-model (`.claude/agents/validasi-model.md`) | Pemeriksa rumus dan skor: algo.js, taksonomi.js, tingkat bukti, kuadran, uji acuan. | L3 | berlaku | dibangkitkan atau disuntik dari `scripts/agents/roster.json` | - |
| AG-18 | worker (`.claude/agents/worker.md`) | Pengerja Worker Cloudflare: router, hak.js (RLS tiruan), sesi, sandi, akun, kurasi, potret, rute port direktori. | L3 | berlaku | dibangkitkan atau disuntik dari `scripts/agents/roster.json` | - |

## 14. Kelompok berkas

Dicatat sebagai kelompok karena dibangkitkan, datar, atau milik pihak lain. Hitung dengan `git ls-files <pola> | wc -l`.

| Nomor | Kelompok | Guna | Level | Status | Aturan |
| --- | --- | --- | --- | --- | --- |
| AG-IL | `.claude/ilmu-agent/*.md` | pengetahuan dan jejak belajar tiap agent, plus `KATALOG.md` | L3 | berlaku | kerangka dibangkitkan sekali, isi ditambah agent |
| DT-01 | `hukum/` (574 berkas) | teks peraturan per jenis dan tahun, indeks, status (K22); panduan `hukum/README.md` | L2 | berlaku | dibangkitkan `scripts/hukum/ekspor_md.mjs`; jangan sunting tangan |
| DT-02 | `data/contoh/SKEMA.md` | bentuk data contoh direktori | L2 | berlaku | isi fiktif |
| DT-03 | `data/pelengkap/README.md` | aturan isian kolom kosong (E-40) | L1 | berlaku | satu sumber per kolom |
| DT-04 | `public/img/**/SUMBER.md`, `KREDIT.md` | asal dan lisensi gambar | L1 | berlaku | tambah baris tiap gambar baru |
| DT-05 | `.agents/skills/` (211 berkas), ditaut dari `.claude/skills/` | panduan web pihak ketiga untuk agent | L3 | berlaku | tidak disunting |

## 15. Cara memeriksa register ini

```
git ls-files -co --exclude-standard 'docs/*.md' '*.md' '.claude/agents/*.md' | grep -v '^hukum/'
```

Tiap hasil harus ada di tabel di atas, baik sebagai baris sendiri maupun masuk kelompok di bagian 14.

## Belum diputus

- Apakah `INFRASTRUKTUR.md`, `DESAIN-TEKNIS.md`, dan buku HTML lama dipindah ke folder arsip atau dibiarkan.
- Lisensi repo: tidak ada berkas `LICENSE` di akar.

## Perlu dicek

- Status "sebagian basi" dan "arsip" dinilai dari kepala dokumen, keputusan E, dan keberadaan kode; bukan dari pembandingan kalimat demi kalimat.
- Kepala Buku Pegangan belum seragam: BP-01, BP-04, dan BP-06 menulis L0 (diikuti di sini walau isinya lebih mirip standar), sedang BP-02, BP-03, BP-07, BP-08, dan BP-09 menulis jenis (Rujukan, Katalog, Pedoman) alih-alih level, sehingga level di bagian 3 untuk lima buku itu adalah penilaian register ini.
- `CHANGELOG.md` memberi tanggal 26 Desember 2026 untuk 1.0.0.
