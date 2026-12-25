# BP-00 Buku Pegangan Platform METI

| Nomor | Level | Revisi | Berlaku | Pemilik berkas |
| --- | --- | --- | --- | --- |
| BP-00 | L0 | 01 | 25 Des 2026 | Sesi induk (perencana), diputus pemilik |

Satu tempat untuk keputusan, selera, standar, dan cara kerja Platform METI (direktori dan pusat data energi terbarukan untuk Masyarakat Energi Terbarukan Indonesia). Yang baru diputus masuk ke Riwayat, lalu ke bab aturannya, lalu (bila bisa) menjadi gerbang di `tests/`. Bentuknya meniru Buku Pegangan Sistem Pabrik.

## Urutan otoritas

1. Kata pemilik terbaru di chat.
2. `docs/perencanaan/KEPUTUSAN-METI.md`. Di dalamnya, bagian E (24 Des 2026) menang atas butir K dan D lama yang bertentangan.
3. Kode yang berjalan (`src/`, `public/`, `migrations/`, `scripts/`, `wrangler.jsonc`) dan ujinya di `tests/`.
4. Buku pegangan ini: entri Riwayat yang lebih baru menang atas bab aturan yang lama.
5. Dokumen perencanaan lain, dengan urutan dari `AGENTS.md`: GRAND-DESIGN, RISET, PRD, ALUR, ALGORITMA, DESIGN-SYSTEM, DESAIN-TEKNIS, KEAMANAN-PRIVASI, RENCANA-UJI, TIKET. GLOSARIUM dan PENYELARASAN hanya lampiran.
6. `docs/ATURAN-PEMILIK.md` untuk selera. Bila bentrok di dalamnya, tabel "Aturan yang bertentangan" di akhir berkas itu yang dipakai.
7. Dua sumber bertentangan dan tidak terjawab urutan ini: tulis ke Belum diputus, pakai bawaannya, tanya pemilik. Arah tidak dikarang.

Aturan berhenti (`KEPUTUSAN-METI.md`, `AGENTS.md`): fitur, layar, tabel, atau rute yang tidak tertulis di paket perencanaan atau keputusan tidak dibuat.

## Peta dokumen

### Buku pegangan (`docs/buku-pegangan/`)

| Nomor | Isi |
| --- | --- |
| BP-00 | Induk: keputusan, selera, standar, prinsip, riwayat (buku ini) |
| BP-01 | Rujukan dari buku dan repo lain |
| BP-02 | Temuan dan pelajaran |
| BP-03 | Katalog halaman |
| BP-04 | Register regulasi, standar, dan lisensi data |
| BP-05 | Register induk dokumen |
| BP-06 | Pedoman data |
| BP-07 | Design system |
| BP-08 | Pedoman mata pemilik |
| BP-09 | Peran, hak, privasi, dan kerja admin |
| BP-10 | Operasi dan infrastruktur |

Hasil tinjauan platform terhadap buku ini: `TINJAUAN-2026-12-25.md`.

Berkas lama `buku-pegangan-utama.html`, `sistem-desain.html`, dan `sistem-rencana.html` di folder yang sama adalah versi 11 Nov 2026. Angka dan beberapa aturannya sudah basi; dibaca sebagai riwayat.

### Dokumen perencanaan (`docs/perencanaan/`)

| Kelompok | Dokumen |
| --- | --- |
| Keputusan dan arah | `KEPUTUSAN-METI.md`, `GRAND-DESIGN.md`, `VISI-PUSAT-DATA.md`, `PLAN-UTAMA.md`, `RENCANA-AKHIR.md` (sebagian digantikan), `PLATFORM-LENGKAP.md`, `PROGRAM-24-DES.md`, `BRAINSTORM-AKHIR.md` |
| Kebutuhan dan alur | `PRD.md`, `ALUR.md`, `ARSITEKTUR-INFORMASI.md`, `KLASIFIKASI-INFORMASI.md`, `GLOSARIUM.md` |
| Rancangan teknis | `DESAIN-TEKNIS.md`, `ALGORITMA.md`, `SKEMA-POTRET.md`, `INFRASTRUKTUR.md`, `OPERASIONAL.md`, `KEAMANAN-PRIVASI.md`, `RENCANA-UJI.md` |
| Tampilan dan tulisan | `DESIGN-SYSTEM.md` (warna mengikuti `public/inti/tema.css`, E-08), `GAYA-TULIS.md`, `RUANG-ANALISIS.md`, `MEDIA-TULISAN.md` |
| Fitur | `TIKET.md`, `FITUR-200.md`, `FITUR-BARU-200.md`, `FITUR-STRATEGIS.md`, `ADAPTASI-GEF.md`, `TIRU-1001STARTUP.md`, `PETA-300-POIN.md`, `PETA-500-POIN.md`, `ALAT-HITUNG.md`, `ALAT-3D.md`, `ANALISIS-LIMA.md`, `KEMBARAN-JARINGAN.md`, `BOT-WA.md`, `TANYA-AI.md`, `NEWSLETTER.md` |
| Isi dan data | `DATA-BARU.md`, `TOPIK-MENDALAM.md`, `TOPIK-SKEMA.md`, `ULASAN-ISI.md` |
| Paket per gelombang | `penyempurnaan-nov/` (K21 sampai K26), `gelombang-4/`, `fitur-65/`, `riset/` (R1 sampai R26, tidak semua nomor ada) |

Aturan kerja agen: `AGENTS.md` dan `CLAUDE.md` di akar repo. Riwayat rilis: `CHANGELOG.md`. Serah terima: `docs/serah-terima/`.

## Profil platform

| Hal | Isi | Sumber |
| --- | --- | --- |
| Nama | Jaringan METI (EN: METI Network); merek di layar Direktori METI | D1; riwayat commit 7 Nov |
| Status | Platform resmi METI, menggantikan metiires.or.id (pemindahan domain dilakukan pemilik) | E-03, E-04 |
| Pengguna utama | Tiga setara: investor dan pengembang; pemerintah dan pemda; anggota METI | E-01 |
| Alamat | `direktori.metiires.or.id` (domain khusus Worker), `workers.dev` sebagai cadangan | `wrangler.jsonc` |
| Akses | Ringkasan agregat terbuka tanpa login, rincian di balik login | D19, E-02; `src/worker.js` (`PUBLIK`, `API_PUBLIK`) |
| Peran | anggota, pengurus, kurator, wilayah, admin, super; tamu tanpa sesi | `src/hak.js`, `src/hak/`; rinci di BP-09 |
| Bahasa | Indonesia (bawaan) dan Inggris; Mandarin sebagian | K8, D10; `public/i18n/` |
| Menu | Sepuluh kelompok dari satu registri: pintu, teknologi, wilayah, proyek, kebijakan, pelaku, data, kabar, meti, akun | E-05; `public/inti/peta_situs.js` |
| Tampilan | Hijau METI, biru langit, lime dari logo | E-08; `public/inti/tema.css` |
| Teknik | Cloudflare Worker, static assets, D1, R2, Workers AI, Vectorize, cron harian 18.00 UTC; vanilla JS tanpa framework; bangun `public/` ke `dist/` | D2, E-21; `wrangler.jsonc`, `scripts/mesin/bangun.mjs` |
| Uji | `npm run uji` (node:test), `npm run uji:browser` (Playwright), `npm run uji:live` sesudah tayang | `package.json`, `.github/workflows/uji.yml` |
| Repo | Publik: tanpa rahasia, data pribadi, atau `account_id` | `CLAUDE.md` |

Ukuran sistem cepat basi, jadi dihitung saat dibutuhkan: halaman `ls public/*.html | wc -l`; data terbitan `ls public/data/*.json | wc -l`; migrasi `ls migrations | wc -l`; uji dari ringkasan `npm run uji`.

## Keputusan pemilik

Sumber semua baris: `docs/perencanaan/KEPUTUSAN-METI.md`. K = diputus pemilik, D = diputus perancang (boleh dibatalkan pemilik), E = keputusan pemilik bagian E. Tanggal E-23 ke atas yang bertulis 25 Des diambil dari riwayat commit; judul bagian E di dokumen asal berbunyi 24 Des. Tulisan "tanpa gerbang" berarti belum ada uji atau berkas yang menahannya.

### Diputus

#### Dasar, cakupan, dan cara kerja

| Keputusan | Tanggal | Bunyinya |
| --- | --- | --- |
| K1 | 7 Nov | Meniru Direktori Jaringan Kebencanaan untuk ekosistem energi terbarukan. Penjaga: `src/direktori.js`, `tests/direktori.test.mjs`. |
| K2 | 7 Nov | Backbone dan kode direktori diambil (porting), lalu disesuaikan dengan Grand Design METI. Penjaga: peta porting `riset/R1-DIREKTORI-ASAL.md` bagian 9; tanpa gerbang. |
| E-01 | 24 Des | Pengguna utama tiga dan setara: investor dan pengembang, pemerintah dan pemda, anggota METI. Tanpa gerbang. |
| E-03 | 24 Des | Platform ini platform resmi METI (menjawab C-01). Tanpa gerbang. |
| E-04 | 24 Des | Menggantikan metiires.or.id: tentang, berita, agenda, dan keanggotaan berumah di sini; pemindahan domain oleh pemilik (menjawab C-03). Tanpa gerbang. |
| K5 | 7 Nov | Paket perencanaan lengkap ditulis sebelum membangun. Penjaga: `docs/perencanaan/`, aturan berhenti di `AGENTS.md`. |
| K6 | 7 Nov | Semua informasi dan data dikumpulkan dulu, termasuk situs METI dan riset cara membangun platform jaringan. Penjaga: `docs/perencanaan/riset/`. |
| K12 | 7 Nov | Repo neraca-papua dijadikan rujukan. Penjaga: `riset/R7-NERACA-PAPUA.md`, `riset/R12-PRAKTIK-NERACA-PAPUA.md`. |
| K13 | 7 Nov | Artifact Grand Design dan Design System dibuat, lalu semua rencana masuk GitHub. Tanpa gerbang. |
| K14 | 7 Nov | Pemilik menerima 20 pertanyaan sebelum mulai; jawabannya dilacak di bagian C. Tanpa gerbang. |
| D3 | 7 Nov | Porting: berkas generik disalin, berkas domain disesuaikan, yang khusus kebencanaan dibuang; kelas `.ak-*` dipertahankan di tahap port. Tanpa gerbang. |
| D16 | 7 Nov | Fase F0 porting dan login, F1 sensus dan direktori, F2 rantai pasok dan cerita data, F3 klaim profil dan API terbuka. Urutan nyata sudah melewati F0 sampai F2 (`CHANGELOG.md`). Tanpa gerbang. |
| E-12 | 24 Des | Pekerjaan 24 Des dikerjakan Opus 5.6 dalam satu sesi (sudah terjadi; kebijakan model harian ada di `AGENTS.md`). Tanpa gerbang. |
| E-13 | 24 Des | Dua ratus fitur baru di luar `FITUR-200.md`, daftarnya `FITUR-BARU-200.md`. Tanpa gerbang. |
| E-14 | 24 Des | Dibangun sebanyak mungkin, semua memakai data yang sama dan saling terhubung. Penjaga: `tests/gerbang-bertaut.test.mjs`. |
| E-20 | 24 Des | Rilis sekali di akhir. Tanpa gerbang. |

#### Akses, akun, dan privasi

