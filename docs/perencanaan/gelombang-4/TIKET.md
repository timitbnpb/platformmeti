# TIKET: gelombang 4 dan 5

Dokumen terakhir dalam rantai modul ini. Mengatur siapa, apa, dan kapan; isi teknis ada di dokumen di atasnya (`KEPUTUSAN`, `PRD`, `ALUR`, `ALGORITMA`, `DESAIN-TEKNIS`, `KEAMANAN-PRIVASI`, `RENCANA-UJI`). Aturan umum mengikuti `docs/perencanaan/TIKET.md` §1 dan `AGENTS.md`.

## 0. Aturan semua tiket

1. Satu tiket = satu commit, dikerjakan urut dalam seri, satu pemilik per berkas. Sub-agent tidak commit, push, atau deploy; induk yang commit.
2. Selesai = perintah **Bukti** keluar 0 lokal, pemeriksa wajib tanpa temuan tinggi, dan untuk tiket layar: tangkapan 1440 dan 375 terang dan gelap serta tautan `http://localhost:<port>/<halaman>` di laporan (G-7).
3. Tiket yang menyentuh `src/**` memakai `hak.js` (G-4); tiap rute baru masuk `tests/e2e/cakupan.json` di tiket yang sama.
4. Tiket tanpa kode jawaban pemilik (kolom Tahan) tidak dibuka; pekerjaan lain jalan dengan bawaan. Bila bawaan berubah karena jawaban, tiket terkait dibuka ulang oleh induk.
5. Model: pengerja Sonnet, pemeriksa pola Haiku, induk Opus (`AGENTS.md` §1.3).
6. Pemilik = agent roster: `worker`, `layar`, `pipa`, `migrasi`, `gerbang` (dan `induk` untuk dokumen induk).
7. Singkatan Bukti: `UJI` = `npm run uji`; `T:<berkas>` = `node --test tests/<berkas>`; `GER` = `node --test tests/gerbang-*.test.mjs`.
8. Ukuran: S kurang dari setengah hari, M sekitar satu hari, L lebih dari satu hari (pecah bila bisa).

## 1. Peta seri dan urutan

| Seri | Fitur | Gelombang | Bergantung pada |
| --- | --- | --- | --- |
| 0xx | prasyarat | 4 | tidak ada |
| 1xx | 65 akun perusahaan | 4 | 0xx |
| 2xx | 68 perkenalan | 4 | 0xx |
| 3xx | 70 statistik keanggotaan | 4 | 0xx |
| 4xx | 57 rekonsiliasi | 4 | 0xx |
| 5xx | 71 peringatan macet | 4 | 0xx |
| 6xx | 84 kalender konsultasi | 4 | 0xx |
| 7xx | 85 sikap resmi | 4 | 0xx |
| 8xx | 81 banding peraturan | 4 | 0xx |
| 10xx | 74 pencocok pendana | 5 | 2xx (perkenalan), 5xx tidak |
| 11xx | 80 klub pembeli | 5 | 1xx (hak organisasi), 3xx (anon.js) |
| 12xx | 90 lembar fakta | 5 | 4xx (angka rujukan) |
| 13xx | 91 beranda per peran | 5 | 1xx, 2xx, 3xx, 5xx, 6xx |
| 14xx | 94 tur | 5 | 13xx (jalur peran) |
| 15xx | 100 apa yang baru | 5 | 14xx (migrasi 0049) |
| 16xx | 96 PWA | 5 | tidak ada |
| 17xx | 66 KTA di ponsel | 5 | 16xx |
| 9xx | dokumen induk | setelah persetujuan pemilik | Q terkait |

Seri 1xx sampai 8xx saling lepas kecuali yang tertulis; dapat dikerjakan paralel (maksimal 5 agent, satu pemilik per berkas, `worktree` per agent).

## 2. Prasyarat

| ID | Judul | Berkas | Kriteria terima | Bukti | Tergantung | Pemilik | Uk |
| --- | --- | --- | --- | --- | --- | --- | --- |
| G45-001 | Gerbang skema gelombang 4 | `tests/gerbang-skema-gelombang4.test.mjs` | merah bila ada migrasi bernomor 0045 ke atas tanpa berkas uji skema yang namanya memuat nomor itu; fixture jahat (migrasi tanpa uji) merah | `T:gerbang-skema-gelombang4.test.mjs` | tidak ada | gerbang | S |
| G45-002 | Fixture dan pembantu uji gelombang 4 | `tests/fixture/gelombang4.mjs`, perluasan `tests/_bantu.mjs` | pembuat akun tiap peran, organisasi, KTA, pendaftaran, naskah disahkan; semua fiktif; tidak ada surel atau nama nyata | `T:akun.test.mjs` tetap hijau | tidak ada | gerbang | S |

## 3. Gelombang 4

