# Panen berkala

Keadaan 25 Desember 2026. Peta per berkas: `data/cakupan_panen.json` (dijaga `tests/cakupan-panen.test.mjs`).

## Cara kerja

1. Workflow `.github/workflows/panen-{harian,mingguan,bulanan,kuartalan}.yml` memanggil `scripts/pipa/rangkai.mjs --jadwal ...`.
2. Panen dulu (`scripts/panen/_bot.mjs` atas `data/sumber_jadwal.json`): UA jujur, robots dipatuhi, jeda, berhenti di 403/429.
3. Lalu pembangun turunan menurut `data/rangkai.json`, hulu dulu. `pelengkap.mjs` jalan sesudah semua pembangun yang hasilnya ia lengkapi (hilirisasi, psel, proyek_terpadu, transaksi, kelistrikan), jadi isian bersumber terpasang lagi. `bot_pr.mjs` mengembalikan berkas yang kehilangan `sumber_isian`.
4. `pantau_sumber.mjs` (mingguan) memeriksa sumber data kurasi dan menandai yang perlu ditinjau; angka tidak diubah.
5. Uji dijalankan, lalu `bot_pr.mjs` membuat PR cabang `data-bot` untuk ditinjau. Hanya berita yang digabung otomatis (D25). Panen antrean ada di `data/bot/panen/`.

Jam (UTC): harian 17.30; mingguan Senin 18.00; bulanan tanggal 3 02.00; kuartalan tanggal 5 Jan/Apr/Jul/Okt 02.00.

## Cakupan (jumlah berkas di public/data)

- belum: 125, kurasi: 962, turunan: 771, tetap: 39, panen: 6

Sebelum pekerjaan ini 870 berkas berstatus belum.

## Sumber dan frekuensi

Status "basi" di registri tidak ditulis di sini; jadwal `manual` berarti tidak berjalan sendiri.