| Keputusan | Tanggal | Bunyinya |
| --- | --- | --- |
| K9 | 7 Nov | Ada admin pembuat akun, pembatasan baris, dan login. Penjaga: `src/hak.js`, `src/sesi.js`, `tests/hak.test.mjs`, `tests/sesi.test.mjs`. |
| K19 (bagian b sampai d) | 7 Nov | Profil sendiri, kelompok orang (Profesional, Praktisi, Akademisi, Think Tank dan Peneliti, Tokoh Publik, Aktivis dan Tokoh Daerah), dan kategori organisasi baru termasuk Koperasi. Penjaga: `migrations/0007_program.sql`, `tests/migrasi-0007.test.mjs`. |
| K19 (bagian a) | 7 Nov | DIGANTIKAN oleh D20. Semula pendaftaran mandiri ditunda dan akun dibuat admin. Tanpa gerbang. |
| D7 | 7 Nov | RLS ditiru di Worker lewat satu penjaga `src/hak.js`; tiap sel matriks punya uji peran salah ditolak; potret dibuat per lapis. Penjaga: `tests/hak.test.mjs`, `tests/hak-objek.test.mjs`, `tests/gerbang-d1.test.mjs`. |
| D8 | 7 Nov | Sandi PBKDF2-SHA256, sesi cookie `HttpOnly; Secure; SameSite=Lax`, tautan aktivasi sekali pakai. Penjaga: `src/sandi.js`, `tests/sandi.test.mjs`. Bagian "akun hanya dibuat admin" DIGANTIKAN oleh D20. |
| D9 | 7 Nov | Empat lapis akses (publik, anggota, pengurus, admin dan super); data pribadi tidak pernah di lapis publik atau repo. Sebutan tombol dummy di dalamnya DIGANTIKAN oleh K15; lapisan diperluas E-30. Tanpa gerbang. |
| D14 | 7 Nov | Satu daftar tolak privat: orang atau lembaga terkait kasus korupsi, yang sudah meninggal, dan yang minta keluar tidak tampil. Penjaga: `scripts/pipa/katalog_data.mjs` (`daftarTolak`), `scripts/pipa/tanya_indeks.mjs`, `scripts/pipa/rekam_jejak.mjs`; tabel `daftar_tolak` di `src/hak/inti.js`. Lihat Perlu dicek. |
| D19 | 7 Nov | Seluruh situs wajib login; tamu hanya alur masuk dan aset pendukung; `robots.txt` Disallow. DIUBAH E-02 (ringkasan agregat terbuka). Penjaga: `src/worker.js`, `tests/sesi.test.mjs`. |
| D20 | 8 Nov | Pendaftaran mandiri dengan persetujuan admin: `/daftar` publik, tautan lacak bertoken, iuran dan rekening pengaturan admin di D1, Midtrans opsional di balik secret. Menggantikan K19(a) dan C-09. Penjaga: `src/daftar.js`, `migrations/0021_*`, `tests/daftar.test.mjs`. |
| D22 | 11 Nov | Non-anggota adalah akun gratis bertier `tamu`; tier di tabel `akun_tier`. Status: belum terpasang (lihat Perlu dicek). Tanpa gerbang. |
| D24 | 11 Nov | Daftar rute API tanpa sesi dicatat lengkap (masuk Google, verifikasi KTA, langganan, daftar, statistik); rute baru tanpa sesi wajib masuk daftar. Penjaga: `tests/gerbang-cakupan-rute.test.mjs`, `tests/e2e/cakupan.json`. |
| D26 | 25 Des | Akun admin hanya dibuat atau diangkat oleh super. Penjaga: `src/hak/inti.js`, `tests/akun.test.mjs`. |
| E-02 | 24 Des | Ringkasan dibuka tanpa login, hanya angka agregat bersumber, tanpa nama orang, kontak, atau baris rinci. Penjaga: `scripts/pipa/beranda.mjs`, `public/beranda.js`, `tests/sesi.test.mjs`, `tests/beranda-potret.test.mjs`. |
| E-30 | 25 Des | Informasi digolongkan: publik, akun terdaftar, anggota, pengelola, admin, milik pribadi, rahasia suara. Halaman yang layak dibuka umum baru usulan. Penjaga: `public/inti/lapis.js`, `tests/lapis.test.mjs`, `KLASIFIKASI-INFORMASI.md`. |

#### Data, sumber, dan angka

| Keputusan | Tanggal | Bunyinya |
| --- | --- | --- |
| K11 | 7 Nov | Data perusahaan PLTS dan sejenisnya boleh diambil dari 1001startup.id (dibatasi D15). Tanpa gerbang. |
| K16 | 7 Nov | Taksonomi kepakaran dua sumbu: bidang (maksimal 3, satu utama, wajib bersumber, tidak ditebak dari nama lembaga) dan jalur karier; penanda `pernah-birokrasi`. Penjaga: `scripts/pipa/pakar.mjs`, `src/direktori.js`, `tests/direktori.test.mjs`. |
| K21 | 11 Nov | Bot panen harian, mingguan, bulanan, kuartalan di GitHub Actions dan pemantau di cron Worker; hasil lewat cabang `data-bot` dan PR; aturan panen sopan tetap (tanpa Antara, tanpa medsos, berhenti di 403 atau 429). Penjaga: `.github/workflows/panen-*.yml`, `scripts/pipa/bot_pr.mjs`, `scripts/pipa/buang_antara.mjs`. |
| K22 | 11 Nov | Peraturan energi terbarukan disimpan sebagai teks di repo lengkap dengan status dan relasi, terhubung ke proyek, organisasi, wilayah. Penjaga: `src/hukum.js`, `migrations/0029_*`, `tests/hukum.test.mjs`. |
| D5 | 7 Nov | Model `entitas`, `fakta`, `ikatan`; tiap fakta dan ikatan wajib `sumber_url`, `tanggal_periksa`, `tingkat_bukti`. Penjaga: `migrations/0003_*`, pipeline di `scripts/pipa/`. |
| D6 | 7 Nov | Tiap halaman: jawaban singkat, angka kunci, tabel atau grafik, cara menghitung, cara mengutip, label `EST`, skor keyakinan. Sebagian diubah E-35 (bentuk grafik) dan E-38 (catatan internal tidak tampil). Tanpa gerbang. |
| D15 | 7 Nov | Dari 1001startup.id hanya fakta dan tautan sumber primer dengan atribusi; panen otomatis terbatas, UA jujur, jeda minimal 2 detik, data mentah tidak masuk repo. Penjaga: `riset/R13-PANEN-1001.md`, `.gitignore`. |
| D23 | 11 Nov | Bot data berhak minimum: token hanya menulis `data-bot` dan membuka PR; rute bot hanya baca dengan `BOT_RAHASIA`. Penjaga: `scripts/pipa/bot_pr.mjs`. |
| D25 | 11 Nov | PR bot khusus berita digabung otomatis bila uji lulus dan diff hanya berkas berita; di belakang sakelar `BOT_AKTIF`. Penjaga: `scripts/pipa/berita_harian.mjs`, `tests/t-bot-rangkai.test.mjs`. |
| E-15 | 24 Des | Angka utama dari Kementerian ESDM, sumber lain pembanding. Penjaga: `scripts/pipa/angka_kunci.mjs`, `tests/angka_kunci.test.mjs`. |
| E-16 | 24 Des | Angka tanpa sumber tetap tampil dengan label. Tanpa gerbang khusus. |
| E-29 | 25 Des | Pusat data pasar (kapasitas, potensi, target lawan capaian, harga, karbon, kurs), berkala, tiap angka bertanggal. Penjaga: `public/pasar.html`, `scripts/pipa/pasar.mjs`, `tests/pasar.test.mjs`. |
| E-36 | 25 Des | Angka utama nasional mengikuti Laporan Kinerja Ditjen EBTKE 2025: 15.162 MW akhir 2025, porsi listrik 16,3%, bauran energi primer 15,75%. Penjaga: `data/angka_kunci_kurasi.json`, `tests/gerbang-konsistensi-data.test.mjs`. |
| E-37 | 25 Des | Jumlah dan MW proyek dari satu daftar; batal dan ditunda di luar jumlah utama; ton per hari tidak dijumlah sebagai MW; PLTM di atas 10 MW ditolak. Penjaga: `scripts/pipa/proyek_terpadu.mjs`, `public/inti/agregat_proyek.js`, `tests/proyek_terpadu.test.mjs`. |
| E-40 | 25 Des | Kolom kosong diisi hanya dari sumber publik yang dibuka, satu alamat per kolom, diperiksa pemeriksa lain; disimpan di `data/pelengkap/`. Penjaga: `scripts/pipa/pelengkap.mjs`, `tests/pelengkap.test.mjs`. |
| E-42 | 25 Des | Sumber bertentangan: satu angka dipilih, sisanya pembanding bernama; kurs dari satu berkas; JETP US$21,8 miliar (Feb 2026). Penjaga: `public/inti/kurs.js`, `tests/kurs-satu-sumber.test.mjs`. |
| E-43 | 25 Des | Basis regulasi hanya aturan yang menyentuh energi; aturan daerah ditulis menurut bentuknya; UU 20/2002 tidak berlaku. Penjaga: `scripts/pipa/regulasi_koreksi.mjs`, `tests/regulasi_koreksi.test.mjs`. |
| E-45 | 25 Des | Direktori tetap terisi walau potret R2 belum diunggah: lembaga dan orang dibaca dari berkas terbitan. Penjaga: `src/direktori.js`. |

#### Tampilan, informasi, dan bahasa

| Keputusan | Tanggal | Bunyinya |
| --- | --- | --- |
| K4 | 7 Nov | Tampilan memakai gaya METI (deck dan template METI). Penjaga: `public/inti/tema.css`, `tests/gerbang-kontras-token.test.mjs`. |
| K7 | 7 Nov | Cara penyampaian informasi meniru 1001startup.id (sensus, rantai pasok, investor, cerita data, kuadran, profil bersumber); gaya tetap METI. Penjaga: `TIRU-1001STARTUP.md`. |
| K8 | 7 Nov | Dwibahasa dengan tombol ganti. Penjaga: `tests/gerbang-i18n.test.mjs`. |
| K10 | 7 Nov | Peta meniru peta Direktori Jaringan Kebencanaan. Penjaga: `tests/peta.test.mjs`. |
| D1 | 7 Nov | Nama kerja Jaringan METI; `/` sensus, `/direktori` direktori; kode tiket `JM-*`. Penjaga: `public/inti/peta_situs.js`; tanpa gerbang nama. |
| D10 | 7 Nov | Kamus `id.json` dan `en.json`, pilihan di `localStorage` dan `?lang=`; isi tanpa versi Inggris tampil Indonesia berpil "ID". Penjaga: `public/i18n.js`, `tests/gerbang-i18n.test.mjs`. |
| D11 | 7 Nov | DIGANTIKAN. Palet Midnight Energy diganti hijau (E-08); Poppins diganti Inter (8 Nov, riwayat commit). Yang tersisa: kepala situs bersama dan kontras lolos AA. Tanpa gerbang. |
| D12 | 7 Nov | Peta MapLibre dengan panel samping, lapisan, legenda, terbang ke provinsi, penanda logo bundar. Penjaga: `public/inti/panel_geser.js`, `tests/gerbang-panel-geser.test.mjs`. |
| D13 | 7 Nov | "Kita = METI": METI Pusat, Wilayah, Institute, Energi Muda tidak diberi bintang mitra; lencana anggota hanya dari Sekretariat. Tanpa gerbang. |
| D17 | 7 Nov | Angka berformat sesuai bahasa lewat satu formatter; tanpa titik tengah sebagai pemisah. Penjaga: `public/i18n.js`. |
| D21 | 11 Nov | Konflik gaya mengikuti ATURAN-PEMILIK bagian bentrok dan kode: kepala tabel tengah bergradien tanpa kapital penuh, label kiri, angka kanan; bagian opsional gagal disembunyikan, kartu utama gagal menampilkan galat dengan Coba lagi. Penjaga: `tests/gerbang-tanpa-kapital.test.mjs`. |
| D-KJ | 24 Nov | `/jaringan` mendapat Kembaran Jaringan dari data publik, angka tahunan bersumber, tanpa tanya-jawab. Penjaga: `KEMBARAN-JARINGAN.md`, `tests/gerbang-data-kembaran.test.mjs`, `tests/gerbang-potret-kembaran.test.mjs`. |
| D-KJ2 | 25 Nov | `/jaringan` berupa aplikasi peta layar penuh dengan satu panel kiri. Tanpa gerbang. |
| E-05 | 24 Des | Menu MECE sepuluh kelompok dari satu registri. Menggantikan menu 8 Nov. Penjaga: `public/inti/peta_situs.js`, `tests/gerbang-peta-situs.test.mjs`. |
| E-06 | 24 Des | Halaman tumpang tindih digabung, alamat lama 301. Penjaga: `tests/rute-gabung.test.mjs`. |
| E-07 | 24 Des | Istilah layar "energi terbarukan"; EBET hanya di teks hukum. Penjaga: `tests/gerbang-istilah.test.mjs`. |
| E-08 | 24 Des | Warna hijau seperti situs; `tema.css` menang, `DESIGN-SYSTEM.md` mengikuti. Menggantikan C-05. Penjaga: `public/inti/tema.css`, `tests/gerbang-kontras-token.test.mjs`. |
| E-09 | 24 Des | Patokan tampilan ditentukan pengerja. Tanpa gerbang. |
| E-10 | 24 Des | Tiga belas halaman energi memakai satu kerangka modul. Penjaga: `public/inti/modul.js`. |
| E-11 | 24 Des | Beranda menjawab berurutan: kondisi nasional, yang berubah minggu ini, peluang proyek. Penjaga: `public/beranda.js`. |
| E-33 | 25 Des | Tiap buku pengetahuan punya tab grafik dan diagram; angka grafik dari berkas data; berasumsi berlabel hipotesis. Penjaga: `tests/pengetahuan-figur.test.mjs`. |
| E-34 | 25 Des | Tiap buku punya daftar periksa bertenggat dari satu tanggal; butir aturan wajib bersumber; centang hanya di peramban. Penjaga: `public/inti/daftar_periksa.js`, `tests/pengetahuan-periksa.test.mjs`. |
| E-35 | 25 Des | Grafik gaya kajian strategi (bentuknya, bukan rupa atau data); satu mesin grafik; tanpa donat banyak irisan, sumbu ganda, radar. Penjaga: `public/inti/analisis_konsultan.js`, `tests/ruang-analisis-strategi-*.test.mjs`. |
| E-38 | 25 Des | Catatan kerja internal tidak tampil ke pembaca. Penjaga: `tests/gerbang-teks-internal.test.mjs`. |
| E-39 | 25 Des | Laporan lembaga masuk Pustaka sebagai fakta beratribusi dengan figur digambar ulang; PDF, sampul, logo tidak disimpan; kutipan paling banyak satu di bawah 15 kata. Penjaga: `public/data/pustaka_laporan.json`, `tests/pustaka-laporan.test.mjs`. |
| E-41 | 25 Des | Paling banyak enam tab per halaman, pendamping dilipat, daftar panjang berpaginasi bernomor, tiap halaman beremah roti. Penjaga: `public/inti/tab_halaman.js`, `tests/gerbang-bertaut.test.mjs`, `tests/gerbang-paginasi.test.mjs`. |