### 65 Akun perusahaan multi-pengguna

| ID | Judul | Berkas | Kriteria terima | Bukti | Tergantung | Pemilik | Uk |
| --- | --- | --- | --- | --- | --- | --- | --- |
| G45-101 | Migrasi 0045 | `migrations/0045_org_pengguna.sql` | tabel `org_anggota`, `org_undangan`, `org_atur`; trigger pemilik terakhir dan kursi; isian awal dari `org_klaim.setuju`; jalan dua kali tanpa galat | `T:migrasi.test.mjs` | G45-001 | migrasi | M |
| G45-102 | Uji skema 0045 | `tests/skema-0045.test.mjs` | terima dan DITOLAK tiap CHECK; trigger menolak penurunan pemilik terakhir dan kursi melebihi batas; isian awal tepat satu pemilik per klaim setuju | `T:skema-0045.test.mjs` | G45-101, G45-002 | gerbang | S |
| G45-103 | Fungsi hak organisasi dan matriks | `src/hak.js` | `orgKlaimSetuju` memuat UNION `org_anggota` aktif (pemilik, pengelola); fungsi `org*` DESAIN-TEKNIS §3; baris MATRIKS `org_anggota`, `org_undangan`, `org_atur`; `jejak` untuk tiap ubah; `RAHASIA_JEJAK` menambah hash | `T:hak-matriks.test.mjs` | G45-101 | worker | L |
| G45-104 | Rute organisasi | `src/org_pengguna.js`, `src/worker.js`, `tests/e2e/cakupan.json` | semua rute DT §4 seri 65; lembar penilaian dampak PDP dilampirkan di laporan | `T:e2e/rute-peran.test.mjs` | G45-103 | worker | L |
| G45-105 | Uji D1 rute organisasi | `tests/e2e/org-pengguna.test.mjs` | tujuh peran izin dan DITOLAK per rute; alur undang, terima, kursi penuh, eskalasi pengelola ditolak, pemilik terakhir; regresi: anggota hasil undangan dapat mengajukan foto dan dana lewat rute lama, yang dicabut tidak | `T:e2e/org-pengguna.test.mjs` | G45-104 | gerbang | M |
| G45-106 | Tab Tim di Portal | `public/portal_tim.js`, `public/portal.html`, `public/inti/org_peran.js`, `public/i18n/id.json`, `en.json` | ALUR §1: undang, salin tautan, daftar, ubah peran, cabut, keluar, pindah pemilik; halaman terima undangan; keadaan kursi penuh | `GER` | G45-104 | layar | L |
| G45-107 | Atur kategori organisasi di admin | `public/admin_portal.js` | admin memilih kategori saat menyetujui klaim dan mengubahnya kemudian; kursi tampil | `GER` | G45-104 | layar | S |
| G45-108 | Pemeriksaan INP dan aksesibilitas tab Tim | `public/portal_tim.js` | `inp-reviewer` tanpa temuan tinggi; dialog undang dapat dioperasikan papan ketik | `T:gerbang-aksesibilitas-dasar.test.mjs` | G45-106 | layar | S |

### 68 Permintaan perkenalan

| ID | Judul | Berkas | Kriteria terima | Bukti | Tergantung | Pemilik | Uk |
| --- | --- | --- | --- | --- | --- | --- | --- |
| G45-201 | Migrasi 0046 | `migrations/0046_perkenalan.sql` | `perkenalan`, `perkenalan_pilihan`, trigger transisi, beku, kuota aktif | `T:migrasi.test.mjs` | G45-001 | migrasi | M |
| G45-202 | Uji skema 0046 | `tests/skema-0046.test.mjs` | tiap transisi sah diterima dan tiap yang tidak sah DITOLAK; `ditolak` tanpa alasan ditolak; kuota empat ditolak | `T:skema-0046.test.mjs` | G45-201 | gerbang | S |
| G45-203 | Fungsi hak perkenalan | `src/hak.js` | `perkenalan*`; daftar tolak D14; opt-out; kuota 3 aktif dan 5 per bulan; penolakan pola telepon dan surel pada pesan; MATRIKS `perkenalan`, `perkenalan_pilihan` | `T:hak-matriks.test.mjs` | G45-201 | worker | L |
| G45-204 | Rute perkenalan | `src/perkenalan.js`, `src/worker.js`, `cakupan.json` | rute DT §4 seri 68; tidak ada kontak di respons mana pun; penilaian dampak PDP | `T:e2e/rute-peran.test.mjs` | G45-203 | worker | L |
| G45-205 | Uji D1 rute perkenalan | `tests/e2e/perkenalan.test.mjs` | tujuh peran; alur penuh ke `selesai`; target opt-out ditolak; tarik; kedaluwarsa 30 hari; respons tidak memuat `surel`, `telepon`; `jejak` tidak memuat isi `pesan` | `T:e2e/perkenalan.test.mjs` | G45-204 | gerbang | M |
| G45-206 | Layar pemohon dan target | `public/perkenalan.js`, `perkenalan.css`, `o.html`, `p.html`, `saya.html` | tombol Minta perkenalan di profil; tab Perkenalan di `/saya` (keluar dan masuk); opt-out; pesan galat ramah | `GER` | G45-204 | layar | L |
| G45-207 | Antrean sekretariat | `public/admin_perkenalan.js`, `admin.html`, `src/hak.js` (penghitung badge) | tab di `/admin`, aksi tinjau, tanya, tolak, teruskan, selesai; badge menaikkan hitung antrean admin | `GER` | G45-204 | layar | M |
| G45-208 | INP dan aksesibilitas | `public/perkenalan.js`, `admin_perkenalan.js` | `inp-reviewer` tanpa temuan tinggi | `GER` | G45-206, G45-207 | layar | S |

