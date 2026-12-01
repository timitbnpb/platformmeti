# PRD: fitur gelombang 4 dan 5

Di bawah `KEPUTUSAN.md` modul ini. Aturan bersama: seluruh halaman di balik login (D19), tanpa data dummy (K15), angka bersumber dengan tanggal, kata Hipotesis atau EST untuk hasil hitung, dwibahasa, gaya tabel dan komponen dari `DESIGN-SYSTEM.md` §6 (`.jm-tabel`, `.jm-hitung`, `.jm-kutip`, `.jm-pil`, `.ak-side`). Tiap fitur menulis: tujuan, pengguna, cakupan, di luar cakupan, yang dipakai ulang (berkas:baris), halaman dan rute, kriteria sukses.

Pengguna: tamu (akun gratis, K24), anggota (menurut tier), pemilik dan pengelola organisasi (65), pengurus (sekretariat), kurator, wilayah (provinsinya), admin, super.

## Gelombang 4

### 65 Akun perusahaan multi-pengguna

- **Tujuan**: satu perusahaan anggota punya beberapa orang yang masing-masing masuk dengan akunnya sendiri dan mengurus organisasi yang sama, tanpa berbagi sandi.
- **Cakupan**: pemilik organisasi mengundang orang (tautan sekali pakai yang disalin, pola D8), memberi peran organisasi (`pemilik`, `pengelola`, `anggota`), mencabut, memindahkan kepemilikan; pengguna keluar sendiri; admin dapat mencabut dan melihat semua; batas kursi menurut kapasitas perwakilan KTA organisasi (Q-01); semua perubahan masuk `jejak`.
- **Di luar cakupan**: akun bersama, SSO, pewarisan tier (Q-01), penagihan per kursi, surel undangan (Q-07).
- **Dipakai ulang**: klaim organisasi `migrations/0019_ikuti_portal.sql:24` (`org_klaim`, status `setuju` diputus admin); pemeriksa hak organisasi `src/hak.js` `orgKlaimSetuju` (dipakai `src/kiriman.js` pada foto, dana, lencana; `hak.js:76-82` sel `T daftar`); rute klaim `src/portal.js:111`; ajuan `org_ajuan` (`0019:40`); kapasitas `public/data/keanggotaan.json` (`kategori[].perwakilan`); KTA organisasi `src/kta.js:66`.
- **Halaman dan rute**: tab "Tim" di `/portal` (`public/portal.html`, `portal.js`); `GET /api/org/saya`, `GET/POST/PATCH/DELETE /api/org/:oid/...`; admin `GET /api/admin/org`.
- **Sukses**: pemilik mengundang satu orang, orang itu menerima dengan akun yang ada, dan dalam satu menit bisa mengajukan foto proyek untuk organisasi itu; pencabutan berlaku pada permintaan berikutnya.

### 68 Permintaan perkenalan antar-anggota lewat sekretariat

- **Tujuan**: anggota ingin berkenalan dengan anggota lain tanpa kontak pribadi dibuka di platform.
- **Cakupan**: formulir ringkas (tujuan dari daftar, pesan maksimal 500 karakter) dari profil orang atau organisasi; sekretariat meninjau, menanyakan persetujuan target, lalu mencatat "diteruskan" dan "selesai"; pemohon melihat status; target dengan akun dapat memilih tidak menerima perkenalan; batas laju dan kuota aktif.
- **Di luar cakupan**: pesan langsung, kontak yang tampil, obrolan, surel otomatis (Q-07), imbalan.
- **Dipakai ulang**: pola kotak admin `src/pesan.js:69` dan penghitung `GET /api/admin/pesan-belum` (`pesan.js:108`) serta `hak.js:1779` (hitung antrean admin); pemetaan orang ke akun `orang_klaim` (`0037`); `Daftar tolak` D14; laju `hak.catatLaju` (`ikuti.js:86`).
- **Halaman dan rute**: tombol "Minta perkenalan" di profil (`public/o.html`, `p.html`) dan hasil pencocok 74; tab "Perkenalan" di `/saya` dan di `/admin`; `POST /api/perkenalan`, `GET /api/perkenalan`, `/api/admin/perkenalan/*`.
- **Sukses**: satu permintaan berjalan dari baru sampai selesai dengan jejak; tanpa satu pun kontak muncul di respons API mana pun.

