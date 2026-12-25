# BP-04 Register Regulasi, Standar, dan Lisensi Data

| Nomor | Level | Revisi | Berlaku | Pemilik berkas |
| --- | --- | --- | --- | --- |
| BP-04 | L0 | 01 | 25 Des 2026 | Sesi induk (perencana) |

Buku ini mendaftar aturan yang mengikat platform, regulasi energi yang dipakai halaman, standar teknis yang dirujuk, serta syarat pemakaian data dan foto pihak ketiga. Dibuka sebelum menambah data baru, mengumpulkan data pribadi, menulis status sebuah aturan, atau membuat produk berbayar. Dokumen ini inventaris teknis dan tidak menggantikan nasihat penasihat hukum (`docs/serah-terima/LISENSI-DATA.md`, `docs/perencanaan/KEAMANAN-PRIVASI.md` bagian 3).

Tanda status: "data repo" berarti disalin dari berkas repo pada 25 Des 2026 dan belum dicocokkan ulang ke naskah resmi oleh penulis buku ini. "Perlu dicek" berarti ada keraguan atau sumbernya belum dibuka.

## A. Aturan yang mengikat platform

### A.1 UU 27/2022 Pelindungan Data Pribadi

Pasal di bawah diambil dari `docs/perencanaan/KEAMANAN-PRIVASI.md` bagian 3. Isi pasalnya perlu dicek ke naskah resmi oleh penasihat hukum sebelum rilis publik (KEPUTUSAN C-01).

| Pasal (menurut dokumen repo) | Kewajiban | Cara dipenuhi | Bukti di kode | Celah |
| --- | --- | --- | --- | --- |
| 4, 27 | Data spesifik dan data anak tidak diproses; juga agama, status kawin, tanggal lahir, alamat rumah, NIK | Potret publik dan anggota dipindai; surel pribadi, ponsel, NIK 16 angka, dan tanggal lahir menggagalkan bangun | `pindai()` di `scripts/pipa/potret.mjs`; `tests/pelengkap.test.mjs` (tanpa ponsel atau surel pribadi) | Pemindai hanya jalan di lapis publik dan anggota |
| 5 | Subjek tahu pengendali, dasar, tujuan | Layar masuk menautkan kebijakan privasi METI di metiires.or.id/policy dan meminta centang | `public/masuk.html`, `public/masuk.js`, `public/daftar.js` | Tidak ada halaman privasi di platform sendiri (`/kebijakan` berisi kebijakan energi); centang di layar masuk hanya disimpan di peramban (`localStorage` kunci `meti_privasi`) |
| 6, 7 | Koreksi dan akses | Tombol koreksi di profil; foto koreksi dibersihkan EXIF | `public/inti/koreksi.js`, `tests/koreksi-bukti.test.mjs` | Salinan data sendiri (ekspor) tidak ditemukan di `src/` |
| 8, 43, 44 | Penghapusan dan penghentian pemrosesan | Akun dinonaktifkan dan sesinya dicabut; foto profil bisa dihapus sendiri; daftar tolak (D14) mencegah orang kembali lewat impor | `src/hak/inti.js`, `public/profil-saya.js` (hapus foto, hapus riwayat) | Rute hapus akun oleh pemilik data tidak ditemukan; penghapusan keras ke seluruh turunan seperti di bagian 3.3 belum terbukti di kode |
| 9, 11 | Tarik persetujuan, batasi pemrosesan | Saklar privasi per bagian profil; berhenti berlangganan buletin | `public/profil-saya.js` (`bukaPrivasi`), `/api/langganan` dan `/berhenti` (D24) | - |
| 13 | Portabilitas | Direncanakan F3 | - | Belum dibangun |
| 20 | Dasar pemrosesan | Pengurus: data sudah publik (C-11); pakar: kepentingan sah terbatas nama, jabatan, afiliasi, publikasi; anggota: persetujuan | `docs/perencanaan/KEAMANAN-PRIVASI.md` 3.2 | Dasar untuk pakar perlu dikaji penasihat hukum (disebut di dokumen) |
| 21, 22, 23 | Persetujuan eksplisit, tidak dicentang bawaan, tidak disembunyikan sebagai syarat | Pendaftaran menolak tanpa `setuju`; kolom `setuju_pdp` ber-CHECK = 1; buletin menyimpan waktu persetujuan `setuju_pada` | `src/daftar.js`, `migrations/0021_pendaftaran.sql`, `0023_pendaftaran_kategori.sql`, `0014_newsletter.sql` | Versi teks persetujuan tidak disimpan, padahal dokumen 3.2 memintanya |
| 46 | Pemberitahuan kegagalan paling lambat 3 x 24 jam | Prosedur tertulis di 3.7 | - | Kontak insiden dan naskah pemberitahuan belum ada |
| 53 | Petugas pelindungan data | Disarankan ditunjuk | - | Perlu dicek kewajiban (dokumen menyebut Putusan MK 151/PUU-XXII/2024) |
| 65 sampai 67 | Larangan memperoleh data secara melawan hukum | Tanpa scraping profil pribadi, tanpa melewati CAPTCHA | `docs/perencanaan/KEAMANAN-PRIVASI.md` 3.6, `scripts/panen/_bot.mjs` | - |

