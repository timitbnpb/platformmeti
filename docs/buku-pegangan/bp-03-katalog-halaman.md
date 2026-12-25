# BP-03 Katalog halaman

| Nomor | Level | Revisi | Berlaku | Pemilik berkas |
| --- | --- | --- | --- | --- |
| BP-03 | Katalog | 01 | 25 Des 2026 | Pengelola repo Platform METI |

Katalog ini menjawab, untuk tiap alamat di situs: pertanyaan apa yang dijawab, isinya, dari mana datanya, siapa boleh membuka, apa yang bisa dilakukan, berkas mana yang diubah, dan uji mana yang menjaganya. Bentuknya meniru katalog modul Sistem Pabrik butir BP-03. Daftar halaman diambil dari `public/inti/peta_situs.js`, nama dari `public/i18n/id.json` (kunci `ps.h.*`).

## Cara membaca

- Satu blok `### \`/jalur\` Nama` per halaman. Urutan: kelompok menu, subkelompok, lalu urutan di `public/inti/peta_situs.js`.
- Nama berkas data tanpa awalan berarti `public/data/<nama>`; rute berawalan `/api/` dilayani `src/worker.js` dan modul di `src/`.
- "Siapa" mengikuti gerbang di `src/worker.js`: hanya pola `PUBLIK` yang terbuka tanpa login, `/admin` dan `/direktori` ada di `TERKUNCI`, sisanya cukup login. Hak per aksi diputus server (`src/hak.js`, `src/util.js` fungsi `perlu`); layar hanya menyembunyikan tombol.
- Pada halaman teknologi dan halaman modul lain, daftar di "Isi dan tab" adalah bagian; tampilannya paling banyak enam tab dan bagian serumpun dilipat (E-10, E-41, `public/inti/modul.js`).
- Peran: publik, anggota, pengurus, kurator, wilayah, admin, super (`src/hak/inti.js`).
- "Uji" hanya uji khusus halaman atau datanya. Semua halaman juga kena gerbang situs: `tests/gerbang-peta-situs.test.mjs`, `tests/gerbang-tautan-internal.test.mjs`, `tests/gerbang-i18n.test.mjs`, `tests/gerbang-bertaut.test.mjs`, dan `tests/gerbang-innerhtml.test.mjs`; rute API dijaga `tests/gerbang-cakupan-rute.test.mjs`.
- Daftar di sini bisa basi. Jumlah halaman: `node -e 'import("./public/inti/peta_situs.js").then(m=>console.log(m.SEMUA.length))'`.

## Jumlah per kelompok

Dihitung 25 Des 2026 dari `SEMUA` di `public/inti/peta_situs.js`. Kolom terakhir: tampil di menu (`menu` tidak 0).

| Kelompok | Subkelompok | Halaman | Di menu |
| --- | --- | --- | --- |
| Beranda | Beranda, Cari dan tanya | 4 | 1 |
| Teknologi | Semua teknologi, Energi terbarukan, Energi baru dan transisi | 14 | 14 |
| Wilayah | Peta dan daerah, Sistem kelistrikan, Akses dan tapak | 16 | 16 |
| Proyek | Proyek dan pengadaan, Investasi dan pasar, Industri dan pasokan | 10 | 9 |
| Kebijakan | Aturan dan izin, Target dan program, Isu dan politik | 11 | 11 |
| Pelaku | Direktori, Peta pelaku, Tenaga kerja | 8 | 6 |
| Data | Temuan dan indeks, Data dan metode, Terbitan dan rujukan, Belajar dan alat | 25 | 24 |
| Kabar | Kabar, Agenda, Dokumentasi | 13 | 7 |
| METI | Profil dan arah, Kerja organisasi | 12 | 11 |
| Akun | Masuk dan daftar, Ruang anggota, Verifikasi, Kerja internal, Halaman sistem | 31 | 0 |
| Total |  | 144 | 99 |

## Menambah halaman

1. Tulis dulu pertanyaan yang dijawab. Daftar pertanyaan yang dijawab platform ada di bagian 1 `docs/perencanaan/ARSITEKTUR-INFORMASI.md`; bila sudah ada rumahnya, jadikan tab atau bagian, bukan halaman baru.
2. E-05: daftarkan tepat sekali di `public/inti/peta_situs.js` (jalur, ikon, opsi `menu` atau `publik`). Menu, subnav, remah roti, dan pencarian membaca dari sana. Halaman tumpang tindih digabung dan alamat lama dialihkan 301 (E-06, `ALIH_GABUNG` di `src/worker.js`).
3. Label `ps.h.<kode>` di tiga bahasa (`public/i18n/id.json`, `en.json`, `zh.json`); ikon menu unik dan ada di `public/img/ikon.svg`.
4. E-41: paling banyak enam tab, bagian pendamping dilipat (`public/inti/modul.js` mengelompokkan bagian ber-`g` sama), daftar panjang berpaginasi bernomor, ada remah roti ke induk (`public/inti/tab_halaman.js`, `tests/gerbang-bertaut.test.mjs`).
5. Bila halaman publik (E-02: hanya angka agregat bersumber), tambahkan juga ke pola `PUBLIK` di `src/worker.js`; opsi `publik` di peta situs saja tidak membukanya.
6. Rute API baru didaftarkan di `tests/e2e/cakupan.json` dengan uji peran benar dan salah.
7. Tambahkan blok di katalog ini.

## Beranda

**Subkelompok: Beranda**

### `/` Beranda

- Pertanyaan: Bagaimana kondisi energi terbarukan Indonesia sekarang dan apa yang berubah minggu ini?
- Isi dan tab: Angka nasional, peta, yang berubah minggu ini, peluang proyek, susunan beranda per peran; berita, peluang, dan agenda hanya diambil sesudah masuk (E-02, E-11)
- Data: `angka_kunci.json`, `beranda.json`, `beranda_rinci.json`, `beranda_peta.json`, `/api/foto-berita/`
- Siapa: publik, tanpa login (tamu hanya angka agregat)
- Aksi: buka peta, lompat ke proyek dan peluang, ikuti tur
- Terkait: `/peta`, `/proyek`, `/berita`, `/masuk`, `/daftar`
- Berkas: `public/index.html`, `public/beranda.js`, `public/inti/beranda_peran.js`, `public/inti/konten_beranda.js`
- Uji: `tests/beranda-potret.test.mjs`, `tests/sesi.test.mjs`

**Subkelompok: Cari dan tanya**

### `/cari` Pencarian

- Pertanyaan: Di mana proyek, organisasi, orang, regulasi, pasal, topik, berita, atau program yang saya cari?
- Isi dan tab: Satu kotak, chip per jenis, riwayat cari, jawaban cepat, 20 baris per halaman
- Data: indeks per jenis dimuat malas lewat `public/inti/cari_indeks.js` (peringkat di `public/inti/cari_rumus.js`)
- Siapa: akun masuk, semua peran; tamu dialihkan ke `/masuk`; tidak tampil di menu
- Aksi: ketik, saring jenis, buka hasil
- Terkait: `/tanya`, semua halaman rincian
- Berkas: `public/cari.html`, `public/cari.js`, `public/inti/cari_indeks.js`, `public/inti/cari_rumus.js`
- Uji: `tests/indeks_cari.test.mjs`, `tests/cari-global.test.mjs`, `tests/cari-b37.test.mjs`

### `/tanya` Tanya AI

- Pertanyaan: Apa jawaban platform atas pertanyaan saya, dengan sumbernya?
- Isi dan tab: Percakapan tanya jawab; riwayat hanya di `sessionStorage` peramban
- Data: `/api/tanya`
- Siapa: akun masuk, semua peran; tamu dialihkan ke `/masuk`; tidak tampil di menu
- Aksi: bertanya, buka kartu sumber
- Terkait: `/cari`, `/metode`
- Berkas: `public/tanya.html`, `public/tanya.js`
- Uji: `tests/tanya.test.mjs`, `tests/tanya-rute.test.mjs`, `tests/tanya-nilai.test.mjs`, `tests/tanya-uji60.test.mjs`, `tests/s-worker-tanya.test.mjs`

### `/baru` Apa yang baru

- Pertanyaan: Apa yang baru di platform sejak kunjungan terakhir?
- Isi dan tab: Catatan rilis terbit digabung butir pembaruan data otomatis, per hari, paginasi bernomor; membuka halaman menandai sudah dilihat
- Data: `/api/baru`, `/api/baru/lihat`, `apa_baru_data.json`, `rilis_platform.json`, `perubahan_data.json`
- Siapa: akun masuk, semua peran; tamu dialihkan ke `/masuk`; tidak tampil di menu
- Aksi: baca, ganti halaman; catatan rilis ditulis dari tab Apa yang baru di `/admin`
- Terkait: `/admin`, `/data`
- Berkas: `public/baru.html`, `public/baru.js`
- Uji: `tests/skema-0049.test.mjs`, `tests/apa-baru-pipa.test.mjs`

## Teknologi

**Subkelompok: Semua teknologi**

### `/teknologi` Ringkasan teknologi

- Pertanyaan: Bagaimana keadaan tiap teknologi energi: potensi, terpasang, rencana, pemain, harga, berita?
- Isi dan tab: Dua tab: modul per teknologi dan pelacak; kematangan teknologi, tren dunia, arah
- Data: `tren_dunia.json`, `arah.json`, `/api/direktori/potret/`
- Siapa: akun masuk, semua peran; tamu dialihkan ke `/masuk`
- Aksi: pilih teknologi, buka tab pelacak, unduh/urut tabel
- Terkait: semua halaman teknologi, `/peta`, `/proyek`
- Berkas: `public/teknologi.html`, `public/teknologi_halaman.js`, `public/teknologi.js`, `public/pelacak.js`, `public/tek_kematangan.js`
- Uji: `tests/arah.test.mjs`, `tests/gas_modul.test.mjs`, `tests/produk-meti.test.mjs`, `tests/treemap.test.mjs`, `tests/rute-gabung.test.mjs`

### `/penerapan` Energi per sektor

- Pertanyaan: Energi terbarukan apa yang cocok untuk satu sektor pengguna?
- Isi dan tab: Daftar sektor yang bisa dicari, inovasi terapan, dan sistem hibrida; rincian `?s=<id>`: Ringkasan, Penerapan, Kasus, Potensi, Hambatan, Langkah
- Data: `penerapan/indeks.json`, `penerapan/<id>.json`
- Siapa: akun masuk, semua peran; tamu dialihkan ke `/masuk`
- Aksi: cari sektor, saring teknologi, buka rincian
- Terkait: `/teknologi`, `/industri`, `/jenis-pembangkit`
- Berkas: `public/penerapan.html`, `public/penerapan.js`, `public/inovasi_terapan.js`, `public/hibrida_layar.js`
- Uji: belum ada uji khusus

**Subkelompok: Energi terbarukan**

### `/surya` Surya

- Pertanyaan: Bagaimana rantai surya dari pasir silika sampai program PLTS 100 GW?
- Isi dan tab: Ringkasan, Dasar; Potensi; Bahan baku, Polisilikon sampai modul, Daur ulang panel; Proyek; Biaya dan model bisnis, Kebijakan dan TKDN; Isu
- Data: `surya_modul.json`, `rantai_plts.json`, `plts_atap.json`, `plts_atap_hitung.json`, `potensi_atlas.json`, `riset/plts_terapung.json`, `riset/daur_ulang.json`, `topik/surya.json`, `biaya_bangun.json`, `program_analisis.json`, `global/pemasok_surya.json`, `global/pabrik_dunia.json`, `global/neraca_pasokan.json`, `global/produk.json`, `global/benchmark_harga.json`, `global/kebijakan_dagang.json`, `global/simulasi_tkdn.json`, `dagang_komponen.json`, `proyek.json`, `korporat.json`, `radar_kabupaten.json`, `organisasi.json`, `regulasi.json`
- Siapa: akun masuk, semua peran; tamu dialihkan ke `/masuk`
- Aksi: ganti tab (`?tab=`), buka bagian yang dilipat, telusuri sumber dan tingkat bukti
- Terkait: `/hitung`, `/rantai-global`, `/program`
- Berkas: `public/surya.html`, `public/surya.js`, `public/sy_umum.js`, `public/sy_tab.js`
- Uji: `tests/surya_modul.test.mjs`

### `/angin` Angin

- Pertanyaan: Di mana angin bisa dibangun dan apa hambatannya?
- Isi dan tab: Ringkasan, Dasar, Potensi, Proyek, Rantai pasok, Pelabuhan dan logistik, Biaya dan LCOE, Lelang dan TKDN, Kebijakan, Pemain, Isu
- Data: `angin.json`, `proyek_terpadu.json`, `ruptl.json`, `lelang.json`, `topik/bayu.json`, `global/pemasok_lain.json`, `global/logistik.json`, `global/potensi_atlas.json`, `peluang.json`, `dagang_komponen.json`, `isu.json`, `regulasi.json`, `organisasi.json`
- Siapa: akun masuk, semua peran; tamu dialihkan ke `/masuk`
- Aksi: ganti tab (`?tab=`), buka bagian yang dilipat, telusuri sumber dan tingkat bukti
- Terkait: `/lelang`, `/atlas`, `/rantai-global`
- Berkas: `public/angin.html`, `public/angin.js`, `public/ang_umum.js`
- Uji: `tests/angin_modul.test.mjs`, `tests/topik_bayu.test.mjs`

### `/hidro` Air

- Pertanyaan: Berapa potensi air, pembangkit apa yang ada, dan apa risikonya?
- Isi dan tab: Ringkasan, Dasar, Potensi dan DAS, Bendungan PUPR, PLTA dan PLTM, Pumped storage, Pemasok turbin, RUPTL dan kebijakan, Biaya dan LCOE, Pendanaan, Isu sosial-lingkungan
- Data: `hidro.json`, `air_energi.json`, `riset/pumped_storage_offshore.json`, `ruptl.json`, `pendanaan.json`, `topik/hidro.json`, `global/pemasok_lain.json`, `biaya_bangun.json`, `proyek_terpadu.json`, `isu.json`, `regulasi.json`, `organisasi.json`
- Siapa: akun masuk, semua peran; tamu dialihkan ke `/masuk`
- Aksi: ganti tab (`?tab=`), buka bagian yang dilipat, telusuri sumber dan tingkat bukti
- Terkait: `/air-energi`, `/risiko`
- Berkas: `public/hidro.html`, `public/hidro.js`, `public/hdr_umum.js`, `public/hdr_hitung.js`
- Uji: `tests/hidro_modul.test.mjs`, `tests/topik_hidro.test.mjs`

### `/panas-bumi` Panas bumi

- Pertanyaan: Di mana panas bumi tersedia, sejauh mana dikembangkan, dan berapa harganya?
- Isi dan tab: Ringkasan, Dasar, Sumber daya dan WKP, Eksplorasi dan pengeboran, Pembangkit, Pemanfaatan langsung, Teknologi dan pemasok, PPA dan harga, Kebijakan, Pemain, Isu sosial-lingkungan
- Data: `wkp.json`, `panas_bumi.json`, `proyek_terpadu.json`, `biaya_bangun.json`, `global/pemasok_lain.json`, `isu.json`, `regulasi.json`, `organisasi.json`
- Siapa: akun masuk, semua peran; tamu dialihkan ke `/masuk`
- Aksi: ganti tab (`?tab=`), buka bagian yang dilipat, telusuri sumber dan tingkat bukti
- Terkait: `/lelang`, `/perizinan`
- Berkas: `public/panas-bumi.html`, `public/panas-bumi.js`, `public/pbm_umum.js`
- Uji: `tests/panas_bumi_modul.test.mjs`, `tests/topik_panas_bumi.test.mjs`

### `/bioenergi` Bioenergi

- Pertanyaan: Dari mana bahan bakar nabati dan biomassa, dan apakah neracanya cukup?
- Isi dan tab: ringkasan, dasar, bahan baku, neraca CPO, biodiesel, bioetanol, SAF, listrik biomassa, biogas, pelet, dana, isu
- Data: `bioenergi.json`, `riset/biomassa.json`, `energi_baru.json`, `global/pemasok_lain.json`, `organisasi.json`
- Siapa: akun masuk, semua peran; tamu dialihkan ke `/masuk`
- Aksi: ganti tab (`?tab=`), buka bagian yang dilipat, telusuri sumber dan tingkat bukti
- Terkait: `/hitung`, `/rantai-global`
- Berkas: `public/bioenergi.html`, `public/bioenergi.js`, `public/bio_umum.js`
- Uji: `tests/bioenergi_modul.test.mjs`, `tests/topik_bioenergi.test.mjs`

### `/sampah-energi` Sampah jadi energi

- Pertanyaan: Kota mana mengubah sampah jadi energi, oleh siapa, dan dengan tarif berapa?
- Isi dan tab: Ringkasan, Dasar, Sampah dan TPA, 33 kota, Konsorsium, Jalur teknologi, Pemasok global, Perpres 109, Tipping fee, Penolakan
- Data: `sampah_energi.json`, `psel.json`, `proyek_terpadu.json`, `global/pemasok_wte.json`, `isu.json`, `regulasi.json`, `organisasi.json`
- Siapa: akun masuk, semua peran; tamu dialihkan ke `/masuk`
- Aksi: ganti tab (`?tab=`), buka bagian yang dilipat, telusuri sumber dan tingkat bukti
- Terkait: `/program`, `/rantai-global`
- Berkas: `public/sampah-energi.html`, `public/sampah-energi.js`, `public/swe_umum.js`
- Uji: `tests/sampah_energi_modul.test.mjs`, `tests/topik_sampah_energi.test.mjs`

### `/energi-laut` Energi ombak dan laut

- Pertanyaan: Seberapa siap energi ombak, arus, pasang surut, dan panas laut untuk Indonesia?
- Isi dan tab: Enam kelompok: ringkasan dan dasar, sumber daya, teknologi dan pemasok, proyek di Indonesia dan dunia, biaya dan kebijakan, pelaku dan riset
- Data: `energi_laut.json`, `topik/energi_laut.json`
- Siapa: akun masuk, semua peran; tamu dialihkan ke `/masuk`
- Aksi: ganti tab, buka bagian, hitung biaya per unit
- Terkait: `/hidro`, `/angin`, `/potensi`
- Berkas: `public/energi-laut.html`, `public/energi-laut.js`, `public/laut_umum.js`
- Uji: `tests/topik_enam.test.mjs`, `tests/e2e-browser/laut.spec.mjs`