#### Fitur dan program

| Keputusan | Tanggal | Bunyinya |
| --- | --- | --- |
| K15 | 7 Nov | TIDAK ada tombol isi data dummy di platform ini. Mengalahkan D18 dan aturan global dummy. Data contoh hanya fixture uji dan seed lokal atau pratinjau. Penjaga: `tests/hak.test.mjs`, `tests/migrasi.test.mjs`, `scripts/mesin/seed_lokal.mjs`. |
| D18 | 7 Nov | DIGANTIKAN oleh K15 (semula tombol dummy di tiap halaman). Tanpa gerbang. |
| K17 | 7 Nov | Arah prioritas: pelacak proyek per daerah dan Rapor Transisi Energi kuartalan; data saling terhubung; peta rantai pasok PLTS 100 GW; regulasi ke proyek; profil proyek dwibahasa. Penjaga: `public/proyek.js`, `tests/proyek.test.mjs`, `tests/rapor_triwulan.test.mjs`. |
| K18 | 7 Nov | Fitur JM-Q01 sampai Q14 dipilih (potensi vs realisasi, kesiapan investasi, pelacak tarif, pengadaan, linimasa regulasi, narasumber, rotasi jabatan, ikuti, kalender, kerja hijau, kalkulator manfaat, dana iklim, isu sosial, ASEAN). Yang tidak dipilih tidak dibuat tanpa permintaan. Butir "tanya data AI tidak dipilih" DIGANTIKAN E-17. Tanpa gerbang. |
| K20 | 7 Nov | Agenda METI bisa diberi notulensi (maks 30.000 karakter) dan foto (maks 40, maks 5 MB, EXIF dibuang), dilihat semua yang login, foto privat di R2. Penjaga: `migrations/0010_agenda_bukti.sql`, `src/agenda.js`, `tests/agenda.test.mjs`. |
| K23 | 11 Nov | METI Wilayah mengelola data kegiatan provinsinya (peran `wilayah`). Penjaga: `src/meti_wilayah.js`, `src/wilayah_kelola.js`, `tests/meti-wilayah.test.mjs`. |
| K24 | 11 Nov | Pembeda nyata anggota dan non-anggota, tier individu, mahasiswa, perusahaan; isi terkunci mengikuti C-23. Status: lihat Perlu dicek. Tanpa gerbang. |
| K25 | 11 Nov | Dua belas program METI 2027 sampai 2031 disediakan alatnya; peluncuran yang mengikat organisasi menunggu Pengurus Harian. Tanpa gerbang tunggal. |
| K26 | 11 Nov | Daftar penyempurnaan disetujui (bug, buang Antara, satu daftar proyek, uji integrasi, bot, teks regulasi, pembeda anggota). Penjaga: `penyempurnaan-nov/TIKET.md`. |
| K27 | 24 Des | Fitur Garuda-Eagle Forum yang relevan energi dibawa. Batas lama tetap: tanpa unduhan data terbuka publik dan kartu OG, wajib login, angka bersumber. Penjaga: `ADAPTASI-GEF.md`. |
| E-17 | 24 Des | Tanya AI tetap Llama di Workers AI, tanpa Claude API, boleh dikembangkan. Penjaga: `src/ai_pintu.js`, `src/tanya.js`, `tests/s-worker-tanya.test.mjs`. |
| E-18 | 24 Des | Bot WhatsApp, hanya nomor terdaftar, mesin di Mac mini, nomor khusus dari pemilik. Penjaga: `src/wa.js`, `tests/wa-bot.test.mjs`, `BOT-WA.md`. |
| E-19 | 24 Des | Lima analisis (proyeksi bauran, kelayakan finansial, risiko proyek macet, kesiapan provinsi, dampak regulasi); yang belum diuji berlabel hipotesis. Penjaga: `scripts/pipa/analisis_lima.mjs`, `tests/analisis-lima.test.mjs`. |
| E-22 | 24 Des | Koreksi data wajib nilai benar, sumber, dokumen; wilayah dan perusahaan mengelola halamannya; semua akun bisa setor dokumen; tayang sesudah disetujui admin. Penjaga: `migrations/0060` sampai `0062`, `tests/koreksi-bukti.test.mjs`, `tests/setoran.test.mjs`, `tests/halaman-lembaga.test.mjs`. |
| E-23 | 25 Des | Kotak masuk antar-akun, komentar, suka, bagikan; isi pesan terbaca admin hanya bila dilaporkan. Penjaga: `migrations/0063`, `0064`, `tests/surat.test.mjs`, `tests/diskusi.test.mjs`. |
| E-24 | 25 Des | Admin meniru model Sistem Pabrik: sidebar berkelompok, satu kotak masuk semua antrean. Penjaga: `public/admin.js`. |
| E-25 | 25 Des | Pemungutan suara satu orang satu suara, pilihan tidak tersambung ke nama; belum untuk pemilihan pengurus sebelum ada panitia, simulasi, pasal AD/ART. Penjaga: `migrations/0066`, `tests/suara.test.mjs`. |
| E-26 | 25 Des | Manajemen organisasi: tugas, KPI, tenggat, kelompok kerja, buku kas, tarif dan materi acara, direktori anggota, pengingat iuran. Penjaga: `tests/ruang-kerja.test.mjs`, `tests/pokja-kas.test.mjs`, `tests/acara-materi.test.mjs`. |
| E-27 | 25 Des | Trafik tanpa menyimpan IP atau identitas; alat otomatis dikenali dari tanda peramban (hitungan batas bawah). Penjaga: `migrations/0069`, `src/trafik.js`, `tests/trafik.test.mjs`. |
| E-28 | 25 Des | Halaman `/kebutuhan` menjawab kebutuhan sepuluh kelompok pengguna dan contoh negara lain; yang belum terjawab ditulis terbuka. Penjaga: `public/kebutuhan.*`. |
| E-31 | 25 Des | Akun dan perusahaan membuat event dan mengundang anggota; tayang sesudah admin menyetujui; admin tidak menyetujui event sendiri; sunting kembali ke antrean. Penjaga: `src/event_usul.js`, `migrations/0074_event_usul.sql`, `tests/event-usul.test.mjs`. |
| E-32 | 25 Des | Pusat pengetahuan 8 buku x 50 poin berstatus sumber; poin belum terverifikasi tidak dipakai Tanya AI. Penjaga: `tests/pengetahuan.test.mjs`, `scripts/pipa/tanya_indeks.mjs`. |

#### Teknik, terbit, dan infrastruktur

| Keputusan | Tanggal | Bunyinya |
| --- | --- | --- |
| K3 | 7 Nov | Berjalan di Cloudflare. Penjaga: `wrangler.jsonc`. |
| D2 | 7 Nov | Satu Worker dengan static assets, D1 untuk data tulis, R2 untuk berkas besar dan potret; layar membaca JSON. Penjaga: `wrangler.jsonc`, `src/worker.js`. |
| D4 | 7 Nov | Tanpa build step dan framework; pustaka luar hanya CDN ber-SRI. Bagian "tanpa build step" DIGANTIKAN E-21; tanpa framework tetap. Tanpa gerbang. |
| E-21 | 24 Des | Teknik percepatan Sistem Pabrik dibawa: `public/` tetap sumber, saat terbit `bangun.mjs` menghasilkan `dist/`; batas ukuran hanya boleh turun. Penjaga: `scripts/mesin/bangun.mjs`, `tests/bangun.test.mjs`. |
| E-44 | 25 Des | Nama lembaga dari berkas kecil, istilah dan data sub-tab dimuat saat dibuka, foto paling lebar 1.200 piksel, anggaran muat awal hanya turun. Penjaga: `scripts/pipa/potong_data.mjs`, `tests/potong-data.test.mjs`, `tests/e2e-browser/anggaran.spec.mjs`. |

### Belum diputus

Butir bagian C yang belum dijawab keputusan bagian E. C-01, C-03, C-05, C-22 sudah dijawab (E-03, E-04, E-08, E-17). C-09 dijawab D20; C-19 (port direktori dulu) sudah terlaksana.

| Hal | Bawaan sementara | Dampaknya |
| --- | --- | --- |
| C-02 Domain akhir | Tayang di `direktori.metiires.or.id`; pemindahan domain utama METI menunggu pemilik (E-04) | `wrangler.jsonc` dan CSP |
| C-04 Apa yang boleh dilihat tanpa login | Angka agregat saja (E-02); pembukaan halaman lain baru usulan (E-30) | `src/worker.js`, matriks hak, potret per lapis |
| C-06 Akun Cloudflare milik siapa | Akun yang sekarang, dipindah sebelum rilis publik | ID D1, R2, Worker |
| C-07 Peran tambahan | Peran `wilayah` bercakupan provinsi (sudah dipakai, K23) | Kolom `cakupan_prov` dan uji per provinsi |
| C-08 Penyedia surel | Salin tautan manual oleh admin; `src/surel_keluar.js` hanya menyusun antrean, tidak mengirim | Aktivasi, reset sandi, pengingat |
| C-10 Data anggota METI dari Sekretariat | Belum dipakai; isi dari sumber publik dan anggota yang tampil di situs METI | Impor anggota dan formulir persetujuan |
| C-11 Pengurus tampil publik | Nama dan jabatan saja | Lapis akses entitas orang |
| C-12 Cakupan sektor | EBT, penyimpanan, jaringan, efisiensi, kendaraan listrik, sampah jadi energi, hidrogen; nuklir dan CCS sektor terkait | `SEKTOR` di `ALGORITMA.md` |
| C-13 Izin 1001startup.id | Fakta dan sumber primer dengan atribusi; izin tertulis sebelum rilis publik | `scripts/panen/`, D15 |
| C-14 Terjemahan Inggris | ID ditulis dulu; EN ditandai perlu tinjau | Kolom status terjemahan |
| C-15 Logo lembaga | Hanya dari situs resmi entitas, hapus atas permintaan | Penyimpanan gambar |
| C-16 Skor dan kuadran publik | Boleh dengan pil "Hipotesis" dan cara menghitung | Label di layar |
| C-17 Riwayat dengan METI | Hanya pengurus dan admin | Matriks hak |
| C-18 Ringkasan riset mesin | Ekstraktif, berlabel "Ringkasan mesin" | Biaya Workers AI |
| C-20 Pemelihara data harian | Bidang Informasi dan Multimedia sebagai kurator, METI Institute peninjau angka | Peran dan alur koreksi |
| C-21 Surel otomatis, pengingat, analisis otomatis lain | Tidak dikerjakan di gelombang itu; notifikasi lewat lonceng (sebagian sudah ada: pengingat iuran E-26) | Tiket baru dan C-08 |
| C-23 Isi yang dikunci per tier | Data dasar untuk semua yang login; data pasar rinci, unduhan, laporan, alat menurut tier | Peta tier di `hak.js` |
| C-24 Foto tanpa lisensi dan data GEM, IRENA, 1001startup, Comtrade | Tidak diubah; data nonkomersial tidak dijual | Penurunan foto atau izin; lihat BP-04 |
| C-25 Kunci API BPS, EIA, Ember, Comtrade | Pemilik mendaftar dan mengisi GitHub Secrets; sumber berstatus `perlu_kunci` dilewati | Cakupan bot bulanan |
| C-26 Masa simpan jejak, log, aduan | 12, 12, 24 bulan | `KEAMANAN-PRIVASI.md`, pembersih cron |
| C-27 Verifikasi QR tanpa login | Bawaan tidak dibuka; kode sekarang membuka `/sertifikat/` dan verifikasi sertifikat (lihat Perlu dicek) | Rute pengecualian D19 |
| C-28 Tier anggota disetujui tanpa lunas | Tenggang 30 hari di tier terendah, lalu turun ke `tamu` | Aturan turun tier |
| C-29 Admin menulis catatan naskah | Tidak; admin hanya membaca (kode mengikuti trigger migrasi 0036) | Trigger baru dan rute |

### Perlu dicek

Hal yang ditemukan saat menyusun buku ini. Belum diputus dan tidak diubah.