### 70 Statistik keanggotaan untuk pengurus

- **Tujuan**: pengurus melihat kesehatan keanggotaan tanpa meminta ekspor.
- **Cakupan**: jumlah per jenis dan status KTA, anggota baru per bulan, kedaluwarsa dalam 30, 60, 90 hari, kohort tahun masuk, konversi pendaftaran ke disetujui ke lunas, lama keputusan pendaftaran, sebaran per provinsi; angka agregat saja dengan supresi sel kecil (Q-19); dapat dicetak.
- **Di luar cakupan**: daftar nama, kontak, ekspor CSV (Q-20), pengingat otomatis (Q-22).
- **Dipakai ulang**: `kta` (`0017_kta.sql:5`), `pendaftaran` (`0021:3`), `iuran_bayar` (`0043:21`), `status_ef` seperti `src/kta.js:61 csvKta`, tab statistik `public/admin_statistik.js`, `src/lalin.js:100-101` (jam dan tanggal WIB), hitung admin `hak.js:1779`.
- **Halaman dan rute**: tab "Keanggotaan" di `/admin` (`public/admin_keanggotaan.js` baru); `GET /api/admin/keanggotaan/statistik`.
- **Sukses**: angka cocok dengan hitungan SQL manual pada data uji; sel di bawah ambang tampil "<5".

### 57 Papan rekonsiliasi angka beda sumber

- **Tujuan**: tiap besaran yang dikutip dua sumber atau lebih tampil berdampingan, dengan selisih, sebab selisih, dan angka rujukan platform.
- **Cakupan**: daftar besaran terdaftar (kapasitas terpasang per teknologi, bauran, kapasitas terlacak vs nasional, target RUPTL, harga acuan, emisi); halaman `/rekonsiliasi`; sorotan di layar yang memakai angka itu; antrean kurator untuk selisih besar tanpa penjelasan.
- **Di luar cakupan**: memilih "benar" lewat rata-rata; mengubah sumber; unduhan (Q-20).
- **Dipakai ulang**: `public/data/proyek_rekon.json`, `scripts/pipa/proyek_rekon.mjs`, `public/sy_proyek.js:43`, `public/data/konsistensi.json`, `public/data/kapasitas_tren.json`, `public/data/ember_bulanan.json`, `tests/gerbang-konsistensi-data.test.mjs`.
- **Halaman**: `/rekonsiliasi` (baru, tanpa tabel D1), tautan dari tiap kartu angka (`.jm-angka`).
- **Sukses**: tiap besaran terdaftar punya minimal dua sumber atau ditandai "satu sumber"; gerbang gagal bila layar memakai nilai selain angka rujukan.

### 71 Peringatan proyek macet

- **Tujuan**: proyek yang mungkin tersendat terlihat lebih awal, dengan alasan yang bisa diperiksa dan jalan keluar bagi pengembang.
- **Cakupan**: skor 0 sampai 1 dari lima komponen (ALGORITMA §2), kelas normal, waspada, tinggi, kritis, daftar peringatan, pil pada profil proyek, butir di lonceng pengikut, hak jawab lewat ajuan status proyek, tinjauan kurator (abaikan, pantau, selesai).
- **Di luar cakupan**: menyatakan proyek gagal, menghubungi pengembang, peringkat pengembang (Q-02).
- **Dipakai ulang**: `public/data/proyek.json` (`status`, `cod_target`, `kapasitas`, `sumber[].tanggal`), `proyek_peristiwa.json`, `risiko_proyek.json`, `org_ajuan` jenis `proyek_status` (`0019:40`), `ikuti` dan `ringkasanMingguan` (`src/ikuti.js:22`), `kurasi_baca.mjs`.
- **Halaman dan rute**: tab "Peringatan" di `/proyek`, pil di profil proyek; `GET /api/macet/tinjauan`, `/api/admin/macet`.
- **Sukses**: fixture acuan menghasilkan kelas yang ditetapkan tangan; pengembang yang mengajukan status dengan bukti mengubah skor pada potret berikutnya.

### 84 Kalender konsultasi publik dengan tenggat