**Subkelompok: Energi baru dan transisi**

### `/hidrogen` Hidrogen

- Pertanyaan: Apakah hidrogen dan amonia hijau masuk akal di Indonesia, dan untuk pasar mana?
- Isi dan tab: Ringkasan, Dasar, Sumber listrik, Elektroliser, Produksi H2, Proyek dunia, Turunan, Pemakaian, Ekspor, Biaya, Kebijakan, Isu
- Data: `hidrogen.json`, `energi_baru.json`, `proyek.json`, `biaya_bangun.json`, `pendanaan_internasional.json`, `global/pemasok_lain.json`, `global/potensi_atlas.json`, `organisasi.json`
- Siapa: akun masuk, semua peran; tamu dialihkan ke `/masuk`
- Aksi: ganti tab (`?tab=`), buka bagian yang dilipat, telusuri sumber dan tingkat bukti
- Terkait: `/rantai-global`, `/transisi-pltu`
- Berkas: `public/hidrogen.html`, `public/hidrogen.js`, `public/h2_umum.js`
- Uji: `tests/hidrogen_modul.test.mjs`, `tests/topik_hidrogen.test.mjs`

### `/nuklir` Nuklir

- Pertanyaan: Sejauh mana rencana PLTN dan apa yang masih harus dipenuhi?
- Isi dan tab: Ringkasan, Dasar nuklir, Pembanding ASEAN, Rencana dan target, Kandidat tapak, Teknologi dan vendor, Reaktor riset BRIN, Bahan bakar, NEPIO dan perizinan (termasuk ringkasan aturan nuklir per pasal), Pembiayaan, Keselamatan dan limbah, Opini publik
- Data: `nuklir.json`, `nuklir_ringkas.json`, `energi_baru.json`, `topik/nuklir.json`, `proyek_terpadu.json`, `isu.json`, `regulasi.json`, `organisasi.json`
- Siapa: akun masuk, semua peran; tamu dialihkan ke `/masuk`
- Aksi: ganti tab (`?tab=`), buka bagian yang dilipat, telusuri sumber dan tingkat bukti
- Terkait: `/regulasi`, `/isu`
- Berkas: `public/nuklir.html`, `public/nuklir.js`, `public/nkl_umum.js`
- Uji: `tests/nuklir_modul.test.mjs`

### `/baterai-ev` Baterai dan kendaraan listrik

- Pertanyaan: Bagaimana rantai dari nikel sampai kendaraan listrik dan penyimpanan jaringan?
- Isi dan tab: Ringkasan, Dasar, Tambang, Pengolahan, Prekursor dan katoda, Sel dan pack, Daur ulang, Kendaraan listrik, Pengisian, BESS jaringan
- Data: `baterai_ev.json`, `hilirisasi.json`, `captive_power.json`, `akses_energi.json`, `insentif_fiskal.json`, `tkdn_produk.json`, `regulasi.json`
- Siapa: akun masuk, semua peran; tamu dialihkan ke `/masuk`
- Aksi: ganti tab (`?tab=`), buka bagian yang dilipat, telusuri sumber dan tingkat bukti
- Terkait: `/industri`, `/akses-energi`
- Berkas: `public/baterai-ev.html`, `public/baterai-ev.js`, `public/be_umum.js`, `public/be_tab.js`
- Uji: `tests/baterai_ev.test.mjs`

### `/gas` Gas transisi

- Pertanyaan: Apakah gas jembatan transisi atau aset yang akan terkunci?
- Isi dan tab: Neraca dan DMO, Transisi dan risiko, Pembangkit, LNG dan FSRU, Jaringan pipa, Kontrak dan harga, Kebijakan, Pemain, Isu
- Data: `gas.json`, `energi_baru.json`, `pendanaan_internasional.json`, `isu.json`, `regulasi.json`, `organisasi.json`
- Siapa: akun masuk, semua peran; tamu dialihkan ke `/masuk`
- Aksi: ganti tab (`?tab=`), buka bagian yang dilipat, telusuri sumber dan tingkat bukti
- Terkait: `/transisi-pltu`, `/jaringan`
- Berkas: `public/gas.html`, `public/gas.js`, `public/gsj_umum.js`
- Uji: `tests/gas_modul.test.mjs`

### `/transisi-pltu` Transisi PLTU

- Pertanyaan: PLTU mana dipensiunkan, diganti apa, dan siapa terdampak?
- Isi dan tab: Armada, Tambang, Emisi, Pensiun dini, Pengganti terbarukan, Co-firing, Energi baru lain, Pendanaan, Kebijakan, Pekerja, Isu, Dasar; `/energi-baru` dialihkan ke tab enb
- Data: `transisi_pltu.json`, `pltu.json`, `captive_power.json`, `jetp_cipp.json`, `energi_baru.json`, `ruptl.json`, `riset/tenaga_kerja.json`, `pasar_listrik.json`, `global/pembiayaan_luar.json`, `bioenergi.json`, `isu.json`, `regulasi.json`, `organisasi.json`
- Siapa: akun masuk, semua peran; tamu dialihkan ke `/masuk`
- Aksi: ganti tab (`?tab=`), buka bagian yang dilipat, telusuri sumber dan tingkat bukti
- Terkait: `/target`, `/industri`, `/akses-energi`
- Berkas: `public/transisi-pltu.html`, `public/transisi-pltu.js`, `public/tpl_umum.js`
- Uji: `tests/transisi_pltu.test.mjs`, `tests/energi_baru.test.mjs`, `tests/rute-gabung.test.mjs`

## Wilayah

**Subkelompok: Peta dan daerah**

### `/peta` Peta nasional

- Pertanyaan: Apa yang ada di lokasi tertentu di peta Indonesia?
- Isi dan tab: Satu peta MapLibre; lapisan proyek, jaringan, peluang, risiko, wilayah dari panel geser; keadaan di URL
- Data: `peta_lapisan.json` (indeks lapisan), berkas lapisan dimuat saat dinyalakan
- Siapa: akun masuk, semua peran; tamu dialihkan ke `/masuk`
- Aksi: nyalakan lapisan, saring, klik objek, bagikan tautan
- Terkait: `/wilayah`, `/cek-lokasi`, `/p/<id>`
- Berkas: `public/peta.html`, `public/peta.js`, `public/peta_lapis.js`
- Uji: `tests/peta.test.mjs`, `tests/gerbang-tautan-internal.test.mjs`, `tests/tanya-rute.test.mjs`

### `/wilayah` Provinsi

- Pertanyaan: Bagaimana profil energi terbarukan tiap provinsi (dan kabupaten)?
- Isi dan tab: Koroplet 38 provinsi; profil provinsi dan kabupaten: kapasitas, potensi, proyek, rapor, pakar, klaim lahan; kartu arah transisi energi wilayah dari buku kajian Bappenas 2026 (K-6)
- Data: `wilayah.json`, `strategi_wilayah.json`, `kelistrikan.json`, `rued_capaian.json`, `ruptl.json`, `kabkota/indeks.json`, `riset_kampus.json`, `klaim_lahan.json`, `/api/meti-wilayah/`, `/api/direktori/potret/`
- Siapa: akun masuk, semua peran; tamu dialihkan ke `/masuk`
- Aksi: pilih provinsi (`?prov=XX` atau `/wilayah/<kode>`), saring, ikuti, ajukan koreksi, cetak poster/paket
- Terkait: `/atlas`, `/pemda`, `/meti-wilayah`, `/kinerja`
- Berkas: `public/wilayah.html`, `public/wilayah.js`, `public/wilayah_profil.js`, `public/wilayah_kab.js`, `public/wilayah_rapor.js`, `public/strategi_wilayah.js`, `public/tertaut.js`, `public/tertaut_lain.js` (blok tautan di `/wilayah/<kode>`, `/o/<id>`, `/p/<id>`, dan `/kawasan/<id>`; datanya dimuat saat blok mendekati layar)
- Uji: `tests/strategi_wilayah.test.mjs`, `tests/wilayah-alamat.test.mjs`, `tests/wilayah-profil_grafik.test.mjs`, `tests/kurs-satu-sumber.test.mjs`, `tests/tertaut-lain.test.mjs`

### `/atlas` Atlas wilayah

- Pertanyaan: Bagaimana satu ukuran energi tersebar per provinsi dan kabupaten?
- Isi dan tab: Atlas bertingkat; nilai provinsi tidak diwariskan ke kabupaten; `?u=&prov=&kab=`
- Data: `atlas.json`, `teks_atlas.json`
- Siapa: akun masuk, semua peran; tamu dialihkan ke `/masuk`
- Aksi: pilih ukuran, turun ke kabupaten, unduh PNG dan CSV
- Terkait: `/wilayah`, `/radar`
- Berkas: `public/atlas.html`, `public/atlas.js`, `public/atlas_rumus.js`
- Uji: `tests/atlas.test.mjs`

### `/cek-lokasi` Cek titik lokasi

- Pertanyaan: Layak tidaknya satu titik koordinat, dan kawasan industri hijau mana yang cocok?
- Isi dan tab: Tab Titik (potensi surya, jarak gardu, status lahan, bencana, BPP, proyek terdekat, skor berlabel Hipotesis) dan Kawasan hijau
- Data: `potensi_atlas.json`, `radar_kabupaten.json`, `proyek.json`, `korporat.json`, `lokasi_hijau.json`
- Siapa: akun masuk, semua peran; tamu dialihkan ke `/masuk`
- Aksi: klik peta atau isi koordinat, cocokkan kawasan (alamat lama `/lokasi-hijau`)
- Terkait: `/peta`, `/kawasan`, `/risiko`
- Berkas: `public/cek-lokasi.html`, `public/cek_lokasi_halaman.js`, `public/cek-lokasi.js`, `public/lokasi_hijau.js`
- Uji: `tests/cek-lokasi.test.mjs`, `tests/lokasi-hijau.test.mjs`

### `/radar` Radar potensi

- Pertanyaan: Kabupaten mana paling menjanjikan, dan mana yang bisa melepas diesel?
- Isi dan tab: Tab Radar kabupaten dan Dedieselisasi; rumus di `public/radar_rumus.js`
- Data: `radar_kabupaten.json`, `dedieselisasi.json`
- Siapa: akun masuk, semua peran; tamu dialihkan ke `/masuk`
- Aksi: urut, saring provinsi, buka rincian
- Terkait: `/desa-energi`, `/atlas`
- Berkas: `public/radar.html`, `public/radar.js`, `public/radar_kab.js`, `public/radar_ded.js`, `public/radar_rumus.js`
- Uji: `tests/radar-kabupaten.test.mjs`, `tests/radar-dedieselisasi.test.mjs`, `tests/kurs-satu-sumber.test.mjs`

### `/kawasan` Kawasan industri

- Pertanyaan: Berapa kebutuhan listrik kawasan industri dan apa sumbernya sekarang?
- Isi dan tab: Indeks kawasan industri dan KEK; `/kawasan/<id>` profil: pengelola, tenant, daya, rencana EBT, PLTU captive
- Data: `kawasan_industri.json`, `sistem_pln.json`
- Siapa: akun masuk, semua peran; tamu dialihkan ke `/masuk`
- Aksi: cari, saring, buka profil
- Terkait: `/industri`, `/sistem`
- Berkas: `public/kawasan.html`, `public/kawasan.js`
- Uji: `tests/sistem_pln.test.mjs`, `tests/indeks_cari.test.mjs`

### `/pemda` Pemerintah daerah

- Pertanyaan: Apa yang perlu diketahui kepala daerah tentang energi di wilayahnya?
- Isi dan tab: Indeks kesiapan, rapor transisi, banding kebijakan, lembar keputusan siap cetak, kabupaten/kota, dinas energi, emisi
- Data: `paket_pemda.json`, `teks_pemda.json`
- Siapa: akun masuk, semua peran; tamu dialihkan ke `/masuk`
- Aksi: pilih daerah, cetak lembar
- Terkait: `/wilayah`, `/perizinan`
- Berkas: `public/pemda.html`, `public/pemda.js`
- Uji: `tests/gerbang-konsistensi-data.test.mjs`, `tests/paket_info.test.mjs`

### `/potensi` Potensi Indonesia

- Pertanyaan: Di mana posisi Indonesia di dunia dan apa yang menghambat potensinya dipakai?
- Isi dan tab: Neraca potensi (terpasang, konstruksi, izin, rencana, sisa sebagai rentang, peta provinsi, 12 garap dulu), Posisi di dunia, Banding negara, Peta potensi, Masalah dan peluang, Siapa harus apa
- Data: `potensi/dunia.json`, `potensi/banding.json`, `potensi/lapisan.json`, `potensi/provinsi.json`, `potensi/neraca.json`, `potensi/neraca_provinsi.json` (`scripts/pipa/neraca.mjs` dari `data/potensi_neraca/`)
- Siapa: akun masuk, semua peran; tamu dialihkan ke `/masuk`
- Aksi: ganti tab, pilih lapisan peta dan negara pembanding
- Terkait: `/peta`, `/radar`, `/banding`
- Berkas: `public/potensi.html`, `public/potensi.js`, `public/potensi_dunia.js`, `public/potensi_banding.js`, `public/potensi_peta.js`, `public/potensi_neraca.js`
- Uji: `tests/potensi_layar.test.mjs`, `tests/neraca_negara.test.mjs`

**Subkelompok: Sistem kelistrikan**

### `/sistem` Sistem PLN

- Pertanyaan: Bagaimana keadaan tiap sistem PLN: kapasitas, beban, cadangan, BPP, rencana?
- Isi dan tab: Indeks sistem PLN; `/sistem/<id>` profil, RUPTL per tahun, interkoneksi, provinsi cakupan
- Data: `sistem_pln.json`, `wilayah.json`, `kawasan_industri.json`
- Siapa: akun masuk, semua peran; tamu dialihkan ke `/masuk`
- Aksi: buka profil sistem
- Terkait: `/jaringan`, `/keandalan`
- Berkas: `public/sistem.html`, `public/sistem.js`
- Uji: `tests/sistem_pln.test.mjs`

### `/jaringan` Jaringan transmisi

- Pertanyaan: Bagaimana listrik mengalir dan jaringan apa yang direncanakan?
- Isi dan tab: Aplikasi peta layar penuh: Kembaran, Bauran, Aliran, Ontologi, Ringkasan dan sumber, Rencana dan kebijakan (sub: RUPTL, antar-pulau dan ASEAN, penyimpanan dan curtailment, keandalan, pendanaan, pemain); `?tab=` lama dipetakan
- Data: `jaringan_modul.json`, `riset/jaringan.json`, `riset/curtailment.json`, `keandalan.json`, potret `public/data/kembaran/`, `riset/pumped_storage_offshore.json`, `pendanaan_internasional.json`, `global/pemasok_lain.json`, `organisasi.json`
- Siapa: akun masuk, semua peran; tamu dialihkan ke `/masuk`
- Aksi: ganti lapis dan mode, telusuri objek, klik aliran
- Terkait: `/sistem`, `/keandalan`
- Berkas: `public/jaringan.html`, `public/jaringan.js`, `public/jr_app.js`, `public/jr_peta.js`, `public/jr_ontologi.js`
- Uji: `tests/jaringan_modul.test.mjs`, `tests/ontologi-hitung.test.mjs`, `tests/potong-data.test.mjs`, `tests/gerbang-potret-kembaran.test.mjs`, `tests/graf_jaringan.test.mjs`

### `/keandalan` Keandalan

- Pertanyaan: Seberapa sering listrik padam dan sistem mana butuh penyimpanan?
- Isi dan tab: SAIDI/SAIFI nasional dan per unit, cadangan per sistem, susut; curtailment ditulis sebagai celah
- Data: `keandalan.json`, `kembaran/energi.json`, `kembaran/ringkas.json`, `wilayah.json`
- Siapa: akun masuk, semua peran; tamu dialihkan ke `/masuk`
- Aksi: urut dan saring sistem
- Terkait: `/sistem`, `/jaringan`
- Berkas: `public/keandalan.html`, `public/keandalan.js`
- Uji: `tests/perizinan-keandalan.test.mjs`

### `/kinerja` Kinerja pembangkit

- Pertanyaan: Seberapa sering pembangkit benar-benar berproduksi dibanding rencana?
- Isi dan tab: Faktor kapasitas aktual per teknologi dan per provinsi vs pembanding RUPTL (EST); bukan per unit
- Data: `kinerja_pembangkit.json`
- Siapa: akun masuk, semua peran; tamu dialihkan ke `/masuk`
- Aksi: saring teknologi dan provinsi
- Terkait: `/wilayah`, `/sistem`
- Berkas: `public/kinerja.html`, `public/kinerja.js`
- Uji: `tests/kinerja.test.mjs`

**Subkelompok: Akses dan tapak**

### `/akses-energi` Akses energi

- Pertanyaan: Siapa yang belum berlistrik dan bagaimana SPKLU, efisiensi, gender?
- Isi dan tab: Rasio elektrifikasi, desa berlistrik, konsumsi per kapita, SPKLU dan EV, efisiensi, gender dan inklusi
- Data: `akses_energi.json`, `hukum/katalog.json`, `topik/efisiensi.json`
- Siapa: akun masuk, semua peran; tamu dialihkan ke `/masuk`
- Aksi: saring provinsi, telusuri sumber
- Terkait: `/desa-energi`, `/baterai-ev`
- Berkas: `public/akses-energi.html`, `public/akses-energi.js`
- Uji: `tests/akses_energi.test.mjs`

### `/desa-energi` Desa energi