1. D22 dan K24: rancangan migrasi `0042_akun_tier.sql` ada di `penyempurnaan-nov/DESAIN-TEKNIS.md`, tetapi tidak ditemukan tabel `akun_tier` di `migrations/`. Nomor 0042 dipakai `0042_minat_fakta.sql`. Pembeda tier anggota dianggap belum terpasang sampai dibuktikan.
2. C-27: `src/worker.js` (`PUBLIK`, `API_KTA_PUBLIK`) membuka verifikasi sertifikat acara dan akademi tanpa login, sedangkan bawaan C-27 menyebut tidak dibuka. Kedua rute tercatat di `tests/e2e/cakupan.json` bagian `publik`, tetapi tidak di teks D24; begitu juga `/api/masuk/totp` dan `/api/wa/*`.
3. K27 dan `ADAPTASI-GEF.md` menyebut tanpa kartu OG, tetapi `src/og.js` melayani `/og/` dan `src/sematan.js` melayani `/sematan/` tanpa login (angka ringkas publik), sementara K18 tidak memilih widget sematan.
4. `/tentang` bertanda `publik: 1` di `public/inti/peta_situs.js`, tetapi tidak cocok dengan regex `PUBLIK` di `src/worker.js`, sehingga tamu dialihkan ke `/masuk`.
5. D14 menyebut `data/daftar-tolak.json` privat di R2 dan berlaku di mana pun. Yang ada di kode: daftar lokal `data-panen/orang/daftar-tolak-calon.jsonl` untuk beberapa pipa; `scripts/pipa/potret.mjs` tidak menyaringnya.
6. D23 menyebut rute bot hanya-baca bersecret `BOT_RAHASIA`; nama itu tidak ada di `src/`, `scripts/`, maupun `.github/`.
7. `public/inti/tema.css` menyebut gerbang `gerbang-token-meti`, `gerbang-tema-kembar`, dan `gerbang-kontras-aksen`. Ketiga nama itu tidak ada di `tests/`; periksa apakah berganti nama.
8. `CHANGELOG.md` memberi versi 1.0.0 tanggal 26 Desember 2026, sehari setelah tanggal berlaku buku ini.
9. `wrangler.jsonc` memakai `run_worker_first` berupa daftar dengan pengecualian aset (`/fonts/*`, `/inti/*`, `/i18n/*`), sedangkan teks D19 menyebut `true`.
10. E-25 meminta panitia, simulasi, dan pasal AD/ART sebelum pemungutan suara dipakai memilih pengurus; status ketiganya tidak ada di repo.

## Prinsip kerja

1. **Angka bersumber atau berlabel.** Tiap angka punya sumber dan tanggal; turunan berlabel `EST`, belum teruji berlabel hipotesis, kosong ditulis "belum ada data" dan tidak pernah 0.
2. **Satu angka, satu rumah.** Angka nasional dari `public/data/angka_kunci.json`, proyek dari satu daftar, kurs dari `kurs.js`. Layar tidak menanam angka sendiri.
3. **Satu benda, satu halaman.** Menu, subnav, remah roti, dan pencarian membaca `peta_situs.js`. Halaman tumpang tindih digabung dan alamat lama dialihkan.
4. **Kurangi dan satukan.** Pakai komponen bersama (`modul.js`, kartu analisis, paginasi, tab) sebelum menulis yang baru. Fitur yang tidak tertulis tidak dibuat.
5. **Yang salah harus ditolak.** Hak, sesi, dan alur lintas tabel diuji dengan menjalankannya di D1 sungguhan, termasuk kasus peran salah. Mock bukan bukti.
6. **Aturan tanpa gerbang belum selesai.** Aturan yang diulang pemilik masuk ke `tests/gerbang-*` pada giliran yang sama. Gerbang tidak dilemahkan untuk meloloskan kerja sendiri.
7. **Usul dari luar tayang sesudah disetujui.** Koreksi, setoran, halaman lembaga, event, dan naskah masuk antrean; pembuat tidak menyetujui miliknya sendiri pada alur dua kunci dan event.
8. **Repo publik.** Tanpa rahasia, data pribadi, `account_id`, atau foto privat. Data pribadi di D1 dan R2, lewat `hak.js`.
9. **Ringan dulu.** `public/` sumber yang bisa dijalankan langsung; `dist/` hasil bangun; anggaran ukuran dan muat hanya boleh turun; klik tidak membekukan layar.
10. **Teks untuk pembaca.** Lugas, faktual, tanpa catatan kerja internal dan tanpa ciri tulisan mesin (`GAYA-TULIS.md`).
11. **Otomasi menyiapkan, manusia memutuskan.** Bot memanen ke cabang dan PR; hanya berita yang boleh bergabung otomatis dengan syarat D25.
12. **Selesai berarti terbukti.** Uji yang relevan hijau, layar dilihat di 1440 dan 375, terang dan gelap, ID dan EN, dan sesudah tayang `npm run uji:live` lulus. Gagal disebut akar masalahnya.

## Cara memakai Claude untuk platform ini

- Kata pemilik "catat" berarti aturan permanen: masuk `KEPUTUSAN-METI.md` atau buku ini dan, bila bisa, menjadi gerbang.
- Mulai dari `AGENTS.md`: cek pemilik berkas (`node scripts/agents/ilmu.mjs pemilik <berkas>`), baca ilmunya, sebut cakupan, yang di luar cakupan, dan bukti selesai.
- Model: Opus merencana, memutuskan kontrak (skema D1, `hak.js`, token), meninjau akhir; Sonnet mengerjakan dan memeriksa nalar; Haiku memeriksa pola dan mencari. Paling banyak 5 agen paralel, satu pemilik per berkas.
- Penulis kode bukan pengulasnya; verifier berkonteks bersih. Laporan agen bukan bukti.
- Layar mengikuti alur desain `AGENTS.md` bagian 5 (arah, gerak, lihat, audit, tinjauan terpisah).
- Subagent tidak commit, push, deploy, atau menulis ke produksi. Migrasi D1 produksi dan unggah R2 produksi dijalankan pemilik.
- Teguran sesudah dikirim langsung diperiksa di semua layar sejenis, bukan hanya yang ditunjuk.
- Ukur pemakaian dengan `npm run token:ukur`.

## Pedoman: sistem yang tahu sendiri

Ringkasan cara berpikir yang dipakai saat membuat atau meninjau layar, data, dan alur METI. Rinciannya ada di butir "Selera tampilan" di bawah dan di buku lain. Layar baru dan layar yang ditinjau ulang memenuhi ketujuh pedoman ini.

**A. Tujuh pedoman**

- **P1. Sistem yang menghitung, bukan orangnya.** Yang bisa diturunkan dari data diturunkan: jumlah dan MW proyek dari satu daftar (`public/inti/agregat_proyek.js`, E-37), angka utama nasional dari pipa (`scripts/pipa/angka_kunci.mjs`, E-36), umur data terhadap hari ini (`tests/umur-data.test.mjs`), remah roti dan subnav dari peta situs (`public/inti/peta_situs.js`).
- **P2. Satu pertanyaan, satu halaman, satu rumah.** Tiap halaman punya satu rumah di peta situs; halaman yang tumpang tindih digabung dan alamat lama dialihkan 301 (E-05, E-06).
- **P3. Buang yang dobel.** Satu angka dipilih, sisanya pembanding bernama (E-42). Satu entitas satu nama. Deskripsi yang hanya mengulang nama tidak ditampilkan (`ATURAN-PEMILIK.md` T19).
- **P4. Bukti lebih dulu.** Tiap angka membawa sumber, tanggal, dan tingkat bukti; turunan berlabel EST, yang belum diuji berlabel Hipotesis; yang tidak ketemu dibiarkan kosong, tidak ditebak (E-16, E-40).
- **P5. Seragam lewat komponen bersama.** Bentuk diubah di `public/inti/` supaya semua halaman ikut; bila pemilik mengubah bentuk satu bagian, semua bagian bermodel sama diubah di giliran yang sama (dibawa dari Sistem Pabrik butir 97).
- **P6. Semua terhubung.** Proyek ke pengembang, pendana, regulasi, berita, dan wilayah; profil ke organisasi dan sebaliknya (K17, K22; `public/inti/tautan.js`).
- **P7. Yang salah ditolak di server, bukan disembunyikan di layar.** Peran diperiksa di tiap rute (`src/hak.js`), data tanpa sumber ditolak pipa dan `hak.js`, unggahan diperiksa isinya.

**B. Tingkat otomasi pengisian**

| Tingkat | Contoh di METI | Aturan |
| --- | --- | --- |
| Dihitung saat tampil | Umur data, keterlambatan proyek, ringkasan periode admin | Tidak disimpan, jadi tidak basi |
| Dibangun pipa | Potret JSON di `public/data/`, `proyek_terpadu.json`, indeks cari | Deterministik; baris tanpa sumber ditolak (`scripts/pipa/`) |
| Bot terjadwal | Panen harian sampai kuartalan ke cabang `data-bot` lewat PR (K21) | Tidak langsung tayang; hanya PR berita yang boleh digabung otomatis (D25) dan hanya bila uji lulus |
| Pengisian pelengkap | Kolom kosong dari sumber publik (`data/pelengkap/`, E-40) | Hanya mengisi yang kosong, tampil dengan tautan sumbernya |
| Manusia memutus | Koreksi, setoran dokumen, halaman lembaga, event usulan, pendaftaran | Masuk antrean; pengirim tidak menyetujui kirimannya sendiri |

Lima syarat otomasi: (1) mesin tidak menimpa isian orang; (2) hasil otomasi lewat gerbang yang sama dengan ketikan; (3) bacaan yang tidak masuk akal dibuang; (4) asal isian terlihat (`sumber_isian`, tingkat bukti); (5) aturan pasti dulu, AI belakangan (Tanya AI hanya dari potongan bersitasi, C-22 dan E-17).

**C. Kemudahan memakai**

- Pemilih yang panjang bisa dicari (`public/inti/pilih.js`, ambang `AMBANG_CARI`).
- Istilah teknis punya arti yang bisa dibuka (`public/inti/istilah.js`).
- Keadaan kosong punya satu aksi; galat menyebut sebab dan menawarkan Coba lagi (`public/inti/umum.js`).
- Yang belum menyala disembunyikan, bukan dipajang nonaktif (`DESIGN-SYSTEM.md` 9).

**D. Uji menyatakan aturan, bukan menyalin baris.** Gerbang memeriksa invarian (kunci dua kamus sama, tidak ada hex di luar token), bukan potret data. Utang lama dicatat sebagai batas yang hanya boleh turun (`tests/seragam.json`, `tests/fixture/innerhtml-sisa.json`). Teguran pemilik yang berulang dijadikan butir baru berikut gerbangnya di giliran yang sama (`ATURAN-PEMILIK.md` A7).

## Selera tampilan

Butir bernomor menerus. Tiap butir ditutup gerbangnya bila ada uji yang benar menjaganya; yang tidak, tercatat di `tests/buku-peta.json` (uji sebagian di bagian `uji`, belum bisa diperiksa mesin di bagian `mata`). Sumber pokok: `docs/ATURAN-PEMILIK.md`, `docs/perencanaan/KEPUTUSAN-METI.md` (E menang), `docs/perencanaan/DESIGN-SYSTEM.md` (selanjutnya `DESIGN-SYSTEM.md`), `docs/perencanaan/GAYA-TULIS.md`, dan kode. Urutan bila bertentangan: kata pemilik terbaru, KEPUTUSAN-METI, kode, dokumen lain.

### Warna dan merek