### 70 Statistik keanggotaan

| ID | Judul | Berkas | Kriteria terima | Bukti | Tergantung | Pemilik | Uk |
| --- | --- | --- | --- | --- | --- | --- | --- |
| G45-301 | Supresi sel kecil | `public/inti/anon.js`, `tests/anon.test.mjs` | fixture ALGORITMA §4 lulus; komplementer; ambang konstanta tunggal | `T:anon.test.mjs` | tidak ada | layar | S |
| G45-302 | Fungsi agregat keanggotaan | `src/hak.js` | `statistikKeanggotaan` sesuai definisi ALGORITMA §5; hasil tanpa kolom identitas; wilayah dari `cakupan_prov`; MATRIKS `statistik_anggota` | `T:hak-matriks.test.mjs` | G45-301 | worker | L |
| G45-303 | Rute statistik | `src/statistik_anggota.js`, `src/worker.js`, `cakupan.json` | `GET /api/admin/keanggotaan/statistik`; cache 10 menit per peran dan provinsi; rentang maksimal 60 bulan | `T:e2e/rute-peran.test.mjs` | G45-302 | worker | M |
| G45-304 | Uji D1 statistik | `tests/e2e/statistik-anggota.test.mjs` | data fixture menghasilkan angka sama dengan SQL manual; sel di bawah 5 tertekan; wilayah hanya provinsinya (parameter klien diabaikan); tujuh peran | `T:e2e/statistik-anggota.test.mjs` | G45-303, G45-002 | gerbang | M |
| G45-305 | Tab Keanggotaan | `public/admin_keanggotaan.js`, `admin.html`, i18n | kartu, deret bulanan, kohort, sebaran provinsi, daftar jatuh tempo (hitungan), cetak; `selera-angka` tanpa temuan | `GER` | G45-303 | layar | L |

### 57 Rekonsiliasi angka

| ID | Judul | Berkas | Kriteria terima | Bukti | Tergantung | Pemilik | Uk |
| --- | --- | --- | --- | --- | --- | --- | --- |
| G45-401 | Rumus rekonsiliasi | `public/inti/rekon_rumus.js`, `tests/rekon_rumus.test.mjs` | fixture ALGORITMA §1 (selaras, kecil, besar, sebab cakupan, beda tahun, satuan tak sebanding) lulus | `T:rekon_rumus.test.mjs` | tidak ada | layar | M |
| G45-402 | Registri besaran awal | `data/rekonsiliasi/besaran.json`, `putusan.json` | memuat besaran dari `proyek_rekon.json`, `kapasitas_tren.json`, `ember_bulanan.json`; tiap sumber punya `url`, `tanggal_periksa`, `tingkat_bukti`; besaran satu sumber ditandai. **Berhenti dan tanya** bila angka sumber kedua tidak ada di repo | `T:gerbang-konsistensi-data.test.mjs` | G45-401 | pipa | M |
| G45-403 | Pipa rekonsiliasi | `scripts/pipa/rekonsiliasi.mjs`, `public/data/rekonsiliasi.json`, `cakupan.json`, workflow harian | potret sesuai DT §5; deterministik (dua jalan sama byte); terdaftar | `T:rekonsiliasi-pipa.test.mjs` | G45-401, G45-402 | pipa | M |
| G45-404 | Gerbang angka rujukan | `tests/gerbang-konsistensi-data.test.mjs` | nilai di tiap `dipakai_di` sama dengan rujukan; fixture jahat (nilai berbeda) merah | `GER` | G45-403 | gerbang | S |
| G45-405 | Halaman /rekonsiliasi | `public/rekonsiliasi.html`, `.js`, `.css`, i18n, `inti/cari_indeks.js` | ALUR §4; sumber berdampingan, selisih, sebab, rujukan; kosong dan galat; `.jm-hitung` terbuka | `GER` | G45-403 | layar | L |
| G45-406 | Tanda "ada angka lain" | `public/inti/komponen.js`, `public/rekonsiliasi.js` | kartu angka yang `id` besarannya terdaftar menampilkan tautan; tidak mengubah kartu lain; `inp-reviewer` | `GER` | G45-405 | layar | S |