- Pertanyaan: Desa mana rentan energi dan bagaimana koperasi energi desa dibangun?
- Isi dan tab: Tab kasus, peta, hidro kecil, koperasi, diesel, metode; hanya informasi
- Data: `desa_akses.json`, `desa_energi.json`, `dedieselisasi.json`, `desa_energi_mandiri.json`, `teks_desa.json`
- Siapa: akun masuk, semua peran; tamu dialihkan ke `/masuk`
- Aksi: saring, lihat peta, hitung diesel
- Terkait: `/radar`, `/panduan`, `/hitung`
- Berkas: `public/desa-energi.html`, `public/desa-energi.js`
- Uji: `tests/desa-energi-mandiri.test.mjs`, `tests/diesel_rumus.test.mjs`, `tests/panen_k.test.mjs`

### `/air-energi` Air dan energi

- Pertanyaan: Seberapa rentan pembangkit hidro terhadap air dan berapa air dipakai pembangkit lain?
- Isi dan tab: Hidro ke sub-DAS dengan skor kerentanan (bobot Hipotesis), tren produksi vs El Nino, kebutuhan air
- Data: `air_energi.json`, `proyek_besar.json`, `public/data/geo/das_hidro.geojson`
- Siapa: akun masuk, semua peran; tamu dialihkan ke `/masuk`
- Aksi: saring, klik peta
- Terkait: `/hidro`, `/risiko`
- Berkas: `public/air-energi.html`, `public/air-energi.js`
- Uji: `tests/air-energi.test.mjs`

### `/risiko` Risiko tapak

- Pertanyaan: Proyek mana bertumpang dengan hutan, gambut, wilayah adat, atau rawan bencana?
- Isi dan tab: Peta risiko per proyek, lapisan geojson dinyalakan, peta panas isu kebijakan
- Data: `risiko_proyek.json`, `proyek_besar.json`, `public/data/geo/risiko_*.geojson`, `regulasi.json`, `amdal.json`, `isu.json`
- Siapa: akun masuk, semua peran; tamu dialihkan ke `/masuk`
- Aksi: nyalakan lapisan, buka rincian skor dan sumber
- Terkait: `/proyek`, `/isu`, `/cek-lokasi`
- Berkas: `public/risiko.html`, `public/risiko.js`, `public/risiko_kebijakan.js`
- Uji: `tests/risiko.test.mjs`, `tests/risiko_kebijakan.test.mjs`, `tests/keb_pantau.test.mjs`

## Proyek

**Subkelompok: Proyek dan pengadaan**

### `/proyek` Daftar proyek

- Pertanyaan: Proyek energi terbarukan apa yang ada, di tahap mana, oleh siapa?
- Isi dan tab: Tab proyek, terpadu, besar, berhenti, peringatan, tender; peta, corong, tabel 50 baris
- Data: `proyek.json`, `proyek_terpadu.json`, `proyek_macet.json`, `proyek_besar.json`, `ruptl.json`, `program.json`, `organisasi.json`, `berita.json`, `/api/macet/tinjauan`, `/api/direktori/potret/`
- Siapa: akun masuk, semua peran; tamu dialihkan ke `/masuk`
- Aksi: saring, urut, klik peta, ikuti, ajukan koreksi (alamat lama `/tender`, `/pelacak-proyek`, `/proyek-besar`, `/proyek-berhenti`)
- Terkait: `/p/<id>`, `/lelang`, `/program`
- Berkas: `public/proyek.html`, `public/proyek.js`, `public/proyek_tender.js`, `public/pelacak-proyek.js`, `public/proyek_besar.js`, `public/proyek_henti.js`, `public/macet.js`
- Uji: `tests/status_proyek.test.mjs`, `tests/proyek.test.mjs`, `tests/rute-gabung.test.mjs`, `tests/angka_kunci.test.mjs`, `tests/proyek-mutu.test.mjs`, `tests/proyek-macet-pipa.test.mjs`

### `/lelang` Lelang

- Pertanyaan: Lelang pengadaan EBT apa yang berjalan, siapa menang, harga berapa?
- Isi dan tab: Tab Papan tender (tender terbuka dengan batas waktu, syarat pokok, tautan resmi; yang lewat batas pindah sendiri ke arsip, K-9), Putaran, Pemenang dan peserta, Harga vs patokan Perpres 112/2022, Linimasa, Pembanding dunia
- Data: `papan_tender.json`, `lelang.json`, `peluang.json`, `global/lelang_dunia.json`
- Siapa: akun masuk, semua peran; tamu dialihkan ke `/masuk`
- Aksi: saring putaran, telusuri sumber
- Terkait: `/proyek`, `/regulasi`
- Berkas: `public/lelang.html`, `public/lelang.js`, `public/lelang_umum.js`, `public/lelang_papan.js`, `public/lelang_papan_hitung.js`
- Uji: `tests/lelang.test.mjs`, `tests/papan_tender.test.mjs`

### `/berkas-proyek` Berkas proyek

- Pertanyaan: Apa yang perlu disiapkan untuk satu tipe proyek energi, dari teknologi sampai dampak sosialnya?
- Isi dan tab: Per tipe proyek: teknologi, riset, alasan, integrasi, pemain, biaya dan arus kas, kerja sama, pengembangan, SROI, cara merupiahkan dampak, jejaring; bisa dicetak
- Data: `berkas_proyek/<id>.json`, `nilai_dampak.json`
- Siapa: anggota yang sudah masuk
- Aksi: pilih tipe, cetak, buka alat hitung
- Terkait: `/hitung`, `/jejaring`, `/investasi`
- Berkas: `public/berkas-proyek.html`, `public/berkas-proyek.js`, `public/berkas-proyek.css`, `scripts/pipa/berkas_proyek.mjs`
- Uji: `tests/berkas_proyek.test.mjs`

### `/p` Rincian proyek

- Pertanyaan: Apa status, pelaku, dana, dan risiko satu proyek?
- Isi dan tab: Profil `/p/<id>`: rincian, peta, riwayat, pemangku, komitmen, foto, dana, permintaan hijau, laporan, cek fakta, unit minat
- Data: `proyek.json` lapis publik, `proyek_macet.json`, `/api/proyek/<id>/foto|dana|laporan`, `/api/proyek-dana`, `/api/permintaan-hijau`, `/api/cek-fakta`, `/api/kiriman/`
- Siapa: akun masuk, semua peran; tamu dialihkan ke `/masuk`; unggahan dan kiriman diperiksa server; tidak tampil di menu
- Aksi: ikuti, ajukan koreksi, kirim foto/dana/laporan, nyatakan minat (kiriman dimoderasi)
- Terkait: `/proyek`, `/o/<id>`, `/admin` (tab Kiriman)
- Berkas: `public/p.html`, `public/p.js`, `public/profil.js`, `public/pemangku.js`, `public/kiriman.js`
- Uji: `tests/profil.test.mjs`, `tests/terpadu.test.mjs`, `tests/og.test.mjs`, `tests/t-bot-pustaka.test.mjs`, `tests/kiriman.test.mjs`

**Subkelompok: Investasi dan pasar**

### `/investasi` Investasi

- Pertanyaan: Proyek mana siap didanai, berapa biayanya, dan dari mana dananya?
- Isi dan tab: Enam tab: Proyek, Jalur masuk, Model keuangan, Peluang per provinsi (peta, hitung, PLTS atap), Pembiayaan hijau dan pemberi, Biaya (listrik, komponen)
- Data: `investasi.json`, `peluang.json`, `biaya_listrik.json`, `biaya_bangun.json`, `keuangan_hijau.json`, `pendanaan.json`, `pendanaan_internasional.json`, `obligasi_hijau.json`, `taksonomi_ojk.json`, `harga_komponen.json`, `/api/proyek-dana`
- Siapa: akun masuk, semua peran; tamu dialihkan ke `/masuk`
- Aksi: hitung model, saring peluang, unduh lembar (alamat lama `/peluang`, `/model-keuangan`, `/keuangan-hijau`, `/biaya-listrik`, `/harga-komponen`, `/kelayakan`); bukan rekomendasi investasi
- Terkait: `/transaksi`, `/hitung`, `/proyek`
- Berkas: `public/investasi.html`, `public/investasi_halaman.js`, `public/investasi.js`, `public/model_keuangan.js`, `public/peluang_halaman.js`, `public/keuangan_hijau.js`, `public/biaya_halaman.js`, `public/inv_jalur.js`
- Uji: `tests/investasi.test.mjs`, `tests/inv_jalur.test.mjs`, `tests/inv_pemberi.test.mjs`, `tests/model_keuangan.test.mjs`, `tests/peluang.test.mjs`, `tests/biaya-listrik.test.mjs`, `tests/harga-komponen.test.mjs`, `tests/kelayakan-rumus.test.mjs`

### `/transaksi` Transaksi

- Pertanyaan: Siapa mengakuisisi, menerbitkan obligasi, atau membiayai apa?
- Isi dan tab: Akuisisi, IPO, obligasi hijau, pembiayaan proyek, investasi asing, JV; nilai, pihak, sumber, tingkat bukti
- Data: `transaksi.json`
- Siapa: akun masuk, semua peran; tamu dialihkan ke `/masuk`
- Aksi: saring, lihat peta dan grafik
- Terkait: `/investasi`, `/o/<id>`
- Berkas: `public/transaksi.html`, `public/transaksi.js`
- Uji: `tests/transaksi.test.mjs`

### `/karbon` Karbon

- Pertanyaan: Proyek karbon apa yang terdaftar dan bagaimana pasarnya?
- Isi dan tab: Tab registri, kredit per tahun dan sektor, pasar energi (termasuk bursa hulu ke hilir), pajak dan daya saing (simulasi pajak bisa digeser, CBAM, daya saing vs PLTU, rumus EST), hukum NEK, minat
- Data: `karbon_registri.json`, `karbon_pasar.json`, `integritas_karbon.json`, `klaim_lahan.json`, `karbon_bursa.json`, `karbon_pajak.json`, `/api/minat-unit`
- Siapa: akun masuk, semua peran; tamu dialihkan ke `/masuk`
- Aksi: saring registri, nyatakan minat unit
- Terkait: `/investasi`, `/regulasi`
- Berkas: `public/karbon.html`, `public/karbon.js`, `public/karbon_integritas.js`, `public/karbon_bursa.js`, `public/karbon_pajak.js`, `public/inti/karbon_pajak_rumus.js`, `scripts/pipa/karbon_pusat_data.mjs`
- Uji: `tests/karbon_registri.test.mjs`, `tests/karbon_rumus.test.mjs`, `tests/karbon_proyek.test.mjs`, `tests/minat.test.mjs`, `tests/karbon_pusat_data.test.mjs`

### `/pasar-listrik-hijau` Pasar listrik hijau

- Pertanyaan: Siapa IPP-nya, siapa berkomitmen RE100, dan apakah tarif hijau tersedia?
- Isi dan tab: IPP (dari GPPD), proyek per wilayah, komitmen RE100; REC, green tariff ditandai belum tersedia; kesediaan membayar per kWh (lipatan); Klub pembeli
- Data: `pasar_hijau.json`, `wtp.json`, `organisasi.json`, `/api/klub/saya|agregat|gabung|keluar`, `/api/permintaan-hijau`
- Siapa: akun masuk, semua peran; tamu dialihkan ke `/masuk`
- Aksi: gabung atau keluar klub pembeli
- Terkait: `/korporat`, `/o/<id>`
- Berkas: `public/pasar-listrik-hijau.html`, `public/pasar_hijau.js`, `public/klub.js`, `public/wtp.js`
- Uji: `tests/pasar-hijau.test.mjs`, `tests/skema-0049.test.mjs`, `tests/karbon_pusat_data.test.mjs`

**Subkelompok: Industri dan pasokan**

### `/industri` Industri dalam negeri

- Pertanyaan: Industri mana pakai PLTU sendiri dan bagaimana hilirisasi mineral kritis?
- Isi dan tab: Tab Captive (peta, MW EBT pengganti) dan Hilirisasi (smelter, sel, intensitas emisi) dan Pusat data (kebutuhan, pasokan 24 jam, contoh 50 MW, biaya per kWh, jalur hukum)
- Data: `captive_power.json`, `hilirisasi.json`, `pusat_data.json`
- Siapa: akun masuk, semua peran; tamu dialihkan ke `/masuk`
- Aksi: saring kawasan dan komoditas
- Terkait: `/kawasan`, `/baterai-ev`
- Berkas: `public/industri.html`, `public/industri.js`, `public/industri_pusat_data.js`, `public/inti/riset_ui.js`
- Uji: `tests/industri.test.mjs`, `tests/esg_rantai.test.mjs`, `tests/karbon_pusat_data.test.mjs`

### `/rantai-global` Rantai pasok global

- Pertanyaan: Dari mana komponen EBT dipasok, berapa harganya, dan apa risikonya?
- Isi dan tab: Pemasok, Pabrik, Produk, Harga, Logistik, Risiko, Kebijakan, Indonesia dan TKDN, WTE dan PSEL, Jalur dagang
- Data: paket rantai global `public/data/global/`, `psel.json`, `tkdn_produk.json`, `dagang_komponen.json`, `rantai_pasok.json`, `harga_komponen.json`, `jalur_dagang.json`, `tkdn.json`, `organisasi.json`
- Siapa: akun masuk, semua peran; tamu dialihkan ke `/masuk`
- Aksi: saring, simulasi TKDN, hitung biaya mendarat (alamat lama `/rantai` ke tab TKDN)
- Terkait: `/surya`, `/baterai-ev`, `/o/<id>`
- Berkas: `public/rantai-global.html`, `public/rantai-global.js`, `public/rg3_umum.js`, `public/rg3_pemasok.js`, `public/rantai_tkdn.js`, `public/jalur.js`
- Uji: `tests/rantai-dunia.test.mjs`, `tests/rantai_global_hitung.test.mjs`, `tests/simulasi_tkdn.test.mjs`, `tests/tkdn_katalog.test.mjs`, `tests/rute-gabung.test.mjs`

## Kebijakan

**Subkelompok: Aturan dan izin**

### `/regulasi` Regulasi

- Pertanyaan: Aturan apa yang berlaku, statusnya, dan apa isi pasalnya?
- Isi dan tab: Enam tab: daftar, konsultasi publik, hukum (cari pasal, dokumen, tanya, relasi, banding), kewenangan, kewajiban (rangkuman kewajiban bertaut pasal dan kalender bulan berulang, bukan daftar lengkap), RUU EBET (pokok bahasan; nomor pasal dan usulan METI yang belum ada ditulis apa adanya)
- Data: `regulasi.json`, `kewajiban_regulasi.json`, `ruu_ebet.json`, `hukum/katalog.json`, `wilayah.json`, `/api/hukum/cari|dok|ringkas|tanya`, `/api/konsultasi/`
- Siapa: akun masuk, semua peran; tamu dialihkan ke `/masuk`; konsultasi dan rekap diperiksa server (`src/konsultasi.js`)
- Aksi: cari, ikuti, ajukan koreksi, beri masukan konsultasi, unduh rekap DOCX (alamat lama `/hukum`)
- Terkait: `/kebijakan`, `/perizinan`, `/sikap`
- Berkas: `public/regulasi.html`, `public/regulasi.js`, `public/hukum_isi.js`, `public/konsultasi.js`, `public/regulasi_kewenangan.js`, `public/regulasi_wajib.js`
- Uji: `tests/regulasi_status.test.mjs`, `tests/regulasi_koreksi.test.mjs`, `tests/hukum.test.mjs`, `tests/konsultasi.test.mjs`, `tests/terpadu.test.mjs`

### `/kebijakan` Pelacak kebijakan

- Pertanyaan: Rancangan dan program apa yang sedang bergerak dan apa dampaknya?
- Isi dan tab: Pelacak RUU dan program, arsip masukan METI publik, dampak aturan, ASEAN, target dan NDC, emisi ketenagalistrikan, ringkasan satu halaman, matriks program x teknologi
- Data: `kebijakan_info.json`, `regulasi.json`, `arah.json`, `emisi_provinsi.json`, `amdal.json`, `tender.json`
- Siapa: akun masuk, semua peran; tamu dialihkan ke `/masuk`
- Aksi: saring, buka ringkasan
- Terkait: `/regulasi`, `/dpr-energi`, `/target`
- Berkas: `public/kebijakan.html`, `public/kebijakan.js`, `public/keb_pantau.js`, `public/arah.js`
- Uji: `tests/keb_pantau.test.mjs`, `tests/arah.test.mjs`

### `/perizinan` Alur perizinan

- Pertanyaan: Seberapa mudah izin EBT di tiap provinsi dan apa langkahnya?
- Isi dan tab: Tab Indeks perizinan provinsi (Hipotesis) dan Izin-kontrak listrik (alamat lama `/izin-kontrak`)
- Data: `perizinan_provinsi.json`, `izin_kontrak.json`
- Siapa: akun masuk, semua peran; tamu dialihkan ke `/masuk`
- Aksi: pilih provinsi, telusuri alur
- Terkait: `/pemda`, `/panduan`, `/regulasi`
- Berkas: `public/perizinan.html`, `public/perizinan_halaman.js`, `public/perizinan.js`, `public/izin-kontrak.js`
- Uji: `tests/perizinan-keandalan.test.mjs`, `tests/izin_alur.test.mjs`, `tests/rute-gabung.test.mjs`

### `/sertifikasi` Sertifikasi

- Pertanyaan: Sertifikat apa yang dibutuhkan orang, produk, pembangkit, atau organisasi?
- Isi dan tab: Orang, produk, bangunan, pembangkit, organisasi, karbon: prinsip, cara, lama, biaya, berlaku, lembaga; isian tanpa sumber tampil belum ada data
- Data: `sertifikasi.json`, `teks_sertifikasi.json`
- Siapa: akun masuk, semua peran; tamu dialihkan ke `/masuk`
- Aksi: saring jenis, buka sumber
- Terkait: `/kerja`, `/panduan`
- Berkas: `public/sertifikasi.html`, `public/sertifikasi.js`
- Uji: `tests/sertifikasi.test.mjs`

**Subkelompok: Target dan program**

### `/target` Target dan realisasi