Retensi (bawaan dokumen 3.4, perlu konfirmasi): profil anggota selama keanggotaan plus 2 tahun; sesi 14 hari; tautan aktivasi 72 jam; jejak admin 2 tahun menurut 3.4 dan 12 bulan menurut KEPUTUSAN C-26. Yang berjalan di `src/hak/inti.js` fungsi `sapu`: sesi, penghitung laju, tautan aktivasi, tiket masuk, TOTP menggantung, undangan organisasi kedaluwarsa, dan perkenalan 30 hari tanpa gerak; baris sesi trafik lama dibuang `src/hak/trafik.js`. Pendaftaran ditolak lebih dari 90 hari dihapus hanya bila variabel `RETENSI_DAFTAR` bernilai "1", dan variabel itu tidak ada di `wrangler.jsonc`. Penghapusan jejak tidak ditemukan.

Alat ukur privasi yang berjalan: trafik tanpa menyimpan IP; pengunjung dibedakan dengan hash bergaram dari IP dan peramban (`src/trafik.js`, E-27).

### A.2 UU 28/2014 Hak Cipta

| Pasal (menurut repo) | Dipakai untuk | Keterangan |
| --- | --- | --- |
| 42 | Teks peraturan perundang-undangan tidak dilindungi hak cipta; dasar menyimpan teks peraturan di repo | KEPUTUSAN K22, `LISENSI-DATA.md`. Menurut ringkasan sekunder; naskah resmi belum terbaca (perlu dicek, JM-U01) |
| 43 | Label foto "Public domain (PD-IDGov)" pada foto pejabat | `public/data/kredit_foto.json`. Perlu dicek apakah pasal ini memang membenarkan pemakaian foto pejabat |

Perubahan UU 28/2014: tidak disebut dokumen repo mana pun. Perlu dicek.

Aturan turunan yang berlaku di platform (E-39): laporan lembaga masuk Pustaka sebagai fakta beratribusi dengan nomor halaman; PDF, sampul, dan logo tidak disimpan; kutipan paling banyak satu dan di bawah 15 kata. Gerbang: `tests/pustaka-laporan.test.mjs`.

### A.3 UU ITE dan aturan lain

Dokumen dan kode repo tidak menyebut UU 11/2008 atau perubahannya, jadi buku ini tidak memberi pasal. Perlu dicek oleh penasihat hukum untuk: tanda tangan dan bukti elektronik (kartu anggota, sertifikat), surel otomatis, dan konten buatan pengguna (diskusi, artikel, kotak masuk). Yang sudah berjalan untuk konten pengguna: isi pesan hanya terbaca admin bila dilaporkan (E-23), event dan setoran tayang sesudah disetujui admin yang bukan pengaju (E-22, E-31), artikel tayang sesudah disetujui.