| Sumber | Jadwal | Skrip | Keterangan |
| --- | --- | --- | --- |
| ebtke_siaran_pers | mingguan | panen/daftar_resmi.mjs |  |
| gatrik_statistik | bulanan | panen/daftar_resmi.mjs |  |
| minerba_hba | mingguan | belum ada |  |
| esdm_statistik_heesi | manual | panen/resmi_heesi.py |  |
| migas_icp | bulanan | panen/daftar_resmi.mjs |  |
| jdih_esdm | mingguan | panen/daftar_resmi.mjs |  |
| pln_ruptl | manual | panen/keandalan_ruptl.mjs |  |
| pln_statistik | manual | belum ada |  |
| pln_eproc | manual | belum ada | dibaca orang: daftarnya kosong tanpa peramban |
| bps_api | bulanan | belum ada | perlu BPS_KUNCI |
| satudata_go_id | mingguan | panen/daftar_resmi.mjs |  |
| satudata_kemendes | kuartalan | panen/daftar_resmi.mjs |  |
| djppr_sbn_hijau | kuartalan | belum ada |  |
| djpk_kemenkeu | manual | belum ada |  |
| kemenperin_tkdn | mingguan | panen/kemenperin_tkdn.mjs |  |
| bkpm_realisasi | kuartalan | panen/data_pemerintah_bkpm.mjs |  |
| ojk_taksonomi_hijau | kuartalan | belum ada | `pipa/taksonomi_ojk.mjs` dijalankan tangan (butuh berkas mentah atau argumen) |
| idxcarbon | manual | belum ada | dibaca orang: tidak ada halaman data. `panen/registri_karbon.mjs` dijalankan tangan (butuh berkas mentah atau argumen) |
| srn_ppi | manual | belum ada |  |
| amdalnet | mingguan | belum ada | `pipa/amdal.mjs` dijalankan tangan (butuh berkas mentah atau argumen) |
| psn_kppip | kuartalan | belum ada | `panen/psn_permenko.mjs` dijalankan tangan (butuh berkas mentah atau argumen) |
| jetp_sekretariat | kuartalan | panen/daftar_resmi.mjs |  |
| open_tender | manual | pipa/data_tender.mjs | robots.txt melarang bot; hanya ekspor yang diunduh orang |
| ember | bulanan | pipa/ember_bulanan.mjs | perlu EMBER_KUNCI |
| irena_pxweb | bulanan | panen/daftar_resmi.mjs |  |
| gem_tracker | bulanan | belum ada | `panen/gem_xlsx.py` dijalankan tangan (butuh berkas mentah atau argumen) |
| worldbank_wdi | bulanan | belum ada | `panen/panen_wilayah.mjs` dijalankan tangan (butuh berkas mentah atau argumen) |
| worldbank_proyek | bulanan | panen/daftar_resmi.mjs |  |
| adb_iati | bulanan | belum ada |  |
| aiib | kuartalan | panen/daftar_resmi.mjs |  |
| gcf | kuartalan | panen/daftar_resmi.mjs |  |
| ifc_disclosures | kuartalan | belum ada |  |
| jica | kuartalan | panen/daftar_resmi.mjs |  |
| owid | bulanan | pipa/topik_luar_karbon.mjs |  |
| eia | bulanan | belum ada | perlu EIA_KUNCI |
| openalex | mingguan | panen/openalex_kampus.mjs |  |
| crossref | mingguan | belum ada |  |
| doaj | mingguan | belum ada |  |
| comtrade | bulanan | panen/data_pemerintah_comtrade.mjs | perlu COMTRADE_KUNCI |
| worldbank_pink_sheet | bulanan | panen/pink_sheet.mjs |  |
| imf_komoditas | bulanan | belum ada |  |
| rmi | bulanan | belum ada |  |
| pycenter | bulanan | belum ada |  |
| berita_energi | harian | pipa/berita_harian.mjs |  |
| jdih_bpk | mingguan | belum ada | `panen/panen_regulasi.mjs` dijalankan tangan (butuh berkas mentah atau argumen) |
| peraturan_go_id | mingguan | panen/daftar_resmi.mjs |  |
| jdih_setneg | mingguan | panen/daftar_resmi.mjs |  |
| jdihn | mingguan | belum ada |  |
| dpr_prolegnas | mingguan | panen/dpr_energi.mjs |  |
| climate_trace | bulanan | belum ada | `pipa/karbon_registri.mjs` dijalankan tangan (butuh berkas mentah atau argumen) |
| osm_overpass | bulanan | panen/osm_jaringan.mjs | blokir |
| iati_dportal | bulanan | panen/pendanaan_int.mjs |  |
| sbti | bulanan | belum ada | `panen/korporat_ambil.mjs` dijalankan tangan (butuh berkas mentah atau argumen) |
| kek_kawasan_industri | manual | panen/kawasan_industri.mjs |  |
| bnsp_lsp | manual | pipa/kerja_vokasi.mjs |  |
| garuda | bulanan | panen/daftar_resmi.mjs |  |
| pddikti | manual | belum ada |  |
| ppi_worldbank | bulanan | panen/daftar_resmi.mjs |  |
| aiddata | kuartalan | panen/daftar_resmi.mjs |  |
| wikidata | manual | belum ada | robots.txt melarang bot |

Sumber "belum ada" dan alasannya ada di `catatan` tiap sumber pada registri. Yang berskrip tetapi butuh berkas mentah atau argumen tidak dipanggil bot, supaya tidak tercatat "ok" atau "blokir" palsu. `ember_bulanan` menunggu kunci.

## Skrip turunan yang sengaja tidak dijadwalkan

Diuji di salinan bersih (tanpa data-panen, tanpa jaringan).