- Pertanyaan: Target resmi lawan realisasi: seberapa jauh?
- Isi dan tab: Empat tab: Realisasi (termasuk kartu arah transisi energi tujuh wilayah, K-6), Transisi, Strategi, Rapor berkala (alamat lama `/transisi`, `/strategi`, `/rapor`)
- Data: `target.json`, `target_realisasi.json`, `strategi_wilayah.json`, `proyek.json`, `organisasi.json`, `regulasi.json`, `rapor/indeks.json`
- Siapa: akun masuk, semua peran; tamu dialihkan ke `/masuk`
- Aksi: ganti tab, pilih periode rapor (`#2026-10`), telusuri sumber
- Terkait: `/insight`, `/program`, `/transisi-pltu`
- Berkas: `public/target.html`, `public/target_halaman.js`, `public/target.js`, `public/transisi.js`, `public/strategi.js`, `public/rapor.js`
- Uji: `tests/target-realisasi.test.mjs`, `tests/transisi.test.mjs`, `tests/strategi.test.mjs`, `tests/rapor_triwulan.test.mjs`

### `/program` Program nasional

- Pertanyaan: Sejauh mana program prioritas dan PSN energi berjalan?
- Isi dan tab: Indeks kartu; `/program/<kode>` analisis satu program; `#psn` memuat PSN energi (alamat lama `/psn`)
- Data: `program_analisis.json`, `psn.json`, `target_realisasi.json`, `jetp_cipp.json`, `/api/direktori/potret/`
- Siapa: akun masuk, semua peran; tamu dialihkan ke `/masuk`
- Aksi: buka program, lihat peta dan sumber
- Terkait: `/target`, `/proyek`
- Berkas: `public/program.html`, `public/program.js`, `public/program_kartu.js`, `public/psn.js`
- Uji: `tests/program-analisis.test.mjs`, `tests/psn.test.mjs`

### `/kajian-program` Kajian program

- Pertanyaan: Apa isi, biaya, dan dampak program roadmap METI?
- Isi dan tab: Papan program dan rincian `?p=<kode>`: Ringkasan, Model, Keuangan, Teknologi, Pemain, Peta jalan; hasil hitungan berlabel hipotesis
- Data: `kajian_program/indeks.json`, `kajian_program/<kode>.json`
- Siapa: akun masuk, semua peran; tamu dialihkan ke `/masuk`
- Aksi: ganti skenario dan asumsi, ganti mata uang, salin tautan
- Terkait: `/program`, `/kalkulator-dampak`, `/roadmap`
- Berkas: `public/kajian-program.html`, `public/kajian-program.js`, `public/inti/kajian_rumus.js`
- Uji: `tests/kajian_data.test.mjs`, `tests/kajian_rumus.test.mjs`, `tests/e2e-browser/kajian.spec.mjs`

### `/jalan-uruguay` Pelajaran negara

- Pertanyaan: Apa yang bisa dan tidak bisa ditiru Indonesia dari negara berlistrik terbarukan tinggi?
- Isi dan tab: Pelajaran negara (11 negara, dengan rincian Uruguay lawan Indonesia dilipat), Cerita Uruguay, Hitung jalannya, Dampak dan penghematan, Dana dan tenaga kerja, Siapa berbuat apa; porsi listrik dan porsi seluruh energi dipisah
- Data: `uruguay/uruguay.json`, `uruguay/terjemahan.json`, `uruguay/model.json`, `uruguay/dana-kerja.json`, `uruguay/dampak.json`, `uruguay/negara.json`, `uruguay/negara_rinci.json` (`scripts/pipa/pelajaran_negara.mjs` dari `data/negara/`; `scripts/pipa/teks_pembaca.mjs`)
- Siapa: akun masuk, semua peran; tamu dialihkan ke `/masuk`
- Aksi: ubah kendali model, ganti tab, buka sumber
- Terkait: `/target`, `/kajian-program`, `/investasi`
- Berkas: `public/jalan-uruguay.html`, `public/jalan-uruguay.js`, `public/inti/jalan_terbarukan.js`, `public/jalan_uruguay_negara.js`
- Uji: `tests/jalan_terbarukan.test.mjs`, `tests/neraca_negara.test.mjs`

**Subkelompok: Isu dan politik**

### `/isu` Isu

- Pertanyaan: Isu apa yang sedang hangat, siapa terlibat, dan apa linimasanya?
- Isi dan tab: Tab nasional, daerah, linimasa, fakta; rincian satu isu di `#id` dengan pihak, regulasi, proyek, sumber, diskusi
- Data: `isu.json`, `berita.json`, `proyek_besar.json`, `/api/kiriman/`, `/api/diskusi/`
- Siapa: akun masuk, semua peran; tamu dialihkan ke `/masuk`
- Aksi: saring, buka isu, ikut diskusi, kirim bahan
- Terkait: `/kebijakan`, `/diskusi`, `/sikap`
- Berkas: `public/isu.html`, `public/isu.js`, `public/isu_detail.js`, `public/isu_daerah.js`
- Uji: `tests/isu.test.mjs`, `tests/isu-cerita_grafik.test.mjs`

### `/dpr-energi` DPR dan energi

- Pertanyaan: Siapa di Komisi XII dan apa sikap publik mereka?
- Isi dan tab: Anggota 2024-2029, sikap tercatat (parafrase bersumber, netral, tanpa foto dan kontak), agenda rapat, status RUU EBET
- Data: `dpr_energi.json`
- Siapa: akun masuk, semua peran; tamu dialihkan ke `/masuk`
- Aksi: saring fraksi dan isu
- Terkait: `/kebijakan`, `/sikap`
- Berkas: `public/dpr-energi.html`, `public/dpr-energi.js`
- Uji: `tests/sistem_pln.test.mjs`

### `/sikap` Sikap METI

- Pertanyaan: Apa sikap resmi METI atas suatu isu dan sejak kapan?
- Isi dan tab: Hanya sikap yang naskahnya disahkan; cari, saring isu, riwayat versi, naskah dasar, `#<ref>`
- Data: `/api/sikap`, `/api/sikap/<ref>`, `isu.json`
- Siapa: akun masuk, semua peran; tamu dialihkan ke `/masuk`; draf dikelola di `/otorisasi` tab sikap
- Aksi: baca, bagikan tautan
- Terkait: `/isu`, `/otorisasi`, `/produk-meti`
- Berkas: `public/sikap.html`, `public/sikap.js`
- Uji: `tests/skema-0047.test.mjs`, `tests/skema-0051.test.mjs`

## Pelaku

**Subkelompok: Direktori**

### `/direktori` Direktori pelaku

- Pertanyaan: Siapa saja organisasi, orang, dan pakar energi terbarukan?
- Isi dan tab: Daftar berfaset dengan sub-tab yang dimuat saat dibuka (E-44)
- Data: potret direktori di `public/data/` lewat `public/direktori_awal.js`, `/api/direktori/potret/`
- Siapa: akun masuk; rute `TERKUNCI` di `src/worker.js`, `/direktori.html` dijawab 404
- Aksi: cari, saring, buka profil
- Terkait: `/o/<id>`, `/anggota/<id>`, `/sektor`
- Berkas: `public/direktori.html`, `public/direktori_awal.js`
- Uji: `tests/direktori.test.mjs`, `tests/direktori-segmen-hidden.test.mjs`, `tests/potong-data.test.mjs`

### `/o` Profil organisasi

- Pertanyaan: Siapa organisasi ini, apa proyek, program, dan orangnya?
- Isi dan tab: Profil `/o/<id>`: ringkas, keberlanjutan, dunia, halaman lembaga, pimpinan, kiriman, perkenalan
- Data: `organisasi.json` lapis publik, `global/lanskap_dunia.json`, `forum_dunia.json`, `/api/organisasi/<id>/lencana`, `/api/perkenalan`
- Siapa: akun masuk, semua peran; tamu dialihkan ke `/masuk`; tidak tampil di menu
- Aksi: ikuti, ajukan koreksi, minta perkenalan, lihat lencana
- Terkait: `/direktori`, `/portal`, `/kelola-halaman`
- Berkas: `public/o.html`, `public/o.js`, `public/o_ringkas.js`, `public/o_keberlanjutan.js`, `public/o_bagian.js`
- Uji: `tests/profil.test.mjs`, `tests/og.test.mjs`, `tests/sematan.test.mjs`, `tests/keberlanjutan.test.mjs`, `tests/lanskap_dunia.test.mjs`, `tests/hak-objek.test.mjs`

### `/anggota` Profil anggota

- Pertanyaan: Apa yang boleh saya lihat tentang anggota lain?
- Isi dan tab: Profil `/anggota/<akun_id>`; server hanya mengirim bagian yang diizinkan privasi pemiliknya
- Data: `/api/profil/<id>`, `/api/profil/<id>/foto`, `meti-wilayah.json`
- Siapa: akun masuk, semua peran; tamu dialihkan ke `/masuk`; tidak tampil di menu
- Aksi: lihat; kirim pesan lewat `/kotak-masuk`
- Terkait: `/direktori-anggota`, `/profil-saya`
- Berkas: `public/anggota.html`, `public/anggota.js`, `public/profil_tampil.js`
- Uji: `tests/profil-saya.test.mjs`, `tests/keamanan-24des.test.mjs`

**Subkelompok: Peta pelaku**

### `/sektor` Peta sektor

- Pertanyaan: Organisasi apa per teknologi dan per peran rantai nilai, dan siapa pemain kuncinya?
- Isi dan tab: Tab Peta sektor dan Kuadran pemain (alamat lama `/kuadran`); `?id=` satu sektor dialihkan ke `/direktori`
- Data: `kuadran.json`, `/api/direktori/potret/`
- Siapa: akun masuk, semua peran; tamu dialihkan ke `/masuk`
- Aksi: pilih sektor, ikuti
- Terkait: `/direktori`, `/o/<id>`
- Berkas: `public/sektor.html`, `public/sektor_halaman.js`, `public/sektor.js`, `public/kuadran.js`
- Uji: `tests/kuadran.test.mjs`, `tests/rute-gabung.test.mjs`

### `/korporat` Komitmen korporat

- Pertanyaan: Perusahaan mana punya target iklim dan kontrak listrik terbarukan?
- Isi dan tab: SBTi, RE100, net zero, PPA, REC, PLTS atap, bersumber dan bertanggal
- Data: `korporat.json`
- Siapa: akun masuk, semua peran; tamu dialihkan ke `/masuk`
- Aksi: saring, urut
- Terkait: `/pasar-listrik-hijau`, `/o/<id>`
- Berkas: `public/korporat.html`, `public/korporat.js`
- Uji: `tests/korporat.test.mjs`

### `/inovasi` Inovasi perusahaan

- Pertanyaan: Apa yang sedang dibuat perusahaan energi besar, sudah sampai tahap apa, dan siapa yang sudah ada di Indonesia?
- Isi dan tab: Grafik tahap per bidang, saringan tahap, kartu perusahaan per bidang dengan sumber tiap inovasi
- Data: `inovasi_perusahaan.json`
- Siapa: anggota yang sudah masuk
- Aksi: saring tahap, loncat ke bidang, buka sumber
- Terkait: `/direktori`, `/korporat`, `/teknologi`
- Berkas: `public/inovasi.html`, `public/inovasi.js`, `public/inovasi.css`
- Uji: `tests/inovasi-perusahaan.test.mjs`

### `/jejaring` Jejaring

- Pertanyaan: Siapa membangun apa, di mana, didanai siapa, diatur aturan apa?
- Isi dan tab: Graf simpul-sisi dari `grafJejaring()` di `public/inti/tautan.js`, sama dengan panel Terkait; jumlah simpul dibatasi
- Data: potret yang dimuat `public/inti/tautan.js`
- Siapa: akun masuk, semua peran; tamu dialihkan ke `/masuk`
- Aksi: klik simpul untuk menjelajah
- Terkait: semua profil
- Berkas: `public/jejaring.html`, `public/jejaring.js`, `public/inti/tautan.js`
- Uji: belum ada uji khusus halaman; hanya gerbang situs (`tests/gerbang-bertaut.test.mjs`)

**Subkelompok: Tenaga kerja**

### `/kerja` Lowongan hijau

- Pertanyaan: Lowongan hijau apa yang ada dan tenaga kerja apa yang dibutuhkan?
- Isi dan tab: Lowongan karir resmi dan dari anggota (moderasi), perkiraan tenaga kerja EST dari RUPTL x faktor per MW, sertifikasi terkait; tab Jabatan hijau: jabatan dan status standar kompetensi, pekerja hijau 2022, proyeksi, pekerjaan per investasi, pelatihan (K-7)
- Data: `/api/kerja`, `/api/kerja/saya|minat`, `/api/portal/saya`, `kerja.json`, `kerja_hijau.json`
- Siapa: akun masuk, semua peran; tamu dialihkan ke `/masuk`; pasang lowongan perlu akun, moderasi admin (`src/kerja.js`)
- Aksi: pasang lowongan, nyatakan minat, lihat peminat
- Terkait: `/sertifikasi`, `/panduan`, `/portal`
- Berkas: `public/kerja.html`, `public/kerja.js`, `public/kerja_minat.js`, `public/kerja_hijau.js`
- Uji: `tests/kerja_hijau.test.mjs`, `tests/kerja.test.mjs`, `tests/kerja-karier.test.mjs`, `tests/jejaring.test.mjs` (minat lowongan)

## Data

**Subkelompok: Temuan dan indeks**

### `/pasar` Pusat data pasar

- Pertanyaan: Berapa capaian bauran, harga teknologi, karbon, dan kurs?
- Isi dan tab: Tab peta proyek per provinsi, target, harga
- Data: `pasar.json`
- Siapa: akun masuk, semua peran; tamu dialihkan ke `/masuk`
- Aksi: ganti tab, telusuri sumber
- Terkait: `/target`, `/karbon`, `/investasi`
- Berkas: `public/pasar.html`, `public/pasar.js`
- Uji: `tests/pasar.test.mjs`, `tests/kurs-satu-sumber.test.mjs`

### `/insight` Sorotan

- Pertanyaan: Temuan apa yang bisa dihitung sekarang dari data platform?
- Isi dan tab: Kartu temuan dihitung saat render; tanpa data disembunyikan; ringkasan eksekutif (alamat lama `/ringkasan`)
- Data: `ringkasan_eksekutif.json`, `target.json`, `harga_komponen.json`, `ember_bulanan.json`
- Siapa: akun masuk, semua peran; tamu dialihkan ke `/masuk`
- Aksi: bagikan temuan
- Terkait: `/target`, `/cerita`, `/metode`
- Berkas: `public/insight.html`, `public/insight.js`, `public/insight_bagi.js`, `public/ringkasan.js`
- Uji: `tests/tahukah.test.mjs`, `tests/rapor_triwulan.test.mjs`

### `/ruang-analisis` Ruang analisis

- Pertanyaan: Pertanyaan apa yang bisa dijawab dengan menyilangkan data?
- Isi dan tab: Katalog analisis (mesin `public/inti/analisis_kartu.js`): cari, grup, bentuk, urut, papan pribadi, banding dua; `?a=<id>`; panduan `docs/perencanaan/RUANG-ANALISIS.md`
- Data: `ruang_analisis.json`, `ruang_analisis_*.json`
- Siapa: akun masuk, semua peran; tamu dialihkan ke `/masuk`
- Aksi: simpan ke papan, bagikan tautan papan, banding
- Terkait: `/analisis-lima`, `/metode`
- Berkas: `public/ruang-analisis.html`, `public/ruang-analisis.js`, `public/inti/analisis_kartu.js`, `public/inti/papan_layar.js`
- Uji: `tests/ruang-analisis.test.mjs`, `tests/papan.test.mjs`

### `/analisis-lima` Lima analisis besar

- Pertanyaan: Lima hal besar: proyeksi, finansial, macet, kesiapan, dampak regulasi?
- Isi dan tab: Lima tab `?a=proyeksi|finansial|macet|siap|dampak`; rumus `public/inti/*_rumus.js` sama dengan pipa (E-19)
- Data: `analisis_proyeksi.json`, `analisis_finansial.json`, `analisis_macet.json`, `analisis_siap.json`, `analisis_dampak.json`
- Siapa: akun masuk, semua peran; tamu dialihkan ke `/masuk`
- Aksi: ubah asumsi, ganti halaman
- Terkait: `/indeks`, `/proyek`
- Berkas: `public/analisis-lima.html`, `public/analisis_lima.js`
- Uji: `tests/analisis-lima.test.mjs`, `tests/macet_rumus.test.mjs`

### `/indeks` Indeks terbuka

- Pertanyaan: Provinsi mana paling siap, proyek mana sehat, bagaimana keyakinan bisnis?
- Isi dan tab: Tab indeks kesiapan dan kesehatan proyek, dan keyakinan (alamat lama `/indeks-keyakinan`); rumus, bobot, sumber bisa diperiksa; berlabel hipotesis
- Data: `indeks.json`, `peluang.json`, `proyek.json`, `proyek_terpadu.json`, `/api/keyakinan`
- Siapa: akun masuk, semua peran; tamu dialihkan ke `/masuk`
- Aksi: urut, buka bobot, isi survei keyakinan
- Terkait: `/metode`, `/wilayah`
- Berkas: `public/indeks.html`, `public/indeks_halaman.js`, `public/indeks.js`, `public/indeks-keyakinan.js`
- Uji: `tests/indeks.test.mjs`, `tests/keyakinan.test.mjs`

### `/banding` Banding

- Pertanyaan: Bagaimana 2 sampai 4 provinsi, organisasi, proyek, atau negara berdampingan?
- Isi dan tab: Tab banding, ASEAN, dunia 10 (alamat lama `/asean`)
- Data: `ringkas.json`, `asean.json`, `asean_energi.json`, `dunia10.json`, `global/lanskap_dunia.json`, `forum_dunia.json`
- Siapa: akun masuk, semua peran; tamu dialihkan ke `/masuk`
- Aksi: pilih objek, unduh CSV
- Terkait: `/wilayah`, `/o/<id>`, `/p/<id>`
- Berkas: `public/banding.html`, `public/banding_halaman.js`, `public/banding.js`, `public/asean.js`, `public/dunia10.js`
- Uji: `tests/ringkasan-banding.test.mjs`, `tests/asean_banding.test.mjs`, `tests/rasio_rumus.test.mjs`