Aksesibilitas: `docs/perencanaan/INFRASTRUKTUR.md` baris target WCAG menandai dasar hukumnya "(verifikasi dasar hukum)". Perlu dicek.

Lembaga organisasi: pemungutan suara daring belum boleh dipakai memilih pengurus sebelum ada panitia, simulasi, dan pasal AD/ART (E-25).

## B. Regulasi energi inti

Sumber data: `public/data/regulasi.json` (status, relasi, dan alamat BPK/JDIH per aturan), dikoreksi `data/regulasi_koreksi.json` lewat `scripts/pipa/regulasi_koreksi.mjs`. Menurut berkas itu, koreksi dicek ke laman BPK dan putusan MK pada 25 Des 2026. Status di tabel berikut adalah status menurut data repo. Sebelum dipakai sebagai nasihat atau gerbang, buka naskahnya.

Hitung ulang jumlah dan sebaran status:

```
node -e "const d=require('./public/data/regulasi.json').baris;const c={};d.forEach(r=>c[r.status]=(c[r.status]||0)+1);console.log(d.length,c)"
```

### B.1 Undang-undang
| Aturan | Pokok | Status (data repo) | Relasi | Naskah |
| --- | --- | --- | --- | --- |
| UU 30/2007 | Energi | berlaku | - | [BPK/JDIH](https://peraturan.bpk.go.id/Details/39928) |
| UU 30/2009 | Ketenagalistrikan | diubah | - | [BPK/JDIH](https://peraturan.bpk.go.id/Details/38767) |
| UU 21/2014 | Panas Bumi | diubah | - | [BPK/JDIH](https://peraturan.bpk.go.id/Details/38684) |
| UU 10/1997 | Ketenaganukliran | diubah | - | [BPK/JDIH](https://peraturan.bpk.go.id/Details/45931) |
| UU 16/2016 | Pengesahan Paris Agreement To The United Nations Framework Convention On Climate Change (judul dipotong) | berlaku | - | [BPK/JDIH](https://peraturan.bpk.go.id/Details/37573) |
| UU 6/1994 | Pengesahan United Nations Framework Convention On Climate Change (Konvensi Kerangka Kerja (judul dipotong) | berlaku | - | [BPK/JDIH](https://peraturan.bpk.go.id/Details/46223) |
| UU 6/2023 | Penetapan Peraturan Pemerintah Pengganti Undang-Undang Nomor 2 Tahun 2022 tentang Cipta Kerja (judul dipotong) | diubah | - | [BPK/JDIH](https://peraturan.bpk.go.id/Details/246523) |
| UU 32/2009 | UU No. 32 Tahun 2009 tentang Perlindungan dan Pengelolaan Lingkungan Hidup | diubah | - | [BPK/JDIH](https://peraturan.bpk.go.id/Details/38771) |
| UU 20/2002 | Ketenagalistrikan | dicabut | - | [BPK/JDIH](https://peraturan.bpk.go.id/Details/44467) |

### B.2 PP dan Perpres

| Aturan | Pokok | Status (data repo) | Relasi | Naskah |
| --- | --- | --- | --- | --- |
| PP 40/2025 | Kebijakan Energi Nasional | berlaku | - | [BPK/JDIH](https://peraturan.bpk.go.id/Details/328789) |
| PP 79/2014 | Kebijakan Energi Nasional | dicabut | - | [BPK/JDIH](https://peraturan.bpk.go.id/Details/5523) |
| PP 25/2021 | Penyelenggaraan Bidang Energi dan Sumber Daya Mineral | berlaku | - | [BPK/JDIH](https://peraturan.bpk.go.id/Details/161855) |
| PP 33/2023 | Konservasi Energi | berlaku | - | [BPK/JDIH](https://peraturan.bpk.go.id/Details/252083) |
| PP 14/2012 | Kegiatan Usaha Penyediaan Tenaga Listrik | diubah | - | [BPK/JDIH](https://peraturan.bpk.go.id/Details/5226) |
| PP 7/2017 | Panas Bumi untuk Pemanfaatan Tidak Langsung | diubah | - | [BPK/JDIH](https://peraturan.bpk.go.id/Details/5827) |
| Perpres 112/2022 | Percepatan Pengembangan Energi Terbarukan untuk Penyediaan Tenaga Listrik | berlaku | - | [BPK/JDIH](https://peraturan.bpk.go.id/Details/225308) |
| Perpres 22/2017 | Rencana Umum Energi Nasional | berlaku | - | [BPK/JDIH](https://peraturan.bpk.go.id/Details/68772) |
| Perpres 73/2023 | Tata Cara Penyusunan Rencana Umum Energi Nasional dan Rencana Umum Energi Daerah | berlaku | - | [BPK/JDIH](https://peraturan.bpk.go.id/Details/270831) |
| Perpres 11/2023 | Urusan Pemerintahan Konkuren Tambahan di Bidang Energi dan Sumber Daya Mineral pada sub-Bidang (judul dipotong) | berlaku | - | [BPK/JDIH](https://peraturan.bpk.go.id/Details/241778) |
| Perpres 110/2025 | Penyelenggaraan Instrumen Nilai Ekonomi Karbon dan Pengendalian Emisi Gas Rumah Kaca Nasional | berlaku | - | [BPK/JDIH](https://peraturan.bpk.go.id/Details/334733) |
| Perpres 98/2021 | Penyelenggaraan Nilai Ekonomi Karbon untuk Pencapaian Target Kontribusi yang Ditetapkan Secara (judul dipotong) | dicabut | - | [BPK/JDIH](https://peraturan.bpk.go.id/Details/187122) |
| Perpres 14/2024 | Penyelenggaraan Kegiatan Penangkapan dan Penyimpanan Karbon | berlaku | - | [BPK/JDIH](https://peraturan.bpk.go.id/Details/276843) |
| Perpres 109/2025 | Penanganan Sampah Perkotaan Melalui Pengolahan Sampah Menjadi Energi Terbarukan Berbasis (judul dipotong) | berlaku | - | [BPK/JDIH](https://peraturan.bpk.go.id/Details/334718) |
| Perpres 35/2018 | Percepatan Pembangunan Instalasi Pengolah Sampah Menjadi Energi Listrik Berbasis Teknologi (judul dipotong) | dicabut | - | [BPK/JDIH](https://peraturan.bpk.go.id/Details/73958) |
| Perpres 55/2019 | Percepatan Program Kendaraan Bermotor Listrik Berbasis Baterai (Battery Electric Vehicle) (judul dipotong) | diubah | - | [BPK/JDIH](https://peraturan.bpk.go.id/Details/116973) |
| Perpres 79/2023 | Perubahan atas Peraturan Presiden Nomor 55 Tahun 2019 tentang Percepatan Program Kendaraan (judul dipotong) | berlaku | - | [BPK/JDIH](https://peraturan.bpk.go.id/Details/273447) |
| Perpres 40/2023 | Percepatan Swasembada Gula Nasional dan Penyediaan Bioetanol Sebagai Bahan Bakar Nabati (judul dipotong) | berlaku | - | [BPK/JDIH](https://peraturan.bpk.go.id/Details/251973) |
| Perpres 4/2016 | Percepatan Pembangunan Infrastruktur Ketenagalistrikan | diubah | - | [BPK/JDIH](https://peraturan.bpk.go.id/Details/38203) |
| Perpres 89/2025 | Perubahan Kedua atas Peraturan Presiden Nomor 4 Tahun 2016 tentang Percepatan Pembangunan (judul dipotong) | berlaku | - | [BPK/JDIH](https://peraturan.bpk.go.id/Details/328989) |

### B.3 Peraturan Menteri ESDM

| Aturan | Pokok | Status (data repo) | Relasi | Naskah |
| --- | --- | --- | --- | --- |
| Permen ESDM 2/2024 | Pembangkit Listrik Tenaga Surya Atap Yang Terhubung Pada Jaringan Tenaga Listrik Pemegang Izin (judul dipotong) | berlaku | - | [BPK/JDIH](https://peraturan.bpk.go.id/Details/288519) |
| Permen ESDM 26/2021 | Pembangkit Listrik Tenaga Surya Atap yang Terhubung pada Jaringan Tenaga Listrik Pemegang Izin (judul dipotong) | dicabut | - | [BPK/JDIH](https://peraturan.bpk.go.id/Details/257416) |
| Permen ESDM 5/2025 | Pedoman Perjanjian Jual Beli Tenaga Listrik dari Pembangkit Tenaga Listrik yang Memanfaatkan (judul dipotong) | berlaku | - | [BPK/JDIH](https://peraturan.bpk.go.id/Details/317619) |
| Permen ESDM 10/2025 | Peta Jalan (Road Map) Transisi Energi Sektor Ketenagalistrikan | berlaku | - | [BPK/JDIH](https://peraturan.bpk.go.id/Details/317729) |
| Permen ESDM 11/2021 | Permen ESDM No. 11 Tahun 2021 tentang Pelaksanaan Usaha Ketenagalistrikan | berlaku | - | [BPK/JDIH](https://peraturan.bpk.go.id/Details/175261) |
| Permen ESDM 12/2023 | Pemanfaatan Bahan Bakar Biomassa Sebagai Campuran Bahan Bakar Pada Pembangkit Listrik Tenaga (judul dipotong) | berlaku | - | [BPK/JDIH](https://peraturan.bpk.go.id/Details/291410) |
| Permen ESDM 19/2025 | Pembangkit Listrik Tenaga HIbrida | berlaku | - | [BPK/JDIH](https://peraturan.bpk.go.id/Details/350292) |
| Permen ESDM 4/2025 | Pengusahaan dan Pemanfaatan Bahan Bakar Nabati | berlaku | - | [BPK/JDIH](https://peraturan.bpk.go.id/Details/317626) |
| Permen ESDM 13/2025 | Ruang Bebas Jaringan Transmisi Tenaga Listrik dan Kompensasi atas Tanah, Bangunan, dan/atau (judul dipotong) | berlaku | - | [BPK/JDIH](https://peraturan.bpk.go.id/Details/328930) |
| Permen ESDM 3/2025 | Konservasi Energi Oleh Pemerintah dan Pemerintah Daerah | berlaku | - | [BPK/JDIH](https://peraturan.bpk.go.id/Details/317655) |
| Permen ESDM 1/2023 | Penyediaan Infrastruktur Pengisian Listrik Untuk Kendaraan Bermotor Listrik Bebasis Baterai | berlaku | - | [BPK/JDIH](https://peraturan.bpk.go.id/Details/252409) |
| Permen ESDM 1/2026 | Usaha Jasa Konservasi Energi | berlaku | - | [BPK/JDIH](https://peraturan.bpk.go.id/Details/350156) |
| Permen ESDM 2/2025 | Perubahan Kedua atas Peraturan Menteri Energi dan Sumber Daya Mineral Nomor 27 Tahun 2017 (judul dipotong) | berlaku | - | [BPK/JDIH](https://peraturan.bpk.go.id/Details/328927) |

Catatan untuk B:

- Status "diubah" tanpa isi kolom Relasi berarti data belum mencatat pengubahnya. Jangan menyebut pengubahnya dari ingatan. Perlu dicek.
- Aturan daerah ditulis menurut bentuknya (Perda, Pergub, Perbup, Perwali, Qanun) sesuai E-43. UU 20/2002 berstatus tidak berlaku sesudah putusan Mahkamah Konstitusi (E-43).
- Basis hanya memuat aturan yang menyentuh energi (E-43). Aturan yang ikut terpanen karena kata "Surya" atau "remisi" dikeluarkan lewat daftar `keluar`.
- Teks lengkap ada di `hukum/<jenis>/<tahun>/` dan katalog cari di `public/data/hukum/katalog.json`; dibangun `scripts/hukum/hukum.py` dan `scripts/hukum/ekspor_md.mjs`.
- Gerbang: `tests/regulasi_status.test.mjs` (aturan yang dicabut aturan lain di basis tidak boleh "berlaku"; ringkasan yang berkata dicabut juga), `tests/regulasi_koreksi.test.mjs`.

Cara menambah atau membetulkan aturan: tulis di `data/regulasi_koreksi.json` (`tambah`, `keluar`, koreksi status) dengan alamat BPK/JDIH yang benar-benar dibuka, jalankan `node scripts/pipa/regulasi_koreksi.mjs`, lalu `node --test tests/regulasi_status.test.mjs tests/regulasi_koreksi.test.mjs`.

## C. Standar

### C.1 WCAG (aksesibilitas)

Dokumen repo tidak seragam soal versi: `INFRASTRUKTUR.md` menyebut WCAG 2.1 AA, sedang `tests/gerbang-kontras-token.test.mjs` menyebut WCAG 2.x. Arah yang dipakai buku ini WCAG 2.2 AA (keputusan sesi induk, boleh dibalik pemilik); yang sudah ditegakkan mesin baru kontras 4,5:1.

| Butir | Penegak |
| --- | --- |
| Kontras teks token di tema terang dan gelap | `tests/gerbang-kontras-token.test.mjs` |
| Kontras teks di atas isian aksen | `tests/gerbang-aksesibilitas-dasar.test.mjs` |
| Target sentuh 44px, tanpa geser samping di 375 sampai 390 px | `docs/ATURAN-PEMILIK.md` T25; uji peramban `npm run uji:browser` |
| `aria-sort` pada tabel terurut, `role=alert` untuk galat, label tombol ikon | `docs/perencanaan/penyempurnaan-nov/RENCANA-UJI.md`, ATURAN-PEMILIK B4 |

Butir baru WCAG 2.2 (fokus tidak tertutup, ukuran target minimum, gerakan seret, autentikasi yang mudah): belum ada gerbang khusus. Perlu dicek.

### C.2 Standar teknis yang dirujuk halaman

Daftar (tidak lengkap) diambil dari isi `public/data/`. Platform hanya menyebut nomor standar, tidak menyalin isinya. Edisi dan status berlaku tiap standar perlu dicek ke BSN atau penerbitnya.

| Standar | Tempat disebut |
| --- | --- |
| SNI 0225:2020 (instalasi listrik) | `pengetahuan/pemasok.json` |
| SNI 6389 (konservasi energi pencahayaan atau selubung; perlu dicek judulnya) | `topik/efisiensi.json`, `istilah.json` |
| SNI IEC 61215 (modul surya), edisi 61215-1:2016 | `pengetahuan/pemasok.json`, `sertifikasi.json`, `kebutuhan.json` |
| IEC 61400 (turbin angin) | `sertifikasi.json` |
| IEC 17021-1:2015, IEC 17025 (lembaga sertifikasi dan laboratorium) | `sertifikasi.json`, `istilah.json` |
| IEC 61643-31:2018, 62109-1, 62446-1, 62619, 62930:2017 | `pengetahuan/pemasok.json`, `pengetahuan/teknisi.json` |
| IEC 61727, 62116 | `global/produk.json` |
| IEC 62271-200, 62933-5-2, 63461 | `alat/*.json` |
| IEC 61850 | `topik/jaringan.json` |
| SNI ISO/IEC 17025:2008, 17065:2012 (laboratorium, lembaga sertifikasi) | `istilah.json`, `riset.json` |
| SNI 9040:2021, SNI 8152:2021, SNI 0754 | `istilah.json`; `pengetahuan/desa-lanjut.json`; `obligasi_hijau.json`, `keuangan_hijau.json` |
| IEC 61724-1:2021, IEC TS 62915:2023, IEC 62941 | `pengetahuan/teknisi.json`, `pengetahuan/pemasok-lanjut.json` |
| ISO 9001, 14001, 14064, 45001, 50001 (sistem manajemen) | `sertifikasi.json`, `pengetahuan/usaha.json`, `organisasi.json` |

Cari ulang: `grep -rhoE "(SNI|IEC|ISO)[ A-Z/-]*[0-9]{3,5}(-[0-9]+)*(:[0-9]{4})?" public/data | sort | uniq -c`.

Daftar SNI dan IEC yang berlaku per komponen belum dicatat (`public/i18n/id.json` kunci `pl.celah.sni.ket`), dan akreditasi KAN masih menunggu data (`pl.i.lab.sub`).

## D. Lisensi data dan foto

Sumber: `docs/serah-terima/LISENSI-DATA.md` (diperiksa 8 Nov 2026; V = terbaca dari halaman resmi, S = dari kutipan atau turunan, T = belum bisa dibuka) dan `public/data/sumber_katalog.json`. Keputusan C-24: data bersyarat nonkomersial tidak dijadikan produk berbayar sampai pemilik memutuskan.

| Sumber | Lisensi menurut repo | Boleh | Larangan atau syarat | Atribusi | Status |
| --- | --- | --- | --- | --- | --- |
| Global Energy Monitor | Halaman tracker menyebut CC BY 4.0; baris berasal TransitionZero CC BY-NC 4.0 | Tampil dengan atribusi di platform nonkomersial (perlu izin untuk jual) | Jangan jual sebagai bebas lisensi | "Global Energy Monitor, nama tracker, rilis" | Perlu izin; tandai, jangan hapus (keputusan pemilik) |
| OpenStreetMap | ODbL 1.0 | Komersial | Turunan basis data dibagikan serupa | "(c) OpenStreetMap contributors" terlihat di peta | V |
| geoBoundaries | ADM1 ODbL, ADM2 CC BY 3.0 IGO | Pakai | Sesuai lisensi | Sumber dan lisensi | Komentar `scripts/pipa/potret.mjs`; perlu dicek |
| Wikimedia Commons (foto) | per foto: CC BY, CC BY-SA, CC0, domain publik | Komersial | BY-SA: adaptasi dibagikan serupa | Penulis, lisensi, tautan berkas di `/kredit-foto` | V |
| Foto tokoh dari situs perusahaan atau pemilik situs | tidak ada lisensi | Hanya tampil | Izin belum ada; risiko tertinggi | Atribusi tidak menggantikan izin | Perlu izin atau ganti inisial |
| Wikidata | CC0 | Bebas | - | Dianjurkan | V |
| Wikipedia (teks) | CC BY-SA 4.0 | Komersial | Bagikan serupa, tandai perubahan | Tautan artikel dan lisensi | V |
| OpenAlex | diduga CC0 | Pakai | Halaman resmi yang dibuka tidak menyebut | Dianjurkan | T |
| UN Comtrade | perjanjian UN Comtrade | Turunan hitungan sendiri | Salinan baris mentah perlu langganan | UN Comtrade | S, perlu izin untuk mentah |
| Ember | CC BY 4.0 | Komersial | Logo perlu izin | Ember | V |
| Our World in Data | CC BY; data pihak ketiga ikut asalnya | Tergantung seri | Cek per seri | OWID dan asal | S |
| IRENA | pakai nonkomersial dengan atribusi | Platform nonkomersial | Komersial perlu izin tertulis | IRENA, nama seri | S (laman resmi menolak dibuka) |
| WRI Global Power Plant Database | CC BY 4.0 | Komersial | Tidak dipelihara sejak 2022, sebut usia data | WRI | V |
| World Bank Open Data | CC BY 4.0 menurut katalog | Komersial | - | World Bank | T |
| Peraturan (JDIH, BPK) | teks peraturan tidak berhak cipta (lihat A.2) | Teks peraturan | Jangan menyalin PDF dan anotasi pihak ketiga | Cantumkan sumber | S |
| BPS | hak cipta BPS/pemerintah | Kutip angka | Wajib judul, tanggal akses, tautan; tanpa kesan dukungan | Di tiap angka | S |
| Kementerian ESDM, PLN, Gatrik | tanpa lisensi terbuka eksplisit | Fakta dan angka kunci dengan tautan | Jangan salin dokumen atau tabel utuh | Cantumkan | T |
| Berita media | hak cipta media | Judul, media, tautan, fakta | Isi dan foto perlu izin; Antara tidak dipakai sama sekali (`buang_antara.mjs`, K21) | Judul, media, tautan | T |
| 1001startup.id | tidak ada lisensi | Fakta dan sumber primer yang mereka kutip (D15) | Teks, estimasi, skor, logo tidak disimpan; panen massal perlu izin | "via 1001startup.id" dan tanggal ambil | Perlu izin |
| Laporan lembaga dan konsultan | hak cipta penerbit | Fakta beratribusi dan figur digambar ulang (E-39) | PDF, sampul, logo tidak disimpan | Judul, penerbit, tahun, halaman | - |
| Sumber lain di katalog (Gold Standard, IATI, JETP, SBTi, RE100 dan lain) | beragam, banyak kosong | Ikuti syarat sumber asli | Lisensi kosong berarti sumbernya tidak mencantumkan | Ya | T |

### Larangan menyeluruh

1. Jangan menjual data atau foto berstatus Perlu izin atau T.
2. Jangan memasang logo atau foto orang tanpa sumber dan kredit. Logo hanya dari situs resmi entitasnya dan dihapus atas permintaan (C-15).
3. Jangan menyalin teks deskripsi orang lain; tulis ringkasan sendiri dengan tautan.
4. Kolom lisensi kosong tidak berarti bebas.

### Kredit foto

`public/data/kredit_foto.json` dibangun `scripts/pipa/kredit_foto.mjs`; halaman `/kredit-foto` hanya untuk yang masuk. Gerbang `tests/kredit-foto.test.mjs` menagih tiap baris punya sumber https dan lisensi. Hitung menurut lisensi:

```
node -e "require('./public/data/kredit_foto.json').kelompok.forEach(g=>{const c={};g.baris.forEach(b=>c[b.lisensi]=(c[b.lisensi]||0)+1);console.log(g.kunci,g.baris.length,c)})"
```

Pada 25 Des 2026, 131 dari 149 foto kelompok tokoh berlisensi "milik perusahaan" (termasuk PLN 2) atau "milik pemilik situs sumber", yaitu kelompok yang belum berizin. Di `sumber_katalog.json`, 763 dari 876 baris tidak mengisi lisensi.

## Belum diputus

1. Foto tokoh tanpa lisensi: minta izin atau ganti inisial (C-24, LISENSI-DATA bagian 2).
2. GEM: izin tertulis, pisahkan baris TransitionZero, atau cabut.
3. 1001startup.id, IRENA, Comtrade: izin untuk bagian yang dijual.
4. Halaman kebijakan privasi dan ketentuan milik platform, serta penyimpanan versi persetujuan.
5. Penunjukan petugas pelindungan data dan kontak insiden.
6. Nyalakan atau buang retensi pendaftaran ditolak; tetapkan satu masa simpan jejak (2 tahun atau 12 bulan).

## Perlu dicek

1. `KEAMANAN-PRIVASI.md` bagian 3.1 berkata foto orang tidak disimpan, padahal repo memuat foto orang di `public/img/orang/`. Dokumen atau kode yang harus diubah.
2. Dokumen yang sama bagian 6 berkata GEM CC BY-NC-SA dan hanya ditautkan serta 1001startup.id tidak dipanen; keadaan berjalan berbeda (LISENSI-DATA, D15 yang diubah).
3. Pasal UU 27/2022 dan UU 28/2014 di atas belum dibandingkan dengan naskah resmi oleh penulis buku ini.
4. Berita media: `public/data/berita_foto.json` masih ada; LISENSI-DATA menyarankan dicabut bila tanpa izin.