| Skrip | Sebab |
| --- | --- |
| data_target | hasil bangun menimpa catatan yang disunting di `target.json` (seed belum diselaraskan) |
| foto_orang_gabung | menimpa jalur foto yang sudah dipilih |
| dataset_pendanaan, data_pemerintah | tanpa mentah, baris hilang; sekarang menolak menulis (exit 1) |
| proyek_peristiwa | pencocokan judul keliru: berita pabrik baterai di Karawang tercatat sebagai PLTS Karawang beroperasi. Perbaiki pencocoknya dulu |
| data_pengembang | pemilik di `proyek_terpadu` menimpa pengembang yang lebih tepat (PLTA Batang Toru), beberapa baris RUPTL hilang karena id berpindah |
| penyedia_teknologi | berhenti dengan galat (`surel` dari nilai kosong) |
| riwayat, riwayat_angka | potret riwayat (`data/riwayat*`) tidak ikut tersimpan di PR bot, perubahan akan tercatat ulang tiap putaran |
| data_energi | tanpa `ruptl.jsonl` tidak menulis apa pun; koreksi baris RUPTL ada di `data/ruptl_koreksi.json`, dipasang dengan `data_energi.mjs ruptl-koreksi` |
| dagang_komponen | `bangun` hanya merakit mentah lama; perlu langkah `ambil` |
| air_energi | butuh `POSKO_DIR` |
| desa_listrik, statistik_pln, emisi_provinsi, keandalan_ruptl, transisi | butuh PDF atau teks di luar repo |
| potret, potret_wilayah, pustaka, rantai_dunia | butuh `data-panen` atau mentah di luar repo |

## Pengambil di server (tanpa GitHub)

`src/kabar_langsung.js`, dijalankan jadwal tiap jam di Worker, tidak bergantung pada `BOT_AKTIF`.

- Sumber: tujuh umpan berita (Dunia Energi, Ruang Energi, Katadata, CNBC, CNN, Detik, Republika), API berita metiires.or.id, Ditjen EBTKE, Ditjen Ketenagalistrikan, JDIH ESDM, peraturan.go.id (permen dan perpres), kurs Frankfurter.
- Tiap jam dua sumber yang paling lama tidak dicek dan sudah waktunya. robots.txt dibaca sehari sekali; larangan, 403, dan 429 berarti berhenti sehari.
- Hasil di R2 (`langsung/kabar.json`), digabung ke `/data/berita.json` dan `/data/siaran_pers.json` saat disajikan. Terbitan resmi tampil di `/berita`, `/lelang`, `/regulasi`; antrean peraturan dan status sumber di `/admin#kesegaran`.
- Sumber yang gagal tidak menghapus isi lama. Tiga hari tanpa satu pun umpan berita yang menjawab membuat tugasnya tercatat gagal, dan `pantau.yml` mengirim surel.
- Menambah sumber: satu baris di `SUMBER`, pengurainya di `src/panen_murni.js`, dan ujinya di `tests/kabar-langsung.test.mjs`. Jangan menambah jadwal cron.

## Kunci yang perlu dipasang pemilik

Pasang di GitHub: Settings, Secrets and variables, Actions, tab Secrets.

| Nama | Untuk | Daftar di |
| --- | --- | --- |
| BPS_KUNCI | BPS (pemanennya belum ditulis) | https://webapi.bps.go.id |
| EMBER_KUNCI | Ember | https://ember-energy.org/data/api/ |
| COMTRADE_KUNCI | UN Comtrade | https://comtradedeveloper.un.org |
| OPENALEX_KEY | OpenAlex | https://openalex.org/settings/api |
| EIA_KUNCI | EIA (diusulkan dicabut) | https://www.eia.gov/opendata/register.php |

Dibaca skrip yang belum dijadwalkan (belum ada di workflow): `LENS_API_TOKEN` (paten, https://www.lens.org) dan `YOUTUBE_API_KEY` (video, https://console.cloud.google.com).

## Menyalakan bot

1. Gabungkan cabang ini ke `main`.
2. Pasang branch protection `main` dan secrets di atas.
3. Settings, Actions, General, Workflow permissions: centang "Allow GitHub Actions to create and approve pull requests".
4. Settings, Secrets and variables, Actions, tab Variables: buat `BOT_AKTIF` = `true`.
5. Actions, jalankan `panen-harian` lewat "Run workflow" sekali, periksa PR-nya, baru lanjut mingguan.

Matikan dengan menghapus `BOT_AKTIF`. Workflow belum pernah diuji di GitHub. Tinjauan antrean (`status` di `data/bot/panen/*.json`) ditandai di `main`; tanda di `main` menang atas isi `data-bot`.

## Keputusan yang menunggu pemilik

- robots.txt TKDN melarang perayap AI; UA bot proyek masuk kelompok `*` yang diizinkan.
- Skrip lama yang memakai API Wikidata (dilarang robots) belum diubah.
- Sumber berlabel "Usul cabut" di registri.