### `/cerita` Cerita data

- Pertanyaan: Cerita apa yang ada di balik angka?
- Isi dan tab: Galeri cerita: sejarah, target, potensi, JETP, surya, emisi, harga modul; `/cerita#<slug>/<panel>`
- Data: `cerita.json`, `teks_cerita.json` (angka beku)
- Siapa: akun masuk, semua peran; tamu dialihkan ke `/masuk`
- Aksi: putar panel, tautkan ke panel
- Terkait: `/insight`, `/sejarah`
- Berkas: `public/cerita.html`, `public/cerita.js`, `public/cerita_hitung.js`
- Uji: `tests/cerita.test.mjs`

### `/kalkulator-dampak` Kalkulator dampak

- Pertanyaan: Apakah satu proyek layak dan berapa nilai sosialnya?
- Isi dan tab: Kelayakan proyek, SROI, Cara menghitung; semua hasil berlabel hipotesis, isian tersimpan di peramban saja
- Data: `kajian_program/metode.json`
- Siapa: akun masuk, semua peran; tamu dialihkan ke `/masuk`
- Aksi: isi angka, mulai dari contoh kajian, unduh CSV, bagikan tautan
- Terkait: `/hitung`, `/kajian-program`, `/berkas-proyek`
- Berkas: `public/kalkulator-dampak.html`, `public/kalkulator-dampak.js`, `public/inti/laba_sosial.js`
- Uji: `tests/laba_sosial.test.mjs`

**Subkelompok: Data dan metode**

### `/data` Katalog data

- Pertanyaan: Berkas data terbuka apa yang ada, dengan lisensi dan cara sitasi?
- Isi dan tab: Tab katalog, lembar fakta (termasuk lembar angka resmi `?tab=lembar&j=angka-resmi`: status tiap angka, sumber berbeda berdampingan, salin angka beserta kutipan, K-8), rekonsiliasi angka (alamat lama `/lembar`, `/rekonsiliasi`)
- Data: `angka_kunci.json`, `katalog_data.json`, `kesegaran_publik.json`, `lembar_fakta.json`, `rekonsiliasi.json`, `riwayat_angka.json`, `riwayat_publik.json`
- Siapa: akun masuk, semua peran; tamu dialihkan ke `/masuk`
- Aksi: unduh JSON dan CSV, salin sitasi
- Terkait: `/metode`, `/dokumen-data`
- Berkas: `public/data.html`, `public/data_halaman.js`, `public/data.js`, `public/lembar.js`, `public/lembar_resmi.js`, `public/inti/angka_resmi.js`, `public/rekonsiliasi.js`
- Uji: `tests/angka-resmi.test.mjs`, `tests/katalog_data.test.mjs`, `tests/lembar-fakta-pipa.test.mjs`, `tests/rekonsiliasi-pipa.test.mjs`

### `/dokumen-data` Dokumen data

- Pertanyaan: Angka apa di dokumen resmi dan di halaman PDF mana?
- Isi dan tab: Indeks dokumen lalu satu matriks (bpp, deret, provinsi, ruptl, rued) dengan tautan halaman PDF
- Data: `dokumen_data.json`, `public/data/dokumen/<id>.json`
- Siapa: akun masuk, semua peran; tamu dialihkan ke `/masuk`
- Aksi: pilih dokumen, saring
- Terkait: `/data`, `/pustaka`
- Berkas: `public/dokumen-data.html`, `public/dokumen_data.js`
- Uji: `tests/ekstrak-pdf.test.mjs`

### `/metode` Metode

- Pertanyaan: Bagaimana data dikerjakan, seberapa bisa dipercaya, dan bagaimana mengutip?
- Isi dan tab: Alur data, tingkat bukti, katalog sumber dan lisensi, rumus per kartu, batasan
- Data: `sumber_katalog.json`, `basis_angka.json`, `ringkas.json`, `rantai_plts.json`
- Siapa: akun masuk, semua peran; tamu dialihkan ke `/masuk`
- Aksi: buka akordeon, salin sitasi
- Terkait: `/data`, `/kredit-foto`
- Berkas: `public/metode.html`, `public/metode.js`, `public/metode_halaman.js`
- Uji: `tests/basis_angka.test.mjs`, `tests/katalog-sumber.test.mjs`

**Subkelompok: Terbitan dan rujukan**

### `/pustaka` Pustaka

- Pertanyaan: Dokumen apa yang bisa saya baca dan unduh?
- Isi dan tab: Kisi kartu, modal Overview, Insight, Berkas; laporan dan buku EBT; unduh bertanggung jawab
- Data: `pustaka.json`, `pustaka_ulasan.json`, `pustaka_laporan.json`, `buku_ebt.json`, `/api/pustaka`, `/api/pustaka/<id>/unduh`, `/api/pustaka-unggah`
- Siapa: akun masuk, semua peran; tamu dialihkan ke `/masuk`; unggah berkas staf di server
- Aksi: saring, baca, unduh (mengisi tujuan), ajukan setoran
- Terkait: `/setor-dokumen`, `/topik`
- Berkas: `public/pustaka.html`, `public/pustaka.js`, `public/pustaka_resmi.js`, `public/buku_ebt.js`
- Uji: `tests/pustaka.test.mjs`, `tests/pustaka-laporan.test.mjs`, `tests/poin300.test.mjs`

### `/pustaka_kebijakan` Naskah kebijakan

- Pertanyaan: Apa isi satu naskah kebijakan METI, siapa penulisnya, dan apakah itu posisi resmi METI?
- Isi dan tab: Cangkang `/pustaka/kebijakan/<id>`: judul, kedudukan (pandangan penulis atau posisi resmi METI), ringkasan, keterangan, unduh berkas. Daftarnya ada di tab Naskah kebijakan `/pustaka?tab=kebijakan` (cari, asal, jenis, paginasi bernomor)
- Data: `/api/naskah-kebijakan`, `/api/naskah-kebijakan/<id>`, `/api/naskah-kebijakan/<id>/berkas`
- Siapa: akun masuk; selain admin hanya naskah aktif yang izin penulisnya tercatat diberikan; naskah lain tampil sebagai "tidak ada"
- Aksi: saring, baca ringkasan, unduh naskah
- Terkait: `/pustaka`, `/admin?tab=naskahkebijakan` (izin penulis, nomor seri, muat data)
- Berkas: `public/pustaka_kebijakan.html`, `public/pustaka_kebijakan.js`, `public/admin_pengetahuan_mitra.js`
- Uji: `tests/naskah-kebijakan.test.mjs`, `tests/skema-0090.test.mjs`

### `/topik` Topik mendalam

- Pertanyaan: Apa gambaran utuh satu topik energi?
- Isi dan tab: Hub dan `/topik?id=<id>`: kondisi, kebijakan, teknologi, pembanding, uang, pelajaran (skema `docs/perencanaan/TOPIK-SKEMA.md`)
- Data: `topik/indeks.json`, `topik/<id>.json`, `topik/dasar-<id>.json`, `topik/luar_karbon.json`
- Siapa: akun masuk, semua peran; tamu dialihkan ke `/masuk`
- Aksi: ikuti topik, cetak/poster
- Terkait: halaman teknologi, `/pustaka`
- Berkas: `public/topik.html`, `public/topik.js`, `public/topik_umum.js`, `public/topik_bab.js`
- Uji: `tests/topik.test.mjs`, `tests/topik_enam.test.mjs`

### `/sejarah` Sejarah

- Pertanyaan: Bagaimana energi terbarukan Indonesia berkembang sejak 1900?
- Isi dan tab: Linimasa per dekade, lajur, balap kapasitas (IRENA)
- Data: `sejarah.json`, `kapasitas_tren.json`, `teks_sejarah.json`
- Siapa: akun masuk, semua peran; tamu dialihkan ke `/masuk`
- Aksi: gulir linimasa, buka peristiwa
- Terkait: `/cerita`, `/regulasi`, `/topik`
- Berkas: `public/sejarah.html`, `public/sejarah.js`, `public/sejarah_lajur.js`, `public/sejarah_balap.js`
- Uji: `tests/sejarah.test.mjs`, `tests/sejarah_lajur.test.mjs`

### `/setor-dokumen` Setor dokumen

- Pertanyaan: Bagaimana saya menyumbang dokumen ke Pustaka?
- Isi dan tab: Formulir setor dan daftar setoran saya; admin meninjau sebelum tampil
- Data: `/api/setoran`, `/api/setoran/saya`, `/api/setoran/<id>/berkas`
- Siapa: akun masuk, semua peran; tamu dialihkan ke `/masuk`
- Aksi: unggah, pantau status
- Terkait: `/pustaka`, `/admin` (tab Dokumen setoran)
- Berkas: `public/setor-dokumen.html`, `public/setor-dokumen.js`
- Uji: `tests/setoran.test.mjs`

**Subkelompok: Belajar dan alat**

### `/kenapa` Kenapa energi terbarukan

- Pertanyaan: Kenapa pindah ke energi terbarukan, kapan dan di mana lebih murah, dibanding apa, dan apa pengaruhnya pada hidup orang?
- Isi dan tab: Alasan pokok, sejarah, iklim, biaya, keunggulan dan batasnya, kualitas hidup, pembanding biaya per lokasi
- Data: `kenapa/sejarah.json`, `kenapa/iklim.json`, `kenapa/biaya.json`, `kenapa/unggul.json`, `kenapa/hidup.json`
- Siapa: anggota yang sudah masuk
- Aksi: bandingkan per lokasi, buka sumber
- Terkait: `/hitung`, `/pengetahuan`, `/jenis-pembangkit`
- Berkas: `public/kenapa.html`, `public/kenapa.js`, `public/kenapa_lokasi.js`, `public/kenapa.css`
- Uji: `tests/kenapa.test.mjs`

### `/pengetahuan` Pusat pengetahuan

- Pertanyaan: Poin apa yang perlu diketahui tiap kelompok pengguna?
- Isi dan tab: Delapan buku; rumah tangga, usaha, dan investor 50 poin, lima lainnya 150 (jilid `<buku>-lanjut.json`, poin 51 sampai 150 dengan langkah kerja); status periksa dan sumber, pencarian, tab Grafik
- Data: `public/data/pengetahuan/<buku>.json`, `pengetahuan/<buku>-lanjut.json`, `pengetahuan/figur/<buku>.json`, `pengetahuan/periksa/`
- Siapa: akun masuk, semua peran; tamu dialihkan ke `/masuk`
- Aksi: pilih buku, cari, tandai daftar periksa, lihat grafik
- Terkait: `/kebutuhan`, `/panduan`
- Berkas: `public/pengetahuan.html`, `public/pengetahuan.js`
- Uji: `tests/pengetahuan.test.mjs`, `tests/pengetahuan-periksa.test.mjs`, `tests/pengetahuan-figur.test.mjs`

### `/kebutuhan` Jawaban per kebutuhan

- Pertanyaan: Untuk kelompok pengguna saya, apa jawabannya?
- Isi dan tab: Jawaban per kelompok pengguna dengan sumber dan contoh negara lain
- Data: `kebutuhan.json`
- Siapa: akun masuk, semua peran; tamu dialihkan ke `/masuk`
- Aksi: pilih kelompok, buka tautan
- Terkait: `/panduan`, `/alat`
- Berkas: `public/kebutuhan.html`, `public/kebutuhan.js`, `public/panduan_periode.js`
- Uji: `tests/panduan.test.mjs`

### `/panduan` Panduan

- Pertanyaan: Langkah demi langkah: bagaimana memasang, mengizinkan, mendanai?
- Isi dan tab: Tab panduan, 300 langkah, akademi (kuis, sertifikat), istilah; templat studi kelayakan dan PPA, mitos-fakta (alamat lama `/akademi`, `/istilah`)
- Data: `panduan.json`, `poin300.json`, `akademi.json`, `biaya_bangun.json`, `izin_kontrak.json`, `istilah/indeks.json`, `/api/akademi/kuis|nilai`
- Siapa: akun masuk, semua peran; tamu dialihkan ke `/masuk`
- Aksi: centang langkah, ikut kuis, cetak
- Terkait: `/alat`, `/perizinan`, `/sertifikat_v`
- Berkas: `public/panduan.html`, `public/panduan.js`, `public/langkah300.js`, `public/akademi.js`, `public/istilah.js`
- Uji: `tests/panduan.test.mjs`, `tests/poin300.test.mjs`, `tests/akademi.test.mjs`, `tests/centang.test.mjs`, `tests/istilah.test.mjs`

### `/panduan-proyek` Panduan proyek energi terbarukan

- Pertanyaan: Apa yang dikerjakan dari awal sampai operasi, siapa yang dibutuhkan, dan izin apa yang harus ada?
- Isi dan tab: Pilih satu dari sepuluh energi, lalu enam tab: tahap dan risiko, cara membuat, studi kelayakan, FEPCOM dan tim, konsorsium, istilah
- Data: `public/data/panduan_proyek/` (sumber `data/panduan_proyek/`, dibangun `scripts/pipa/panduan_proyek.mjs` sesudah `istilah.mjs`)
- Siapa: akun masuk, semua peran; tamu dialihkan ke `/masuk`
- Aksi: pilih energi dan ukuran, centang daftar studi kelayakan, cari istilah
- Terkait: `/panduan`, `/perizinan`, `/hitung`
- Berkas: `public/panduan-proyek.html`, `public/panduan-proyek.js`, `public/panduan-proyek.css`, `public/inti/panduan_taut.js`
- Uji: `tests/panduan_proyek.test.mjs`

### `/alat` Kotak alat

- Pertanyaan: Kalkulator apa yang menjawab pertanyaan saya?
- Isi dan tab: Daftar alat per pengguna dan cari; `/alat?a=<id>` satu alat; alat hanya data plus hitung murni di `public/alat/registri.js`
- Data: potret `public/data/` dimuat per alat
- Siapa: akun masuk, semua peran; tamu dialihkan ke `/masuk`
- Aksi: isi masukan, hitung, bagikan tautan berisian
- Terkait: `/hitung`, `/metode`
- Berkas: `public/alat.html`, `public/alat.js`, `public/alat/registri.js`
- Uji: `tests/alat.test.mjs`, `tests/alat-lanjut.test.mjs`, `tests/alat-buku.test.mjs`, `tests/fitur-baru-bukti.test.mjs`

### `/alat-3d` Alat 3D

- Pertanyaan: Seperti apa bentuk dan cara kerja alat pembangkit?
- Isi dan tab: Katalog; `/alat-3d/<id>` model 3D, bagian, ukuran, harga, standar; `/alat-3d/denah/<id>` denah
- Data: `alat.json`, `alat/<id>.json`, `alat_denah.json`; `pembuat_org` di `alat.json` ditulis `scripts/pipa/alat_pembuat.mjs`
- Siapa: akun masuk, semua peran; tamu dialihkan ke `/masuk`; id tak dikenal 404
- Aksi: putar 3D (three.js diambil saat tombol ditekan), buka denah
- Terkait: `/alat`, `/surya`
- Berkas: `public/alat-3d.html`, `public/alat-3d.js`, `public/alat-3d/mesin3d.js`, `public/alat-3d/denah.js`
- Uji: `tests/alat_layar.test.mjs`, `tests/alat_model.test.mjs`, `tests/alat_denah.test.mjs`, `tests/alat_rute.test.mjs`

### `/jenis-pembangkit` Jenis pembangkit 3D

- Pertanyaan: Apa saja jenis panel surya, turbin angin, pembangkit gas, dan reaktor nuklir, dan bagaimana masing-masing bekerja?
- Isi dan tab: 27 jenis dalam empat keluarga; tiap jenis punya model 3D, langkah kerja, bagian, kelebihan, kekurangan, angka bersumber, dan contoh nyata
- Data: `jenis_pembangkit.json`, `public/alat-3d/jenis/`
- Siapa: anggota yang sudah masuk
- Aksi: putar 3D, sorot bagian, urai, ganti cahaya
- Terkait: `/alat-3d`, `/surya`, `/angin`, `/gas`, `/nuklir`
- Berkas: `public/jenis-pembangkit.html`, `public/jenis-pembangkit.js`, `public/alat-3d/mesin3d.js`, `public/alat-3d/nyata.js`
- Uji: `tests/jenis_pembangkit.test.mjs`

### `/hitung` Alat hitung terpandu

- Pertanyaan: Hitung proyek saya dari lokasi sampai arus kas?
- Isi dan tab: Galeri dan pandu dua pertanyaan; tiap alat dimuat saat dibuka; `#<id>?<isian>`; jumlah alat = berkas di `public/data/hitung/` kecuali `_umum.json`
- Data: `hitung/<id>.json`, `hitung/_umum.json`, `hitung_asumsi.json`, `pendana_profil.json`, `perizinan_provinsi.json`, `izin_kontrak.json`
- Siapa: akun masuk, semua peran; tamu dialihkan ke `/masuk`
- Aksi: isi, hitung, uji kepekaan, lihat pendana cocok dan langkah berikut
- Terkait: `/alat`, `/investasi`
- Berkas: `public/hitung.html`, `public/hitung.js`, `public/hitung/mesin.js`, `public/hitung/uang.js`, `public/hitung/nalar.js`
- Uji: `tests/hitung_mesin.test.mjs`, `tests/hitung_asumsi.test.mjs`, `tests/hitung_uang.test.mjs`, `tests/hitung_pendanaan.test.mjs`

## Kabar

**Subkelompok: Kabar**

### `/berita` Berita

- Pertanyaan: Apa berita energi terbarukan terbaru?
- Isi dan tab: Tab terbaru, analisis, semua; peta, grafik, per teknologi; judul dan tautan media resmi
- Data: `/api/direktori/potret/`, potret berita
- Siapa: akun masuk, semua peran; tamu dialihkan ke `/masuk`
- Aksi: saring, buka sumber, diskusi
- Terkait: `/siaran-pers`, `/galeri`
- Berkas: `public/berita.html`, `public/berita.js`, `public/berita_analisis.js`, `public/berita_peta.js`
- Uji: `tests/berita-analisis.test.mjs`, `tests/berita-kenal.test.mjs`, `tests/berita-foto.test.mjs`, `tests/panen-berita.test.mjs`

