# Brief: Alat EBT dalam 3D (`/alat-3d`)

Permintaan pemilik 25 Des 2026: model 3D tiap alat yang dipakai di energi terbarukan, dengan penjelasan yang mudah dipahami. Rujukan gambarnya dua: lembar model per alat (genset, trafo, rumah kontrol, wadah baterai) dan denah pusat data terpotong dengan aliran listrik menyala.

## Dua layar

1. **Katalog alat** `/alat-3d`: kartu bergambar, saring menurut kelompok dan jenis pembangkit, cari. Klik membuka `/alat-3d/<id>`.
2. **Denah hidup** `/alat-3d/denah/<id>`: satu pembangkit utuh dengan atap atau dinding terpotong. Alirannya menyala dan berwarna menurut jenis. Klik satu alat memunculkan kartunya dan tautan ke halamannya.

## Isi tiap alat

| Bagian | Isi |
| --- | --- |
| Apa ini | Satu kalimat untuk orang awam |
| Gunanya di EBT | Di pembangkit mana dan di titik mana |
| Cara kerja | 3 sampai 6 langkah, masing-masing menyorot bagian model |
| Terdiri dari apa | Daftar komponen; klik nama menyorot bagiannya, penggeser "urai" memisahkan bagian |
| Jenis-jenisnya | Tabel jenis: kelebihan, kekurangan, angka kunci |
| Kapan pakai yang mana | Pohon keputusan singkat atau tabel kondisi ke jenis |
| Dipasang bersama apa | Alat sebelum dan sesudahnya, tautan ke alat itu |
| Pembuat | Perusahaan dunia dan Indonesia, tertaut ke `/o/<id>` |
| Ukuran dan harga | Rentang bersumber dengan tahun; tanpa sumber ditulis "belum ada datanya" |
| Standar, umur, perawatan, bahaya | IEC, SNI, umur pakai, yang sering rusak, akhir umur |
| Sumber | Ikon seru dalam lingkaran, dengan tanggal |

## Daftar alat

| Kelompok | Alat |
| --- | --- |
| Surya | modul surya (mono PERC, TOPCon, HJT, IBC, film tipis), struktur dan pelacak, kotak penggabung DC, inverter string, inverter terpusat, mikroinverter, pengapung PLTS |
| Angin | turbin darat, turbin lepas pantai, bilah, nasel (gearbox, generator), menara dan fondasi |
| Air | turbin Pelton, turbin Francis, turbin Kaplan, turbin arus silang, generator air, pintu air dan pipa pesat |
| Panas bumi | kepala sumur, pemisah uap, turbin uap, unit biner (ORC), kondensor, menara pendingin |
| Bioenergi dan sampah | digester biogas, tungku dan ketel, gasifier, mesin gas, penyaring gas buang |
| Laut | turbin arus laut, pengubah energi gelombang |
| Penyimpanan | wadah BESS, sel LFP, sel NMC, baterai alir, PCS, sistem manajemen baterai, pompa-turbin |
| Hidrogen | elektroliser alkali, elektroliser PEM, tangki hidrogen, sel bahan bakar |
| Jaringan | trafo distribusi, trafo daya, panel tegangan menengah, pemutus daya, saklar pemisah, relai proteksi, kabel bawah laut, menara transmisi, stasiun konverter HVDC, STATCOM, kondensor sinkron, rumah kontrol |
| Pendukung | genset, UPS, SCADA, meter listrik, stasiun cuaca, penangkal petir dan pembumian |
| Pengguna | SPKLU, pompa kalor, pemanas air surya, kotak listrik rumah |

Gelombang pertama 12 alat: modul surya, inverter string, turbin angin, turbin Francis, kepala sumur panas bumi, digester biogas, wadah BESS, elektroliser PEM, trafo distribusi, trafo daya, panel tegangan menengah, genset.

Gelombang kedua 10 alat: turbin Pelton, turbin Kaplan, turbin arus silang, inverter terpusat, rak baterai LFP dengan PCS, turbin angin lepas pantai, pemisah uap, unit biner (ORC), gasifier biomassa, SPKLU cepat. Total 22 alat. Foto rujukan belum dipakai untuk pembandingan; yang diperiksa tangkapan render dari beberapa sudut.

## Denah hidup

