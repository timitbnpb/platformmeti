# Panen berkala

Keadaan 25 Desember 2026. Peta per berkas: `data/cakupan_panen.json` (dijaga `tests/cakupan-panen.test.mjs`).

## Cara kerja

1. Workflow `.github/workflows/panen-{harian,mingguan,bulanan,kuartalan}.yml` memanggil `scripts/pipa/rangkai.mjs --jadwal ...`.
2. Panen dulu (`scripts/panen/_bot.mjs` atas `data/sumber_jadwal.json`): UA jujur, robots dipatuhi, jeda, berhenti di 403/429.
3. Lalu pembangun turunan menurut `data/rangkai.json`, hulu dulu. `pelengkap.mjs` sesudah hilirisasi/psel/proyek_terpadu.
4. `pantau_sumber.mjs` (mingguan) memeriksa sumber data kurasi dan menandai yang perlu ditinjau; angka tidak diubah.
5. Uji dijalankan, lalu `bot_pr.mjs` membuat PR cabang `data-bot` untuk ditinjau. Hanya berita yang digabung otomatis (D25). Panen antrean ada di `data/bot/panen/`.

Jam (UTC): harian 17.30; mingguan Senin 18.00; bulanan tanggal 3 02.00; kuartalan tanggal 5 Jan/Apr/Jul/Okt 02.00.

## Cakupan (jumlah berkas di public/data)

- belum: 677, kurasi: 724, turunan: 206, tetap: 28, panen: 6 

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
| pln_eproc | harian | belum ada |  |
| bps_api | bulanan | belum ada | perlu BPS_KUNCI |
| satudata_go_id | mingguan | panen/daftar_resmi.mjs |  |
| satudata_kemendes | kuartalan | panen/daftar_resmi.mjs |  |
| djppr_sbn_hijau | kuartalan | belum ada |  |
| djpk_kemenkeu | manual | belum ada |  |
| kemenperin_tkdn | mingguan | panen/kemenperin_tkdn.mjs |  |
| bkpm_realisasi | kuartalan | panen/data_pemerintah_bkpm.mjs |  |
| ojk_taksonomi_hijau | kuartalan | pipa/taksonomi_ojk.mjs |  |
| idxcarbon | harian | panen/registri_karbon.mjs |  |
| srn_ppi | manual | belum ada |  |
| amdalnet | mingguan | pipa/amdal.mjs |  |
| psn_kppip | kuartalan | panen/psn_permenko.mjs |  |
| jetp_sekretariat | kuartalan | panen/daftar_resmi.mjs |  |
| open_tender | mingguan | pipa/data_tender.mjs |  |
| ember | bulanan | pipa/ember_bulanan.mjs | perlu EMBER_KUNCI |
| irena_pxweb | bulanan | panen/daftar_resmi.mjs |  |
| gem_tracker | bulanan | panen/gem_xlsx.py |  |
| worldbank_wdi | bulanan | panen/panen_wilayah.mjs |  |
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
| jdih_bpk | mingguan | panen/panen_regulasi.mjs |  |
| peraturan_go_id | mingguan | panen/daftar_resmi.mjs |  |
| jdih_setneg | mingguan | panen/daftar_resmi.mjs |  |
| jdihn | mingguan | belum ada |  |
| dpr_prolegnas | mingguan | panen/dpr_energi.mjs |  |
| climate_trace | bulanan | pipa/karbon_registri.mjs |  |
| osm_overpass | bulanan | panen/osm_jaringan.mjs | blokir |
| iati_dportal | bulanan | panen/pendanaan_int.mjs |  |
| sbti | bulanan | panen/korporat_ambil.mjs |  |
| kek_kawasan_industri | manual | panen/kawasan_industri.mjs |  |
| bnsp_lsp | manual | pipa/kerja_vokasi.mjs |  |
| garuda | bulanan | panen/daftar_resmi.mjs |  |
| pddikti | manual | belum ada |  |
| ppi_worldbank | bulanan | panen/daftar_resmi.mjs |  |
| aiddata | kuartalan | panen/daftar_resmi.mjs |  |
| wikidata | mingguan | belum ada | blokir |

Sumber "belum ada" dan alasannya ada di `catatan` tiap sumber pada registri. Beberapa skrip sumber terjadwal masih keluar tanpa memperbarui data terbit karena butuh argumen atau berkas mentah: amdal, ember_bulanan, karbon_registri, registri_karbon, psn_permenko, korporat_ambil, gem_xlsx.py, panen_wilayah, panen_regulasi, taksonomi_ojk.

## Skrip turunan yang sengaja tidak dijadwalkan

Diuji di salinan bersih (tanpa data-panen, tanpa jaringan).

| Skrip | Sebab |
| --- | --- |
| data_target | hasil bangun menimpa catatan yang disunting di `target.json` (seed belum diselaraskan) |
| foto_orang_gabung | menimpa jalur foto yang sudah dipilih |
| dataset_pendanaan, data_pemerintah | tanpa mentah, baris hilang; sekarang menolak menulis (exit 1) |
| indeks, pemangku, penyedia_teknologi, potret_kalender, program_analisis, proyek_peristiwa, sistem_pln, target_realisasi, data_pengembang, orang_gabung | angka keluaran berubah: berkas terbit tertinggal dari masukan. Tinjau selisihnya sekali, komit, lalu jadwalkan |
| riwayat, riwayat_angka | potret riwayat (`data/riwayat*`) tidak ikut tersimpan di PR bot, perubahan akan tercatat ulang tiap putaran |
| data_energi | tanpa `ruptl.jsonl` tidak menulis apa pun |
| dagang_komponen | `bangun` hanya merakit mentah lama; perlu langkah `ambil` |
| air_energi | butuh `POSKO_DIR` |
| desa_listrik, statistik_pln, emisi_provinsi, keandalan_ruptl, transisi | butuh PDF atau teks di luar repo |
| potret, potret_wilayah, pustaka, rantai_dunia | butuh `data-panen` atau mentah di luar repo |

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

Matikan dengan menghapus `BOT_AKTIF`. Workflow belum pernah diuji di GitHub. PR mingguan pertama akan memuat isian `pelengkap` yang belum terpasang (`regulasi.json`, `global/pemasok_surya.json`).

## Keputusan yang menunggu pemilik

- robots.txt TKDN melarang perayap AI; UA bot proyek masuk kelompok `*` yang diizinkan.
- Skrip lama yang memakai API Wikidata (dilarang robots) belum diubah.
- Sumber berlabel "Usul cabut" di registri.