- **Tujuan**: tenggat masukan RUU, RPP, Rperpres, Rpermen terlihat sebagai kalender dengan hitung mundur dan tidak terlewat.
- **Cakupan**: tampilan bulan dan daftar, filter instansi, jenis, tahap; kelas tenggat (lewat, kritis, dekat, ada); tombol ikuti; butir lonceng pada 14, 7, 3, 1 hari; tenggat masuk `kalender.ics`; tautan ke ruang masukan yang sudah ada.
- **Di luar cakupan**: panen otomatis sebelum Q-11, surel pengingat (Q-07), mengirim masukan atas nama METI.
- **Dipakai ulang**: `kons_dokumen` (`0024:6`), `src/konsultasi.js:29,67` (ikuti), `public/konsultasi.js`, `public/data/konsultasi.json`, `scripts/pipa/data_konsultasi.mjs`, `public/kalender.html`, `src/worker.js:49,193` (ics).
- **Halaman**: tab "Konsultasi" di `/kalender` dan tautan dari `/kebijakan`.
- **Sukses**: tenggat 3 hari lagi tampil kritis di kalender dan lonceng pengikut; ics memuat hanya yang berstatus terbit.

### 85 Repositori sikap resmi METI per isu

- **Tujuan**: satu rumah untuk sikap METI yang sah, per isu, dengan versi dan tanggal berlaku, siap dirujuk.
- **Cakupan**: entri sikap (isu, pernyataan ringkas, rujukan ke naskah yang sudah disahkan, regulasi atau konsultasi terkait, berlaku dari, tinjau ulang pada), daftar per isu, cari, riwayat versi, pencabutan; hanya yang naskahnya berstatus `disahkan` tampil.
- **Di luar cakupan**: menulis naskah baru di sini (tetap di Portal otorisasi), komentar publik.
- **Dipakai ulang**: `naskah` dan trigger dua kunci (`0036_naskah.sql:5`), `/otorisasi`, `posisi_ringkas` pada `konsultasi.json`, `isu.json` (kode isu), `public/inti/cari_indeks.js:7`.
- **Halaman dan rute**: `/sikap`; `GET /api/sikap`, `/api/sikap/:ref`, `/api/admin/sikap`.
- **Sukses**: sikap tidak muncul sebelum naskah disahkan pengurus; pencabutan menyembunyikan dari daftar tetapi tetap tampil di riwayat.

### 81 Banding dua versi peraturan (peningkatan, T-2)

- **Tujuan**: membandingkan dua versi peraturan penuh, bukan hanya pasal satu per satu.
- **Cakupan baru**: pemilihan dua dokumen dari katalog (atau pasangan otomatis dari relasi "mengubah", "mencabut"), ringkasan tingkat dokumen (pasal ditambah, diubah, dicabut, tetap), tampilan dua kolom dan gabungan, loncat antar perubahan, tautan berbagi, cetak.
- **Dipakai ulang**: `public/inti/beda_teks.js` (`bedaTeks:46`, `pasangPasal:84`, `ringkasBeda:66`), `public/hukum_isi.js:195-225`, `hukum_dok`, `hukum_segmen`, `hukum_relasi` (`0029`), `/api/hukum/dok`, `tests/beda_teks.test.mjs`. `public/banding.js` tidak dipakai (itu pembanding provinsi dan organisasi); hanya pola tautan berbagi `?m=`.
- **Sukses**: dua versi Peraturan yang sama-sama ada di `hukum/` menghasilkan ringkasan yang cocok dengan hitungan tangan pada fixture.

## Gelombang 5

### 74 Pencocok pendana dan proyek

- **Tujuan**: pemilik proyek yang sudah mengajukan kebutuhan dana melihat pendana dari sumber publik yang datanya cocok, dengan alasan.
- **Cakupan**: profil pendana ternormalisasi (instrumen, teknologi, wilayah, kisaran tiket, tahap), skor kecocokan (ALGORITMA §3), daftar 10 teratas dengan batang per komponen, tombol "Minta perkenalan" (68), tampilan sebaliknya untuk pendana (proyek yang cocok).
- **Di luar cakupan**: menilai kelayakan, menjanjikan pendanaan, imbalan (Q-03).
- **Dipakai ulang**: `public/inti/cocok_rumus.js` (aturan "komponen tanpa data dikeluarkan"), `scripts/pipa/cocok_proyek.mjs`, `public/saya_cocok.js`, `proyek_dana` (`0039:71`), `public/data/pendanaan.json`, `jetp_cipp.json`, `pendanaan_internasional.json`, `public/rapor_nama.js:63 namaPendanaBaku`.
- **Halaman**: tab "Pendana" di `/saya` dan di profil proyek untuk akun berklaim; `public/inti/cocok_pendana.js` baru.
- **Sukses**: fixture ALGORITMA §3 menghasilkan 1,0000 dan 0,8653; instrumen non-proyek (kredit karbon, insentif fiskal, dana riset) tidak pernah dipasangkan.