1. Satu palet situs: hijau METI dari logo (navy diganti), biru langit, dan lime; `public/inti/tema.css` menang atas angka palet di `DESIGN-SYSTEM.md` (pemilik lewat keputusan E-08: warna hijau seperti situs sekarang). Gerbang: `tests/gerbang-layar-statis.test.mjs`.
2. Hex warna hanya di `tema.css`; CSS lain memakai `var(--...)`, supaya palet dan dua tema diganti di satu tempat. `direktori.css` warisan dikecualikan dari gerbang layar dan dijaga utang SR-006. Warna literal `rgb()`, `hsl()`, dan nama warna di luar `tema.css` hanya boleh berkurang (utang SR-005 di `tests/seragam.json`). Gerbang: `tests/gerbang-layar-statis.test.mjs`, `tests/seragam.test.mjs`.
3. Tema gelap punya dua blok (`@media` dan `[data-theme="dark"]`) yang isinya sama persis, dan tiap token warna gelap punya pasangan terang. Gerbang: `tests/seragam.test.mjs`.
4. Tema gelap adalah hijau gelap yang turun satu tingkat, bukan hitam; kepala situs tetap lebih gelap daripada kartu (`DESIGN-SYSTEM.md` aturan token 4).
5. Setiap pasangan teks dan latar memenuhi WCAG AA 4,5:1 di terang dan gelap; status dan batas kontrol 3:1 (`DESIGN-SYSTEM.md` 2.1). Uji hanya memeriksa ambang teks 4,5:1, bukan 3:1. Gerbang: `tests/gerbang-kontras-token.test.mjs`.
6. Teks di atas isian aksen memakai `--on-accent` di atas `--accent-isi` dengan rasio paling rendah 4,5:1. Gerbang: `tests/gerbang-aksesibilitas-dasar.test.mjs`, `tests/gerbang-kontras-token.test.mjs`.
7. `--accent` untuk teks dan tautan, `--accent-isi` untuk isian; keduanya tidak ditukar. Cyan dan lime tidak dipakai sebagai teks di latar terang (1,92:1 dan 1,62:1, `DESIGN-SYSTEM.md` 2.1).
8. Isi grafik dan peta memakai `--isi-data`, bukan `--brand`, karena di tema gelap `--brand` menyatu dengan kartu. Gerbang: `tests/warna-isi-data.test.mjs`.
9. Warna hanya penguat: status selalu bertulisan atau berikon bernama, tidak hanya warna (`DESIGN-SYSTEM.md` 2.1).
10. Arti warna status baku: merah belum atau gagal, biru terkirim atau aktif, hijau selesai, kuning menunggu atau telat; legenda memakai label Indonesia (`ATURAN-PEMILIK.md` G11). `--bad` dipakai jarang, hanya untuk galat dan aksi merusak.
11. Tidak ada warna per sektor di kartu dan tabel; sektor dibedakan ikon dan label. Warna topik `--tp-*` dipakai pada tanda teknologi dan seri grafik (pemilik 8 Nov 2026, komentar di `tema.css`).
12. Tidak ada KAPITAL penuh yang sampai ke mata: CSS tanpa `uppercase` dan `small-caps`, nama di data publik berhuruf biasa (`ATURAN-PEMILIK.md` L3). Gerbang: `tests/gerbang-tanpa-kapital.test.mjs`.
13. Situs tidak menyebut METI netral (`DESIGN-SYSTEM.md` 9) dan tidak memberi bintang mitra strategis pada METI, METI Wilayah, METI Institute, atau METI Energi Muda (keputusan D13).

### Huruf dan tulisan

14. Satu keluarga huruf di situs: Inter untuk judul dan isi, dihosting sendiri dari `public/fonts/`, tanpa Google Fonts (`tema.css`, `DESIGN-SYSTEM.md` baris muat huruf). Gerbang: `tests/gerbang-tipografi.test.mjs`.
15. Ukuran huruf hanya dari skala token `--t-*`; tidak ada `px`, `rem`, atau `em` lepas di CSS layar. Gerbang: `tests/gerbang-tipografi.test.mjs`.
16. Tebal huruf hanya 400, 600, atau 700. Gerbang: `tests/gerbang-tipografi.test.mjs`.
17. Angka memakai angka tabular (`font-variant-numeric: tabular-nums`) supaya kolom dan kartu sejajar; tanpa huruf monospace atau kode. Gerbang: `tests/gerbang-tipografi.test.mjs`.
18. Tanpa em dash, en dash, titik tengah sebagai pemisah, dan emoji di berkas tampilan dan kamus; pakai titik, koma, titik dua, atau baris baru (`ATURAN-PEMILIK.md` L1 dan L2). Uji layar menolak em dash dan titik tengah; en dash dan emoji di kamus id, en, dan `data/teks_*.json` ikut utang gaya tulis yang hanya boleh turun (kamus zh tidak dipindai). Gerbang: `tests/gerbang-layar-statis.test.mjs`, `tests/gerbang-tulisan.test.mjs`.
19. Tanda panah sebagai teks (U+2192 dan turunannya) tidak ada di JS dan kamus; panah digambar sebagai ikon. Gerbang: `tests/gerbang-tanpa-panah.test.mjs`.
20. Tautan tidak bergaris bawah dalam keadaan diam; garis bawah hanya pada `:hover` atau `aria-sort`. Gerbang: `tests/gerbang-tanpa-garis-bawah.test.mjs`.
21. Paragraf isi rata kiri-kanan (`text-align:justify; hyphens:auto`); judul, sel tabel, dan keterangan rata kiri (`ATURAN-PEMILIK.md` L7).
22. Teks di sel tabel tidak dipotong dengan elipsis; kolom sekunder pindah ke rincian, teks bebas boleh turun baris dengan lebar terbatas (`ATURAN-PEMILIK.md` B8 dan B10).
23. Judul halaman berbentuk kalimat temuan dengan angka kunci; label berupa kata benda polos (`ATURAN-PEMILIK.md` L5).
24. Judul kelompok dan kartu satu baris; label KPI dipendekkan dan konteks pindah ke subjudul (`ATURAN-PEMILIK.md` T11). Judul kartu, tab, dan ubin memakai istilah kerja yang lazim, bukan kiasan (dibawa dari Sistem Pabrik butir 103).
25. Instruksi di layar paling banyak satu kalimat; contoh nyata berada di placeholder; keterangan yang mengulang judul atau nama dibuang (`ATURAN-PEMILIK.md` L6, L8, T19).

### Angka, satuan, tanggal

26. Semua angka tampil lewat satu formatter `angka()` di `public/i18n.js`; `toLocaleString` tidak dipakai di berkas lain. Gerbang: `tests/gerbang-i18n.test.mjs`.
27. Format angka mengikuti bahasa: Indonesia titik ribuan dan koma desimal, Inggris kebalikannya (keputusan D17). Gerbang: `tests/gerbang-i18n.test.mjs`, `tests/i18n-zh.test.mjs`.
28. Angka yang kosong atau tidak sah tampil sebagai tanda hubung, bukan nol dan bukan tebakan. Gerbang: `tests/rupiah.test.mjs`.
29. Rupiah hanya lewat `rupiah()`: "Rp 1.234", negatif "-Rp 1.234", tanpa minus nol. Gerbang: `tests/rupiah.test.mjs`.
30. Rupiah ringkas mulai 1 juta memakai juta, miliar, triliun dengan satu desimal. Gerbang: `tests/rupiah.test.mjs`.
31. Tanggal tampil "7 Nov 2026" (atau bentuk panjang), lewat `tanggal()`; bahasa Mandarin memakai bentuk tahun, bulan, hari. Gerbang: `tests/gerbang-i18n.test.mjs`, `tests/i18n-zh.test.mjs`.
32. Jam 24 jam dan bertanda WIB; hari dihitung menurut zona WIB.
33. Satuan selalu tertulis di samping angka; pada angka besar satuan ditulis kecil (sekitar 40 persen ukuran angka).
34. Kurs hanya dari `public/inti/kurs.js` dan sama di semua rumus (keputusan E-42). Gerbang: `tests/kurs-satu-sumber.test.mjs`.
35. Angka utama nasional mengikuti Laporan Kinerja Ditjen EBTKE; sumber lain tampil sebagai pembanding bernama (keputusan E-15, E-36, E-42). Gerbang: `tests/gerbang-konsistensi-data.test.mjs`.
36. Jumlah dan MW proyek di semua layar berasal dari satu daftar lewat `public/inti/agregat_proyek.js`; batal dan tertunda tidak masuk jumlah utama; ton per hari tidak dijumlahkan sebagai MW (keputusan E-37). Gerbang: `tests/gerbang-konsistensi-data.test.mjs`, `tests/proyek_terpadu.test.mjs`.
37. Kapasitas terpasang, rencana, dan potensi tidak dijumlahkan menjadi satu angka (`DESIGN-SYSTEM.md` 6.4).
38. Angka turunan hitungan platform berlabel `EST` dengan cara menghitungnya; angka yang diumumkan sumber tidak diberi EST.
39. Tiap angka yang tampil punya sumber, tanggal, dan tingkat bukti (`ATURAN-PEMILIK.md` D1; kata pemilik lewat keputusan E-16: angka tanpa sumber tetap tampil dengan label).
40. Tiap total membawa penyebut jujur, misalnya "87 dari 312 baris"; hitungan ringkas sama dengan panjang berkas datanya (itu bagian yang diperiksa gerbang). Penyebutnya juga tertulis di layar, bukan hanya benar di data (`DESIGN-SYSTEM.md` 6.2). Gerbang: `tests/gerbang-konsistensi-data.test.mjs`.
41. Skor, kuadran, dan hitungan berasumsi yang belum diuji berpil `Hipotesis` dengan cara menghitung terbuka (keputusan C-16 dan E-19).
42. Perbandingan periode selalu periode yang sama panjang dan sebanding (`ATURAN-PEMILIK.md` G10).

### Tata letak dan ruang

43. Tidak ada elemen dempet: kartu tidak menempel atau menimpa tepi kepala halaman, ada jarak antar baris, isi tidak menempel tepi wadah (`ATURAN-PEMILIK.md` T1).
44. Jarak antar kartu memakai `--gap` (12 px); gutter halaman `--gut` 16, 24, 32 px; lebar maksimum `--maks` 1600 px. `ATURAN-PEMILIK.md` T2 menulis 16 sampai 24 px; kode dan `DESIGN-SYSTEM.md` 2 yang dipakai.
45. Kartu satu baris sama tinggi; tidak ada ruang kosong di kanan atau kolom kosong. Kolom tak berisi membuat tata letak jadi satu kolom (`ATURAN-PEMILIK.md` T3, T6, T12).
46. Kepala halaman berbentuk sama: `h1` berada di dalam `.jm-kh` dengan eyebrow berikon. Gerbang: `tests/gerbang-kepala-halaman.test.mjs`.
47. Sisi kanan kepala halaman tidak kosong: berisi ubin angka, gambar, atau kartu fakta (pemilik 8 Nov 2026). Gerbang: `tests/gerbang-kepala-halaman.test.mjs`.
48. Kartu konten berkepala exhibit (`.jm-ex-hd` atau `exHtml()`), bukan judul `h2` polos; tiap bagian punya kartu sendiri (`ATURAN-PEMILIK.md` T8 sampai T10). Gerbang: `tests/gerbang-kepala-kartu.test.mjs`.
49. Judul bagian dan kontrol urut atau pilih tidak melayang sendiri; selalu di dalam kartu atau kepala exhibit (`ATURAN-PEMILIK.md` T7).
50. Di 1440, 1280, dan 375 sampai 390 px tidak ada gulir ke samping halaman; yang meluap jadi kolom sendiri (`ATURAN-PEMILIK.md` T24, T25).
51. Halaman memakai kepala situs bersama dan menu dari satu registri; tidak ada halaman berpalet atau berkepala sendiri. Gerbang: `tests/gerbang-layar-statis.test.mjs`, `tests/gerbang-peta-situs.test.mjs`.
52. Sebuah halaman paling banyak enam tab; bagian pendamping dilipat, daftar panjang berpaginasi (keputusan E-41).
53. Kartu rincian, lembar, dan dialog mengikuti tinggi isinya; tanpa label bagian yang mengulang judul (`ATURAN-PEMILIK.md` T20). Kaki pop-up dengan lebih dari satu tombol: sebaris, sama lebar, ujung ke ujung (T23).

### Kontrol dan navigasi

54. Deretan tab, segmen, dan pilihan selalu ujung ke ujung, lebar sama, rata tengah; berlaku juga di dalam kartu (`ATURAN-PEMILIK.md` K1, aturan nomor satu); tiap tombol di deretan berikon (K5, belum dijaga uji). Gerbang: `tests/gerbang-ujung.test.mjs`.
55. Pilihan lebih dari tiga dibagi beberapa baris yang tetap rata penuh, tinggi minimal 44 px, teks tidak terpotong (`ATURAN-PEMILIK.md` K2).
56. Yang terpilih ditandai jelas dengan warna merek dan `aria-selected` atau `aria-current`, bukan cincin atau warna pudar (`ATURAN-PEMILIK.md` K3 meminta pil `--brand` bertulisan putih; menu kepala begitu, `.jm-tab` memakai garis dan teks aksen, subnav menambah latar `--soft-hijau`).
57. Deretan `role="tablist"` bisa dipindah dengan panah, Home, End, dari satu pendengar bersama di `public/inti/umum.js`.
58. Tiap item menu punya ikon berbeda yang ada di sprite dan label tiga bahasa (pemilik 8 Nov 2026). Gerbang: `tests/gerbang-peta-situs.test.mjs`, `tests/gerbang-ikon-nav.test.mjs`.
59. Tiap halaman punya tepat satu rumah di `public/inti/peta_situs.js`; menu, subnav, remah roti, dan pencarian membacanya (keputusan E-05). Gerbang: `tests/gerbang-peta-situs.test.mjs`, `tests/remah.test.mjs`.
60. Alamat lama dialihkan 301 ke tab baru dengan query dipertahankan (keputusan E-06; `ATURAN-PEMILIK.md` Y8). Gerbang: `tests/rute-gabung.test.mjs`.
61. Tiap tautan internal menuju halaman yang ada. Gerbang: `tests/gerbang-tautan-internal.test.mjs`.
62. Semua halaman bertaut: nama pemilik, penerbit, dan provinsi dicetak sebagai tautan lewat `public/inti/tautan.js`, rincian memasang panel Terkait (pemilik 8 Nov 2026). Gerbang: `tests/gerbang-bertaut.test.mjs`.
63. Tiap `<select>` berikon lewat `data-ikon` (pemilih bercari di `public/inti/pilih.js`); select asli harus menyatakan `data-asli`. Gerbang: `tests/gerbang-pilih.test.mjs`.
64. Tombol ikon polos tanpa garis, kotak, atau latar; tiap tombol ikon punya `aria-label` dan `title` (`ATURAN-PEMILIK.md` K6 dan bentrok X5).
65. Aksi berupa ikon bertooltip, bukan tombol bertulisan; dua aksi berbeda tidak memakai ikon sama (`ATURAN-PEMILIK.md` K7; dibawa dari Sistem Pabrik butir 101).
66. Sasaran sentuh paling kecil 44 px; area klik diperluas tanpa kotak terlihat (`--target`).
67. Daftar panjang memakai paginasi bernomor dari `paginasiHtml`; tidak ada tombol halaman buatan sendiri. Gerbang: `tests/gerbang-paginasi.test.mjs`.
68. Tidak ada tombol "Tampilkan lagi", "lebih banyak", atau "lebih sedikit" (pemilik). Gerbang: `tests/gerbang-paginasi.test.mjs`.
69. Panel mengambang di atas peta bisa digeser, diubah ukurannya, dan posisinya diingat (`geserPanel`). Gerbang: `tests/gerbang-panel-geser.test.mjs`.
70. Konfirmasi yang merusak menyebut dampaknya (jumlah data) dan menawarkan unduhan dulu (`ATURAN-PEMILIK.md` K18).