| Denah | Alur |
| --- | --- |
| PLTS dan BESS | modul, penggabung, inverter, trafo, panel, BESS, jaringan |
| PLTB | turbin, trafo menara, kabel, gardu |
| PLTP | sumur, pemisah, turbin, kondensor, menara pendingin, gardu |
| PLTA | bendung, pipa pesat, turbin, generator, gardu |
| Biogas | digester, pembersih gas, mesin gas, panel |
| PLTS desa dengan genset | modul, baterai, genset, beban |
| Pusat data berlistrik hijau | jaringan dan surya, trafo, panel, UPS dan baterai, genset, rak, pendingin |

Warna aliran: listrik ungu, panas merah, air dingin biru, uap abu terang, gas kuning. Selalu disertai label, jadi warna bukan satu-satunya penanda.

## Kontrak teknis

- **Pustaka:** three.js r169 (MIT), 171 KB terkompresi gzip, disalin dari repo poskokarhutla ke `public/vendor/three/`. CSP `script-src 'self'` tidak diubah.
- **Model:** dibangun dari kode (geometri dan bahan), satu modul per alat di `public/alat-3d/model/<id>.js`. Blender tidak terpasang di mesin ini dan tidak dibutuhkan. Tidak memakai model unduhan, merek, atau logo pabrik.
- **Bentuk ekspor:** `buat(THREE, bahan)` mengembalikan `{ akar, bagian: { <kunci>: Object3D }, urai: { <kunci>: [x, y, z] } }`. Satuan meter, Y ke atas, depan ke +Z, titik asal di tengah alas. Kunci bagian sama dengan kunci komponen di datanya.
- **Mesin bersama:** `public/alat-3d/mesin3d.js` memegang render, cahaya, putar, sorot, urai, dan `buang()`. Model tidak menyentuh render atau cahaya.
- **Anggaran per alat:** paling banyak 60 ribu segitiga dan 60 panggilan gambar; denah 250 ribu dan 200. Render hanya saat ada perubahan. Berhenti saat tab atau kanvas tidak terlihat.
- **Muat:** three.js tidak dimuat sebelum pengguna menekan "Putar 3D". Sebelum itu tampil gambar WebP hasil render model yang sama, paling besar 40 KB.
- **Tanpa WebGL:** gambar, daftar komponen, dan seluruh teks tetap lengkap.
- **Akses:** semua bagian bisa dipilih dari daftar dengan papan ketik; `prefers-reduced-motion` mematikan putar otomatis dan aliran.
- **Kerangka data:** `public/data/alat.json` (indeks) dan `public/data/alat/<id>.json`; teks id dan en.

## Selesai bila

- Tiap alat dibandingkan dengan foto rujukan dari 4 sudut dan dua cahaya, lalu selisihnya diperbaiki.
- Tiap kunci komponen di data ada di model dan sebaliknya (diuji mekanis).
- Segitiga, panggilan gambar, dan waktu muat diukur dan dilaporkan.
- Tiap angka punya sumber dan tanggal; tiap pembuat punya bukti bahwa ia membuat alat itu.
- Model diberi catatan "disederhanakan untuk penjelasan, bukan gambar teknik".

## Render nyata (`public/alat-3d/nyata.js`, 25 Des 2026)

Model yang sama, cahaya dan permukaannya dihitung lebih dekat ke foto. Tanpa pustaka tambahan dan tanpa berkas tekstur.

- Lingkungan: langit gradasi dan lampu studio dirender ke PMREM, jadi logam dan kaca memantulkan sesuatu yang nyata.
- Permukaan: warna, kekasaran, dan relief dari derau 3D di ruang model (`cat`, `logam`, `beton`, `polos`, `lantai`). `material.userData.permukaan` menimpa jenis tebakan. Bahan yang hampir hitam dan kaca bening tidak diberi derau.
- Tepi: `bahan.kotak` dan `bahan.tabung` bertepi tumpul supaya sudutnya menangkap cahaya. Lembaran tipis tetap kotak biasa.
- Penghalusan bertahap: saat diam, 128 contoh dirata-rata (geser piksel, cakram matahari, langit setengah bola) sehingga bayangan lembut dan tepinya halus. Saat digerakkan, gambar dirender langsung.
- Peramban tanpa `EXT_color_buffer_float` memakai render langsung.
- Gambar diam WebP dibuat dari `potret(tipe, mutu, 192)`, 640x480, paling besar 40 KB.