### 80 Klub pembeli hijau

- **Tujuan**: pembeli listrik hijau bergabung dan melihat permintaan agregat dibanding proyek terlacak per provinsi.
- **Cakupan**: gabung dan keluar klub (oleh akun berklaim organisasi), persetujuan admin, izin nama tampil, agregat permintaan per provinsi dan tahun (ambang anonim, Q-19), peta koroplet provinsi, pertemuan klub lewat agenda yang ada.
- **Di luar cakupan**: transaksi dan uang (C-02 `fitur-65`), kontrak bersama, sertifikat REC lewat platform, syarat final (Q-04).
- **Dipakai ulang**: `permintaan_hijau` (`0039:49`), `minat_unit` (`0042`), `public/pasar-listrik-hijau.html`, `public/data/pasar_listrik.json`, `captive_power.json`, `src/kiriman.js:118-127` (pola cek klaim), `public/inti/peta_indonesia.js` dan `public/radar_kab.js:10` (koroplet provinsi).
- **Halaman**: tab "Klub" di `/pasar-listrik-hijau`.
- **Sukses**: sel dengan kurang dari tiga pembeli tidak pernah muncul; nama organisasi hanya tampil bila `tampil_nama = 1`.

### 90 Lembar fakta siap kutip untuk media

- **Tujuan**: wartawan dan peneliti mendapat satu halaman angka kunci bertanggal beku dengan teks kutipan siap salin.
- **Cakupan**: tiga jenis lembar (nasional, provinsi, teknologi), 6 sampai 10 angka bersumber, tanggal beku, label EST, "Cara mengutip" dengan teks salin Indonesia dan Inggris, versi cetak satu halaman, kontak media berupa alamat sekretariat (bukan orang).
- **Di luar cakupan**: unduhan berkas (Q-09), kartu OG baru, angka tanpa sumber.
- **Dipakai ulang**: pola beku dan kutip `public/rapor.js` (dan `public/rapor_janji.js`), `.jm-kutip` (DS §6.5), `public/inti/bagi.js`, `public/investasi_lembar.js`, `public/data/kapasitas_tren.json`, `wilayah.json`, `target_realisasi.json`.
- **Halaman**: `/lembar?j=<jenis>&r=<ref>`.
- **Sukses**: setiap angka di lembar punya sumber dan tanggal; teks kutipan identik dengan yang tampil.

### 91 Beranda per peran

- **Tujuan**: halaman awal menampilkan hal yang paling berguna bagi peran dan statusnya.
- **Cakupan**: modul per peran (ALUR §6): tamu, anggota, pengelola organisasi, pengurus, kurator, wilayah, admin; satu rute ringkas yang menggabungkan penghitung yang sudah ada; susunan dikendalikan satu tabel konfigurasi di klien.
- **Di luar cakupan**: kustomisasi pengguna, rekomendasi mesin.
- **Dipakai ulang**: `public/beranda.js`, `beranda_data.js`, `beranda_bawah.js`, `beranda_pelaku.js`, `admin_beranda.js`, `admin_hariini.js`, `GET /api/ikuti` (`ikuti.js:75`), `GET /api/kta/saya` (`kta.js:68`), `hak.js:1779` hitung antrean.
- **Sukses**: tiap peran melihat modulnya dalam satu permintaan tambahan (<50 ms CPU Worker, RU §2.6); peran lain tidak pernah menerima hitungan antrean peran lain.

### 94 Tur pertama masuk