### `/siaran-pers` Siaran pers

- Pertanyaan: Apa siaran pers dan liputan METI?
- Isi dan tab: Tiga segmen: siaran pers, liputan kegiatan, liputan media; kisi kartu berfoto
- Data: `/api/berita-meti`
- Siapa: akun masuk, semua peran; tamu dialihkan ke `/masuk`
- Aksi: buka rincian
- Terkait: `/siaran-pers/<id>`, `/produk-meti`
- Berkas: `public/siaran-pers.html`, `public/siaran-pers.js`, `public/siaran_umum.js`
- Uji: `tests/siaran-pers.test.mjs`, `tests/konten_meti.test.mjs`

### `/diskusi` Diskusi

- Pertanyaan: Diskusi apa yang ramai minggu ini?
- Isi dan tab: Diskusi ramai, komentar terbaru, pintu ke forum per bidang; `?jenis=&id=` satu artikel; tanya pakar (pertanyaan saya, pertanyaan untuk saya jawab, dan antrean admin)
- Data: `/api/diskusi/ringkas`, `/api/direktori/potret/`, `/api/tanya-pakar`, `/api/admin/tanya-pakar`
- Siapa: akun masuk, semua peran; tamu dialihkan ke `/masuk`
- Aksi: baca, komentar, lapor, tanya pakar; pakar menjawab; admin meneruskan ke pakar lalu menyetujui atau mengembalikan jawaban
- Terkait: `/bidang`, `/isu`
- Berkas: `public/diskusi.html`, `public/diskusi.js`, `public/inti/diskusi.js`, `public/tanya_pakar.js`
- Uji: `tests/diskusi.test.mjs`

### `/siaran-pers-rinci` Rincian siaran pers

- Pertanyaan: Apa isi satu siaran pers atau liputan?
- Isi dan tab: Cangkang untuk `/siaran-pers/<id>`: isi, ringkasan liputan plus tautan sumber, diskusi
- Data: `/api/berita-meti`
- Siapa: akun masuk, semua peran; tamu dialihkan ke `/masuk`; tidak tampil di menu
- Aksi: diskusi, bagikan
- Terkait: `/siaran-pers`
- Berkas: `public/siaran-pers-rinci.html`, `public/siaran-pers-rinci.js`
- Uji: `tests/siaran-pers.test.mjs`

### `/media` Tulisan

- Pertanyaan: Tulisan apa yang terbit di platform?
- Isi dan tab: Satu utama, terbaru, per rubrik; saring dan cari di alamat
- Data: `/api/tulisan`
- Siapa: akun masuk, semua peran; tamu dialihkan ke `/masuk`
- Aksi: cari, buka tulisan
- Terkait: `/media/tulis`, `/media/<slug>`
- Berkas: `public/media.html`, `public/media.js`, `public/media_umum.js`
- Uji: `tests/tulisan.test.mjs`, `tests/sosmed.test.mjs`

### `/media_baca` Baca tulisan

- Pertanyaan: Isi tulisan yang saya buka?
- Isi dan tab: Cangkang `/media/<slug>`; isi lewat daftar putih, istilah ditaut otomatis
- Data: `/api/tulisan/<slug>`
- Siapa: akun masuk, semua peran; tamu dialihkan ke `/masuk`; tidak tampil di menu
- Aksi: baca, bagikan
- Terkait: `/media`
- Berkas: `public/media_baca.html`, `public/media_baca.js`, `public/tulisan_isi.js`
- Uji: `tests/tulisan.test.mjs`, `tests/tulisan-naskah.test.mjs`

### `/media_tulis` Tulis tulisan

- Pertanyaan: Bagaimana saya menulis dan mengirim tulisan?
- Isi dan tab: Cangkang `/media/tulis`: tulisan saya, penyunting; `?id=` sendiri, `?redaksi=` sunting redaksi; simpan otomatis
- Data: `/api/tulisan-saya`, `/api/redaksi/tulisan/`
- Siapa: akun masuk, semua peran; tamu dialihkan ke `/masuk`; antrean redaksi untuk peran staf (`src/tulisan.js`); tidak tampil di menu
- Aksi: tulis, simpan, kirim
- Terkait: `/media`, `/otorisasi` (tab redaksi)
- Berkas: `public/media_tulis.html`, `public/media_tulis.js`
- Uji: `tests/tulisan.test.mjs`, `tests/tulisan-naskah.test.mjs`

**Subkelompok: Agenda**

### `/kalender` Kalender acara

- Pertanyaan: Acara dan tenggat apa yang akan datang?
- Isi dan tab: Tab kalender, daftar mendatang, arsip, konsultasi, forum dunia (alamat lama `/event`)
- Data: `/api/agenda`, `/api/event-usul/tayang`, `/api/konsultasi`, `/api/kalender/tautan`, `kalender_rilis.json`, `/kalender.ics`
- Siapa: akun masuk, semua peran; tamu dialihkan ke `/masuk`; `/kalender.ics` juga lewat token tautan
- Aksi: saring, buka acara, buat dan cabut tautan kalender, atur pengingat acara (situs, surel, WhatsApp, langganan kalender pribadi lewat `/api/pengingat`)
- Terkait: `/event/<slug>`, `/buat-event`, `/acara`
- Berkas: `public/kalender.html`, `public/kalender_halaman.js`, `public/kalender.js`, `public/event.js`, `public/inti/ingatkan.js`
- Uji: `tests/kalender-fmt.test.mjs`, `tests/agenda.test.mjs`, `tests/libur.test.mjs`, `tests/rute-gabung.test.mjs`

### `/acara` Ruang acara

- Pertanyaan: Apa agenda, siapa pesertanya, dan apa hasil satu acara METI?
- Isi dan tab: Daftar ruang; `/acara/<kode>` satu susunan untuk rakernas, munas, konferensi, seminar, pelantikan, rapat dengan paling banyak enam tab: Ringkas (ringkasan, hitung mundur bila tanggal dikonfirmasi, pilihan tanggal), Agenda (sesi, pembicara), Peserta (jawaban undangan, pendaftaran, tiket QR, daftar undangan, kursi), Bahan dan risalah (dokumen, setoran program kerja, risalah dan pengesahannya, rekomendasi), Kerja sama (MoU, sponsor, booth, kewajiban), Kelola (pengaturan, tim, tugas, daftar hadir). `/acara/<kode>/hadir` membuka daftar hadir
- Data: `/api/acara-ruang`, `/api/acara-ruang/<kode>`, `/api/acara-sponsor/<kode>`, `/api/acara-risalah/<id>`, `/api/acara-ruang-dokumen/<id>`, `/api/event/ruang-<kode>/daftar|tiket|hadir|atur|tutup`, `/api/pengingat`, `/api/acara-ruang/<kode>/kalender`
- Siapa: akun masuk; ruang rancangan hanya admin dan timnya; sesudah dikonfirmasi menurut akses ruang dan undangan; sponsor dan nilai uang hanya admin dan tim keuangan; bagian yang tidak berhak dilihat tidak ditampilkan; kode tak dikenal tampil sebagai "tidak ada"
- Aksi: jawab undangan, daftar, setor program kerja, setuju atau keberatan atas risalah, ingatkan saya; admin: buat draf berita dari risalah yang sah; pengelola: buat dari templat, ubah, isi tiap bagian, unggah bahan, catat hadir dari kode tiket
- Terkait: `/kalender`, `/program-kerja`, `/admin?tab=ruangacara` (sponsor semua acara, muat massal)
- Berkas: `public/acara.html`, `public/acara.js`, `public/acara_kelola.js`, `public/acara_umum.js`, `public/acara.css`, `public/admin_acara.js`, `public/inti/ingatkan.js`, `public/inti/acara_templat.js`
- Uji: `tests/ruang-acara.test.mjs`, `tests/pengingat.test.mjs`, `tests/wa-bot.test.mjs`

### `/event_detail` Rincian acara

- Pertanyaan: Apa detail satu acara dan bagaimana mendaftar?
- Isi dan tab: Cangkang `/event/<slug>`: poster, latar, video, foto, peta mini, RSVP, QR, hitung mundur, materi, survei
- Data: `/api/event`, `/api/event/<id>/daftar|tiket|survei`, `/api/acara/`
- Siapa: akun masuk, semua peran; tamu dialihkan ke `/masuk`; tidak tampil di menu
- Aksi: daftar, bayar acara berbayar, unduh materi, isi survei
- Terkait: `/kalender`, `/sertifikat_v`
- Berkas: `public/event_detail.html`, `public/event_detail.js`, `public/event_umum.js`, `public/acara_materi.js`
- Uji: `tests/event.test.mjs`, `tests/event-hadir.test.mjs`, `tests/acara-materi.test.mjs`, `tests/event-data.test.mjs`

**Subkelompok: Dokumentasi**

### `/galeri` Galeri

- Pertanyaan: Foto, video, dan media sosial kegiatan METI apa?
- Isi dan tab: Tab Foto, Video, Media sosial (alamat lama `/video`, `/podcast`); `#foto-<id>` lightbox
- Data: `/api/sosmed/feed|gambar`, potret video, `/api/event-usul/tayang`
- Siapa: akun masuk, semua peran; tamu dialihkan ke `/masuk`
- Aksi: buka lightbox, putar video
- Terkait: `/video/<id>`, `/kredit-foto`
- Berkas: `public/galeri.html`, `public/galeri_halaman.js`, `public/galeri.js`, `public/video.js`, `public/sosmed_tab.js`
- Uji: `tests/sosmed.test.mjs`, `tests/rute-gabung.test.mjs`

### `/video_detail` Rincian video

- Pertanyaan: Apa isi satu video dan apa terkaitnya?
- Isi dan tab: Cangkang `/video/<id>`: pemutar youtube-nocookie, ringkasan, tag, terkait, kuis rekaman
- Data: `/api/direktori/potret/`, `/api/kuis/<id>`, `/api/admin/kuis/<id>`
- Siapa: akun masuk, semua peran; tamu dialihkan ke `/masuk`; kuis dikelola admin; tidak tampil di menu
- Aksi: putar, ikut kuis, bagikan
- Terkait: `/galeri`
- Berkas: `public/video_detail.html`, `public/video_detail.js`, `public/kuis_rekaman.js`
- Uji: `tests/kiriman.test.mjs`

### `/kredit-foto` Kredit foto

- Pertanyaan: Siapa pemilik tiap foto dan lisensinya?
- Isi dan tab: Tabel kredit semua foto yang tayang
- Data: `kredit_foto.json`
- Siapa: akun masuk, semua peran; tamu dialihkan ke `/masuk`; tidak tampil di menu
- Aksi: cari, buka sumber
- Terkait: `/galeri`, `/metode`
- Berkas: `public/kredit-foto.html`, `public/kredit-foto.js`
- Uji: `tests/kredit-foto.test.mjs`

## METI

**Subkelompok: Profil dan arah**

### `/tentang` Tentang METI

- Pertanyaan: Apa METI, siapa pengurusnya, dan bagaimana Direktori disusun?
- Isi dan tab: Hero, visi misi, peta jalan draf, struktur organisasi berfoto, FAQ, kontak
- Data: `pengurus-meti.json`, `mitra-meti.json`, `tentang-kredit.json`, `ringkas.json`, `roadmap.json`, `/api/meti-wilayah`
- Siapa: ditandai publik di peta situs, tetapi gerbang worker meminta login (lihat Temuan)
- Aksi: baca, pindah ke profil
- Terkait: `/roadmap`, `/meti-wilayah`
- Berkas: `public/tentang.html`, `public/tentang.js`
- Uji: `tests/tentang-visimisi.test.mjs`

### `/roadmap` Peta jalan

- Pertanyaan: Apa rencana METI sampai 2028?
- Isi dan tab: Ajuan peta jalan: tujuh program pasti, enam bersyarat, linimasa, anggaran, tata kelola; suka dan komentar
- Data: `roadmap.json`, `arah.json`, `/api/roadmap/komentar|suka|ringkas`
- Siapa: akun masuk, semua peran; tamu dialihkan ke `/masuk`
- Aksi: saring kelas, geser kuartal, suka, komentar
- Terkait: `/tentang`, `/bidang`
- Berkas: `public/roadmap.html`, `public/roadmap.js`
- Uji: `tests/roadmap.test.mjs`, `tests/arah.test.mjs`

**Subkelompok: Kerja organisasi**

### `/bidang` Bidang

- Pertanyaan: Sembilan bidang kerja METI dan alatnya?
- Isi dan tab: Indeks dan ruang `/bidang/<slug>` berisi tautan alat dan forum; tautan `/direktori*` diberi pil Perlu masuk; tab Program kerja memuat juga tugas tindak lanjut dari notulen dan kegiatan, rapor bulanan yang dihitung (bulan tanpa data ditulis tidak ada data), dan modul percontohan beserta riwayat statusnya
- Data: `pengurus-meti.json`, `kredit-foto.json`, `/api/forum`, `/api/admin/forum/laporan`, `/api/proker-tugas`, `/api/proker-rapor`, `/api/percontohan`
- Siapa: akun masuk, semua peran; tamu dialihkan ke `/masuk`; slug tak dikenal 404; tidak tampil di menu
- Aksi: tulis di forum, balas, lapor
- Terkait: `/diskusi`, halaman rumah tiap alat
- Berkas: `public/bidang.html`, `public/bidang.js`, `public/forum.js`, `public/unit_tindak.js`
- Uji: `tests/isu.test.mjs`, `tests/produk-meti.test.mjs`, `tests/jejaring.test.mjs`

### `/produk-meti` Produk METI

- Pertanyaan: Dokumen dan keluaran METI apa yang sudah publik?
- Isi dan tab: Per jenis: tanggal, ringkasan, topik terkait, sumber; tanpa kontrol
- Data: `produk_meti.json` lewat `public/inti/produk_meti.js`
- Siapa: akun masuk, semua peran; tamu dialihkan ke `/masuk`
- Aksi: buka sumber
- Terkait: `/sikap`, `/siaran-pers`, `/roadmap`
- Berkas: `public/produk-meti.html`, `public/produk-meti.js`, `public/inti/produk_meti.js`
- Uji: `tests/produk-meti.test.mjs`

### `/meti-wilayah` METI Wilayah

- Pertanyaan: Di provinsi mana ada METI Wilayah dan siapa pengurusnya?
- Isi dan tab: Koroplet status dan kartu; `/meti-wilayah/<kode BPS>` profil: pengurus, sekretariat, kegiatan, cara membentuk
- Data: `/api/meti-wilayah`, `/api/meti-wilayah/kit/|ajuan`, `meti-wilayah.json`, `wilayah.json`, `rued_capaian.json`, `berita.json`, `kalender.json`
- Siapa: akun masuk, semua peran; tamu dialihkan ke `/masuk`
- Aksi: ajukan pembentukan, unggah berkas, ikuti
- Terkait: `/meti-wilayah/<kode>/kelola`, `/wilayah`
- Berkas: `public/meti-wilayah.html`, `public/meti-wilayah.js`, `public/meti-wilayah_profil.js`, `public/meti-wilayah_papan.js`; lapisan ekosistem per provinsi (`provinsi[].eko` di `meti-wilayah.json`) ditulis `scripts/pipa/meti_ekosistem.mjs`, dijalankan ulang tiap `organisasi.json` atau `kerja_vokasi.json` berubah
- Uji: `tests/meti-wilayah.test.mjs`, `tests/meti-wilayah-orang.test.mjs`, `tests/mw_proyek.test.mjs`, `tests/hak-objek.test.mjs`

### `/program-kerja` Program kerja

- Pertanyaan: Apa program kerja tiap unit dan sampai di mana?
- Isi dan tab: Papan semua unit dengan saringan unit, status, dan tahun; rincian, bukti, dan riwayat per program; tanpa anggaran
- Data: `/api/proker`, `/api/unit`
- Siapa: akun masuk, semua peran; tamu dialihkan ke `/masuk`; hak tulis admin dan pimpinan unit diputus server
- Aksi: tambah, ubah, unggah bukti, sahkan
- Terkait: `/bidang/<slug>`, `/kalender`
- Berkas: `public/program-kerja.html`, `public/program-kerja.js`, `public/proker_panel.js`, `src/proker.js`
- Uji: `tests/unit-proker.test.mjs`, `tests/skema-0082.test.mjs`

### `/ad-art` AD dan ART

- Pertanyaan: Apa bunyi pasal AD dan ART dan apa kewajiban organisasi?
- Isi dan tab: Daftar isi, cari pasal, tautan per pasal; catatan pasal dan kewajiban untuk pengurus dan admin
- Data: `/api/adart`, `/api/adart/kewajiban`
- Siapa: akun masuk, semua peran; tamu dialihkan ke `/masuk`; naskah draf dan catatan hanya pengurus ke atas
- Aksi: cari, salin tautan pasal
- Terkait: `/kalender`, `/admin`
- Berkas: `public/ad-art.html`, `public/ad-art.js`, `public/adart_kelola.js`, `src/adart.js`
- Uji: `tests/adart.test.mjs`

### `/mitra` Mitra dan kerja sama

- Pertanyaan: Siapa mitra METI, apa jenis hubungannya, dan bagaimana mengajak METI bekerja sama?
- Isi dan tab: Tiga tab: Menurut jenis (nota kesepahaman, kerja sama acara, sponsor, dukungan, anggota lembaga, mitra strategis), Kerja sama internasional (bentuk, tujuan, kegiatan, mulai, status), Ajak kerja sama (formulir). Pertemuan atau undangan saja tidak tampil sebagai mitra; logo hanya bila izinnya tercatat
- Data: `mitra-meti.json` (hubungan yang terbukti di laman terbuka), `/api/mitra`, `/api/mitra/logo/<id>`, `/api/mitra/ajakan`
- Siapa: akun masuk; penjajakan yang belum diumumkan hanya pengurus dan admin
- Aksi: saring menurut jenis, buka sumber, kirim ajakan kerja sama (dijawab paling lama 7 hari)
- Terkait: `/sponsor`, `/tentang`, `/admin?tab=mitra` (register, penanggung jawab, batas jawab, muat data), `/admin?tab=kliping`
- Berkas: `public/mitra.html`, `public/mitra.js`, `public/mitra.css`, `public/admin_pengetahuan_mitra.js`
- Uji: `tests/mitra.test.mjs`, `tests/skema-0090.test.mjs`