### Tabel

71. Semua tabel data memakai satu kelas `.jm-tabel` dari `public/inti/jm.css` di dalam `.jm-gulir` (`ATURAN-PEMILIK.md` B1).
72. Kepala tabel satu gradien merek, rata tengah, garis aksen di bawah, tanpa kapital penuh (keputusan D21).
73. Kolom label rata kiri, angka rata kanan `tabular-nums`, baris total sejajar kolom angkanya (keputusan D21; bentrok X2 dan butir B15 di `ATURAN-PEMILIK.md`).
74. Tabel di HP berubah jadi kartu: tiap sel membawa `data-label` (atau `data-l`) sebagai nama kolomnya.
75. Zebra halus, hover lembut, garis bawah tipis; warna zebra dari token `--surface` (`ATURAN-PEMILIK.md` B3).
76. Semua kolom bisa diurutkan lewat kepala kolom ber-`aria-sort`; tabel berhalaman mengurutkan seluruh data sebelum dipotong (`ATURAN-PEMILIK.md` B4).
77. Cari di tabel admin tidak peka huruf besar dan diakritik dan memaafkan salah ketik kecil. Gerbang: `tests/admin-tabel.test.mjs`.
78. Saringan: satu kolom berarti ATAU, antar kolom berarti DAN; hitungan faset mengabaikan saringan kolomnya sendiri. Gerbang: `tests/admin-tabel.test.mjs`.
79. Keadaan tabel (cari, saring, urut) tersimpan di alamat dan bertahan saat dibagikan. Gerbang: `tests/admin-tabel.test.mjs`.
80. Kode dan nama jadi satu kolom (lencana kode plus nama pendek); identitas dua baris boleh berupa nama tebal dan meta kecil (`ATURAN-PEMILIK.md` B11, B14).
81. Tabel tidak digeser ke samping di 1280 px; kolom sekunder pindah ke rincian. Gulir `.jm-gulir` hanya cadangan layar sempit (`ATURAN-PEMILIK.md` B8, B9).
82. Tabel kosong tetap digambar: kepala kolom dan satu baris keterangan; kartu kosong besar hanya untuk layar non-tabel (`ATURAN-PEMILIK.md` B13 dan X6).
83. Nilai kosong di sel ditulis tanda hubung redup bertooltip, bukan "belum tersedia" (`ATURAN-PEMILIK.md` B12).
84. Tiap penyebutan regulasi punya ikon unduh PDF dan tautan sumber lewat `unduhRegHtml()` (pemilik 7 Nov 2026). Tabel dokumen lain juga punya ikon unduh dan tautan sumber di barisnya (`ATURAN-PEMILIK.md` B5).
85. Grup wilayah di bawah provinsi (kabupaten, kecamatan) lahir tertutup; pencarian boleh membukanya (`ATURAN-PEMILIK.md` K13).

### Grafik dan figur

86. Data disajikan sebagai grafik sungguhan (batang atau kolom dengan nilai), bukan baris teks berjarak lebar (`ATURAN-PEMILIK.md` G1). Angka ditulis di grafik, termasuk nilai kecil (G3).
87. Satu mesin grafik untuk seluruh situs (`public/grafik.js`, `public/inti/analisis_grafik.js`, `public/inti/analisis_konsultan.js`); grafik dipilih menurut pesan (keputusan E-35).
88. Donat banyak irisan, sumbu ganda, dan radar tidak dipakai (keputusan E-35).
89. Grafik bertooltip saat hover, sentuh, dan fokus papan ketik; pembanding rata-rata kelompok muncul di tooltip (`public/inti/tip_grafik.js`). Kursor `help` tidak dipakai (`ATURAN-PEMILIK.md` I9). Gerbang: `tests/gerbang-grafik-tooltip.test.mjs`, `tests/grafik_sebar.test.mjs`.
90. Grafik digambar ulang menurut lebar wadah dengan teks minimal 12 px. Gerbang: `tests/grafik_lebar.test.mjs`.
91. Teks nilai batang tidak keluar dari bidang gambar. Gerbang: `tests/grafik-batang.test.mjs`.
92. Tidak ada batang progres bertumpuk di atas lintasan abu-abu; pakai pil berlabel titik warna atau grafik batang sungguhan (`ATURAN-PEMILIK.md` G4). Gerbang: `tests/gerbang-tanpa-progress.test.mjs`.
93. Grafik menolak angka kosong, negatif, dan NaN; provinsi tanpa data disebut, tidak digambar nol.
94. Treemap menyetarakan luas dengan nilai, tidak tumpang tindih, dan menolak tautan berbahaya. Gerbang: `tests/treemap.test.mjs`.
95. Grafik di pusat pengetahuan dihitung dari berkas data platform, bukan angka diketik di kode (keputusan E-33).
96. Tiap grafik punya padanan tabel atau daftar teks untuk pembaca layar (`DESIGN-SYSTEM.md` 10).
97. Judul grafik menyebut temuan dan angkanya; keterangan menyebut cakupan, satuan, tahun, dan sumber (`GAYA-TULIS.md` butir 3). Di kartu insight kalimat temuan mendahului bukti dan angka kunci diwarnai sesuai makna (`ATURAN-PEMILIK.md` G5, G6).

### Peta

98. Peta penuh selebar wadah; panel dan daftar mengambang atau laci, bukan kolom kosong berisi petunjuk (`ATURAN-PEMILIK.md` P1).
99. Lapisan peta punya id unik, label, deskripsi, ikon di kamus, dan adapter terdaftar; menu memuat peta dengan ikon unik.
100. Peta utama memakai panel geser dan tanpa teks tertanam.
101. Batas Indonesia dan peredaman luar wilayah dipasang dari satu modul `public/inti/peta_indonesia.js`; warnanya dari token.
102. Titik tidak digambar tanpa garis provinsi atau peta dasar; zoom awal pas ke data (`ATURAN-PEMILIK.md` P3, P4).
103. Koordinat yang jauh di luar provinsinya atau dihitung dua kali ditolak; titik terkoreksi tidak menimpa titik sumber (`ATURAN-PEMILIK.md` P7).
104. Tiap negara berbendera, tiap provinsi berlambang, tiap organisasi berlogo bila logo resminya ada; tanpa logo tidak dibuat logo karangan (`ATURAN-PEMILIK.md` P5, keputusan C-15).
105. Lapisan OSM membawa atribusi ODbL di peta.

### Gambar, logo, dan foto

106. Ikon aksi bergaya garis (Fluent atau Lucide), satu keluarga, dari sprite `public/img/ikon.svg`, ukuran 16 sampai 24 px; tanpa pustaka ikon baru (`ATURAN-PEMILIK.md` I1). Sprite tanpa id ganda dan tidak di-cache panjang, supaya ikon baru langsung tampil.
107. Logo organisasi dari situs resmi entitasnya, disimpan di aset situs atau R2, bisa dihapus atas permintaan (keputusan C-15).
108. Daftar logo organisasi di kode sama dengan isi folder logo; logo pemilik sistem data utama ada berkasnya. Gerbang: `tests/s-layar-logo.test.mjs`, `tests/logo-pemilik.test.mjs`.
109. Foto tokoh punya kredit dan lisensi di halaman Kredit Foto; baris tanpa sumber https dan lisensi ditolak.
110. Foto berita hanya untuk berita yang ada, dilayani Worker tanpa membuka host luar di CSP. Gerbang: `tests/berita-foto.test.mjs`.
111. Gambar yang diunggah diperkecil dan dibersihkan metadata di peramban; berkas bermetadata atau bukan gambar asli ditolak server.
112. Gambar yang gagal dimuat dibuang lewat `data-galat="hapus"`, bukan atribut `onerror`, karena CSP memblokirnya. Gerbang: `tests/gerbang-tanpa-onerror.test.mjs`.
113. Gambar bertulis lebar dan tinggi supaya tata letak tidak melompat.
114. Baris "Sumber" dan kredit foto berupa ikon info yang bisa diklik (`sumberHtml()`), bukan teks panjang di bawah bagian (`ATURAN-PEMILIK.md` I6).
115. Kartu bagikan (OG) 1200 x 630 tidak membocorkan sumber internal, ringkasan, atau id; jenis orang tanpa login dapat kartu umum. Gerbang: `tests/og.test.mjs`.

### Bahasa dan tiga bahasa

116. Antarmuka tersedia Indonesia, Mandarin, dan Inggris dengan tombol ganti; bawaan Indonesia (keputusan K8 dan D10; Mandarin ada di kode `public/i18n.js`). Gerbang: `tests/i18n-zh.test.mjs`, `tests/gerbang-i18n.test.mjs`.
117. Kunci `id.json` sama dengan `en.json`, tanpa nilai kosong, dan parameter `{x}` sama; kunci `zh.json` ada di `id.json` dengan placeholder yang sama. Gerbang: `tests/gerbang-i18n.test.mjs`, `tests/i18n-zh.test.mjs`.
118. Tidak ada teks Indonesia tertanam di JS layar baru; semua lewat `t(kunci)` atau `data-i18n`, dan teks HTML awal sama dengan kamus ID. Gerbang: `tests/gerbang-i18n.test.mjs`.
119. Di layar ditulis "energi terbarukan"; "EBT" hanya dalam nama resmi, EBET hanya di teks hukum (keputusan E-07). Gerbang: `tests/gerbang-istilah.test.mjs`.
120. Sapaan "Anda" (gerbang berjalan; `DESIGN-SYSTEM.md` 7 masih menulis "kamu", kode yang menang). Gerbang: `tests/gerbang-istilah.test.mjs`.
121. Bahasa lugas tanpa kontras retoris, kata sanjung, ajakan iklan, pengantar kosong, sumber kabur, dan sisa obrolan (`GAYA-TULIS.md`). Pola yang bisa dibaca mesin ditahan sebagai utang di teks id dan en (batas 36, hanya boleh turun). Gerbang: `tests/gerbang-tulisan.test.mjs`.
122. Catatan kerja internal (cara memanen, nama berkas, "potret", "korpus") tidak tampil ke pembaca (keputusan E-38). Gerbang: `tests/gerbang-teks-internal.test.mjs`, `tests/tanpa-nama-berkas.test.mjs`.
123. Isi data yang belum punya terjemahan memakai versi Indonesia lewat `bahasaData()`, bukan `bahasa()` (keputusan D10).
124. Singkatan dan istilah teknis punya arti yang bisa dibuka (`public/inti/istilah.js`) supaya pembaca umum paham (dibawa dari Sistem Pabrik butir 110).
125. Satu hal satu nama di semua layar dan data; satu entitas satu nama baku (`GAYA-TULIS.md` butir 5, `ATURAN-PEMILIK.md` L11).

### Gerak, aksesibilitas, dan kecepatan

