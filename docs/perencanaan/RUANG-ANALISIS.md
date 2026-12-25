# Ruang analisis: cara menambah analisis

Satu analisis = satu entri katalog + satu fungsi hitung murni. Mesin, halaman, saringan, paginasi, unduhan, dan papan ikut sendiri (sesudah indeks dibangun).

Halaman hanya memuat daftar ringan `public/data/analisis_indeks_<bahasa>.json`; katalog penuh sebuah paket dimuat saat kartunya digambar. Tiap entri katalog berubah: `node scripts/pipa/indeks_analisis.mjs`.

## Membuat kartu info (paket per tema)
Tema: `TEMA` di `public/analisis/alat.js` (15). Untuk satu tema, sentuh hanya berkasmu:
1. `public/data/ruang_analisis_info_<tema>.json`: `{"baris":[entri, ...]}`. Tiap entri wajib `"modul": "paket_info_<tema>"`; `id` unik di semua katalog (beri awalan temamu, mis. `in-simpan-...`).
2. `public/analisis/paket_info_<tema>.js`: `export const hitung = { "<id>": (data, param) => hasil }`; `data["informasi/<nama>.json"]`.
3. `public/data/informasi/<nama>.json` (paling besar 60 KB): `{"meta":{"sumber","url" (https),"lisensi","diakses" (YYYY-MM-DD),"periode","catatan"}, ...data}`. Di entri: `"sumber":["informasi/<nama>.json"]`.
4. `rujukan:[{nama, url (https), lisensi?, tanggal (YYYY-MM-DD, tanggal akses)}]`, wajib bila memakai `informasi/`. Tampil di kaki kartu, ikut salin laporan dan unduhan.
5. `inti` tanpa angka diketik (tahun boleh, begitu juga CO2 atau B40). Penyebut seperti "per 100 ribu" masuk `satuan`.
6. Uji: `node --test tests/ruang-analisis-info.test.mjs`.

Jangan menyentuh berkas bersama. Sesudah semua pembuat kartu selesai, penggabung menjalankan sekali `node scripts/pipa/indeks_analisis.mjs && node scripts/pipa/indeks_cari.mjs` (sebelum itu `tests/analisis-halaman.test.mjs` memang gagal "indeks basi").

## Berkas
- `public/data/ruang_analisis*.json`: katalog per paket (`baris[]`).
- `public/analisis/<grup>.js`: `export const hitung = { id: (data, param) => hasil }`; pembantu di `alat.js`.
- `public/inti/analisis_kartu.js`: `kartuAnalisis(id, el, param)`, bisa ditanam di halaman mana pun (`{ provinsi: "32", ringkas: true }`).
- `public/inti/analisis_grafik.js`: bentuk grafik. Halaman: `public/ruang-analisis.{html,js,css}`.

## Entri katalog
`{ id, grup, bentuk, sumber:[berkas di public/data], judul{id,en,zh}, tanya{id,en,zh}, inti{id,en,zh}, satuan{id,en,zh}, desimal, bukti, metode{id,en}, tautan:[jalur di peta_situs.js], satuanNilai?, pilihan?, modul?, tema?, rujukan? }`
- `grup`: teknologi, wilayah, proyek, kebijakan, pelaku, data, kabar, meti.
- `tanya`: satu pertanyaan. `inti`: keterangan angka besar (jangan mengulang satuannya). `satuanNilai`: satuan grafik bila beda dari angka besar.
- `bukti`: `resmi`, `turunan`, atau `hipotesis`. Skor, proyeksi, dan pencocokan yang belum diuji balik wajib `hipotesis`.
- `pilihan`: `[{ k, judul, opsi }]`; `opsi` = `"provinsi"` atau `[[nilai, label?]]` (nilai pertama bawaan).

## Hasil fungsi hitung
`param` selalu memuat `kini` (tanggal hari ini) dari kartu. `data` berkunci nama berkas. Tanpa DOM, tanpa fetch, impor relatif (`./alat.js`). Selalu `{ baris, ringkas: { nilai, nama? } }`, plus menurut bentuk:

| bentuk | baris | tambahan |
| --- | --- | --- |
| batang, kolom | `{label, v}` | `ref?` |
| peta | `{kode, label, v}` | |
| tumpuk, garis | `{label, <k>...}` | `seri:[{k,nama}]` |
| sebar | `{label, x, y}` | `sumbu:{x,y}`, `sorot?`, `median?` |
| panas | `{label, kolom, v}` | |
| dumbbell | `{label, a, b}` | `kepA`, `kepB` |
| tabel | `{label, <k>...}` | `kolom:[{k,judul,d?}]` (kolom pertama = batang mini; `mini:false` bila bukan besaran sebanding: tanpa batang dan tanpa kalimat terbesar/terkecil) |

Bentuk gaya kajian strategi (`public/inti/analisis_konsultan.js`, KEPUTUSAN-METI E-35; dimuat hanya saat dipakai). Pilih menurut pesan, bukan menurut rupa:

| bentuk | pesan | baris | tambahan |
| --- | --- | --- | --- |
| mekko | komposisi dua arah: siapa besar dan isinya apa (maks 8 kelompok, 6 seri) | `{label, <k>...}` nilai mutlak | `seri` |
| jembatan | dari angka awal ke akhir, apa penyumbangnya (maks 9 langkah) | `{label, v, total?}`; `v` selisih bertanda, atau angka mutlak bila `total` | jumlah langkah wajib sama dengan total akhir |
| biaya | seberapa banyak yang murah: lebar = besarnya, tinggi = biaya | `{label, lebar, v}` | `sumbu:{x,y}`, `ref?`, `refNama?` |
| gelembung | dua ukuran plus besaran, empat kelompok bernama | `{label, x, y, r, kel?}` | `sumbu:{x,y,r}`, `batas?:{x,y}`, `kuadran?:[kiri atas, kanan atas, kiri bawah, kanan bawah]`, `logX?` (x wajib di atas 0), `kelompok?` |
| rentang | terendah sampai tertinggi terhadap acuan | `{label, a, b, t?}` | `ref?`, `refNama?`, `tengahNama?` |
| harvey | nilai 0 sampai 4 per kriteria | `{label, kolom, v, teks?}` | `skala:[lemah, kuat]` |
| tornado | anggapan mana yang paling menggeser hasil | `{label, a, b, na, nb}` hasil saat anggapan rendah dan tinggi, dengan namanya | `ref`, `refNama` |
| aliran | dari mana ke mana (maks 8 simpul per kolom, 3 kolom) | `{label, dari, ke, v, lapis}`; `lapis` 0 lalu 1 | `kepala?` |
| panel | banyak deret waktu dibaca satu per satu | `{label, <k>...}` (boleh `null`) | `seri`, `skalaSendiri?` |
| susut | konsentrasi: sedikit pihak, banyak nilai | `{label, a, b}` persen, masing-masing berjumlah 100 | `kepA`, `kepB` |
| kipas | kenyataan, rentang kemungkinan, target | `{label, v?}` lalu `{label, bawah, tengah, atas}`; titik sambung memuat keempatnya | `kipasNama`, `target?:[{label,v,nama}]` |
| peringkat | urutan yang bertukar (maks 10 seri) | `{label, <k>...}` | `seri`, `sorot?:[k]` |
| linimasa | kapan dan di mana | `{label, v, titik:[{x, nama, r?, k?}]}`; `x` tahun, `k` nomor kelompok | `kelompok?`, `zona?:[x1,x2]` |
| wafel | bagian dari seratus (maks 6) | `{label, v}` | |

`kolom` menerima `kurung: true`: kurung pengali dari batang pertama ke terakhir (hanya deret waktu yang nilainya mutlak).

Label: string (nama dari data), `n(id,en,zh)`, atau `kunci("ra.l.x")` untuk kalimat Indonesia (gerbang i18n melarang kalimat tertanam di JS).

## Aturan isi
- Silangkan dua data atau lebih bila bisa; jangan mengulang kartu `/insight`.
- Jangan mengarang angka. Kosong = baris dilewati atau `null` ("belum ada data"), bukan 0.
- Sebut jenis angkanya: energi primer, produksi listrik, atau kapasitas.

## Jebakan data (periksa sebelum menambah atau mengubah analisis)
- Arah target: `target_realisasi.json` punya `arah: "turun"` (batas maksimum). Di atas 100% berarti gagal; jangan disandingkan dengan target naik.
- Program multinegara: `pendanaan_internasional.json` dan `pendanaan.json.negara[].rincian` memuat nilai penuh program regional dan global (ASEAN, Climate Investor, CIF, sebagian Green Climate Fund). Pakai `multinegara()` di `alat.js`; saringannya dari nama, jadi sebut sebagai perkiraan.
- Solar lawan surya: "solar" dalam judul Indonesia berarti diesel (Biosolar, solar subsidi). "hidro" tanpa batas kata menangkap "hidrogen", "angin" menangkap kiasan.
- "Paling jarang dibahas" berarti jumlah sebutan terkecil (`tersepi()`), bukan MW per (berita + 1) tertinggi.
- Potensi provinsi: pemekaran Papua (93 sampai 96, juga 92 untuk Papua Barat Daya) tidak punya angka sendiri; angkanya di provinsi induk. Lewati, jangan 0.
- Potensi PLTA RUEN: banyak provinsi hanya punya `kelompok_mw` (per kelompok provinsi). Menjumlah `mw` saja kehilangan hampir separuh potensi.
- Mikrohidro terpasang digabung HEESI ke hidro (`terpasang.mikrohidro.mw` null). Gabungkan potensinya, jangan tampilkan 0%.
- Umur beku: `kesegaran.json.dataset[].umur` dihitung saat dibangun. Hitung dari `dibangun` terhadap `p.kini`.
- RUPTL: `ruptl.json` hanya proyek terbarukan bernama di lampiran, jauh di bawah total tambahan (`angka_kunci.json`).
- Faktor kapasitas: `fk_rencana` adalah rencana 2025, `fk_aktual` realisasi 2024.
- `paket_pemda.json` menghitung MW dari `proyek.json` (tanpa penyimpanan dan dibatalkan), berbeda dari `proyek_terpadu.json`. Skor kesiapannya sudah memuat MW proyek.
- Jarak gardu: sebagian besar titik setingkat pusat kabupaten.
- PLTD: pangsanya dari produksi PLN, bukan seluruh listrik nasional.
- Angka kapasitas nasional: ESDM dari `angka_kunci.json` sebagai angka utama, IRENA pembanding bernama dan bertahun.

## Uji
`node --test tests/ruang-analisis.test.mjs`: tiap entri punya fungsi, jalan dengan data asli (minimal 3 baris), tiga bahasa, id unik, tautan terdaftar.