### 71 Peringatan proyek macet

| ID | Judul | Berkas | Kriteria terima | Bukti | Tergantung | Pemilik | Uk |
| --- | --- | --- | --- | --- | --- | --- | --- |
| G45-501 | Rumus macet | `public/inti/macet_rumus.js`, `tests/macet_rumus.test.mjs` | kasus A sampai D ALGORITMA §2 menghasilkan 0,5387 tinggi, 0,2778 waspada, tak dinilai, tak dinilai; tiap komponen kosong dikeluarkan | `T:macet_rumus.test.mjs` | tidak ada | layar | M |
| G45-502 | Pipa macet | `scripts/pipa/proyek_macet.mjs`, `public/data/proyek_macet.json`, `cakupan.json` | membaca `proyek.json`, `proyek_peristiwa.json`, `risiko_proyek.json`, ajuan disetujui via `kurasi_baca.mjs` (hanya baca); `naik` terhadap potret sebelumnya; deterministik | `T:proyek-macet-pipa.test.mjs` | G45-501 | pipa | M |
| G45-503 | Migrasi 0050 | `migrations/0050_macet_tinjau.sql` | tabel dan CHECK `abaikan` wajib alasan dan `sampai` | `T:migrasi.test.mjs` | G45-001 | migrasi | S |
| G45-504 | Uji skema 0050 | `tests/skema-0050.test.mjs` | terima dan DITOLAK | `T:skema-0050.test.mjs` | G45-503 | gerbang | S |
| G45-505 | Hak dan rute tinjauan | `src/hak.js`, `src/macet.js`, `src/worker.js`, `cakupan.json` | `GET /api/macet/tinjauan`, `/api/admin/macet`; MATRIKS `macet_tinjau`; cache 5 menit | `T:e2e/rute-peran.test.mjs` | G45-503 | worker | M |
| G45-506 | Uji D1 rute tinjauan | `tests/e2e/macet.test.mjs` | tujuh peran; `abaikan` tanpa alasan ditolak; putusan berlaku sampai tanggalnya | `T:e2e/macet.test.mjs` | G45-505 | gerbang | S |
| G45-507 | Butir lonceng macet | `src/ikuti.js`, `tests/ikuti.test.mjs` | tipe `macet` hanya bagi pengikut proyek; paling banyak sekali per 30 hari; `abaikan` menyembunyikan | `T:ikuti.test.mjs` | G45-502, G45-505 | worker | M |
| G45-508 | Tab Peringatan dan pil proyek | `public/macet.js`, `public/proyek.html`, `proyek.js`, i18n | daftar urut skor, komponen, bukti terakhir, "Cara menghitung", label Hipotesis, kata "diduga", tautan Beri kabar; paginasi bernomor | `GER` | G45-502, G45-505 | layar | L |
| G45-509 | Tinjauan kurator | `public/admin_koreksi.js` atau tab baru di `admin.html` | kurator menetapkan abaikan, pantau, selesai dengan alasan | `GER` | G45-505 | layar | S |
| G45-510 | Tampil di profil organisasi | `public/o.html` | **Tahan Q-02.** Tidak dibuka sebelum dijawab; bawaan: tidak tampil di profil organisasi | tidak ada | Q-02 | layar | S |

### 84 Kalender konsultasi

| ID | Judul | Berkas | Kriteria terima | Bukti | Tergantung | Pemilik | Uk |
| --- | --- | --- | --- | --- | --- | --- | --- |
| G45-601 | Verifikasi dan filter tenggat di API | `src/konsultasi.js`, `tests/e2e/konsultasi.test.mjs` | `GET /api/konsultasi` mendukung `tenggat=1` dan rentang; hanya `terbit`; jika sudah ada, hanya uji ditambah | `T:e2e/konsultasi.test.mjs` | G45-002 | worker | S |
| G45-602 | Kelas tenggat | `public/inti/tenggat.js`, `tests/tenggat.test.mjs` | ALGORITMA §6 pada batas 0, 3, 4, 14, 15, tanpa tenggat, zona WIB | `T:tenggat.test.mjs` | tidak ada | layar | S |
| G45-603 | Butir lonceng tenggat dan ics | `src/ikuti.js`, `src/worker.js` (jalur `kalender.ics`), `tests/ikuti.test.mjs` | butir pada sisa 14, 7, 3, 1 untuk pengikut; ics memuat konsultasi terbit bertenggat; token ics lama tetap sah | `T:ikuti.test.mjs` | G45-601 | worker | M |
| G45-604 | Uji D1 ics dan lonceng | `tests/e2e/kalender-konsultasi.test.mjs` | draf dan arsip tidak masuk ics; akun nonaktif ditolak (D19) | `T:e2e/kalender-konsultasi.test.mjs` | G45-603 | gerbang | S |
| G45-605 | Tab Konsultasi di kalender | `public/kalender_konsultasi.js`, `kalender.html`, i18n | ALUR §6: bulan dan daftar, filter, pil kelas bertulisan, tautan ruang masukan; paginasi bernomor | `GER` | G45-601, G45-602 | layar | L |
| G45-606 | Panen sumber konsultasi | `scripts/pipa/data_konsultasi.mjs` | **Tahan Q-11.** Bawaan: tidak dibuka | tidak ada | Q-11 | pipa | M |