126. Tiap halaman punya `<html lang>`, viewport selebar perangkat, dan kepala situs. Zoom tidak dikunci (ini dilihat mata). Gerbang: `tests/gerbang-layar-statis.test.mjs`.
127. Elemen pertama yang bisa difokus adalah tautan "Lewati ke isi" di tiga bahasa. Gerbang: `tests/gerbang-aksesibilitas-dasar.test.mjs`.
128. Fokus selalu terlihat lewat `:focus-visible`; `:focus` polos tidak dipakai. Gerbang: `tests/gerbang-layar-statis.test.mjs`.
129. Lembar dan laci memakai `<dialog>` dengan `showModal()`, tanpa mengunci gulir body dan tanpa `aria-modal` buatan. Gerbang: `tests/gerbang-aksesibilitas-dasar.test.mjs`.
130. Gerak mati saat `prefers-reduced-motion`; tanpa JS atau dengan gerak dikurangi semua isi langsung tampil (`public/inti/gerak.js`). Angka yang menyesatkan selagi bergerak (tahun, pecahan kecil) tidak dianimasikan.
131. Klik tidak membekukan layar: chrome kontrol berubah seketika, render berat ditunda `nanti()`, ketik di-debounce 120 ms (`ATURAN-PEMILIK.md` K12).
132. Halaman skrip dan gaya hanya dari asal sendiri, tanpa skrip inline, `style=`, dan atribut `on*`. Gerbang: `tests/gerbang-headers.test.mjs`, `tests/gerbang-layar-statis.test.mjs`.
133. Ukuran berkas per jenis tidak boleh membengkak; batas hanya turun. Gerbang: `tests/anggaran-kinerja.test.mjs`, `tests/bangun.test.mjs`.
134. Peta, kamus istilah, dan sub-tab direktori dimuat hanya saat dipakai (keputusan E-44).
135. Muatan awal halaman di bawah ambang anggaran browser (permintaan dan byte), ambang hanya boleh turun.
136. Service worker hanya menyimpan kerangka statis; `/api/*`, halaman, dan halaman bertoken tidak pernah disimpan. Gerbang: `tests/gerbang-pwa-cache.test.mjs`.

### Formulir dan pesan

137. Isian teks dan angka memakai `public/inti/borang.js` (dialog, pembacaan nilai, tombol terkunci saat kirim); isian kosong dikirim null.
138. Label tetap terlihat di atas isian; isian tanpa wajib ditandai opsional, contoh isi di dalam kotak (`ATURAN-PEMILIK.md` L6). Pilihan status atau kondisi memakai picker berwarna atau segmen, dan tombol status tidak tampil seperti tombol aksi (`ATURAN-PEMILIK.md` K15, K19).
139. Galat ditampilkan sebagai kalimat dari katalog `galat.*`, tidak pernah pesan mentah server atau jejak tumpukan.
140. Galat tampil di dalam formulir ber-`role="alert"` di dekat tombol kirim, dan isian yang disebut mudah ditemukan.
141. Tiap aksi yang berhasil memberi tanda (toast `kabar()` atau pesan ok), tidak diam (dibawa dari Sistem Pabrik butir 225).
142. Server memeriksa ulang setiap isian; badan terlalu besar ditolak sebelum dibaca penuh.
143. Unggahan memeriksa isi berkas (tanda awal), ukuran, dan jenis di server; nama ekstensi saja tidak dipercaya. Gerbang: `tests/koreksi-bukti.test.mjs`, `tests/agenda.test.mjs`.
144. Unggah di layar lewat `unggahHtml()` dengan batas ukuran dan jenis yang tertulis di bantuan isian.
145. Koreksi data wajib memuat nilai yang benar, sumber, dan dokumen; tayang sesudah disetujui admin dan bukan oleh pengusulnya (keputusan E-22). Gerbang: `tests/koreksi-bukti.test.mjs`.
146. Kiriman tidak disetujui oleh pengirimnya sendiri di event, halaman lembaga, dan alur organisasi.
147. Keadaan memuat pakai kerangka `hantuHtml()`, kosong pakai `kosongHtml()` dengan satu aksi, galat pakai `galatHtml()` dengan tombol Coba lagi (keputusan D21). Keadaan luring juga dirancang (`ATURAN-PEMILIK.md` T26).

### Halaman profil dan rincian

148. Rincian program atau proyek tampil sebagai pop-up lebar di tengah atau halaman penuh, bukan panel samping (`ATURAN-PEMILIK.md` T21, T22).
149. Profil orang dan lembaga satu per entitas di semua tab; anggota organisasi tampil di profil organisasi dan sebaliknya (`ATURAN-PEMILIK.md` D3).
150. Daftar orang atau lembaga memakai baris ringkas: avatar 40 px, nama, satu baris meta, paling banyak dua pil (`ATURAN-PEMILIK.md` T18).
151. Kontak hanya dikirim server ke peran yang berhak, bukan disembunyikan di layar; publik tanpa surel dan telepon.
152. Riwayat penjabat publik tampil netral sebagai riwayat karier; isu sosial wajib bersumber dan memberi ruang hak jawab (keputusan K17 dan K18).
153. Yang berperkara korupsi, meninggal, atau minta keluar tidak tampil di mana pun lewat daftar tolak terpusat (keputusan D14); Tanya AI membuang potongan yang memuat nama di daftar itu.
154. Halaman rincian ikut halaman daftarnya di remah roti dan menu.
155. Fakta berbeda antar sumber ditulis keduanya, tidak dilicinkan (`DESIGN-SYSTEM.md` 6.8).

### Dashboard admin

156. Admin memakai sidebar berkelompok yang bisa dilipat dan diingat; di layar sempit pindah ke laci dialog (keputusan E-24, `public/admin.js`).
157. Satu kotak masuk untuk semua antrean, dengan hitungan yang belum ditangani. Gerbang: `tests/kotak.test.mjs`.
158. Server menolak tab admin yang tidak berhak; menu hanya menampilkan tab peran itu (`public/inti/tab_admin.js`), jadi layar bukan penjaganya. Gerbang: `tests/hak.test.mjs`, `tests/gerbang-cakupan-rute.test.mjs`.
159. Ringkasan periode admin menghitung jendela dan pembanding sama panjang, maksimal 400 hari. Gerbang: `tests/admin-ringkas-periode.test.mjs`.
160. Hanya super yang membuat akun admin atau mengangkat anggota jadi admin (keputusan D26: *"batasi pembuatan admin ke super"*).
161. Akses tabel dibatasi cakupan provinsi bagi METI Wilayah (keputusan K23); halaman adminnya setara pusat.

### Ekspor dan bagikan

162. Ekspor Excel memakai `public/inti/xlsx.js`: angka tetap angka, teks tidak menjadi rumus, tanpa pustaka dari luar.
163. CSV publik ber-BOM, pemisah titik koma, desimal koma, rumus dinetralkan (`public/inti/tabel_data.js`). CSV tabel admin ber-BOM tetapi berpemisah koma (`public/admin_tabel_rumus.js`). Gerbang: `tests/tabel_data.test.mjs`.
164. Tiap seksi bisa diunduh PNG, PDF (cetak), atau CSV lewat `aksiHtml()`, dan sitasinya membawa sumber serta tanggal.
165. Lembar poster mencetak sumber dan tanggal tiap angka dan muat di kanvas. Gerbang: `tests/poster.test.mjs`.
166. Bagikan dan sematan publik memberi atribusi dan tautan balik; halaman lain tetap menolak dibingkai. Gerbang: `tests/sematan.test.mjs`.
167. Bagikan memakai mesin bersama `bagikanHtml()` atau `aksi_ex.js`, bukan `navigator.share` buatan sendiri (`ATURAN-PEMILIK.md` K20 dan X11).
168. Teks salin identik dengan yang tampil, termasuk tanda EST hanya pada angka turunan. Gerbang: `tests/lembar.test.mjs`.

### Beda dari Sistem Pabrik

Selera umum pabrik hanya dibawa bila tidak bentrok. Baris di bawah TIDAK berlaku di METI.

| Hal | Pabrik | METI | Dasar |
| --- | --- | --- | --- |
| Palet | Navy di kepala halaman dan kepala tabel, latar hampir putih | Hijau METI, biru langit, lime | E-08, `public/inti/tema.css` |
| Gradien | Warna solid, tanpa gradasi hias | Kepala tabel dan kepala kartu exhibit bergradien halus | D21, `public/inti/jm.css` |
| Jarak antar kartu | 10 px | `--gap` 12 px | `tema.css`, `DESIGN-SYSTEM.md` 2 |
| Huruf | Inter isi dan Plus Jakarta Sans judul | Inter untuk judul dan isi | `tema.css` |
| Ikon | Tidak pernah dibungkus lingkaran berlatar | Ikon penegas boleh berlingkaran lembut; tombol ikon tetap polos | `DESIGN-SYSTEM.md` 8 |
| Tombol Salin | Dilarang, tautan dibuka atau dikirim WA | Ada salin tautan dan salin kutipan untuk sitasi | `public/inti/komponen.js`, `public/inti/aksi_ex.js` |
| Ringkasan di atas layar | Tanpa ubin angka paling atas | Kepala halaman membawa ubin angka, gambar, atau fakta | `tests/gerbang-kepala-halaman.test.mjs` |
| Chip "Semua" | Strip status tanpa tombol Semua | Chip saringan punya "Semua" | `DESIGN-SYSTEM.md` 6.7 |
| Isian angka | Titik ribuan tampil saat diketik, tanpa `type="number"` | Isian angka `type="number"` di `borang.js` | `public/inti/borang.js`; ubah bila pemilik meminta |
| Pemilih periode | Satu komponen periode di semua layar bertanggal | Tidak ada komponen periode bersama; tiap modul memakai saringan sendiri | belum diputus |
| Tabel kosong dan kartu kosong | Kartu tanpa data satu baris tertutup | Tabel kosong tetap tampil dengan kepala kolom; bagian tanpa isi boleh disembunyikan | X6 `ATURAN-PEMILIK.md`, D21 |
| Tombol data contoh | Dilarang | Dilarang juga (kesamaan) | K15 |
| Bahasa | Satu bahasa | Indonesia, Mandarin, Inggris | K8, `public/i18n.js` |

## Resep halaman baru

Halaman baru dirakit dari komponen di `public/inti/`. Fitur, layar, atau tabel yang tidak tertulis di paket perencanaan tidak dibuat; bila dokumen kurang atau bertentangan, berhenti dan tanya pemilik (`KEPUTUSAN-METI.md`). Katalog komponen lengkap ada di BP-07.

| Yang dibutuhkan | Pakai | Jangan |
| --- | --- | --- |
| Rangka halaman | `mulaiHalaman()` dari `inti/kepala.js`, `<header class="top">` | kepala, menu, atau kaki sendiri |
| Rumah di menu | satu butir di `SITUS`, `inti/peta_situs.js` | tautan lepas di halaman lain |
| Subnav dan remah roti | otomatis oleh `mulaiHalaman()` (`subnavHtml`, `remahHtml`) | menulis sendiri |
| Halaman modul energi | `halamanModul()` atau `kepalaModul()` dan `tabModul()` dari `inti/modul.js` | rangka tab sendiri |
| Halaman gabungan | `tabHalaman()` dan `pasangSekali()` dari `inti/tab_halaman.js` | tab tanpa hash |
| Kepala halaman | `.jm-kh` dengan `khUbin()`, `khSisi()`, `khFaktaHtml()` dari `inti/kh.js` | `h1` telanjang |
| Kartu bagian | `exHtml()` dari `inti/komponen.js` | `div` atau `h2` sendiri |
| Bilah cari dan saring | `cariHtml`, `pilihHtml`, `hapusHtml`, `hitungHtml` dari `inti/komponen.js` | select atau input gaya sendiri |
| Tab dalam halaman | `.jm-tab` dengan `role="tablist"`, `tabTautan()` | deretan rata kiri |
| Tabel publik | `table.jm-tabel` di `.jm-gulir`, tiap `td` ber-`data-label` | tabel polos |
| Tabel admin | `pasangTabel()` dari `public/admin_tabel.js` | cari, saring, dan CSV sendiri |
| Paginasi | `paginasiHtml`, `navLokal`, `pasangLokal`, `perLayar`, `sorotHalaman` dari `inti/paginasi.js` | tombol halaman atau "Tampilkan lagi" |
| Pilihan tampilan Daftar atau Kartu | `pasangTampilan()` dari `inti/tampilan.js` (pilihan diingat per halaman), pil saring berhitungan `.jm-pils` dan `.jm-pilh` dari `inti/tampilan.css` | tombol tampilan atau pil berhitungan gaya sendiri per halaman |
| Angka, tanggal, rupiah | `angka()`, `tanggal()` dari `i18n.js`; `rupiah()` dari `inti/umum.js` | `toFixed` untuk tampilan, `toLocaleString` |
| Teks | `t(kunci)` di `public/i18n/*.json`, `data-i18n` | teks Indonesia di JS |
| Isian ke HTML | `esc()` | `${}` mentah (dijaga `tests/gerbang-innerhtml.test.mjs`) |
| Ikon | `ikon(nama)` dari sprite, `ikonTek` dan `pilTek` (`inti/ikon_tek.js`), pil status `.jm-pil` | emoji, pustaka ikon baru |
| Tautan entitas | `tautProyek`, `tautOrg`, `tautOrang`, `tautRegulasi`, `tautProvinsi` dari `inti/tautan.js` | nama polos |
| Sambungan | `terkaitHtml(jenis, id)` | daftar terkait buatan tangan |
| Sumber dan bukti | `sumberHtml()` (`inti/komponen.js`); `buktiHtml()`, `estPil()`, `hipPil()` (`inti/bukti.js`) | teks sumber panjang |
| Keadaan | `hantuHtml`, `kosongHtml`, `galatHtml`, `pesanHtml` dari `inti/umum.js` | spinner penuh layar, pesan mentah |
| Panggil server | `api()` dari `inti/umum.js` | `fetch` tanpa header `x-pb` untuk tulis |
| Grafik | `grafik.js` (`kolom`, `batang`, `dumbbell`, `garis`, `treemap`, `sebar`, `gantt`) atau `grafikHtml()` | pustaka grafik baru |
| Peta | `muatMapLibre()` (`inti/maplibre.js`), `inti/peta_indonesia.js`, `geserPanel()` (`inti/panel_geser.js`) | peta atau panel baku sendiri |
| Formulir | `jendelaBorang()`, `medanHtml()` (`inti/borang.js`); `unggahHtml()` (`inti/unggah.js`) | dialog buatan sendiri |
| Aksi seksi | `aksiHtml()` (`inti/aksi_ex.js`); `bagikanHtml()`, `unduhRegHtml()` (`inti/komponen.js`) | `navigator.share` sendiri |
| Unduh Excel | `buatXlsx()` dari `inti/xlsx.js` | pustaka dari luar |
| Klik berat | chrome dulu, isi lewat `nanti()`, ketik lewat `debounce()` | render sinkron di handler |