### `/berkas` Berkas resmi

- Pertanyaan: Di mana berkas resmi METI yang paling sering diminta?
- Isi dan tab: Satu halaman: profil, SK, struktur, logo, templat surat, dan AD/ART. Hanya versi yang berlaku; jenis yang belum ada bisa diminta
- Data: `/api/berkas-resmi`, `/api/berkas-resmi/<kode>`, `/api/berkas-resmi/minta`
- Siapa: akun masuk; dokumen tampil menurut hak aksesnya
- Aksi: unduh versi berlaku, minta berkas yang belum ada
- Terkait: `/arsip`, `/ad-art`, `/persuratan`, `/admin?tab=arsip`
- Berkas: `public/berkas.html`, `public/berkas.js`, `public/arsip_umum.js`, `public/arsip.css`
- Uji: `tests/arsip.test.mjs`

### `/arsip` Arsip dokumen

- Pertanyaan: Di mana dokumen organisasi dari rapat, acara, bidang, atau wilayah?
- Isi dan tab: Satu halaman: cari dan saring menurut jenis, tahun, acara, bidang, dan wilayah, tabel berpaginasi, serta pratinjau PDF dan gambar
- Data: `/api/arsip`, `/api/arsip/<id>`, `/api/arsip/<id>/pratinjau`, `/api/arsip/<id>/unduh`
- Siapa: akun masuk; dokumen di luar hak tidak tampil dan tidak ikut terhitung
- Aksi: cari, saring, pratinjau, unduh
- Terkait: `/berkas`, `/galeri`, `/admin?tab=arsip` (unggah, label massal, permintaan)
- Berkas: `public/arsip.html`, `public/arsip.js`, `public/arsip_umum.js`, `public/arsip.css`, `public/admin_arsip.js`
- Uji: `tests/arsip.test.mjs`, `tests/skema-0091.test.mjs`

### `/sponsor` Sponsor

- Pertanyaan: Acara METI apa yang bisa disponsori, dengan paket apa, dan bagaimana menyatakan minat?
- Isi dan tab: Satu halaman: acara, paket, proposal, logo sponsor yang sudah terbit, dan formulir minat. Bagian yang belum disetujui METI ditulis sedang disusun
- Data: `/api/sponsor`, `/api/sponsor/minat`, `/api/sponsor/proposal/<id>`, `/api/sponsor/logo/<id>`
- Siapa: semua, tanpa masuk
- Aksi: unduh proposal, kirim minat
- Terkait: `/mitra`, `/acara`, `/admin?tab=sponsor`
- Berkas: `public/sponsor.html`, `public/sponsor.js`, `public/sponsor.css`, `public/admin_sponsor.js`
- Uji: `tests/sponsor.test.mjs`

### `/isi-data` Isi data

- Pertanyaan: Bagaimana menambah atau membetulkan data?
- Isi dan tab: Pilih jenis, cari entri yang ada, formulir entri baru atau pembetulan, status usulan sendiri
- Data: `/api/isian/saya` dan rute lain di `/api/isian`
- Siapa: akun masuk, semua peran; tamu dialihkan ke `/masuk`; admin yang memutus
- Aksi: usulkan, betulkan, tarik
- Terkait: `/admin`
- Berkas: `public/isi-data.html`, `public/isi-data.js`, `public/inti/isian/spek.js`, `src/isian.js`
- Uji: `tests/isian.test.mjs`, `tests/skema-0092.test.mjs`

## Akun

**Subkelompok: Masuk dan daftar**

### `/masuk` Masuk

- Pertanyaan: Bagaimana masuk?
- Isi dan tab: Sandi, TOTP, Google; tautan `?ke=` kembali ke asal
- Data: `/api/masuk`, `/api/masuk/totp`, `/api/masuk/google`, `/api/status`, `/api/saya`
- Siapa: publik, tanpa login; tidak tampil di menu
- Aksi: masuk, keluar
- Terkait: `/daftar`, `/aktivasi`, `/ganti-sandi`
- Berkas: `public/masuk.html`, `public/masuk.js`
- Uji: `tests/sesi.test.mjs`, `tests/google.test.mjs`, `tests/admin-keamanan.test.mjs`, `tests/sesi-laju-surel.test.mjs`

### `/daftar` Daftar anggota

- Pertanyaan: Bagaimana menjadi anggota METI dan melacak persetujuannya?
- Isi dan tab: Formulir bertahap; `/daftar/lacak#<token>`: status, iuran, rekening, unggah bukti; tanpa NIK/KTP
- Data: `keanggotaan.json`, `/api/daftar`, `/api/daftar/foto|lacak|bukti|bayar-online`
- Siapa: publik, tanpa login; tidak tampil di menu
- Aksi: daftar, unggah bukti, bayar daring
- Terkait: `/masuk`, `/aktivasi`, `/admin` (tab Persetujuan)
- Berkas: `public/daftar.html`, `public/daftar.js`
- Uji: `tests/daftar.test.mjs`, `tests/iuran.test.mjs`, `tests/keamanan-24des.test.mjs`

### `/aktivasi` Aktivasi akun

- Pertanyaan: Bagaimana mengaktifkan akun dari tautan?
- Isi dan tab: Skrip yang sama dengan `/masuk`, cabang menurut `data-halaman`
- Data: `/api/aktivasi`, `/api/status`
- Siapa: publik, tanpa login; tidak tampil di menu
- Aksi: buat sandi lalu aktif
- Terkait: `/masuk`
- Berkas: `public/aktivasi.html`, `public/masuk.js`
- Uji: `tests/akun-kelola.test.mjs`, `tests/sesi.test.mjs`

### `/ganti-sandi` Ganti sandi

- Pertanyaan: Bagaimana mengganti sandi?
- Isi dan tab: Skrip `/masuk`; akun wajib ganti sandi hanya boleh ke rute di `BOLEH_WAJIB_GANTI`
- Data: `/api/ganti-sandi`, `/api/saya`
- Siapa: publik, tanpa login (aksinya perlu sesi); tidak tampil di menu
- Aksi: ganti sandi
- Terkait: `/masuk`, `/profil-saya`
- Berkas: `public/ganti-sandi.html`, `public/masuk.js`
- Uji: `tests/sesi.test.mjs`, `tests/akun-kelola.test.mjs`

### `/langganan` Langganan buletin

- Pertanyaan: Bagaimana berlangganan atau berhenti dari buletin?
- Isi dan tab: Tamu: formulir lengkap; akun: satu klik; `/berhenti?t=<token>` halaman yang sama
- Data: `/api/langganan`, `/api/langganan/saya|berhenti`
- Siapa: publik, tanpa login; tidak tampil di menu
- Aksi: berlangganan, berhenti
- Terkait: `/daftar`
- Berkas: `public/langganan.html`, `public/langganan.js`
- Uji: `tests/langganan.test.mjs`, `tests/keluar.test.mjs`

**Subkelompok: Ruang anggota**

### `/saya` Ruang saya

- Pertanyaan: Apa yang relevan untuk saya hari ini?
- Isi dan tab: Dasbor anggota: ringkasan, yang diikuti, lowongan, konsultasi, KTA, iuran, pencocokan, pendana
- Data: `/api/profil/saya`, `/api/ikuti`, `/api/kerja`, `/api/konsultasi`, `/api/kta/saya`, `/api/iuran`, `beranda_rinci.json`, `perubahan_data.json`, `proyek.json`
- Siapa: akun masuk, semua peran; tamu dialihkan ke `/masuk`; hak akhir diputus server; tidak tampil di menu
- Aksi: tandai dilihat, buka tugas
- Terkait: `/profil-saya`, `/kta`, `/diikuti`
- Berkas: `public/saya.html`, `public/saya.js`, `public/saya_cocok.js`, `public/saya_ringkas.js`, `public/saya_pendana.js`
- Uji: `tests/saya.test.mjs`, `tests/cocok_rumus.test.mjs`, `tests/cocok_pendana.test.mjs`

### `/profil-saya` Profil saya

- Pertanyaan: Bagaimana saya melihat dan menyunting profil dan keamanan saya?
- Isi dan tab: Kepala bersampul, bagian baca-saja, kelengkapan, pengaturan; sunting per dialog; TOTP, sesi, ganti surel, survei
- Data: `/api/profil/saya` (+ riwayat, sesi, foto, totp), `/api/akun/ganti-surel`, `/api/surel/saya`, `/api/portal/orang-saya|orang-klaim`, `/api/survei-tahunan`
- Siapa: akun masuk, semua peran; tamu dialihkan ke `/masuk`; hak akhir diputus server; tidak tampil di menu
- Aksi: sunting, unggah foto, atur privasi, nyalakan TOTP, cabut sesi
- Terkait: `/anggota/<id>`, `/saya`, `/kta`
- Berkas: `public/profil-saya.html`, `public/profil-saya.js`, `public/profil_totp.js`, `public/profil_survei.js`
- Uji: `tests/profil-saya.test.mjs`, `tests/keamanan-24des.test.mjs`, `tests/sesi-info.test.mjs`, `tests/orang-klaim.test.mjs`

### `/diikuti` Yang diikuti

- Pertanyaan: Apa yang saya ikuti dan apa yang berubah seminggu ini?
- Isi dan tab: Daftar ikutan dan ringkasan 7 hari; membuka menandai dilihat
- Data: `/api/ikuti`, `/api/ikuti/ringkasan|lihat|surel`
- Siapa: akun masuk, semua peran; tamu dialihkan ke `/masuk`; hak akhir diputus server; tidak tampil di menu
- Aksi: berhenti mengikuti, atur surel
- Terkait: `/saya`
- Berkas: `public/diikuti.html`, `public/diikuti.js`
- Uji: `tests/ikuti.test.mjs`, `tests/lonceng.test.mjs`

### `/kotak-masuk` Kotak masuk

- Pertanyaan: Pesan apa yang masuk untuk saya?
- Isi dan tab: Percakapan, permintaan, arsip, utas sekretariat; `?c=` membuka, `?ke=` menulis baru; segar 20 detik saat tab terlihat
- Data: `/api/pesan`, `/api/surat`, `/api/perkenalan`
- Siapa: akun masuk, semua peran; tamu dialihkan ke `/masuk`; hak akhir diputus server; tidak tampil di menu
- Aksi: kirim, lampirkan, lapor
- Terkait: `/anggota/<id>`, `/o/<id>`
- Berkas: `public/kotak-masuk.html`, `public/kotak-masuk.js`, `public/perkenalan.js`
- Uji: `tests/pesan.test.mjs`, `tests/surat.test.mjs`

### `/pemungutan-suara` Pemungutan suara

- Pertanyaan: Pemilu, keputusan, atau jajak pendapat apa yang terbuka?
- Isi dan tab: Satu orang satu suara ditegakkan server; pilihan tidak disimpan di perangkat
- Data: `/api/suara`, `/api/suara/<id>/pilih|kertas`
- Siapa: akun masuk, semua peran; tamu dialihkan ke `/masuk`; hak akhir diputus server; tidak tampil di menu
- Aksi: memilih
- Terkait: `/admin` (tab Pemungutan suara)
- Berkas: `public/pemungutan-suara.html`, `public/pemungutan-suara.js`
- Uji: `tests/suara.test.mjs`

### `/ruang-kerja` Ruang kerja

- Pertanyaan: Tugas, KPI, linimasa, pendataan, dan verifikasi saya?
- Isi dan tab: Tugas, KPI, linimasa, pendataan, verifikasi; tombol hanya yang boleh
- Data: `/api/ruang-kerja`, `/api/ruang-kerja/data/<id>/isian`, `/api/ruang-kerja/tugas/`
- Siapa: akun masuk, semua peran; tamu dialihkan ke `/masuk`; hak akhir diputus server; tidak tampil di menu
- Aksi: isi data, ubah tugas
- Terkait: `/pokja`
- Berkas: `public/ruang-kerja.html`, `public/ruang-kerja.js`
- Uji: `tests/ruang-kerja.test.mjs`

### `/pokja` Kelompok kerja

- Pertanyaan: Kelompok kerja apa yang ada dan apa dokumennya?
- Isi dan tab: Daftar; `?id=N` anggota, dokumen, notulen rapat, pengesahan
- Data: `/api/pokja`, `/api/pokja/<id>/dokumen|gabung|anggota|rapat`
- Siapa: akun masuk, semua peran; tamu dialihkan ke `/masuk`; hak akhir diputus server (anggota vs ketua, `src/pokja.js`); tidak tampil di menu
- Aksi: gabung, unggah dokumen, sahkan notulen
- Terkait: `/ruang-kerja`
- Berkas: `public/pokja.html`, `public/pokja.js`
- Uji: `tests/pokja-kas.test.mjs`

### `/direktori-anggota` Direktori anggota

- Pertanyaan: Anggota mana yang cocok dengan kebutuhan saya?
- Isi dan tab: Ikut serta sukarela, sertifikat kompetensi, pencarian dengan alasan cocok
- Data: `/api/direktori-anggota` (+ saya, sertifikat), `wilayah.json`
- Siapa: akun masuk, semua peran; tamu dialihkan ke `/masuk`; hak akhir diputus server; tidak tampil di menu
- Aksi: daftar ikut, kirim sertifikat, cari
- Terkait: `/anggota/<id>`, `/buat-event`
- Berkas: `public/direktori-anggota.html`, `public/direktori-anggota.js`
- Uji: `tests/acara-materi.test.mjs`, `tests/cakupan-malam.test.mjs`

### `/saran` Saran dan masukan

- Pertanyaan: Bagaimana menyampaikan saran dan melihat tanggapannya?
- Isi dan tab: Kirim, kiriman saya dengan tanggapan, saran tayang yang bisa didukung
- Data: `/api/saran`, `/api/saran/<id>/dukung`
- Siapa: akun masuk, semua peran; tamu dialihkan ke `/masuk`; hak akhir diputus server; tidak tampil di menu
- Aksi: kirim, dukung
- Terkait: `/admin` (tab Saran)
- Berkas: `public/saran.html`, `public/saran.js`
- Uji: `tests/pengumuman-saran.test.mjs`

### `/buat-event` Event saya

- Pertanyaan: Bagaimana anggota membuat dan mengelola event?
- Isi dan tab: Undangan untuk saya, event buatan saya dan statusnya, formulir, poster, undang, peserta
- Data: `/api/event-usul` (+ kirim, batal, poster, undang, peserta), `/api/direktori-anggota`, `wilayah.json`
- Siapa: akun masuk, semua peran; tamu dialihkan ke `/masuk`; hak akhir diputus server; tidak tampil di menu
- Aksi: buat, sunting, kirim, undang
- Terkait: `/kalender`, `/admin` (tab Event anggota)
- Berkas: `public/buat-event.html`, `public/buat-event.js`
- Uji: `tests/event-usul.test.mjs`

### `/kta` Kartu anggota

- Pertanyaan: Bagaimana kartu anggota saya dan buktinya?
- Isi dan tab: Belum terkait (klaim), klaim tertunda, kartu depan-belakang; iuran dan pengingat; dompet offline
- Data: `/api/kta/saya|klaim|foto|anggota`, `/api/iuran`, `/api/iuran/bayar-online|bukti`, `/api/iuran-ingat/saya`
- Siapa: akun masuk, semua peran; tamu dialihkan ke `/masuk`; hak akhir diputus server; tidak tampil di menu
- Aksi: klaim, unduh PNG dan PDF, bagikan, bayar iuran
- Terkait: `/kta/v/<token>`, `/saya`
- Berkas: `public/kta.html`, `public/kta.js`, `public/kta_kartu.js`, `public/iuran_layar.js`, `public/kta_dompet.js`
- Uji: `tests/kta.test.mjs`, `tests/kta-dompet.test.mjs`, `tests/iuran.test.mjs`

### `/manfaat` Manfaat anggota

- Pertanyaan: Apa manfaat keanggotaan menurut jenis dan siapa mitra diskonnya?
- Isi dan tab: Pilihan jenis keanggotaan, daftar manfaat dan mitra; jumlah anggota hanya angka resmi
- Data: `/api/manfaat`, `/api/anggota-angka`
- Siapa: akun masuk, semua peran; tamu dialihkan ke `/masuk`; tidak tampil di menu
- Aksi: saring jenis
- Terkait: `/kta`
- Berkas: `public/manfaat.html`, `public/manfaat.js`, `src/anggota_layanan.js`
- Uji: `tests/anggota-keanggotaan.test.mjs`

### `/calon-pengurus` Calon pengurus

- Pertanyaan: Bagaimana mengajukan diri jadi pengurus dan sampai di mana ajuannya?
- Isi dan tab: Formulir ajuan, status, surat keputusan yang memuat akun ini, komitmen
- Data: `/api/calon-pengurus/saya`, `/api/calon-pengurus`
- Siapa: akun masuk, semua peran; tamu dialihkan ke `/masuk`; tinjau hanya admin; tidak tampil di menu
- Aksi: ajukan, tarik, nyatakan komitmen
- Terkait: `/persuratan`, `/admin`
- Berkas: `public/calon-pengurus.html`, `public/calon-pengurus.js`, `src/anggota_layanan.js`
- Uji: `tests/anggota-keanggotaan.test.mjs`

**Subkelompok: Verifikasi**

### `/kta_v` Cek kartu anggota

- Pertanyaan: Apakah kartu anggota ini sah?
- Isi dan tab: `/kta/v/<token>`: nama, jenis, status, masa berlaku saja
- Data: `/api/kta/verifikasi/<token>`
- Siapa: publik lewat `/kta/v/<token>`; alamat `/kta_v` langsung meminta login; tidak tampil di menu
- Aksi: periksa
- Terkait: `/kta`
- Berkas: `public/kta_v.html`, `public/kta_v.js`, `public/kta_kartu.js`
- Uji: `tests/kta.test.mjs`, `tests/gerbang-pwa-cache.test.mjs`