### 85 Sikap resmi

| ID | Judul | Berkas | Kriteria terima | Bukti | Tergantung | Pemilik | Uk |
| --- | --- | --- | --- | --- | --- | --- | --- |
| G45-701 | Migrasi 0047 | `migrations/0047_sikap_meti.sql` | tabel, trigger naskah disahkan dan jenis, dua kunci, beku, `diganti` oleh sistem | `T:migrasi.test.mjs` | G45-001 | migrasi | M |
| G45-702 | Uji skema 0047 | `tests/skema-0047.test.mjs` | sikap pada naskah belum disahkan DITOLAK; pengesah sama dengan pembuat DITOLAK; naskah ditarik menyembunyikan lewat kueri | `T:skema-0047.test.mjs` | G45-701 | gerbang | M |
| G45-703 | Hak dan rute sikap | `src/hak.js`, `src/sikap.js`, `src/worker.js`, `cakupan.json` | DT §4 seri 85; MATRIKS `sikap_meti` memakai `B sah` dan `T putus` | `T:e2e/rute-peran.test.mjs` | G45-701 | worker | L |
| G45-704 | Uji D1 rute sikap | `tests/e2e/sikap.test.mjs` | tujuh peran; alur draf, setuju, ganti, cabut; riwayat | `T:e2e/sikap.test.mjs` | G45-703 | gerbang | M |
| G45-705 | Halaman /sikap | `public/sikap.html`, `sikap.js`, i18n, `inti/cari_indeks.js` | daftar per isu, cari, riwayat versi, rujukan naskah; paginasi | `GER` | G45-703 | layar | L |
| G45-706 | Pengelolaan sikap | `public/admin_sikap.js`, `public/otorisasi.html` | admin menambah dari naskah disahkan; pengurus menyetujui dan mencabut | `GER` | G45-703 | layar | M |

### 81 Banding peraturan (peningkatan)

| ID | Judul | Berkas | Kriteria terima | Bukti | Tergantung | Pemilik | Uk |
| --- | --- | --- | --- | --- | --- | --- | --- |
| G45-801 | Ringkasan tingkat dokumen | `public/inti/beda_teks.js`, `tests/beda_teks.test.mjs` | fungsi murni `ringkasDokumen(pasangan)` menghitung pasal tambah, ubah, cabut, tetap; uji lama tetap hijau | `T:beda_teks.test.mjs` | tidak ada | layar | S |
| G45-802 | Pilihan pasangan dan relasi | `public/banding_hukum.js`, `public/hukum_isi.js` | pilih dua dokumen dari katalog; tombol "bandingkan dengan yang diubahnya" memakai `hukum_relasi`; tautan `#hbd=<a>:<b>` | `GER` | G45-801 | layar | M |
| G45-803 | Tampilan dua kolom dan loncat | `public/banding_hukum.js`, `public/regulasi.css`, i18n | dua kolom dan gabungan, hanya yang berubah, loncat berikutnya, cetak; teks hanya lewat `textContent` | `GER` | G45-802 | layar | M |
| G45-804 | INP dan kinerja dokumen besar | `public/banding_hukum.js` | dokumen berpasal 300 lebih tidak membekukan (render bergiliran); `inp-reviewer` | `GER` | G45-803 | layar | S |
| G45-805 | Draf konsultasi sebagai versi | | **Tahan Q-17.** Bawaan: tidak dibuka | tidak ada | Q-17 | worker | M |

## 4. Gelombang 5

### 74 Pencocok pendana dan proyek

