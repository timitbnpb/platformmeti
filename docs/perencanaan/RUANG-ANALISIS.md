# Ruang analisis: cara menambah analisis

Satu analisis = satu entri katalog + satu fungsi hitung murni. Mesin, halaman, saringan, paginasi, unduhan, dan papan ikut sendiri.

## Berkas
- `public/data/ruang_analisis.json`: katalog (`baris[]`).
- `public/analisis/<grup>.js`: `export const hitung = { id: (data, param) => hasil }`; pembantu di `alat.js`.
- `public/inti/analisis_kartu.js`: `kartuAnalisis(id, el, param)`, bisa ditanam di halaman mana pun (`{ provinsi: "32", ringkas: true }`).
- `public/inti/analisis_grafik.js`: bentuk grafik. Halaman: `public/ruang-analisis.{html,js,css}`.

## Entri katalog
`{ id, grup, bentuk, sumber:[berkas di public/data], judul{id,en,zh}, tanya{id,en,zh}, inti{id,en,zh}, satuan{id,en,zh}, desimal, bukti, metode{id,en}, tautan:[jalur di peta_situs.js], satuanNilai?, pilihan? }`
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
| tabel | `{label, <k>...}` | `kolom:[{k,judul,d?}]` (kolom pertama = batang mini) |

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