Urutan langkah:

- Langkah 1: baca `AGENTS.md`, `KEPUTUSAN-METI.md` bagian E, dan butir selera di bab ini; pastikan halaman itu memang diminta.
- Langkah 2: buka halaman yang paling mirip (rujukan poskokarhutla untuk anatomi, lalu halaman METI padanannya) dan tiru strukturnya (`ATURAN-PEMILIK.md` T14, T15).
- Langkah 3: tentukan rumahnya di `peta_situs.js` (kelompok, subkelompok, ikon unik, label `ps.h.*` tiga bahasa) dan lapis aksesnya di `public/inti/lapis.js`.
- Langkah 4: siapkan data: potret JSON bersumber lewat `scripts/pipa/`, atau rute di `src/` yang lewat `src/hak.js`. Rute tanpa sesi harus masuk daftar publik (D24) dan `tests/e2e/cakupan.json`.
- Langkah 5: rakit dari tabel di atas. Bila komponen bersama kurang, ubah komponennya, bukan membuat versi sendiri.
- Langkah 6: tulis kamus `id`, `en`, `zh`; jalankan `node scripts/mesin/periksa_tulisan.mjs`.
- Langkah 7: jalankan `npm run uji` sekali untuk bagian yang tersentuh, lalu buka di 1440 dan 390 px, terang dan gelap, ID dan EN, data berisi dan kosong.
- Langkah 8: tinjauan terpisah (`AGENTS.md` §5) dan, untuk klik, tab, urut, atau paginasi baru, agent `inp-reviewer`.
- Langkah 9: teguran pemilik sesudahnya menjadi butir baru berikut gerbang atau alasan di `tests/buku-peta.json`.

## Standar tabel

Dipakai untuk semua tabel data. Butir selera bab Tabel adalah rincian penegakannya.

- Kolom label paling kiri (nomor urut boleh di depannya, abu); aksi paling kanan.
- Kepala tabel gradien merek, teks putih, rata tengah, tanpa kapital penuh, judul kolom satu baris.
- Angka rata kanan `tabular-nums`; satuan di kepala kolom atau kolom terpisah; rupiah lewat `rupiah()`.
- Semua kolom bisa diurutkan; kosong selalu di bawah; tabel berhalaman mengurutkan data penuh dulu.
- Cari di atas tabel; saringan satu kolom ATAU, antar kolom DAN; keadaan tersimpan di alamat.
- Paginasi `paginasiHtml`; di ponsel paling banyak 8 baris per halaman (`perLayar`).
- Kosong: kepala kolom tetap, satu baris keterangan dan satu aksi.
- Di HP tiap baris jadi kartu dengan nama kolom dari `data-label`.
- Ekspor CSV ber-BOM, rumus dinetralkan: tabel publik berpemisah `;`, tabel admin berpemisah koma. Excel dari `buatXlsx`; ekspor seksi menambah lembar Sumber (`public/inti/aksi_menu.js`).
- Sel tanpa angka kredibel berisi tanda hubung, bukan nol; sel turunan membawa EST.

## Pola data dan angka

- Tiga konsep inti: `entitas`, `fakta`, `ikatan` (D5). Fakta dan ikatan wajib `sumber_url`, `tanggal_periksa`, `tingkat_bukti`; tanpa itu ditolak pipa dan `hak.js` untuk semua peran (`tests/hak.test.mjs`).
- Layar membaca potret JSON; D1 hanya untuk tulis dan hak (D2). Akses D1 hanya lewat `src/hak.js` dan `src/hak/` (`tests/gerbang-d1.test.mjs`).
- Proyek disimpan sebagai `entitas` jenis `proyek`; satu pembangkit satu baris; batal dan tertunda tidak masuk jumlah utama; penyimpanan dan nuklir dihitung terpisah (E-37).
- Angka utama nasional: Laporan Kinerja Ditjen EBTKE; HEESI, IRENA, Ember, OWID sebagai pembanding bernama (E-36). Perbandingan antarnegara satu sumber internasional. Laju historis: selisih ujung dibagi jumlah tahun.
- Komitmen dan kurs satu sumber: `public/inti/kurs.js` (E-42).
- Regulasi: hanya yang menyentuh energi, teksnya disimpan dengan status berlaku dan relasi mencabut atau mengubah (K22, E-43).
- Laporan lembaga masuk Pustaka sebagai fakta beratribusi; PDF, sampul, dan logo laporan tidak disimpan (E-39).
- Data dari 1001startup: hanya fakta dan tautan sumber primer, tanpa teks, estimasi, atau logo (D15, C-13).
- Data contoh fiktif hanya fixture uji dan seed lokal, tidak pernah lewat tombol (K15).
- Status berpindah dan putusan tercatat di `jejak`; jejak tidak bisa diubah (`tests/hak.test.mjs`).
- Repo publik: tanpa rahasia, data pribadi, atau `account_id`; data pribadi hanya di lapis yang berhak.
- Waktu memakai WIB; tanggal disimpan `YYYY-MM-DD`, waktu detik unix (`public/inti/borang.js`, tampil lewat `public/i18n.js`).

### Perlu dicek

- Gaya tulis: `tests/gerbang-tulisan.test.mjs` masih membawa utang 36 pelanggaran; kamus zh tidak dipindai.
- `ATURAN-PEMILIK.md` K3 (pilihan terpilih berupa pil `--brand`) belum diikuti `.jm-tab`.
- Kontras 3:1 untuk status dan batas kontrol belum diuji mesin.
- CSV tabel admin berpemisah koma, CSV publik titik koma; belum diputus mana yang diseragamkan.
- Komentar `public/inti/tema.css` menyebut `tests/gerbang-kontras-aksen.test.mjs` yang tidak ada; yang menjaga adalah `tests/gerbang-aksesibilitas-dasar.test.mjs`.
- `DESIGN-SYSTEM.md` masih menyebut Poppins, sapaan "kamu", pita draf, dan beberapa gerbang (`gerbang-token-meti`, `gerbang-kontras`, `direktori-seg`) yang tidak ada dengan nama itu. Kode yang menang.
- Apakah daftar tolak (D14) disaring di semua lapis tampilan, belum ada uji selain Tanya AI.

## Riwayat

Kronologi dari `KEPUTUSAN-METI.md`, riwayat commit, dan `CHANGELOG.md`. Commit berjudul "gas" dilewati.

### 7 Nov 2026

1. Pemilik memutus platform, porting dari Direktori Jaringan Kebencanaan, Cloudflare, gaya METI, dan paket perencanaan (K1 sampai K14); riset R1 sampai R12 ditulis.
2. Paket rencana selesai: Grand Design, PRD, ALUR, ALGORITMA, DESIGN-SYSTEM, KEAMANAN-PRIVASI, RENCANA-UJI, tiket.
3. K15 (tanpa dummy), K16 (kepakaran), K17 (arah strategis), K18 (fitur), K19 (pendaftaran dan kelompok), K20 (bukti agenda).
4. Kerangka F0 dibangun: armada agen, migrasi 0001 sampai 0008, port direktori dengan peta MapLibre; data asli tayang di domain `direktori.metiires.or.id`.
5. D19: seluruh situs wajib masuk; CSP dirapatkan agar deploy lolos batas 2.000 karakter.

### 8 Nov 2026

1. D20: pendaftaran mandiri dengan persetujuan admin dan iuran.
2. Menu disusun tujuh kelompok, halaman tumpang tindih digabung, pengalihan 301 pertama.
3. Data strategis: target bauran, kelistrikan 38 provinsi, atlas surya, kawasan industri, transmisi, data Global Energy Monitor; modul teknologi per energi.
4. Poppins diganti Inter di seluruh situs; halaman masuk dan beranda dirombak; Mandarin sebagai bahasa ketiga.
5. Angka ringkas dihitung dari data tayang lewat satu sumber; uji asap live menjadi langkah sesudah tiap tayang.

### 9 Nov 2026

1. Portal otorisasi dua kunci: sekretariat memasukkan, pengurus mengesahkan.
2. Roadmap dengan suka dan komentar; klaim entri orang oleh akun.
3. Galat 500 saat masuk dengan surel tak terdaftar diperbaiki.

### 11 Nov 2026

1. K21 sampai K26 (bot panen, teks peraturan, METI Wilayah, tier anggota, dua belas program, penyempurnaan) dan D21 sampai D25.
2. Teks 571 peraturan energi terbarukan masuk repo sebagai Markdown per pasal.
3. Empat bug sedang diperbaiki (sapu cron, batas badan permintaan, klaim sendiri, sesi super); uji cakupan semua rute API.
4. Buku Pegangan Utama versi HTML terbit.

### 19 sampai 23 Nov 2026

1. 19 Nov: skrip klien dimodernkan mengikuti panduan platform web; alur desain menuntut itu (`AGENTS.md` bagian 5).
2. 23 Nov: agenda diperbarui di Kalender.

### 24 dan 25 Nov 2026

1. D-KJ: Kembaran Jaringan di `/jaringan` dari data publik (statistik PLN, OSM, Ember).
2. D-KJ2: tata letak aplikasi peta layar penuh.
3. Lapisan rencana pembangkit, kawasan beban, proyeksi RUPTL, gangguan, tarif.

### 1 dan 2 Des 2026

1. Audit keamanan gelombang 1: rilis bergerbang, cadangan D1, aksesibilitas inti; uji peramban Playwright masuk CI.
2. Gelombang 2 sampai 5: profil pendana, skor proyek macet (hipotesis), akun organisasi, sikap resmi METI, PWA, TOTP, survei.
3. `src/hak.js` dipecah menjadi pintu tipis dan modul per domain di `src/hak/`.

### 24 Des 2026

1. Bagian E, E-01 sampai E-22: platform resmi METI, ringkasan publik, menu sepuluh kelompok, beranda baru, percepatan terbit ke `dist/`, koreksi dan setoran bersetuju admin.
2. Tiga belas halaman energi satu kerangka; lima analisis besar; 120 pertanyaan ruang analisis; 24 kalkulator.
3. Tabel ponsel menjadi kartu, satu menu unduh dan kutip, kontras dua tema, teks layar tanpa nama berkas.
4. Pengetatan keamanan (TOTP admin, pendaftaran tanpa bocor surel), bot WhatsApp, pantauan kesehatan.
5. Data: proyek kembar dilebur, berita diperbarui, titik peta di luar provinsinya ditarik.

### 25 Des 2026

1. Fitur organisasi: halaman lembaga, koreksi berbukti, kotak masuk, diskusi, pemungutan suara, ruang kerja, trafik, kelompok kerja, buku kas, event usulan, pusat data pasar, halaman kebutuhan.
2. Pusat pengetahuan (8 buku), grafik dan diagram, daftar periksa bertenggat, alat hitung, 14 bentuk grafik strategi (E-32 sampai E-35).
3. E-36 sampai E-45: angka ESDM 2025, satu daftar proyek, teks internal disembunyikan, laporan lembaga di Pustaka, isian bersumber, enam tab, basis regulasi dibersihkan, muatan dipotong.
4. 20 alat hitung di `/hitung`, alat dan denah 3D, media anggota beredaksi, sertifikasi, dashboard admin (D26).
5. Audit kelola akun: reset, ganti surel, dan nonaktif menang atas login yang sedang berjalan.
6. Cabang GitHub digabung dengan kerja lokal; buku pegangan ini disusun.

## Riwayat revisi

| Revisi | Tanggal | Ringkasan perubahan | Disetujui |
| --- | --- | --- | --- |
| 00 | 7 Nov 2026 | Buku Pegangan Utama versi HTML pertama (`buku-pegangan-utama.html`), diperbarui 11 Nov | Pemilik (arah), induk (isi) |
| 01 | 25 Des 2026 | Disusun ulang menjadi BP-00 sampai BP-10 meniru bentuk Buku Pegangan Sistem Pabrik; keputusan E masuk, yang digantikan ditandai | Menunggu tinjauan pemilik |