| ID | Judul | Berkas | Kriteria terima | Bukti | Tergantung | Pemilik | Uk |
| --- | --- | --- | --- | --- | --- | --- | --- |
| G45-1001 | Profil pendana | `scripts/pipa/cocok_pendana_profil.mjs`, `public/data/pendana_profil.json`, `cakupan.json` | pemetaan skema ke instrumen; kredit karbon, insentif fiskal, dana riset dikeluarkan; bidang kosong dibiarkan; `namaPendanaBaku` dipakai ulang | `T:cocok-pendana-pipa.test.mjs` | tidak ada | pipa | M |
| G45-1002 | Rumus pencocok | `public/inti/cocok_pendana.js`, `tests/cocok_pendana.test.mjs` | fixture ALGORITMA §3: 1,0000, 0,8653, Z tak tampil; kurang dari tiga komponen tak dinilai; tenggat lewat dikeluarkan | `T:cocok_pendana.test.mjs` | tidak ada | layar | M |
| G45-1003 | Pembaca kebutuhan dana | `src/kiriman.js`, `src/hak.js` | verifikasi apakah rute baca `proyek_dana` `disetujui` ada; bila belum, tambah `GET /api/kiriman/dana` (hanya `disetujui`, tanpa `akun_id`); uji peran | `T:e2e/rute-peran.test.mjs` | tidak ada | worker | S |
| G45-1004 | Tab Pendana | `public/saya_pendana.js`, `public/saya.html`, i18n | ALUR §9 kedua mode; batang komponen; label "kecocokan data, bukan rekomendasi"; paginasi; tombol Minta perkenalan | `GER` | G45-1001, G45-1002, G45-1003, G45-206 | layar | L |
| G45-1005 | Uji gerbang keras | `tests/cocok_pendana.test.mjs` | teknologi tak cocok tak tampil di UI data uji; pendana non-proyek tak pernah muncul | `T:cocok_pendana.test.mjs` | G45-1004 | gerbang | S |

### 80 Klub pembeli hijau

| ID | Judul | Berkas | Kriteria terima | Bukti | Tergantung | Pemilik | Uk |
| --- | --- | --- | --- | --- | --- | --- | --- |
| G45-1101 | Migrasi 0048 | `migrations/0048_klub_pembeli.sql` | `klub_anggota` dengan CHECK dan unik parsial | `T:migrasi.test.mjs` | G45-001 | migrasi | S |
| G45-1102 | Uji skema 0048 | `tests/skema-0048.test.mjs` | terima dan DITOLAK; satu organisasi aktif sekali | `T:skema-0048.test.mjs` | G45-1101 | gerbang | S |
| G45-1103 | Hak dan rute klub | `src/hak.js`, `src/klub.js`, `src/worker.js`, `cakupan.json` | `klubAgregat` menerapkan supresi (G45-301) dan komplementer di server; hanya pengelola organisasi (via hak organisasi) yang dapat gabung | `T:e2e/rute-peran.test.mjs` | G45-1101, G45-103, G45-301 | worker | L |
| G45-1104 | Uji D1 agregat dan rute | `tests/e2e/klub.test.mjs` | sel di bawah 3 tidak muncul; selisih total tidak membuka sel; nama hanya bila `tampil_nama`; bukan anggota klub ditolak; tujuh peran | `T:e2e/klub.test.mjs` | G45-1103 | gerbang | M |
| G45-1105 | Tab Klub | `public/klub.js`, `public/pasar-listrik-hijau.html`, i18n | ALUR §10; koroplet provinsi (`peta_indonesia.js`), syarat draf berlabel; tanpa unduhan | `GER` | G45-1103 | layar | L |
| G45-1106 | Persetujuan klub | `public/admin_klub.js`, `admin.html` | admin setujui, tolak (alasan wajib), cabut | `GER` | G45-1103 | layar | S |
| G45-1107 | Penilaian dampak PDP klub | lampiran tiket | lembar satu halaman ditinjau `security-reviewer` | laporan | G45-1103 | worker | S |
| G45-1108 | Syarat klub final | | **Tahan Q-04.** Bawaan: syarat versi 0 berlabel draf | tidak ada | Q-04 | layar | S |

### 90 Lembar fakta

| ID | Judul | Berkas | Kriteria terima | Bukti | Tergantung | Pemilik | Uk |
| --- | --- | --- | --- | --- | --- | --- | --- |
| G45-1201 | Pipa lembar fakta | `scripts/pipa/lembar_fakta.mjs`, `public/data/lembar_fakta.json`, `cakupan.json` | nasional, 38 provinsi, teknologi; 6 sampai 10 angka tiap lembar, tiap angka punya sumber, tanggal, `est`; angka rujukan 57 dipakai bila ada | `T:lembar-fakta-pipa.test.mjs` | G45-403 (angka rujukan) | pipa | L |
| G45-1202 | Halaman /lembar | `public/lembar.html`, `lembar.js`, `lembar.css`, i18n, `inti/cari_indeks.js` | tanggal beku, "Kutip sebagai" id dan en, Salin teks, Cetak satu halaman; tanpa unduhan | `GER` | G45-1201 | layar | L |
| G45-1203 | Uji kutipan | `tests/lembar.test.mjs` | teks salin identik dengan tampilan; tidak ada angka tanpa sumber; tanda `EST` konsisten | `T:lembar.test.mjs` | G45-1202 | gerbang | S |