- **Tujuan**: akun baru memahami tiga sampai enam hal utama sesuai perannya, tanpa menghalangi.
- **Cakupan**: dialog langkah (maksimal 6), pilih jalur menurut peran dan tier, lewati, ulangi dari menu, status per akun di D1 sehingga tidak berulang antar perangkat.
- **Di luar cakupan**: video, gamifikasi, tur khusus tiap halaman.
- **Dipakai ulang**: `public/inti/kepala.js` (menu akun), `public/inti/akun_menu.js`, `public/panduan.html`, `public/data/teks_panduan.json`, `i18n`.
- **Sukses**: lolos uji INP dan aksesibilitas (fokus, Escape, `prefers-reduced-motion`).

### 100 Papan "apa yang baru"

- **Tujuan**: pengguna melihat apa yang berubah di platform: data baru, fitur baru, dokumen baru.
- **Cakupan**: umpan gabungan (catatan rilis tulisan admin, perubahan data dari bot, regulasi dan konsultasi baru), penanda "baru bagi saya", halaman `/baru`, titik di menu.
- **Di luar cakupan**: komentar, suka (itu `/roadmap`), surel (Q-07).
- **Dipakai ulang**: pola `ikuti_lihat` (`0019`), `public/data/kesegaran.json`, `public/admin_kesegaran.js`, `roadmap.json` (tautan, bukan duplikat), `hukum/_status.json`.
- **Sukses**: butir baru muncul setelah bot menggabung PR data; titik padam setelah dilihat.

### 96 PWA

- **Tujuan**: platform bisa dipasang di ponsel dan membuka kerangka layar tanpa jaringan.
- **Cakupan**: `manifest.webmanifest` situs penuh, service worker dengan cache kerangka (`/inti/*`, `/i18n/*`, `/fonts/*`, halaman offline), pembaruan versi dengan pemberitahuan, pembersihan saat keluar, tanpa menyimpan respons `/api/*` kecuali daftar putih (KTA sendiri atas izin).
- **Di luar cakupan**: notifikasi dorong, sinkron latar, mode offline untuk data (Q-12).
- **Dipakai ulang**: `public/kta.webmanifest`, `wrangler.jsonc` (`run_worker_first`), `public/_headers`, `public/inti/*` (sudah publik, D19).
- **Sukses**: lolos kriteria pemasangan peramban; keluar dari akun membersihkan cache pengguna.

### 66 KTA di dompet ponsel

- **Tujuan**: anggota membawa KTA di ponsel dan bisa menunjukkan QR verifikasi tanpa koneksi.
- **Tahap A (jalan, tanpa biaya)**: kartu tersimpan offline dengan izin eksplisit, simpan sebagai gambar, QR ke `/api/kta/verifikasi/:token`, tombol "Pasang di layar utama".
- **Tahap B (tertahan Q-05)**: Google Wallet atau Apple Wallet.
- **Dipakai ulang**: `public/kta_kartu.js`, `public/kta.js`, `public/kta_v.js`, `src/kta.js:15,140`, `public/kta.webmanifest`.
- **Sukses**: KTA tampil dan QR dapat dipindai dalam mode pesawat; KTA yang dicabut tampil "dicabut" saat verifikasi daring.

## Tertahan (hanya pertanyaan, lihat `KEPUTUSAN.md` D)

| Fitur | Pertanyaan | Bawaan |
| --- | --- | --- |
| 55 unduh CSV publik | Q-20 | tidak ada unduhan baru |
| 60 API mitra bertoken | Q-21 | tidak dibangun |
| 62 pengingat iuran otomatis | Q-22 | tidak ada kiriman otomatis |
| 78 registri pemasang terpercaya | Q-23 | tidak dibangun |
| 99 bahasa Mandarin | Q-24 | disembunyikan |

## Ukuran keberhasilan gelombang

| Ukuran | Target | Cara ukur |
| --- | --- | --- |
| Rute baru tanpa uji peran | 0 | `gerbang-cakupan-rute` |
| Tabel baru tanpa uji D1 | 0 | RENCANA-UJI §2.1 |
| Angka tanpa sumber di layar baru | 0 | `selera-angka` |
| Layar baru tanpa kunci en | 0 | `gerbang-i18n` |
| Pembaruan baca D1 per hari dari fitur baru | kurang dari 3% kuota | `perf-reviewer`, RU §2.6 |