### `/sertifikat_v` Cek sertifikat

- Pertanyaan: Apakah sertifikat acara atau akademi ini sah?
- Isi dan tab: `/sertifikat/v/<token>` atau `/sertifikat/a/<token>`: nama acara, tanggal, nama peserta
- Data: `/api/event/sertifikat/`, `/api/akademi/sertifikat/`
- Siapa: publik lewat `/sertifikat/...`; alamat `/sertifikat_v` langsung meminta login; tidak tampil di menu
- Aksi: periksa, cetak bawaan peramban
- Terkait: `/event_detail`, `/panduan`
- Berkas: `public/sertifikat_v.html`, `public/sertifikat_v.js`
- Uji: `tests/event-hadir.test.mjs`, `tests/kiriman.test.mjs`

### `/surat_v` Cek keaslian surat

- Pertanyaan: Apakah surat bernomor ini benar tercatat di METI?
- Isi dan tab: `/surat/v/<kode>`: nomor, tanggal, perihal (tidak tampil untuk surat rahasia), status; kode salah berbunyi jelas; bukan tanda tangan elektronik
- Data: `/api/surat-verifikasi/<kode>`
- Siapa: publik lewat `/surat/v/<kode>`; alamat `/surat_v` langsung meminta login; tidak tampil di menu
- Aksi: periksa
- Terkait: `/persuratan`
- Berkas: `public/surat_v.html`, `public/surat_v.js`
- Uji: `tests/sekretariat.test.mjs`

**Subkelompok: Kerja internal**

### `/admin` Admin

- Pertanyaan: Apa yang harus saya kerjakan sebagai pengelola?
- Isi dan tab: Kelompok tab (`public/inti/tab_admin.js`): Hari ini, Kotak masuk; anggota (persetujuan, akun, anggota METI, KTA, iuran, sertifikat, keanggotaan, surel, keamanan); organisasi (pokja, kas, suara, METI Wilayah, portal, halaman, klub, perkenalan); data (setoran, koreksi, kiriman, macet, kesehatan, kesegaran); konten (beranda, unduhan, agenda, event, berita METI, pustaka, sosmed, rilis); komunikasi (pengumuman, saran, pesan, diskusi, konsultasi, langganan); analitik (trafik, statistik, jejak, lapis akses)
- Data: `/api/admin/*`, `/api/agenda`, `/api/event`, `/api/pustaka-unggah`, `/api/konsultasi` (puluhan rute, lihat `tests/e2e/cakupan.json`)
- Siapa: peran `admin` atau `super` saja (403 lainnya, `TERKUNCI` di `src/worker.js`); tidak tampil di menu
- Aksi: setujui, tolak, terbitkan, balas, cabut sesi, ekspor CSV
- Terkait: `/otorisasi`, `/portal`
- Berkas: `public/admin.html`, `public/admin.js`, `public/admin_akun.js`, `public/inti/tab_admin.js`; tab Arsip (`public/admin_arsip.js`, `public/admin_arsip_lanjut.js`): dokumen, unggah banyak, hampir sama, permintaan, dan impor zip obrolan yang dibongkar di peramban (isi obrolan tidak dikirim)
- Uji: `tests/admin-akun.test.mjs`, `tests/admin-keamanan.test.mjs`, `tests/admin-tabel.test.mjs`, `tests/admin-0010.test.mjs`, `tests/naskah.test.mjs`

### `/otorisasi` Otorisasi

- Pertanyaan: Data dan naskah apa menunggu kunci kedua?
- Isi dan tab: Dua kunci: Masukkan data (admin, super), Menunggu (pengurus, super), Dokumen sah (semua), Riwayat (staf), redaksi, sikap, perkenalan, keanggotaan, macet, koreksi, survei
- Data: `/api/naskah`, `/api/otorisasi`, `/api/admin/*`, `/api/redaksi/tulisan`, `/api/sikap`
- Siapa: login; tab menurut peran, server dan trigger DB yang menegakkan (`src/naskah.js`); tidak tampil di menu
- Aksi: ajukan, setujui, tolak, revisi, unduh naskah
- Terkait: `/admin`, `/sikap`
- Berkas: `public/otorisasi.html`, `public/otorisasi.js`, `public/admin_tulisan.js`, `public/admin_sikap.js`
- Uji: `tests/naskah.test.mjs`, `tests/tulisan-naskah.test.mjs`

### `/portal` Portal pengurus

- Pertanyaan: Bagaimana lembaga memperbarui datanya sendiri?
- Isi dan tab: Klaim organisasi, ajukan perubahan profil, proyek baru, status proyek bertautan bukti; tim dan pengguna lembaga; mentor
- Data: `/api/portal/klaim|ajuan|saya`, `/api/org/*`, `/api/mentor`, `/api/kiriman/`
- Siapa: akun masuk, semua peran; tamu dialihkan ke `/masuk`; hak akhir diputus server; semua pengajuan masuk antrean kurasi admin, data pribadi ditolak; tidak tampil di menu
- Aksi: klaim, ajukan, undang pengguna
- Terkait: `/admin` (tab Portal), `/o/<id>`
- Berkas: `public/portal.html`, `public/portal.js`, `public/portal_tim.js`, `public/mentor.js`
- Uji: `tests/portal.test.mjs`, `tests/orang-klaim.test.mjs`, `tests/org_peran.test.mjs`

### `/meti-wilayah-kelola` Kelola METI Wilayah

- Pertanyaan: Bagaimana pengurus wilayah mengisi data provinsinya?
- Isi dan tab: Alamat `/meti-wilayah/<kode>/kelola`: SK PDF, sekretariat, pengurus, bidang, anggota, kegiatan, proyek potensi; antrean kurasi
- Data: `/api/wilayah/kelola`, `/api/wilayah/berkas/<id>`, `meti-wilayah.json`
- Siapa: akun masuk, semua peran; tamu dialihkan ke `/masuk`; hak akhir diputus server (peran wilayah, `src/wilayah_kelola.js`); tidak tampil di menu
- Aksi: unggah, ajukan; foto wajib persetujuan; admin pusat: buat draf berita dari laporan yang disetujui (`public/berita_draf.js`)
- Terkait: `/meti-wilayah`, `/admin` (tab METI Wilayah)
- Berkas: `public/meti-wilayah-kelola.html`, `public/meti-wilayah-kelola.js`, `public/meti-wilayah_laporan.js`
- Uji: `tests/meti-wilayah.test.mjs`, `tests/hak-objek.test.mjs`

### `/kelola-halaman` Kelola halaman

- Pertanyaan: Bagaimana menyunting halaman lembaga atau wilayah?
- Isi dan tab: Penyunting blok `?jenis=organisasi|wilayah&id=`; draf, pratinjau dengan perender terbit, kirim tinjau
- Data: `/api/halaman-kelola/`, `/api/halaman-berkas/`, `/api/org/saya`
- Siapa: akun masuk, semua peran; tamu dialihkan ke `/masuk`; hak akhir diputus server (`src/halaman_lembaga.js`); tidak tampil di menu
- Aksi: simpan draf, pratinjau, kirim
- Terkait: `/o/<id>`, `/admin` (tab Halaman lembaga)
- Berkas: `public/kelola-halaman.html`, `public/kelola-halaman.js`, `public/inti/halaman_lembaga.js`
- Uji: `tests/halaman-lembaga.test.mjs`

### `/persuratan` Persuratan

- Pertanyaan: Surat apa yang keluar dan masuk, dan siapa yang harus menindaklanjuti?
- Isi dan tab: Surat keluar, surat masuk, disposisi saya, templat, arsip, perlu tindakan (antrean persetujuan, daftar tindak lanjut, wewenang tanda tangan, surat berseri)
- Data: `/api/persuratan`, `/api/persuratan/serial|tindakan|wewenang|persetujuan|urai`, `/api/persuratan/keluar/<id>/kode`
- Siapa: pengurus, admin, super; surat rahasia hanya admin dan penerima disposisi; tidak tampil di menu
- Aksi: susun, periksa, beri nomor, catat kirim, disposisikan, unduh CSV, setujui atau tolak surat, tetapkan dan cabut wewenang, buat surat berseri, buat kode dan QR cek keaslian, tempel teks undangan
- Terkait: `/admin`, `/calon-pengurus`, `/sekretariat`
- Berkas: `public/persuratan.html`, `public/persuratan.js`, `public/persuratan_wewenang.js`, `public/persuratan_seri.js`, `public/persuratan_kode.js`, `public/persuratan_urai.js`, `src/persuratan.js`, `src/sekretariat.js`
- Uji: `tests/persuratan.test.mjs`, `tests/skema-0080.test.mjs`, `tests/sekretariat.test.mjs`

### `/sekretariat` Sekretariat

- Pertanyaan: Siapa mewakili METI di rapat, barang apa yang tersisa, dan apa yang dilaporkan sekretariat triwulan ini?
- Isi dan tab: Perwakilan rapat, barang, laporan triwulan, ringkasan mingguan, akun resmi
- Data: `/api/sekretariat/perwakilan|barang|laporan|ringkasan|akun-resmi`, `/api/persuratan/urai`
- Siapa: admin dan super melihat lima tab; pengurus hanya rapat yang menunjuk dirinya dan laporan yang sudah ditetapkan; tidak tampil di menu
- Aksi: catat rapat dan laporannya, catat barang masuk dan keluar, rakit lalu tetapkan laporan triwulan, salin ringkasan, catat akun resmi tanpa sandi
- Terkait: `/persuratan`, `/kalender`
- Berkas: `public/sekretariat.html`, `public/sekretariat.js`, `public/sekretariat_umum.js`, `public/sekretariat_wakil.js`, `public/sekretariat_barang.js`, `public/sekretariat_laporan.js`, `public/sekretariat_ringkasan.js`, `public/sekretariat_akun.js`, `public/sekretariat.css`, `src/sekretariat.js`
- Uji: `tests/sekretariat.test.mjs`

**Subkelompok: Halaman sistem**

### `/404` Halaman tidak ditemukan

- Pertanyaan: Halaman tidak ada, lalu ke mana?
- Isi dan tab: Kepala, kaki, kartu Tahukah Anda, tombol Masuk bila belum masuk
- Data: tidak ada (kartu Tahukah hanya bila data terbuka)
- Siapa: publik, tanpa login; tidak tampil di menu
- Aksi: kembali ke beranda atau masuk
- Terkait: `/`
- Berkas: `public/404.html`, `public/404.js`
- Uji: `tests/halaman-404.test.mjs`

### `/offline` Tanpa koneksi

- Pertanyaan: Apa yang tampil saat tanpa koneksi?
- Isi dan tab: Disajikan service worker saat navigasi gagal; kamus dari cache bila ada
- Data: hanya berkas `DAFTAR_AWAL` di `public/sw.js`
- Siapa: lewat service worker; alamat langsung meminta login; tidak tampil di menu
- Aksi: muat ulang, lihat kartu anggota tersimpan
- Terkait: `/kta`
- Berkas: `public/offline.html`, `public/offline.js`
- Uji: `tests/gerbang-pwa-cache.test.mjs`, `tests/kta-dompet.test.mjs`

### `/gangguan` Gangguan layanan

- Pertanyaan: Apa yang terjadi bila basis data mati, dan kapan halaman terbuka lagi?
- Isi dan tab: Pesan gangguan dan tombol coba lagi; memeriksa `/api/status` tiap 15 sampai 20 detik
- Data: `/api/status`
- Siapa: disajikan Worker dengan status 503 di alamat halaman yang diminta
- Aksi: coba lagi
- Terkait: `/offline`
- Berkas: `public/gangguan.html`, `public/inti/gangguan.js`, `src/tahan.js`
- Uji: `tests/tahan-gangguan.test.mjs`

## Rute turunan

Alamat yang cangkangnya berkas lain, dilayani `src/worker.js` (fungsi `halaman`). Semua butuh login kecuali disebut.

| Alamat | Cangkang | Catatan |
| --- | --- | --- |
| `/wilayah/<2 angka>` | `/wilayah` | selain dua angka 404 |
| `/o/<id>`, `/p/<id>` | `/o`, `/p` | judul disisipkan server; id tak dikenal 404 |
| `/anggota/<akun_id>` | `/anggota` | data dari `/api/profil/<id>` menurut privasi |
| `/sistem/<id>`, `/kawasan/<id>` | `/sistem`, `/kawasan` | judul dari potret; id tak dikenal 404 |
| `/program/<kode>` | `/program` | kode tak dikenal 404 |
| `/teknologi/<slug>` | `/teknologi` | slug dari daftar `NAMA_TEKNOLOGI` |
| `/bidang/<slug>` | `/bidang` | sembilan slug di `NAMA_BIDANG` |
| `/alat-3d/<id>`, `/alat-3d/denah/<id>` | `/alat-3d` | id dari `alat.json` atau `alat_denah.json` |
| `/event/<slug>` | `/event_detail` | bentuk lain 404 |
| `/pustaka/kebijakan/<id>` | `/pustaka_kebijakan` | naskah yang belum berizin tampil sebagai "tidak ada" |
| `/video/<id 11 huruf>` | `/video_detail` | judul dari potret video |
| `/siaran-pers/<id>` | `/siaran-pers-rinci` | tak dikenal 404 |
| `/media/<slug>`, `/media/tulis` | `/media_baca`, `/media_tulis` | tidak disimpan cache |
| `/meti-wilayah/<kode>` dan `/kelola` | `/meti-wilayah`, `/meti-wilayah-kelola` | kode BPS tak dikenal 404 |
| `/daftar/lacak` | `/daftar` | publik; token di fragmen |
| `/berhenti` | `/langganan` | publik; token di query |
| `/kta/v/<token>` | `/kta_v` | publik, token HMAC |
| `/sertifikat/v/<token>`, `/sertifikat/a/<token>` | `/sertifikat_v` | publik, token HMAC |
| `/og/...` | gambar kartu bagikan | publik, hanya angka ringkas |
| `/sematan/...` | sematan iframe | publik, satu-satunya rute yang boleh dibingkai (`src/sematan.js`) |
| `/kalender.ics` | berkas kalender | sesi atau token ics |
| `/sektor?id=<id>` | 301 ke `/direktori?sektor=` | rincian satu sektor |

Alamat lama yang dialihkan 301 (`ALIH_GABUNG` di `src/worker.js`): `/kelayakan` ke `/investasi#hitung`; `/event` ke `/kalender#daftar`; `/video` ke `/galeri#video`; `/podcast` ke `/galeri#sosmed`; `/tender` ke `/proyek#tender`; `/psn` ke `/program#psn`; `/hukum` ke `/regulasi#hukum`; `/pelacak-proyek` ke `/proyek#terpadu`; `/proyek-besar` ke `/proyek#besar`; `/proyek-berhenti` ke `/proyek#henti`; `/energi-baru` ke `/transisi-pltu?tab=enb`; `/transisi` ke `/target#transisi`; `/strategi` ke `/target#strategi`; `/rapor` ke `/target#rapor`; `/ringkasan` ke `/insight#ringkasan`; `/rantai` ke `/rantai-global?tab=tkdn`; `/akademi` ke `/panduan#akademi`; `/istilah` ke `/panduan#istilah`; `/peluang` ke `/investasi#peluang`; `/model-keuangan` ke `/investasi#model`; `/keuangan-hijau` ke `/investasi#pembiayaan`; `/harga-komponen` ke `/investasi#harga-komponen`; `/biaya-listrik` ke `/investasi#biaya`; `/lokasi-hijau` ke `/cek-lokasi#kawasan-hijau`; `/indeks-keyakinan` ke `/indeks?tab=keyakinan`; `/asean` ke `/banding?tab=asean`; `/lembar` ke `/data?tab=lembar`; `/rekonsiliasi` ke `/data?tab=rekonsiliasi`; `/izin-kontrak` ke `/perizinan?tab=izin`; `/kuadran` ke `/sektor?tab=kuadran`; `/pelacak` ke `/teknologi?tab=pelacak`. Alih alamat lama lain ada di `src/alih_tek.js`.

## Temuan

Dicatat saat menyusun katalog, belum diperbaiki.

1. Opsi `publik` di `public/inti/peta_situs.js` tidak sama dengan gerbang: `/tentang` bertanda publik (komentar `public/tentang.js` juga menyebut publik) tetapi tidak ada di pola `PUBLIK` `src/worker.js`, sehingga tamu dialihkan ke `/masuk`. `/kta_v` dan `/sertifikat_v` sama, walau jalur bertoken keduanya terbuka. Belum diputus apakah `/tentang` harus terbuka.
2. `/jejaring` belum punya uji khusus (`tests/jejaring.test.mjs` menguji minat lowongan, mentor, dan forum; `tests/graf_jaringan.test.mjs` menguji graf transmisi). Di halaman lain, sebagian hanya menjaga skema, data, atau API, bukan layarnya (misalnya `/sikap` dan `/video_detail`).
3. Komentar kepala berkas menyebut jumlah tab yang sudah basi: `public/surya.js`, `angin.js`, `hidro.js`, `panas-bumi.js`, `bioenergi.js`, `sampah-energi.js`, `hidrogen.js`, `nuklir.js`, `baterai-ev.js`, `transisi-pltu.js` (angka di komentar lebih kecil daripada daftar tab). Tampilan tetap enam tab atau kurang karena bagian dikelompokkan.
4. Alur peramban hanya ada di `tests/e2e-browser/` dan tidak menelusuri semua halaman; cakupannya per halaman perlu dicek.
5. Halaman tanpa berkas data dan tanpa rute API hanya `/404` dan `/offline`, memang halaman sistem.
6. Perlu dicek: daftar berkas data tiap halaman diambil dari literal di kode, sehingga modul yang menyusun nama berkas secara dinamis (`public/berita.js`, `public/direktori_awal.js`) bisa memuat berkas yang tidak tercatat di sini.