### 91 Beranda per peran

| ID | Judul | Berkas | Kriteria terima | Bukti | Tergantung | Pemilik | Uk |
| --- | --- | --- | --- | --- | --- | --- | --- |
| G45-1301 | Fungsi dan rute beranda | `src/hak.js`, `src/beranda_saya.js`, `src/worker.js`, `cakupan.json` | `GET /api/beranda/saya` mengembalikan hanya modul peran; memakai penghitung yang ada | `T:e2e/rute-peran.test.mjs` | G45-103, G45-203, G45-302 | worker | M |
| G45-1302 | Uji D1 tidak bocor | `tests/e2e/beranda-saya.test.mjs` | tujuh peran, tiap respons hanya kunci modulnya; anggota tidak menerima hitungan antrean admin; CPU di bawah anggaran | `T:e2e/beranda-saya.test.mjs` | G45-1301 | gerbang | M |
| G45-1303 | Modul beranda | `public/inti/beranda_peran.js`, `public/beranda.js`, i18n | ALUR §12; modul tanpa data disembunyikan; chrome urgent, isi ditunda | `GER` | G45-1301 | layar | L |
| G45-1304 | INP beranda | `public/beranda_peran.js` | `inp-reviewer` tanpa temuan tinggi; tangkapan per peran | `GER` | G45-1303 | layar | S |

### 94 Tur pertama masuk

| ID | Judul | Berkas | Kriteria terima | Bukti | Tergantung | Pemilik | Uk |
| --- | --- | --- | --- | --- | --- | --- | --- |
| G45-1401 | Migrasi 0049 | `migrations/0049_rilis_tur.sql` | `rilis_catatan`, `baru_lihat`, `tur_selesai` | `T:migrasi.test.mjs` | G45-001 | migrasi | S |
| G45-1402 | Uji skema 0049 | `tests/skema-0049.test.mjs` | terima dan DITOLAK tiap CHECK (tautan luar ditolak) | `T:skema-0049.test.mjs` | G45-1401 | gerbang | S |
| G45-1403 | Rute tur | `src/hak.js`, `src/rilis.js`, `src/worker.js`, `cakupan.json` | `GET /api/tur`, `POST /api/tur/:tur/selesai`; versi tur dari berkas teks | `T:e2e/rute-peran.test.mjs` | G45-1401 | worker | S |
| G45-1404 | Tur di layar | `public/inti/tur.js`, `public/data/teks_tur.json`, i18n | ALUR §13; `<dialog>`; Escape; `prefers-reduced-motion`; maksimal 6 langkah; "Ulangi tur" di menu akun | `GER` | G45-1403, G45-1303 | layar | L |
| G45-1405 | Uji D1 dan aksesibilitas tur | `tests/e2e/tur.test.mjs` | selesai dan lewati tersimpan lintas sesi; versi baru tampil lagi | `T:e2e/tur.test.mjs` | G45-1404 | gerbang | S |

### 100 Apa yang baru

| ID | Judul | Berkas | Kriteria terima | Bukti | Tergantung | Pemilik | Uk |
| --- | --- | --- | --- | --- | --- | --- | --- |
| G45-1501 | Rute rilis dan baru | `src/hak.js`, `src/rilis.js`, `cakupan.json` | DT §4 seri 100; draf tidak terlihat selain admin, super | `T:e2e/rute-peran.test.mjs` | G45-1401 | worker | M |
| G45-1502 | Pipa apa yang baru | `scripts/pipa/apa_baru.mjs`, `public/data/apa_baru_data.json`, `cakupan.json` | satu butir per potret yang berubah dengan jumlah baris; deterministik | `T:apa-baru-pipa.test.mjs` | tidak ada | pipa | M |
| G45-1503 | Uji D1 rilis | `tests/e2e/rilis.test.mjs` | tujuh peran; tautan luar ditolak; `baru_lihat` menurunkan hitungan | `T:e2e/rilis.test.mjs` | G45-1501 | gerbang | S |
| G45-1504 | Halaman /baru dan titik menu | `public/baru.html`, `baru.js`, `inti/kepala.js`, i18n | ALUR §14; titik "99+"; menandai dilihat | `GER` | G45-1501, G45-1502 | layar | L |
| G45-1505 | Pengelolaan catatan | `public/admin_rilis.js`, `admin.html` | admin menulis dan menerbitkan id dan en | `GER` | G45-1501 | layar | S |

### 96 PWA

| ID | Judul | Berkas | Kriteria terima | Bukti | Tergantung | Pemilik | Uk |
| --- | --- | --- | --- | --- | --- | --- | --- |
| G45-1601 | Manifest dan halaman offline | `public/manifest.webmanifest`, `public/offline.html`, `public/inti/pwa.js`, `public/*.html` (tautan manifest dengan `use-credentials`) | kriteria pemasangan terpenuhi; nama dan tema sesuai Q-12 (bawaan); ikon 512 hanya bila berkas ada, selain itu **berhenti dan tanya** | `GER` | tidak ada | layar | M |
| G45-1602 | Service worker | `public/sw.js`, `public/_headers` | cache kerangka sesuai DT §7; navigasi jaringan dulu; `/api/*` tidak disimpan; pemberitahuan versi baru; `worker-src` dan `manifest-src` | `T:gerbang-headers.test.mjs` | G45-1601 | layar | L |
| G45-1603 | Gerbang cache SW | `tests/gerbang-pwa-cache.test.mjs` | merah bila `sw.js` menyimpan `/api/` di luar daftar putih; fixture jahat merah | `T:gerbang-pwa-cache.test.mjs` | G45-1602 | gerbang | S |
| G45-1604 | Verifikasi D19 di peramban | catatan tiket | pemasangan dan pembaruan SW dengan dan tanpa sesi; bila gagal tanpa sesi, **berhenti dan tanya pemilik** soal pengecualian D24 | tangkapan dan log | G45-1602 | layar | S |
| G45-1605 | Bersihkan saat keluar | `public/inti/pwa.js`, `public/inti/akun_menu.js` | keluar akun menghapus cache data dan IndexedDB KTA sebelum `/api/keluar`; tombol "Hapus data di perangkat ini" | `GER` | G45-1602 | layar | S |

### 66 KTA di ponsel

| ID | Judul | Berkas | Kriteria terima | Bukti | Tergantung | Pemilik | Uk |
| --- | --- | --- | --- | --- | --- | --- | --- |
| G45-1701 | Simpan offline dan gambar | `public/kta_dompet.js`, `public/kta.html`, `public/offline.html`, i18n | persetujuan eksplisit, kartu dan QR di IndexedDB, tanggal simpan tampil, PNG dari kartu; tidak ada rahasia baru | `GER` | G45-1602 | layar | L |
| G45-1702 | Uji KTA offline | `tests/kta-dompet.test.mjs` | token QR sama dengan `src/kta.js` verifikasi; cabut di server terlihat saat daring | `T:kta-dompet.test.mjs` | G45-1701 | gerbang | S |
| G45-1703 | Wallet Google atau Apple | | **Tahan Q-05.** Tidak dibuka; migrasi 0051 tidak dibuat | tidak ada | Q-05 | worker | L |

## 5. Penutup

| ID | Judul | Berkas | Kriteria terima | Bukti | Tergantung | Pemilik | Uk |
| --- | --- | --- | --- | --- | --- | --- | --- |
| G45-950 | Penutup gelombang 4 | `tests/e2e/cakupan.json`, `tests/hak-matriks` | semua rute seri 1xx sampai 8xx terdaftar dan diuji; hitungan sel matriks diperbarui; `npm run token:ukur` dicatat | `UJI` | seri 1xx sampai 8xx | gerbang | S |
| G45-951 | Penutup gelombang 5 | idem | idem untuk seri 10xx sampai 17xx | `UJI` | seri 10xx sampai 17xx | gerbang | S |

## Z. Dokumen induk (menunggu persetujuan pemilik)

| ID | Isi | Pemilik |
| --- | --- | --- |
| G45-901 | `KEPUTUSAN-METI.md`: tambah C-30 sampai C-33 dari jawaban Q-01 sampai Q-04 | induk |
| G45-902 | `KEAMANAN-PRIVASI.md` §1: tambah baris matriks bagian 1 modul ini | induk |
| G45-903 | `DESAIN-TEKNIS.md` §4.3: tambah rute DT modul ini | induk |
| G45-904 | `KEPUTUSAN-METI.md` K18: catat pencabutan pengecualian "peringatan dini proyek macet" (P-2) | induk |

## Ringkasan jumlah

Total 100 tiket: prasyarat 2; gelombang 4 sebanyak 54 (65 = 8, 68 = 8, 70 = 5, 57 = 6, 71 = 10, 84 = 6, 85 = 6, 81 = 5); gelombang 5 sebanyak 38 (74 = 5, 80 = 8, 90 = 3, 91 = 4, 94 = 5, 100 = 5, 96 = 5, 66 = 3); penutup 2; dokumen induk 4 (menunggu persetujuan pemilik). Lima tiket berstatus Tahan pertanyaan (G45-510 Q-02, G45-606 Q-11, G45-805 Q-17, G45-1108 Q-04, G45-1703 Q-05). Yang bisa jalan sekarang dengan bawaan: 91 tiket. Per pemilik (tanpa dokumen induk): migrasi 6, gerbang 25, worker 19, pipa 7, layar 39.
