# Ulasan isi platform (25 Desember 2026)

## Ringkasan

Delapan peninjau membaca 102 halaman dan menulis 342 temuan. Semua temuan "perbaiki", "kurangi", dan dampak 3 dibuka lagi ke berkas data atau kodenya. Sesudah digabung dan disaring: 194 temuan terbukti (perbaiki 130, sempurnakan 11, tambah 27, kurangi 26), 5 dibuang, dan 116 usul tambah atau sempurnakan berdampak 1-2 ditulis dengan tanda "Belum dicek ulang". 27 temuan kembar digabung.

Tiga masalah paling besar:

1. Data berhenti di 7-8 November. Berita 30 hari terakhir kosong, sementara panel admin dan potret kesegaran masih menulis "segar".
2. Angka yang sama berbeda antarhalaman (kapasitas, bauran, jumlah proyek, horizon 100 GW) tanpa penjelasan di dekat angkanya.
3. Beberapa halaman menyatakan data tidak ada atau bernilai nol, padahal datanya ada di repo (RUED, pedoman PJBL, REC dan RE100).

Batas ulasan: tidak ada halaman yang dibuka di browser, isi D1 produksi tidak dilihat, dan angka tidak dicocokkan ke dokumen sumber di luar repo. "Terbukti" berarti cocok dengan berkas repo saat dibaca; repo masih disunting saat itu.

Cakupan: semua berkas public/*.html sudah masuk ulasan. Rute yang dilayani Worker tanpa berkas sendiri (/berhenti, /daftar/lacak, /teknologi/<kode>) tidak diulas terpisah.

## 25 pekerjaan terpenting

Urut menurut dampak per upaya (1 kecil, 3 besar).

| No | Pekerjaan | Halaman | Bukti singkat | Dampak | Upaya |
| --- | --- | --- | --- | --- | --- |
| 1 | Jalankan pipa data lagi, hitung umur data dari tanggal hari ini | /, /berita, /admin, /video | ringkas.json dibangun 2026-11-08; berita terakhir 7 Nov; panel admin menulis umur 0 hari | 3 | 2 |
| 2 | Samakan status RUED di /perizinan dan /pemda, data kosong jangan dihitung nol | /perizinan, /pemda, /investasi | rued.json memuat Aceh, Jabar, Jateng; perizinan_provinsi.json memberi skor 0; paket_pemda.json null | 3 | 1 |
| 3 | Ganti angka pembangkitan angin 7,7 GWh | /lembar, /rekonsiliasi | kinerja_pembangkit.json 465,39 GWh; 7,7 GWh berarti faktor kapasitas 0,6% | 3 | 1 |
| 4 | Perbaiki status UU 20/2002 dan Perpres 5/2006, tambah UU 30/2007 | /regulasi | regulasi.json: keduanya 'berlaku'; UU 30/2007 tidak ada (cek MK di BPK) | 3 | 1 |
| 5 | Hidupkan lapisan risiko proyek | /peta | peta_lapisan.json menanti:true, padahal risiko_proyek.json 343 titik | 3 | 1 |
| 6 | Ubah status PSEL Kota Bekasi | /sampah-energi | psel.json 'rencana'; sampah_energi.json groundbreaking 26 Agu 2026 | 3 | 1 |
| 7 | Hapus kartu celah REC, RE100, komitmen yang sudah terisi | /pasar-listrik-hijau | korporat.json REC 6,43 TWh; tabel komitmen di halaman yang sama | 3 | 1 |
| 8 | Betulkan kalimat pembuka: 305 organisasi tidak masuk sektor | /sektor | sk.lead menyebut semua 902 masuk sektor | 3 | 1 |
| 9 | Betulkan status CATL Karawang, judul 587 ribu ton (5 smelter), satu angka captive nikel | /industri, /baterai-ev | hilirisasi.json 'konstruksi' lawan pabrik_dunia.json 'operasi'; 14.062 lawan 15.742 MW | 3 | 1 |
| 10 | Label tiap angka kapasitas dan bauran dengan basis, tahun, sumber; satu tabel penjelas di /metode | /, /lembar, /metode, /target | 13.856 / 15.180 / 15.652 / 51.196 MW; 10,95 / 15,75 / 15,81 / 18,04 / 18,09% | 3 | 2 |
| 11 | Satu basis jumlah proyek | /, /tentang, /indeks, /proyek | 607 lawan 548; terlambat 41, 45, 46 | 3 | 2 |
| 12 | Status proyek besar yang 'tidak diketahui' dan entri ganda | /peta, /proyek | Cirata 1.250 MW dan Wayang Windu, Darajat, Salak di proyek_terpadu.json | 3 | 2 |
| 13 | Skor risiko: data bahaya kosong jangan jadi 0 'rendah' | /risiko, /investasi | 19 baris skor 0; Kayan 1-5 hanya {gempa:0} | 3 | 2 |
| 14 | Satu angka kuota PLTS atap 2026 dan realisasi terbaru | /surya, /target, /program | 1.065 / 210 / 485 MW; realisasi 772,9 MWp lawan 895 MW | 3 | 2 |
| 15 | Cek deret EBT 2034 ke PDF RUPTL | /sistem, /keandalan | Lombok 217 ke 35, Jayapura 119 ke 19, Manokwari 33 ke 7 | 3 | 1 |
| 16 | Nuklir: jelaskan 500 lawan 250 MW, catat kesepakatan Rosatom | /nuklir, /peta | nuklir.json 500; ruptl.json 250 | 3 | 1 |
| 17 | Lead B50 jangan memakai alokasi basis B40 | /bioenergi | bioenergi.js m='B50' dengan alokasi 15,65 juta kl | 3 | 1 |
| 18 | Satu horizon 100 GW dan satu kebutuhan per tahun | /target, /roadmap, /insight, /program | 2029 lawan 2036 lawan 10 tahun; 4,26 / 10 / 19,8 GW per tahun | 3 | 2 |
| 19 | Tulis pedoman PJBL (Permen ESDM 5/2025) dan klausul deemed dispatch | /izin-kontrak | regulasi.json memuatnya; halaman berkata naskah belum ditemukan | 3 | 2 |
| 20 | Jangan beri status 'Tercapai' dari dua ukuran berbeda | /pemda | Sulawesi Barat target 23 (energi) lawan 86,7 (kapasitas) | 3 | 2 |
| 21 | Keluarkan PLTU Bintan dari Kabil (Batam) | /kawasan | ki_kabil_dir memuat Nanshan (Bintan) | 3 | 2 |
| 22 | Gabungkan pemilik pembangkit ganda dan betulkan baris Paiton | /pasar-listrik-hijau, /kuadran | GPPD 5.355 MW satu unit; PLN terpecah banyak nama | 3 | 2 |
| 23 | Satu alamat situs METI, tombol gabung ke /daftar | /tentang, / | www.meti.or.id lawan metiires.or.id; D20 sudah membuka /daftar | 3 | 1 |
| 24 | Tandai isu lama sebagai tidak aktif | /isu | 89 dari 91 'aktif'; 44 berkabar sebelum 2026 | 3 | 1 |
| 25 | Sembunyikan berkas internal dari katalog data dan lengkapi sumber | /data | 548 pemangku + 26 cari dari 969; sumber kosong 766 | 3 | 1 |

## Angka yang bertentangan antarhalaman

| Hal | Nilai dan tempatnya |
| --- | --- |
| Kapasitas EBT nasional | 13.856 MW (ringkasan_eksekutif, ESDM 2024); 15.180 MW (lembar, asean, IRENA 2025); 15.652 MW (jumlah 38 lembar provinsi, HEESI 2025); 16,63 GW (roadmap); 51.196 MW (beranda, rencana dan terpasang) |
| Bauran EBT | 10,95% (target, cerita: primer OWID 2024); 15,75% (beranda, roadmap: primer 2025); 15,81% (target RUKN: listrik Ember 2025); 18,04% (lembar, IRENA 2024); 18,09% (kebijakan, asean, OWID 2024) |
| Jumlah proyek | 607 (beranda, insight); 548 (tentang, indeks, pasar hijau); 623 baris di proyek_terpadu.json termasuk 16 diragukan. Kartu /teknologi memakai 548, modul teknologi memakai 623 (surya 138 lawan 174, angin 13 lawan 46) |
| Proyek terlambat | 41 (hitungan /proyek), 45 (ringkasan eksekutif), 46 (meta proyek_terpadu) |
| Kebutuhan laju | 0,59 GW/tahun historis dan 4,26 GW/tahun RUPTL (roadmap); 10 GWp/tahun PLTS (insight); 19,8 GW/tahun (target PLTS 100 GW di target_realisasi.json) |
| Horizon 100 GW | 2029 (target, program); 2036 (roadmap); dibagi 10 tahun (insight) |
| Komitmen JETP | US$20 miliar (insight, jaringan); 21,4 (target, program); 21,6 (transisi-pltu) |
| PLTS atap | 445 MW Mei 2025 (target, program); 772,9 MWp Nov 2025 (kepala surya); 895 MW dan 1,3 GW Apr 2026 (isu surya) |
| Perda RUED | 29 provinsi (wilayah); 26 (pemda); perizinan memberi 0 ke 12 provinsi termasuk Aceh, Jabar, Jateng |
| Nuklir RUPTL | 500 MW (nuklir, asean); 250 MW (ruptl, proyek, peta) |
| Captive nikel | 14.062 MW (industri); 15.742 MW (baterai-ev) |
| Kurs rupiah | 16.000 (investasi, biaya bangun); 18.150 (transaksi, pendanaan, kuadran) |
| Pembangkitan angin 2024 | 7,7 GWh (lembar, rekonsiliasi); 465 GWh (kinerja) |
| Status pabrik | CATL Karawang konstruksi (industri) lawan operasi (rantai-global); BCI dan Trina beroperasi lawan belum dipastikan |
| Jumlah organisasi | 902 konsisten; yang salah hanya kalimat /sektor bahwa semuanya masuk sektor (305 tidak) |

## Temuan per halaman

Kolom jenis memuat dampak/upaya. Catatan tebal berasal dari pemeriksaan ulang.

### /

| Jenis | Temuan | Bukti | Usul | Rencana |
| --- | --- | --- | --- | --- |
| perbaiki 3/2 | Tiga angka kapasitas EBT yang berbeda bisa terbaca tanpa penjelasan **Juga di /lembar.** | public/data/ringkas.json kartu kapasitas nilai=51196 MW (rencana dan terpasang); public/data/ringkasan_eksekutif.json angka kapasitas=13856 MW (2024, ESDM, dipakai kartu Tahukah Anda); public/data/lembar_fakta.json kapasitas_ebt=15180.34 MW (2025, IRENA) | Kartu beranda memakai kapasitas terpasang sebagai angka utama; angka 51.196 diberi nama 'kapasitas proyek tercatat'; sebut tahun dan sumber di tiap kartu | - |
| perbaiki 3/2 | Dua angka bauran di satu halaman, sumber kartu bauran menunjuk media **Juga di /target.** | public/beranda.js BAURAN nilai=15.75, tahun 2025 (energi primer), url katadata.co.id; kamus beranda.src.bauran menulis 'Sumber: Kementerian ESDM'; kartu Tahukah Anda memakai ringkasan_eksekutif.json bauran=18.1% (2024, produksi listrik); public/data/lembar_fakta.json pangsa_pembangkitan=18.04% (2024) | Label tegas 'energi primer' dan 'listrik'; tautkan dokumen ESDM asli; satukan 18,1 dan 18,04 | P20 |
| perbaiki 3/2 | Data dibekukan 8 Nov, sudah 47 hari; berita dan agenda basi **Juga di /berita, /admin, /video/<id>.** | public/data/ringkas.json dibangun_pada=2026-11-08; public/data/berita.json terbit terakhir 2026-11-07; public/data/kesegaran_publik.json berita target_hari=3, kalender 7, tetap ditulis segar | Jalankan ulang pipa; tampilkan peringatan bila umur data melewati target; hitung status segar dari tanggal hari ini | - |
| perbaiki 2/1 | Blok agenda hanya akan menampilkan September 2027 **Juga di /kalender.** | public/data/kalender.json: satu-satunya baris bertanggal >= 2026-12-25 ialah 2027-09-28 'Enlit Asia 2027'; public/beranda.js gambarSorotan mengambil bulan agenda terdekat tanpa syarat sorotan (komentarnya menyebut baris bertanda sorotan) | Isi agenda 2027; sembunyikan sorotan bila agenda terdekat lebih dari 60 hari atau tanpa tanda sorotan | P3 |
| perbaiki 2/1 | Kisi logo ekosistem masih diberi label Mock-up | public/index.html: beranda.mock='Mock-up', beranda.mock.ket='Daftar ini contoh tampilan, bukan data final.' padahal kisi diisi public/beranda.js gambarEkosistem dari organisasi.json | Sahkan daftar pin lalu hapus label, atau sembunyikan kisinya | - |
| sempurnakan 1/1 | Urutan bagian bernomor 06, 01, 02, 03, 04, 05, 08 (07 hilang) **Belum dicek ulang.** | public/index.html nav.jm-isi; kamus beranda.s07.* ada tetapi tidak ada section s07 | Nomori ulang sesuai urutan tampil atau buang nomor | - |

### /cari

| Jenis | Temuan | Bukti | Usul | Rencana |
| --- | --- | --- | --- | --- |
| perbaiki 2/1 | Gelar orang tersusun salah di hasil cari | public/data/cari/orang.json j='H., S.H. Ridwan Andi Wittiri', 'H., S.H., M.H. Eddy Soeparno'; scripts/pipa/indeks_cari.mjs baris 46 menempel gelar di depan nama | Gelar belakang ditaruh sesudah nama (pakai namaGelar di inti/nama_baku.js) | - |
| sempurnakan 2/2 | Hasil orang membuka halaman lembaga, bukan orangnya, dan hanya 65 orang dari 544 **Belum dicek ulang.** | public/data/cari/orang.json 65 baris, u='/o/l_774a8755e8' untuk banyak orang; public/data/orang.json 544 baris; indeks_cari.mjs hanya kelompok tokoh-publik | Tulis di halaman bahwa hanya tokoh publik yang dicari; tautkan ke jangkar orang di profil lembaga | P18 |

### /tanya

| Jenis | Temuan | Bukti | Usul | Rencana |
| --- | --- | --- | --- | --- |
| sempurnakan 2/1 | Judul menjanjikan 'apa saja', cakupannya tidak disebut lengkap **Belum dicek ulang.** | kamus tny.h1='Tanya apa saja tentang data wiki'; src/tanya.js JENIS_CARI tanpa orang, pakar, istilah, lembar fakta; batas BATAS_JAM=40 tidak tertulis di halaman | Ganti judul 'Tanya data EBT'; tulis apa yang tidak dijawab dan batas 40 pertanyaan per jam | T8 |
| tambah 2/2 | Angka nasional resmi (lembar fakta) tidak masuk potongan jawaban **Belum dicek ulang.** | src/tanya.js JENIS_CARI tidak memuat lembar_fakta atau ringkasan_eksekutif; public/data/lembar_fakta.json punya 45 lembar bersumber | Masukkan lembar fakta ke indeks cari dan vektor, beri contoh 'Berapa kapasitas surya Indonesia 2025?' | - |
| perbaiki 1/1 | Produk disebut 'wiki' di sini, 'Direktori METI' di tempat lain | kamus tny.h1, tny.lead, tny.petunjuk memakai 'wiki'; tn.faq.q1='Apa itu Direktori METI?' | Satu nama | T8 |

### /baru

| Jenis | Temuan | Bukti | Usul | Rencana |
| --- | --- | --- | --- | --- |
| perbaiki 2/1 | Pembaruan data otomatis kosong padahal data sudah dibangun ulang | public/data/apa_baru_data.json dibangun_pada=2026-11-15, meta.jumlah_butir=0; public/data/katalog_data.json dibangun_pada=2026-12-25; lead halaman menjanjikan 'Pembaruan data dicatat otomatis' | Jalankan scripts/pipa/apa_baru.mjs di tiap bangun data; sembunyikan saringan Data bila nol | - |

### /indeks

| Jenis | Temuan | Bukti | Usul | Rencana |
| --- | --- | --- | --- | --- |
| sempurnakan 3/2 | Kesehatan proyek sebagian besar tidak bisa dinilai | public/data/indeks.json: 365 dari 548 proyek kategori data_tipis, 412 data_tipis=true, hanya 17 punya kabar_terakhir | Tulis angka cakupan di judul tab Proyek; dahulukan proyek berdata cukup; tambah kabar proyek | - |
| perbaiki 2/2 | Jumlah proyek 548, beranda 607 **Juga di /tentang.** | public/data/indeks.json proyek 548 baris; public/data/ringkas.json kartu proyek nilai=607 (proyek_terpadu) | Pakai basis proyek_terpadu atau tulis alasan selisihnya | GM-33 |
| sempurnakan 2/3 | Potensi bertahun 2015 dibandingkan dengan terpasang 2025 **Belum dicek ulang.** | public/data/indeks.json metode.keterbatasan[0]; label versi Hipotesis, tanggal 2026-11-07 | Ganti potensi ke kajian terbaru bila bersumber; taruh keterbatasan di dekat peringkat | P6 |

### /tentang

| Jenis | Temuan | Bukti | Usul | Rencana |
| --- | --- | --- | --- | --- |
| perbaiki 3/1 | Alamat situs METI berbeda | public/tentang.js KONTAK 'www.meti.or.id' (juga inti/kepala.js:153); FAQ a3 dan tombol gabung memakai metiires.or.id | Tanyakan pemilik situs yang benar, pakai satu | - |
| perbaiki 2/1 | Cara bergabung menunjuk situs luar, padahal platform punya /daftar **Juga di /.** | kamus tn.faq.a3 'Daftar lewat halaman Bergabung di metiires.or.id'; D20 di docs/perencanaan/KEPUTUSAN-METI.md membuka /daftar | Arahkan ke /daftar, atau jelaskan beda keanggotaan METI dan akun platform | - |
| perbaiki 2/1 | Cara koreksi data tidak sama dengan /metode | kamus tn.faq.a4: kirim surel; met.bt.koreksi.isi: pakai tombol Laporkan koreksi di profil | Sebut tombol dulu, surel untuk yang tidak punya profil | - |

### /metode

| Jenis | Temuan | Bukti | Usul | Rencana |
| --- | --- | --- | --- | --- |
| tambah 3/2 | Tidak ada tabel yang menjelaskan angka yang tampak bertentangan (kapasitas, bauran, jumlah proyek) | public/data/konsistensi.json angka_bertentangan=3: surya 1493.97 vs 855 MW, hidro 7587.47 vs 5469, panas bumi 2743.76 vs 1332; ringkas 607 vs 548; bauran 15.75 / 18.1 | Satu bagian 'Mengapa angkanya berbeda' berisi definisi, tahun, sumber, dan angka mana yang dikutip | P20 |
| sempurnakan 2/1 | Daftar data yang belum ada hanya empat butir **Belum dicek ulang.** | kamus met.bt.belum.a sampai d: tender lama, PPA, COD bulanan, kontak pribadi | Tambah celah nyata: proyek terlacak belum mencakup kapasitas nasional, potensi 2015, sebagian besar proyek tanpa kabar | - |
| perbaiki 2/2 | Katalog sumber tidak memuat sejumlah dataset yang tampil di situs | public/data/sumber_katalog.json 2026-11-07: 74 sumber, 32 dataset; tidak ada dagang_komponen, harga_komponen, baterai_ev, pltu walau berkasnya ada di public/data | Bangun ulang katalog_sumber.mjs dan beri gerbang: berkas bersumber harus terdaftar | - |

### /panduan

| Jenis | Temuan | Bukti | Usul | Rencana |
| --- | --- | --- | --- | --- |
| perbaiki 3/2 | Empat dari tujuh panduan tidak punya sumber | public/data/panduan.json sumber.length=0: plts-sekolah, plts-ibadah, izin-ipp, pendanaan | Cantumkan sumber resmi (PLN, ESDM, OSS, pemberi dana) | P13 |
| perbaiki 3/2 | Kamus istilah memuat teks pasal rusak (kata berulang, salah baca pindaian) | public/data/istilah.json butir pertama nama='1. Pemerintah', arti 'Pemerintah adalah Pemerintah Pemerintah Republik Indonesia Indonesia...'; arti.en sama dengan id; 19 butir dengan kata berulang, ada 'pernrakarsa', '[nstalasi' | Bersihkan di pipa istilah (buang dobel, tolak nomor di nama); en yang belum diterjemahkan ditandai | - |
| tambah 2/3 | Panduan belum mencakup efisiensi, pemanas air surya, biogas, dan pembeli listrik hijau **Belum dicek ulang.** | public/data/panduan.json jumlah=7: empat PLTS atap, izin-ipp, pendanaan, desa-komunal | Ikut P13 (300 poin) dengan kelompok rumah tangga, usaha, investor | P13 |

### /topik

| Jenis | Temuan | Bukti | Usul | Rencana |
| --- | --- | --- | --- | --- |
| perbaiki 2/1 | Kartu nuklir menampilkan '-' padahal naskah punya angka | public/data/topik/indeks.json nuklir angka[0].nilai=null; public/data/topik/nuklir.json kunci[0].nilai='2032 sampai 2034' | topik_bangun.mjs meneruskan nilai teks; uji menolak nilai null di hub | - |
| perbaiki 2/1 | Sampah-energi dihitung 0 regulasi walau aturannya disebut | public/data/topik/indeks.json sampah-energi hitung.regulasi=0; topik/sampah_energi.json menyebut Perpres 109/2025 dan kunci 'Kota prioritas Perpres 35/2018'; sejarah.json psel-2025 | Perbaiki penandaan topik regulasi | - |
| sempurnakan 2/1 | Kartu kunci sampah-energi masih menyorot aturan yang sudah diubah **Belum dicek ulang.** | topik/sampah_energi.json kunci[0] 'Kota prioritas Perpres 35/2018' = 12 kota, sedangkan naskahnya menyebut 109/2025 mengubah aturan main | Ganti dengan angka menurut Perpres 109/2025 atau beri label 'aturan lama' | - |
| sempurnakan 1/1 | Kartu energi laut berstatus lengkap tetapi direktorinya kosong **Belum dicek ulang.** | topik/indeks.json energi-laut status=lengkap, hitung organisasi=0, proyek=0, regulasi=0 | Bedakan 'naskah lengkap' dari 'data direktori belum ada' | - |

### /sejarah

| Jenis | Temuan | Bukti | Usul | Rencana |
| --- | --- | --- | --- | --- |
| tambah 3/2 | Linimasa berhenti di Oktober 2025 | public/data/sejarah.json peristiwa terakhir psel-2025 (2025-10-10); panduan.json sudah merujuk Permen ESDM 7/2026 | Tambah peristiwa 2026 bersumber | - |
| tambah 2/2 | Berdirinya METI (1999) dan tonggak organisasinya tidak ada **Belum dicek ulang.** | public/data/sejarah.json 37 peristiwa, tanpa satu pun yang memuat METI; public/tentang.js hero 'Berdiri 1999'; loncatan 1985 ke 2000 | Tambah 1999 dan peristiwa 1986-1999 bila bersumber | - |

### /galeri

| Jenis | Temuan | Bukti | Usul | Rencana |
| --- | --- | --- | --- | --- |
| sempurnakan 2/2 | Hanya 8 foto, dan video berhenti 7 Nov **Belum dicek ulang.** | public/data/galeri.json jumlah=8, diambil 2026-11-08; public/data/video.json 97 butir, terakhir 2026-11-07 | Panen ulang berkala; minta arsip foto ke sekretariat | - |
| perbaiki 1/1 | Poster dihitung sebagai foto kegiatan | public/data/galeri.json baris[0] 'Poster The 1st METI Challenge Trophy Golf Tournament 2026'; kamus gal.kisi.j='{hl} foto kegiatan METI' | Keluarkan poster atau beri jenis sendiri | - |

### /kredit-foto

| Jenis | Temuan | Bukti | Usul | Rencana |
| --- | --- | --- | --- | --- |
| perbaiki 3/3 | Sebagian besar foto tanpa lisensi terbuka | public/data/kredit_foto.json 177 foto: 58 'milik perusahaan', 71 'milik pemilik situs sumber', 2 'milik PLN', semuanya 'tampil dengan atribusi' (atribusi bukan izin) | Minta izin tertulis atau ganti dengan Commons atau inisial; tulis statusnya di halaman | P18 |
| perbaiki 1/1 | Lisensi yang sama tercatat dua nama sehingga jumlah jenis lisensi membesar | public/data/kredit_foto.json lisensi 'Domain publik' 5 dan 'Public domain' 5; ubin menghitung nilai unik (public/kredit-foto.js) | Normalkan di scripts/pipa/kredit_foto.mjs | - |

### /offline

| Jenis | Temuan | Bukti | Usul | Rencana |
| --- | --- | --- | --- | --- |
| perbaiki 1/1 | Sapaan 'kamu' dan nama 'Jaringan METI' berbeda dari halaman lain | kamus pwa.of.judul='Kamu sedang offline', pwa.of.title='... / Jaringan METI'; br2.sub juga 'kamu'; tny.mulai 'Tulis pertanyaan Anda', judul lain '/ Direktori METI' | Pilih satu sapaan dan satu nama produk | T8 |

### /404

| Jenis | Temuan | Bukti | Usul | Rencana |
| --- | --- | --- | --- | --- |
| tambah 1/1 | Badan halaman tidak punya kotak cari atau tautan selain beranda dan masuk **Belum dicek ulang.** | public/404.html: hanya href '/' dan '/masuk' | Tambah tautan /cari, /proyek, /direktori (untuk yang sudah masuk) | - |

### /teknologi

| Jenis | Temuan | Bukti | Usul | Rencana |
| --- | --- | --- | --- | --- |
| perbaiki 3/2 | Jumlah proyek per teknologi di kartu hub berbeda dari halaman modulnya | public/teknologi.js angkaKartu() membaca proyek.json: surya 138, bayu 13, hidro 182, panas-bumi 88, bioenergi 11. surya.json/angin/hidro/panas-bumi membaca proyek_terpadu.json: surya 174, bayu 46, hidro 215, panas-bumi 95, bioenergi 14. Beroperasi hidro 37 (proyek.json) lawan 36 (proyek_terpadu.json), panas bumi 20 ... | Satu sumber hitungan (proyek_terpadu.json) untuk hub, modul, dan lembar fakta, atau tulis cakupannya di label | - |
| tambah 3/2 | Kartu tidak memuat kapasitas terpasang nasional dan potensi; 'MW tercatat' adalah jumlah proyek semua status | public/teknologi.js angkaKartu: hanya proyek, MW tercatat, regulasi, beroperasi. public/data/lembar_fakta.json lembar teknologi: surya 1493.97 MW, hidro 7587.47, panas bumi 2743.76, bayu 152.3, bioenergi 3184.61 (2025) | Tambah satu gambar pembanding terpasang lawan potensi lawan target per teknologi di atas kartu | P6/T1 |

### /surya

| Jenis | Temuan | Bukti | Usul | Rencana |
| --- | --- | --- | --- | --- |
| tambah 3/1 | Kepala tidak menjawab berapa total surya terpasang dan potensinya | surya.js ubin: atap, kuota, pabrik modul, target 100 GW. lembar_fakta.json surya: kapasitas=1493.97 MW (2025) | Ubin pertama: total terpasang 1.494 MW (IRENA 2025) di samping target 100 GW, dengan garis jarak ke target | P20 |
| perbaiki 3/2 | Tiga angka berbeda untuk 'kuota PLTS atap 2026' di halaman yang sama | Kepala: data/surya_modul.json atap.jumlah[2026]=1065 MW (Kepdirjen 279.K/2024). Tab Ringkasan: data/plts_atap.json total.per_tahun.2026=210 MW (RUPTL Tabel 2.6). Tab isu/proyek: atap.kuota_2026_januari.dibuka_mw=485 MW | Satu tampilan yang menjelaskan ketiganya (kuota Kepdirjen, tambahan RUPTL, jendela Januari yang dibuka) atau pilih satu dan jelaskan selisihnya | - |
| perbaiki 3/2 | Ubin utama 'PLTS atap terpasang' memakai angka November 2025 walau ada angka lebih baru yang bertentangan | surya.js kepala(): A.realisasi.at(-1) = 772,9 MWp (2025-11). surya_modul.json isu id data-realisasi: tonggak 1,3 GW (April 2026) dan 895 MW atap dari Dirjen EBTKE | Cari angka resmi 2026; sementara itu beri catatan 'angka lain: 895 MW dan 1,3 GW, April 2026' pada ubin | - |
| sempurnakan 2/1 | Kapasitas pabrik modul 24,9 GWp/tahun disebut tanpa memberi tahu bahwa sebagian besar hanya untuk ekspor **Belum dicek ulang.** | data/rantai_plts.json ringkas: total_mwp 24863, lokal_mwp 6538, ekspor_hanya_mwp 13950 | Tulis pecahannya di ubin atau gambar batang bertumpuk lokal, ekspor, keduanya | - |
| perbaiki 2/2 | Jumlah proyek surya berbeda antara tab modul dan tab Ringkasan/lembar fakta | proyek_terpadu.json tek=surya: 174 proyek, 32.899 MW; lembar_fakta.json surya proyek_terlacak=138, kapasitas_proyek=10986.05 MW | Samakan sumber atau tulis cakupan masing-masing | - |
| kurangi 2/2 | Tab Ringkasan mengulang isi tab lain (proyek, regulasi, pemain, rantai pasok) **Juga di /angin, /hidro, /panas-bumi, /bioenergi, /sampah-energi.** | public/tek_ringkasan.js baris render: sPotensi, sRuptl, sProyek, sRantai, sHarga, sReg, sPemain, sBerita; dimuat surya.js di samping tab modulnya sendiri | Ringkasan cukup satu gambar jawaban dan angka kunci, lalu tautan ke tab; hapus daftar regulasi, pemain, proyek yang berulang | T1 |
| sempurnakan 1/1 | Judul atau lead memakai frasa 'ujung ke ujung' yang dilarang GAYA-TULIS **Belum dicek ulang.** | public/i18n/id.json sur.judul, sur.deskripsi, sur.dari_program; larangan di scripts/mesin/periksa_tulisan.mjs pola 'ajakan iklan'; skrip pemeriksa hari ini melaporkan 58 pelanggaran pola ini di teks id | Ganti dengan isi nyatanya, misalnya 'dari bahan baku sampai daur ulang' | T8 |

### /angin

| Jenis | Temuan | Bukti | Usul | Rencana |
| --- | --- | --- | --- | --- |
| perbaiki 2/1 | Jumlah proyek bayu di kepala jauh berbeda dari hub dan lembar fakta | angin.js ubin: proyek_terpadu.json tek=bayu 46 proyek (23 ditunda, 2 dibatalkan). teknologi.js dan lembar_fakta.json bayu: 13 proyek | Tulis '46 catatan termasuk 23 ditunda dan 2 batal' atau samakan dengan hub | - |
| sempurnakan 2/1 | Jarak 152 MW ke target bertahap (1,8 GW 2025, 5 GW 2030, 7,2 GW 2034, 28 GW 2050) perlu satu gambar di atas tab; target 2025 sudah lewat **Belum dicek ulang.** | data/angin.json potensi.target: ruen 1800 (2025), g5 5000 (2030), ruptl 7200 (2034), ruen50 28000 (2050); terpasang_mw 152.3 | Garis target lawan realisasi di kepala, tandai RUEN 2025 tidak tercapai | P20 |
| perbaiki 1/1 | Lead menyebut sembilan tab, halaman punya 11 tab **Juga di /hidro, /panas-bumi, /surya.** | public/i18n/id.json ang.lead: 'Sembilan tab menelusuri...'; public/angin.js const TAB berisi 11 butir (9 ditambah ringkasan dan dasar) | Hapus kalimat tentang jumlah tab; lead berhenti di fakta | - |

### /hidro

| Jenis | Temuan | Bukti | Usul | Rencana |
| --- | --- | --- | --- | --- |
| perbaiki 2/1 | Ubin 'Proyek tercatat, total MW' ikut menjumlah proyek batal dan ditunda **Juga di /panas-bumi.** | hdr_umum.js proyekHidro tanpa saringan status; proyek_terpadu.json hidro: 215 proyek 29.131 MW, termasuk dibatalkan 1.705 MW dan ditunda 646 MW | Keluarkan yang batal dari jumlah, atau tulis pecahan per status | - |
| tambah 2/1 | Kepala tidak menampilkan target 10 GW 2030 dan 72 GW 2060 **Belum dicek ulang.** | hidro.js ubin: potensi, terpasang, proyek, pumped storage. hidro.json sumber_daya.target: gw2030=10, gw2060=72 | Tambah ubin atau garis target | P20 |
| perbaiki 1/1 | Persentase pemanfaatan bertentangan | hidro.json sumber_daya.potensi_mw[0].ket: 'pemanfaatan baru sekitar 7%'; lead hdr.lead menghitung 7.587/95.000 = 8,0% | Beri tahun pada keterangan 7% (angka 6,7 GW per 2023) atau hapus | - |

### /panas-bumi

| Jenis | Temuan | Bukti | Usul | Rencana |
| --- | --- | --- | --- | --- |
| tambah 2/3 | Daftar WKP nasional lengkap, luas, dan pemenang lelang 2025 belum ada **Belum dicek ulang.** | panas_bumi.json celah; data/wkp.json: 19 WKP kurasi, koordinat dan sebagian besar kapasitas null | Cari SK penetapan WKP di JDIH ESDM; sementara itu ubin keempat ganti angka yang lebih berguna (rencana RUPTL) daripada jumlah baris kurasi | - |
| perbaiki 1/1 | Jumlah potensi per provinsi tidak sama dengan potensi di kepala | panas_bumi.json sumber_daya.potensi_mw[0]=23742; jumlah provinsi[].potensi_mw = 23204 (selisih 538 MW) | Tulis selisih dan sebabnya di bawah tabel provinsi | - |

### /air-energi

| Jenis | Temuan | Bukti | Usul | Rencana |
| --- | --- | --- | --- | --- |
| sempurnakan 3/1 | Ubin 'MW hidro terdata' 22.702 MW mudah dibaca sebagai terpasang | air_energi.json ringkas.mw_hidro=22702, mw_op=4101; status pembangkit: izin 8.783 MW, rencana 3.396, beroperasi 4.101. mw_rawan=7683 juga mencampur status | Tampilkan beroperasi lebih dulu, lalu rencana; MW rawan dipecah menurut status | - |
| sempurnakan 2/1 | Halaman hanya mengenal 4.101 MW beroperasi, sedangkan angka nasional 7.050 atau 7.587 MW; cakupan sekitar separuh tidak terlihat di kepala **Belum dicek ulang.** | air_energi.json ringkas.mw_op=4101; elnino.mw_nasional=7050; hidro.json terpasang 7587.47 | Tulis 'skor mencakup 4,1 dari 7,6 GW beroperasi' di lead | - |
| perbaiki 2/2 | Kebutuhan air panas bumi dan surya dihitung dari kapasitas proyek terlacak yang jauh di bawah terpasang resmi | air_energi.json air.baris: pltp mw_op=2011, plts mw_op=1056. IRENA 2025 di lembar_fakta.json: panas bumi 2743.76 MW, surya 1493.97 MW | Pakai kapasitas IRENA untuk kebutuhan air operasi, atau tulis bahwa cakupannya hanya proyek terlacak | - |

### /bioenergi

| Jenis | Temuan | Bukti | Usul | Rencana |
| --- | --- | --- | --- | --- |
| perbaiki 3/1 | Lead memasangkan mandat B50 dengan alokasi 2026 yang dipakai halaman sendiri sebagai basis B40 | bioenergi.js kepala: m='B50', a=alokasi terakhir 15.646.372 kl; i18n bn.nr.sk.b40='B40 (alokasi 2026)'; bn.nr.sk.b50 memakai 20,1 juta kl | Tulis 'B50 sejak 1 Juli 2026; alokasi 2026 15,65 juta kl ditetapkan untuk B40, kebutuhan B50 setahun 20,1 juta kl', lalu cari revisi alokasi | - |
| tambah 3/1 | Kapasitas listrik bioenergi terpasang dinyatakan belum ada, padahal ada di data situs **Sebagian: 3.184,61 MW IRENA mencakup seluruh bioenergi, sedangkan celah di halaman khusus PLTBm.** | bioenergi.json celah: 'Kapasitas PLTBm terpasang nasional ... belum ada'; lembar_fakta.json bioenergi: kapasitas=3184.61 MW (2025, IRENASTAT), pembangkitan 21.295 GWh (2024) | Tampilkan angka IRENA di tab listrik dan kepala, perbaiki teks celah | - |
| perbaiki 2/1 | Angka produksi tebu kemungkinan produksi gula dan ditandai perlu tinjau | bioenergi.json bahan_baku.komoditas tebu: produksi_ton=2465530, perlu_tinjau=true, 'tampak produksi gula, bukan batang tebu' | Ganti label menjadi gula atau cari produksi batang tebu dari BPS | - |
| perbaiki 2/2 | Realisasi biodiesel 2025 penuh masih kosong pada Desember 2026 | bioenergi.json alokasi tahun 2025 realisasi_kl=null, catatan hanya semester I 6,8 juta kl | Isi dari siaran ESDM awal 2026 (capaian 2025) | - |
| sempurnakan 2/2 | Ubin sumber lemah: semua tingkat 'cuplikan' (belum dibaca penuh) **Belum dicek ulang.** | bioenergi.js lencana: bukti('cuplikan') untuk mandat, sawit, pungutan | Baca PMK, Kepmen, dan BPS asli lalu naikkan tingkat bukti | - |
| sempurnakan 1/1 | Judul atau lead memakai frasa 'ujung ke ujung' yang dilarang GAYA-TULIS **Belum dicek ulang.** | public/i18n/id.json bn.judul, bn.deskripsi; larangan di scripts/mesin/periksa_tulisan.mjs pola 'ajakan iklan'; skrip pemeriksa hari ini melaporkan 58 pelanggaran pola ini di teks id | Ganti dengan isi nyatanya, misalnya 'dari bahan baku sampai daur ulang' | T8 |

### /sampah-energi

| Jenis | Temuan | Bukti | Usul | Rencana |
| --- | --- | --- | --- | --- |
| perbaiki 3/1 | Status PSEL Kota Bekasi bertentangan | psel.json psel_pj_0044 Kota Bekasi status='rencana'; sampah_energi.json program.tahap t1: groundbreaking Kota Bekasi 26 Agustus 2026 | Perbarui status psel.json (dan riwayatnya) untuk Bekasi, cek Denpasar dan Bogor Raya sekaligus | - |
| perbaiki 2/1 | 'Target Juni 2026' lima groundbreaking sudah lewat dan tidak diberi hasilnya | sampah_energi.json program.tahap k=lima: Kota Bekasi, Bogor Raya, Bandung Raya, Denpasar Raya, Yogyakarta pada Juni 2026; kartu di swe_konsorsium.js | Ubah jadi target lawan hasil: Denpasar 8 Juli, Bekasi 26 Agustus, Bogor 17 September; Bandung dan Yogyakarta belum terkonfirmasi | - |
| perbaiki 2/1 | Tab Ringkasan menampilkan regulasi bioenergi untuk sampah | tek_ringkasan.js CFG 'biomassa-sampah': reg:['bioenergi']; sampah-energi.js memanggil ringkasan k=biomassa-sampah | Saring regulasi sampah/PSEL (Perpres 109/2025 dan turunannya), atau sembunyikan seksi itu | - |
| sempurnakan 2/2 | Halaman tidak menyediakan cara cepat melihat status dan tanggal per kota; ubin 'proyek' dan '33 kota' tidak dipertemukan **Belum dicek ulang.** | psel.json 23 baris; sampah_energi.json program.ringkas.kota=33 | Satu garis tahap per kota (tender, konsorsium, groundbreaking, operasi) di kepala; 33 kota dengan yang belum diketahui ditandai | T1 |

### /gas

| Jenis | Temuan | Bukti | Usul | Rencana |
| --- | --- | --- | --- | --- |
| tambah 3/1 | Tidak ada perbandingan emisi gas dengan batubara, termasuk kebocoran metana | gas.json celah[8]: 'perbandingan emisi daur hidup gas dengan batubara tidak ditampilkan' | Tambah satu grafik emisi daur hidup dari kajian bersumber (IPCC, IEA) berlabel angka global | P6 |
| sempurnakan 3/2 | Angka utama tambahan gas RUPTL dikutip dari pihak ketiga, padahal dokumen RUPTL sudah dipakai situs untuk proyek EBT | public/data/gas.json pembangkit.angka[0] = 10.3 GW (ieefa, via-pihak-ketiga), tanahair 10.5 GW, pltg_pltmg 6529 MW; celah[1]: belum dicocokkan dengan RUPTL asli. public/data/ruptl.json sumber ruptl-2025 sudah diurai untuk EBT | Ambil angka dan daftar PLTG/PLTGU/PLTMG dari lampiran RUPTL, jadikan angka utama; versi lain jadi catatan | P6 |
| perbaiki 2/2 | Status dan neraca berhenti di 2025, padahal 2026 hampir habis | gas.json neraca.pemanfaatan.periode = 'Januari-September 2025'; pipa.ruas pp_dusem status tender, ket 'per Oktober 2025'; lng.mini_ket 'target kesiapan 2026'; enam lng.mini status rencana | Perbarui neraca setahun penuh, status Dumai-Sei Mangkei, dan enam mini-LNG; bila tidak ada kabar, tulis 'target 2026, belum ada kabar per tanggal X' | - |
| sempurnakan 2/2 | Lima dari tujuh terminal dan kilang LNG tidak punya kapasitas atau status terkini **Belum dicek ulang.** | gas.json lng.terminal: Nusantara Regas Satu, Arun, Bontang status tidak-diketahui; Jawa Satu regas_mmscfd null; celah[3] | Verifikasi dari situs operator, lalu tampilkan satu tabel kapasitas dengan satuan seragam | - |
| tambah 2/3 | Kontrak pasok gas pembangkit (volume, take-or-pay) tidak ada, padahal tab transisi membahas keterkungkungan **Belum dicek ulang.** | gas.json celah[2]; harga.kontrak hanya 3 butir (PPA Jawa-1, kargo PLN EPI, gasifikasi) | Tulis celah di bagian risiko dan cari laporan tahunan PLN atau BPK | - |
| kurangi 1/1 | Bagian co-firing hidrogen mengulang isi /hidrogen | gsj_transisi.js exhibit gsj-t-h2 menampilkan gas.json transisi.hidrogen dan energi_baru_ids lalu menautkan /hidrogen | Cukup tiga baris dan tautan | - |

### /nuklir

| Jenis | Temuan | Bukti | Usul | Rencana |
| --- | --- | --- | --- | --- |
| perbaiki 3/1 | Kapasitas nuklir RUPTL 500 MW di /nuklir, tetapi basis proyek dan peta hanya memuat 250 MW | public/data/nuklir.json rencana.angka ruptl = 500 MW (250 Sumatera + 250 Kalimantan); public/data/ruptl.json ringkasan.mw_per_teknologi.nuklir = 250, satu baris rp_73c857e9 (Babel 2032); proyek.json pj_0220 = 250 MW; nuklir.json rujukan.proyek_ids = [pj_0220] | Tambahkan baris PLTN Kalimantan 250 MW (2034) dari RUPTL ke ruptl.json dan proyek | - |
| perbaiki 3/1 | Kesepakatan Rosatom 200 MW di Halmahera (19 Okt 2026) tidak masuk ringkasan, pembanding ASEAN, maupun basis proyek | nuklir.json teknologi.vendor rosatom status 'kontrak'; asean negara Indonesia = 500 MW 'rencana' tanpa menyebutnya; rujukan.proyek_ids hanya pj_0220 | Sebut di ringkasan sebagai di luar RUPTL, tambahkan sebagai proyek, dan tulis status hukumnya (belum ada peraturan PLTN terapung, kerja_sama bapeten_rosatom) | - |
| sempurnakan 2/1 | Syarat PLTN pertama tersebar di beberapa tab tanpa status terpenuhi atau belum **Belum dicek ulang.** | nuklir.json lembaga.nepio (belum), tahap_izin (baru evaluasi tapak), rencana.butir offtaker | Satu daftar centang: NEPIO, tapak, izin, pembeli, pendanaan, limbah; tiap butir berstatus dan bertanggal | P20 |
| tambah 2/2 | Harga listrik per kWh PLTN dibanding BPP setempat belum ada **Belum dicek ulang.** | nuklir.json biaya hanya barakah dan smr_foak_usd_per_kw; celah[2]: harga jual listrik tidak ditemukan; teknologi.pelajaran memuat UAMPS USD 58 ke 89 per MWh | Hitungan EST biaya per kWh dari USD per kW berasumsi terbuka, dibandingkan BPP Kalbar dan Babel | P7 |
| sempurnakan 1/1 | Ringkasan menyebut 44 GW (DEN) sementara grafik rencana memakai 42 GW (ESDM) **Belum dicek ulang.** | i18n/id.json nkl.lead memakai {gw} dari DEN = 44; nkl.r.j.g '0,25 GW pada 2032 menjadi 42 GW pada 2060'; nuklir.json rencana.angka den44.ket menyebut ESDM 42 | Ringkasan tulis '42 sampai 44 GW menurut ESDM dan DEN' | - |

### /hidrogen

| Jenis | Temuan | Bukti | Usul | Rencana |
| --- | --- | --- | --- | --- |
| tambah 3/1 | Tidak ada harga hidrogen abu-abu atau amonia konvensional sebagai pembanding biaya | hidrogen.json biaya.lcoh hanya tiga: dpr 4,3-8,3, krakatau 5-7, baja di bawah 1 USD/kg | Tambah batang hidrogen dari gas pada HGBT US$6,5 (data /gas) berlabel EST | P7 |
| perbaiki 2/1 | Target jatuh tempo akhir 2026 masih tertulis sebagai rencana | public/data/hidrogen.json produksi ulubelu-pge status konstruksi 'target produksi akhir 2026'; kunci.kpi_2026_ton = 200; lokasi kamojang pilot 'sampai akhir 2026'; energi_baru.json h2-ulubelu tanggal_periksa 2026-11-08 | Cek status Ulubelu dan capaian KPI awal Januari 2027, ubah teks menurut hasilnya | - |
| tambah 2/1 | Kontrak pembeli ekspor dan pelabuhan tidak ada; belum dinyatakan di ringkasan atas **Belum dicek ulang.** | hidrogen.json celah: tidak ditemukan kontrak pembelian ekspor; ekspor.koridor hanya Selat Malaka dan Patimban tanpa kontrak; i18n h2.lead tidak menyebut pembeli | Tambah satu kalimat di ringkasan: belum ada kontrak ekspor per November 2026 | - |
| sempurnakan 2/2 | Dua angka kebutuhan 2060 belum dipastikan yang resmi **Belum dicek ulang.** | hidrogen.json kebijakan.target_2060 mt 9.9 dan alternatif_mt 11.7; isu i9 | Baca dokumen RHAN (celah k.n.f: belum dibaca langsung) dan tetapkan satu angka utama | - |
| sempurnakan 1/1 | Jumlah pabrik hidrogen PLN tidak seragam 21 atau 22 **Belum dicek ulang.** | hidrogen.json produksi pln-ghp22 nama '22 pabrik', ket '21 unit; 22 unit menurut pemberitaan lanjutan'; energi_baru.json h2-pln21: 12 + 8 + 1 = 21 unit, 199 ton, lawan 203 ton | Tulis '21 unit (199 ton) saat diresmikan, kemudian dilaporkan 22 unit (203 ton)' | - |

### /baterai-ev

| Jenis | Temuan | Bukti | Usul | Rencana |
| --- | --- | --- | --- | --- |
| perbaiki 3/1 | Status insentif 2026 ditulis 'belum final per November 2026', tahunnya hampir habis | public/data/baterai_ev.json kebijakan ppn-dtp status berakhir-2025, ringkas 'Rencana 2026 ... belum final per Nov 2026'; bea-masuk-cbu berakhir-2025 | Tulis keadaan akhir 2026: terbit atau tidak terbit PPN DTP 2026, berikut nomor PMK bila ada | - |
| tambah 3/2 | TKDN naik menjadi 60 persen mulai 2027, seminggu lagi, tetapi dasar hukumnya belum dicek dan siapa yang sudah memenuhi tidak terlihat | baterai_ev.json kebijakan tkdn-ev: '40 persen sampai 2026, 60 persen pada 2027-2029' dan 'dasar hukum rinci perlu dicek di JDIH'; celah: TKDN per model belum dipanen | Cek Perpres 79/2023, lalu tabel model mobil dengan TKDN dari tkdn_produk.json dan tanda memenuhi 60 persen | P8 |
| sempurnakan 2/1 | Status pabrik sel CATL-IBC Karawang belum terkonfirmasi **Belum dicek ulang.** | public/data/hilirisasi.json 'CATL, Antam, IBC: sel baterai Karawang' status konstruksi, rentang 6,9-15 GWh, ket 'belum terkonfirmasi' | Cek pengumuman resmi peresmian dan perbarui ubin GWh | - |
| sempurnakan 2/2 | Data dagang berhenti di 2024 **Belum dicek ulang.** | baterai_ev.json dagang.baris: tahun terbesar 2024 untuk enam kode HS; meta.celah: HS 8711.60 gagal diambil | Ambil 2025 dari UN Comtrade dan motor listrik | P22 |
| tambah 2/2 | Kapasitas BESS terpasang nasional dan kapasitas daur ulang tidak ada **Belum dicek ulang.** | baterai_ev.json meta.celah butir BESS dan daur ulang; tahap bess hanya rencana 82500 MWh, 3300 MWh, dan 5 MW operasi | Jumlahkan BESS beroperasi dari basis proyek berlabel EST | - |
| perbaiki 1/1 | Berat impor bijih mangan 2021 bernilai 0 kg padahal nilainya US$67 juta | baterai_ev.json dagang.baris hs 260200 impor 2021: usd 66995404, kg 0 | Ganti null dan tampilkan 'belum ada data' | - |

### /jaringan

| Jenis | Temuan | Bukti | Usul | Rencana |
| --- | --- | --- | --- | --- |
| perbaiki 3/2 | Ekspor listrik ke Singapura tidak diperbarui sejak Mei 2025 | jaringan_modul.json lintas_negara.ekspor_singapura.tonggak terakhir 2025-05-30; catatan: 'Keadaan setelah Mei 2025 tidak terverifikasi' | Cek siaran EMA untuk lisensi, kabel, dan konstruksi selama 2025-2026 | P4 |
| perbaiki 2/1 | Interkoneksi bertarget 2026 masih pra-konstruksi atau konstruksi | public/data/jaringan_modul.json antar_pulau: sumatera-bengkalis pra-konstruksi cod 2026, sumatera-karimun pra-konstruksi cod 2026, kalimantan-tarakan konstruksi cod 2026 | Cek status akhir 2026; tandai 'lewat target' bila belum tersambung | - |
| tambah 2/3 | Belum ada angka curtailment terukur dan daya tampung per gardu, yang dibutuhkan pengembang **Belum dicek ulang.** | jaringan_modul.json meta.celah; sistem_pln.json meta.celah: curtailment satu-satunya model IEA | Tulis di ringkasan bahwa daya tampung per gardu belum terbit dan cara memintanya ke PLN | - |
| perbaiki 1/1 | Cakupan peta OSM disebut enam ubin, berkasnya memuat sembilan kotak **Juga di /cek-lokasi.** | i18n/id.json jr.peta.n 'enam ubin bbox'; public/geo/gardu.json meta.cakupan_bbox berisi 9 kotak; cl.celah.2 menyebut empat | Hitung dari meta.cakupan_bbox, jangan ditulis di kamus | - |
| perbaiki 1/1 | Nilai JETP berbeda dengan /transisi-pltu **Juga di /insight.** | jaringan_modul.json pendanaan.pernyataan_pln jetp-mobilisasi = 20 miliar USD; transisi_pltu.json pendanaan.angka jetp-total = 21,6 (catatan 21,4) | Tulis '20 miliar menurut pernyataan PLN Juni 2024; komitmen CIPP 21,6 miliar' | - |

### /sistem

| Jenis | Temuan | Bukti | Usul | Rencana |
| --- | --- | --- | --- | --- |
| perbaiki 3/1 | Deret daya EBT 2034 turun mendadak di Nusa Tenggara dan Papua, kemungkinan salah urai tabel **Penurunan angka terbukti. Sebabnya (salah urai tabel) tidak bisa dicek tanpa PDF RUPTL. Juga di /keandalan.** | public/data/sistem_pln.json nusa-tenggara ebt_dmn_mw ...212,254,364,182; papua ...265,266,276,150. Asalnya public/data/keandalan.json lombok ...157,157,217,35; jayapura ...118,119,119,19; manokwari ...33,33,33,7 | Cocokkan dengan RUPTL Tabel 5.108, 5.116, 5.120 lalu perbaiki parser scripts/panen/keandalan_ruptl.mjs | - |
| perbaiki 3/1 | COD interkoneksi Sumatera-Jawa ditulis belum terbit, padahal /jaringan menulis 2031 bersumber RUPTL | sistem_pln.json interkoneksi sumatera-jawa cod null (pil sp2.cod_null 'COD belum terbit'); jaringan_modul.json antar_pulau sumatera-jawa cod 2031, 2600 MW, bukti resmi | Ambil interkoneksi dari jaringan_modul.json, satu sumber data | - |
| perbaiki 2/1 | Total rencana jaringan memakai 47.758 kms (ARED), /jaringan memakai 47.800 kms (RE Base) | i18n/id.json sp2.inter.narasi '47.758 kms'; jr.r.n.tahun 'Total nasional 47.800 kms (RE Base); skenario ARED 47.758'; seluruh angka lain di /sistem memakai RE Base | Sebut 47.800 kms (RE Base) | - |
| kurangi 2/1 | Daftar interkoneksi di /sistem mengulang tab antar-pulau /jaringan | sistem.js exhibit 'inter' merender d.interkoneksi (5 kartu) lalu menautkan /jaringan?tab=antar-pulau yang memuat 14 | Di indeks /sistem ganti dengan satu baris dan tautan; di profil sistem tetap, datanya dari satu sumber | - |
| perbaiki 2/2 | BPP per sistem masih 2020 | sistem_pln.json meta.celah: nilai terakhir 2020; i18n sp2.bpp.judul '(2020)' | Cari Kepmen BPP terbaru lewat JDIH ESDM; bila tetap tidak ada, tulis umur datanya di kolom tabel indeks | - |
| sempurnakan 1/1 | Dua angka kapasitas EBT di satu halaman tanpa jembatan **Belum dicek ulang.** | sistem_pln.json jumlah kapasitas_mw.ebt = 14.307 MW (2024); treemap dari wilayah.json terpasang_mw = 15.652 MW (2025) | Di keterangan treemap tulis bahwa tahun dan sumbernya berbeda | - |

### /keandalan

| Jenis | Temuan | Bukti | Usul | Rencana |
| --- | --- | --- | --- | --- |
| sempurnakan 2/1 | Grafik SAIDI melompat 5,3 (2015) ke 25,5 jam (2016) tanpa penjelasan **Belum dicek ulang.** | keandalan.json tren_nasional 2015 saidi 5.3, 2016 25.5; kd2.tren.cat hanya menyebut sumber | Jelaskan perubahan definisi bila ada sumbernya, atau mulai deret dari 2016 dengan catatan | - |
| tambah 2/3 | Tidak ada angka per wilayah dan sistem Batam, padahal itu yang dicari industri **Belum dicek ulang.** | keandalan.json celah: SAIDI/SAIFI per UID tidak terbit; kd2.celah.3 Batam tanpa neraca | Cari Statistik PLN atau laporan PLN Batam; bila ada, tabel per wilayah | - |
| kurangi 1/1 | Isi yang sama tampil lagi di /jaringan sub-tab Keandalan | public/jr_keandalan.js baris 1-3: SAIDI, SAIFI, susut, margin cadangan dari keandalan.json, 'Halaman rinci tetap /keandalan' | Di /jaringan sisakan tiga angka dan tautan | - |

### /transisi-pltu

| Jenis | Temuan | Bukti | Usul | Rencana |
| --- | --- | --- | --- | --- |
| tambah 3/2 | Target berhenti PLTU 2040, 2050, dan 2060 tidak disandingkan beserta kekuatan hukumnya | public/data/transisi_pltu.json kebijakan.pasal3 hanya menyebut captive berhenti 2050; pltu.json dampak n6 menyebut 'target 2040'; i18n tpl.pn.n.jad: tahun GEM tanpa kekuatan hukum | Satu garis waktu: pernyataan, aturan, dan jadwal GEM dengan label mengikat atau tidak | P20 |
| sempurnakan 2/1 | Realisasi co-firing biomassa belum jadi grafik target lawan capaian **Belum dicek ulang.** | energi_baru.json cf-nasional: target 52 PLTU dan 10,2 juta ton, realisasi 47-48 lokasi, sekitar 2,35 juta ton | Grafik batang target dan realisasi per tahun | T1 |
| perbaiki 2/2 | Produksi batubara dan HBA tahunan berhenti di 2024 pada akhir 2026 | transisi_pltu.json tambang.produksi terakhir 2024 (815,05); pasar_listrik.json hba.tahunan terakhir 2024 (121,48); meta.celah: produksi 2025 penuh belum dirujuk | Tambah 2025 dari ESDM/MODI dan rata-rata HBA 2025 | - |
| kurangi 2/2 | Tab 'Energi baru lain' (nuklir, hidrogen, CBM, DME) tidak menjawab pertanyaan PLTU dan mengulang /nuklir dan /hidrogen | public/tpl_enb.js baris 1: menggantikan /energi-baru, 18 butir energi_baru.json; transisi-pltu.js TAB k 'enb' | Sisakan butir co-firing; selebihnya pindah ke halamannya, CBM dan DME ke /teknologi | - |
| sempurnakan 1/1 | Biaya pensiun dini per MW memakai tiga taksiran beda cakupan dan dua mata uang **Belum dicek ulang.** | transisi_pltu.json pensiun.biaya: 0,45; 0,83; 0,50 juta USD per MW dan 7,05 miliar Rp per MW | Tabel dengan kolom cakupan biaya, dan rupiah diberi konversi kurs bertanggal | - |

### /cek-lokasi

| Jenis | Temuan | Bukti | Usul | Rencana |
| --- | --- | --- | --- | --- |
| sempurnakan 3/1 | Skor titik berjudul 'proyek EBT' tetapi sumber daya yang dinilai hanya surya | cek_lokasi_hitung.js skorSumber hanya PVOUT; cl.judul 'untuk proyek EBT'; cl.celah.1 angin belum tersedia | Ubah judul menjadi 'proyek surya', atau tambah pilihan teknologi dari data potensi dan WKP | - |
| sempurnakan 3/3 | Potensi surya satu titik per provinsi, sehingga semua titik dalam provinsi mendapat skor sumber sama | cl.celah.1 'satu titik per provinsi (ibu kota)'; cek-lokasi.js memakai ATLAS_PROV.get(kode) | Sediakan PVOUT per kabupaten dari Global Solar Atlas | - |
| perbaiki 2/2 | BPP yang dipakai skor berasal dari 2020 | cl.catatan.bpp 'Kepmen ESDM 2020'; lokasi_hijau.json meta.celah | Perbarui bersama /sistem | - |
| sempurnakan 2/2 | Daftar kawasan hanya anggota HKI dan KEK, sebagian besar tanpa titik tepat **Belum dicek ulang.** | lokasi_hijau.json meta: jumlah 141, jumlah_titik_tepat 25, jumlah_jaringan 14; celah: SIINas 502 | Tandai jumlah ini di ringkasan dan panen ulang SIINas | P19 |

### /peta

| Jenis | Temuan | Bukti | Usul | Rencana |
| --- | --- | --- | --- | --- |
| perbaiki 3/1 | Lapisan risiko proyek tampil 'segera' padahal berkasnya sudah ada berisi 343 titik | public/data/peta_lapisan.json id risiko_proyek menanti:true; peta.js baris 40 menyetel status segera untuk menanti; public/data/risiko_proyek.json 343 baris bertitik | Hapus menanti pada risiko_proyek | - |
| perbaiki 3/1 | 'PLTS Terapung Cirata' 1.250 MW berstatus tidak diketahui, di samping Cirata 192 MW beroperasi | proyek_terpadu.json: 'PLTS Terapung Cirata' 1250 MW, sumber berita kontan program PLTS 100 GWp; 'Cirata floating solar' 192 MW beroperasi (GEM) | Cek artikel sumber; bila itu rencana tambahan, ganti nama dan status rencana | - |
| perbaiki 3/2 | Panas bumi yang beroperasi tampil 'tidak diketahui' dan terhitung ganda **Angka sekarang: tidak diketahui 9.577 MW, beroperasi 8.935 MW.** | public/data/proyek_terpadu.json: Wayang Windu 227, Darajat 200, Gunung Salak 180 dan 165 MW status tidak-diketahui (Wikipedia), berdampingan dengan entri GEM beroperasi; gem_pembangkit.json Darajat 274 dan Wayang Windu 308,9 MW operating | Gabungkan duplikat dan pakai status GEM; total MW tidak diketahui (9.577) kini melebihi beroperasi (8.781) | - |
| sempurnakan 2/1 | Ringkasan halaman hanya petunjuk pakai, tidak ada tanggal data atau berapa proyek tanpa titik **Belum dicek ulang.** | i18n pn2.lead; proyek_terpadu.json 623 baris: 16 ragu, 31 tanpa koordinat, 265 presisi provinsi | Tambah satu baris cakupan dan tanggal | T7 |
| sempurnakan 2/2 | Lapisan PLTS terapung hanya menampilkan 6 dari 114 waduk dan danau **Belum dicek ulang.** | public/data/riset/plts_terapung.json 114 baris, 6 berkoordinat; peta_lapis.js generik_titik membuang baris tanpa lat/lng | Isi koordinat bendungan, atau tulis '6 dari 114' di legenda | - |

### /investasi

| Jenis | Temuan | Bukti | Usul | Rencana |
| --- | --- | --- | --- | --- |
| perbaiki 3/2 | Model keuangan proyek memakai kurs berbeda dari halaman uang lainnya | public/data/investasi.json kurs=16000 (juga baris[].model.kurs) dan biaya_bangun.json kurs_rp_usd.nilai=16000 (tingkat_bukti hipotesis); transaksi.json, pendanaan.json, kuadran.json kurs.usd_idr=18150 (2026-10-30) | Pakai satu kurs bertanggal untuk semua halaman, lalu hitung ulang IRR, NPV, dan dana_usd_miliar. Kalau 16000 sengaja, tulis alasannya di layar. | - |
| tambah 3/2 | Batas kepemilikan asing belum terjawab, padahal ini pertanyaan pertama investor luar | public/data/jalur_masuk.json kepemilikan_asing.terverifikasi=false, peraturan: Perpres 10/2021 dan 49/2021 | Baca lampiran kedua perpres, tulis batas saham per jenis pembangkit dan kelas MW dengan pasalnya, atau tulis jelas bahwa belum diperiksa beserta tautan naskah. | 100 poin #10 |
| sempurnakan 2/2 | Daftar pendana yang cocok memuat skema tanpa besaran tiket **Belum dicek ulang.** | public/data/investasi.json pendana: 13 entri tiket=null (AIIB, JICA, KfW, ETM, GCF skema, dan lain-lain) | Pisahkan "skema tersedia" dari "pendana dengan tiket tipikal", atau isi kisaran tiket bersumber. | 100 poin #11 |

### /transaksi

| Jenis | Temuan | Bukti | Usul | Rencana |
| --- | --- | --- | --- | --- |
| sempurnakan 2/1 | Status MoU Masdar di transaksi dan di lelang dibaca berbeda **Belum dicek ulang.** | public/data/transaksi.json masdar-pln-jatigede-2025: jv, status diumumkan (MoU); lelang.json lel_jatigede_2025: tahap "pemenang" | Samakan istilah: MoU bukan pemenang lelang. Tautkan kedua baris. | - |
| sempurnakan 2/2 | Seluruh 27 transaksi berbukti "media", termasuk IPO dan obligasi yang punya dokumen resmi **Belum dicek ulang.** | public/data/transaksi.json: tingkat_bukti media=27 dari 27; contoh pgeo-ipo-2023, bren-ipo-2023, pge-obligasi-hijau-2023 | Ganti atau tambah sumber dokumen bursa dan prospektus untuk IPO dan obligasi, naikkan tingkat buktinya. | - |
| tambah 2/2 | Daftar tipis dan bolong per tahun sehingga grafik nilai per tahun mudah disalahbaca **Belum dicek ulang.** | public/data/transaksi.json jumlah=27: 2016=1, 2017=4, 2018=1, 2020=2, 2021=1, 2022=2, 2023=6, 2025=7, 2026=3, tidak ada 2019 dan 2024; terakhir 2026-10-17 | Lengkapi 2019, 2024, dan akhir 2026 dari pengumuman resmi; di judul grafik sebut bahwa ini hanya transaksi yang tercatat. | - |
| sempurnakan 1/2 | Transaksi jarang tertaut ke proyek dan jarang punya MW **Belum dicek ulang.** | public/data/transaksi.json: 7 dari 27 punya proyek_id, 7 dari 27 punya mw | Isi proyek_id dan mw bila sumber menyebut, agar pembaca bisa pindah ke /proyek. | P16 |

### /lelang

| Jenis | Temuan | Bukti | Usul | Rencana |
| --- | --- | --- | --- | --- |
| perbaiki 3/1 | Waduk yang sama tercatat sudah dimenangkan Masdar dan juga ditawarkan lagi ke IPP tanpa penjelasan | public/data/lelang.json lel_jatigede_2025 pemenang Masdar dan lel_cirata_ii pemenang Masdar; lel_plts7_pemerintah_2026 (2026-08-26) menawarkan Cirata 1.250 MWp dan Jatigede 636 MWp ke IPP | Beri catatan hubungan antar putaran di kedua baris. Ubah tahap MoU menjadi "MoU", bukan "pemenang". | - |
| perbaiki 3/2 | Status putaran basi per 25 Des 2026 | public/data/lelang.json dibangun_pada 2026-11-08; lel_hijaunesia_500 tahap penawaran dengan riwayat terakhir 2024-04-06; lel_giga_mentari1 tahap penawaran, target pemenang 2026-12 (tentatif) | Periksa ulang tiap putaran berjalan; bila tak ada kabar, tampilkan "tidak ada kabar sejak <tanggal>" di baris dan ubin "sedang berjalan". | - |
| sempurnakan 2/2 | Tab harga hampir kosong: 1 dari 30 putaran punya harga **Belum dicek ulang.** | public/data/lelang.json: hanya lel_cirata_2019 punya harga (5,8179 sen US$/kWh); meta.celah menyatakan hal yang sama | Gabungkan tab harga dengan pembanding lelang dunia dan harga patokan Perpres 112, sehingga tetap ada isinya. | - |
| perbaiki 2/2 | Lelang panas bumi 2025 masih tanpa hasil setelah lebih dari setahun | public/data/lelang.json 10 putaran lel_tdw_* tahap pengumuman; tender.json tanggal 2025-09-17 pemenang null; wkp.json 10 baris status "lelang" | Cari penetapan pemenang di siaran ESDM; kalau tidak ada, tulis "hasil belum diumumkan, diperiksa <tanggal>". | - |

### /pasar-listrik-hijau

| Jenis | Temuan | Bukti | Usul | Rencana |
| --- | --- | --- | --- | --- |
| perbaiki 3/1 | Halaman menyatakan data REC, RE100, dan komitmen belum ada, padahal sudah ada di /korporat **Masih berlaku dan lebih jelas: halaman yang sama kini menampilkan tabel komitmen RE100 dan SBTi di atas kartu yang berkata data itu belum ada.** | public/i18n/id.json pm.celah.rec.i (volume REC tidak muncul) vs public/data/korporat.json agregat rec-pln-2025 = 6,43 TWh; pm.celah.re100.i (daftar belum dibaca) vs korporat.json sumber s-re100, re100_total_dunia 444; pm.celah.komitmen vs 54 perusahaan SBTi/RE100 | Hapus atau perbarui empat kartu celah, tautkan ke /korporat. | - |
| perbaiki 3/2 | Pemilik teratas di grafik salah: baris GPPD 5.355 MW untuk satu unit Paiton | public/data/pasar_hijau.json pemilik_pembangkit[0] PT. Paiton Energy Corp 5355 MW (gppd.json "PLTU Paiton I Unit 7 & 8"); gem_pembangkit.json: Paiton-1 1.230 MW, Paiton-3 815 MW milik PT Paiton Energy | Ganti sumber grafik ke GEM (rilis 2026) atau buang baris GPPD yang bertentangan. | - |
| kurangi 2/1 | Grafik proyek per provinsi mengulang /proyek dan memakai basis 548 sementara angka resmi 607 | public/data/pasar_hijau.json proyek_wilayah berjumlah 548 proyek; ringkasan_eksekutif.json proyek total 607 | Buang seksi wilayah atau ganti tautan ke /proyek. | 100 poin #33 |
| perbaiki 2/2 | PLN terpecah menjadi banyak nama pemilik, sehingga peringkat dan jumlah pemilik menyesatkan | public/data/pasar_hijau.json pemilik_pembangkit: "PLN", "PT PLN Persero", "PLN -.PT Indonesia Power", "PT. Indonesia Power", "PT. PJB", "PLN - Java Bali Generation Unit / PT. PJB" sebagai baris terpisah; GPPD berhenti 2021 | Satukan nama grup PLN atau ganti ke GEM. | - |
| kurangi 2/2 | Halaman tumpang tindih dengan /korporat | Keduanya menjawab pembeli listrik hijau; isi /pasar-listrik-hijau tinggal grafik pemilik GPPD 2021 dan daftar celah | Gabungkan menjadi satu halaman "beli listrik hijau" berisi skema, kontrak korporat, dan pemasok. | - |

### /karbon

| Jenis | Temuan | Bukti | Usul | Rencana |
| --- | --- | --- | --- | --- |
| perbaiki 2/1 | Lead menyebut registri SRN PPI sebagai sumber, padahal tidak dipanen | public/i18n/id.json kb2.lead 'dari Verra, Gold Standard, IDXCarbon dan SRN PPI' vs public/data/karbon_registri.json meta.celah 'SRN PPI KLHK tidak terjangkau ... hanya 10 seri SPE-GRK yang tercatat di IDXCarbon'; per_registri tanpa SRN | Hapus SRN PPI dari lead atau tulis "hanya seri yang tercatat di IDXCarbon". | - |
| sempurnakan 2/1 | Harga rata-rata bursa ditampilkan tanpa penekanan bahwa volumenya sangat kecil **Belum dicek ulang.** | public/data/karbon_pasar.json idxcarbon.bulanan: 2026-08 volume 227 tCO2e (7 transaksi), unit tersedia 3.141.509 | Judul grafik menyebut volume terhadap unit tersedia; tampilkan frekuensi transaksi di tooltip. | 100 poin #50 |
| tambah 2/2 | Tidak ada pembanding harga karbon internasional **Belum dicek ulang.** | public/data/karbon_pasar.json harga_internasional.tersedia=false (World Bank membalas 403) | Minta pemilik mengunduh berkas World Bank Carbon Pricing Dashboard atau pakai laporan State and Trends of Carbon Pricing, dengan tanggal. | - |

### /korporat

| Jenis | Temuan | Bukti | Usul | Rencana |
| --- | --- | --- | --- | --- |
| tambah 3/2 | Tidak ada penjelasan skema beli listrik hijau dan syaratnya | public/korporat.js memuat sektor, tahun sasaran, tabel, ppa, celah; agregat hanya angka REC 6,43 TWh dan Xurya 200 MW | Satu tabel skema (REC, tarif hijau, PLTS atap, captive, PPA lewat PLN) dengan dasar aturan. | - |
| perbaiki 2/1 | Sumber kontrak Amazon 210 MW bukan sumber primer | public/data/korporat.json ppa amazon-pln sumber energycentral.com, tingkat_bukti media | Cari siaran pers Amazon atau PLN dan ganti. | - |
| sempurnakan 2/2 | Daftar kontrak pendek dan banyak kolom kosong **Belum dicek ulang.** | public/data/korporat.json ppa 8 baris; Amazon 210 MW tahun null; Gajah Tunggal dan Uni-Charm tahun dan skema null | Isi tahun dari pengumuman asli; tambah kontrak lain yang bersumber. Amazon-PLN didahulukan karena terbesar. | - |
| sempurnakan 1/2 | Cakupan SBTi/RE100 kecil terhadap total dunia tanpa pembanding negara lain **Belum dicek ulang.** | public/data/korporat.json meta sbti_total_dunia 15961, re100_total_dunia 444, kantor_pusat 51 | Tampilkan pembanding ASEAN dari registri yang sama. | P5 |

### /kuadran

| Jenis | Temuan | Bukti | Usul | Rencana |
| --- | --- | --- | --- | --- |
| perbaiki 3/1 | Grup PLN dan Indonesia Power tercatat ganda, satu di antaranya berkategori swasta | public/data/kuadran.json: p_5a2e7d0c63 "PT PLN Indonesia Power" bumn 905,5 MW dan en_f5c43fed6f "PT Indonesia Power" swasta 471 MW | Satukan entitas dan hitung ulang skor serta peringkat. | P16 |
| perbaiki 2/1 | PLN diberi peran "manufaktur" | public/data/kuadran.json entitas su_ed074ff5 peran ["manufaktur"] | Ganti peran menjadi operator, pembeli, pengembang. | P16 |
| sempurnakan 2/1 | Sumbu keuangan hampir kosong **Belum dicek ulang.** | public/data/kuadran.json: hanya 6 dari 195 entitas punya keuangan; kapasitas hanya 39 pemain | Jangan jadikan pasangan keuangan x prioritas sebagai pilihan sampai laporan keuangan emiten terisi, atau tulis jumlah pemain di label pilihan. | - |
| sempurnakan 2/2 | Porsi EBT condong tinggi karena gas dan minyak belum dihitung **Belum dicek ulang.** | public/data/kuadran.json ukuran porsi: "Gas dan minyak belum tercatat, jadi porsi condong tinggi" | Tambah kapasitas gas dan diesel dari GEM sebelum porsi dipakai membandingkan. | - |

### /risiko

| Jenis | Temuan | Bukti | Usul | Rencana |
| --- | --- | --- | --- | --- |
| perbaiki 3/2 | Proyek besar diberi skor 0 "rendah" padahal datanya hampir kosong **Juga di /investasi.** | public/data/risiko_proyek.json: Kayan 5 (3.300 MW) skor 0, komponen bahaya.rinci hanya {gempa:0}, adat dikeluarkan; 18 baris bahaya hanya gempa 0; 19 baris skor 0 | Bila lapisan bahaya tidak terbaca, keluarkan komponen itu dan beri kelas "belum cukup data". Periksa panen InaRISK untuk titik-titik ini. | - |
| sempurnakan 2/1 | Lebih dari separuh titik hanya berpresisi kabupaten **Belum dicek ulang.** | public/data/risiko_proyek.json presisi: kabupaten 184, titik_persis 159 | Bedakan lambang di peta dan tabel, serta saringan "titik persis saja". | - |
| tambah 2/2 | Tidak ada petunjuk tindak lanjut per jenis risiko **Belum dicek ulang.** | public/data/risiko_proyek.json komponen hutan, gambut, adat, bahaya; meta.status_bobot Hipotesis | Satu tabel: kena kawasan hutan berarti izin apa, gambut aturan apa, dengan pasal, tautan ke /izin-kontrak dan /hukum. | - |
| kurangi 1/1 | Proyek dibatalkan ikut meramaikan peringkat risiko | public/data/risiko_proyek.json status dibatalkan 18, ditunda 38, tidak-diketahui 41; Riau Solar 3.500 MW ditunda berkelas sangat-tinggi | Bawaan saringan: rencana, izin, konstruksi, beroperasi. | - |

### /izin-kontrak

| Jenis | Temuan | Bukti | Usul | Rencana |
| --- | --- | --- | --- | --- |
| tambah 3/1 | Jawaban PLTS atap tidak menyebut sistem kuota | public/data/izin_kontrak.json tanya plts-atap dan plts-atap-tanpa-izin tanpa kata "kuota"; regulasi.json permen-esdm-2-2024 ringkasan "mengatur kuota" | Tambah pertanyaan kuota: periode pengajuan, dasar pasal, tautan ke modul surya. | - |
| perbaiki 3/2 | Halaman menyatakan naskah pedoman PJBL belum ditemukan, padahal sudah ada di basis regulasi situs | public/data/izin_kontrak.json butuh_unduhan.ppa: "naskahnya belum ditemukan sebagai berkas terbuka", url null; regulasi.json permen-esdm-5-2025 "Pedoman Perjanjian Jual Beli Tenaga Listrik dari Pembangkit ... Energi Terbarukan", berlaku, url_pdf peraturan.bpk.go.id | Baca Permen ESDM 5/2025, tambah klausul (deemed commissioning, deemed dispatch, dan lainnya) berpasal, hapus kartu "belum tersedia". | - |
| tambah 3/2 | Klausul kontrak yang paling menentukan pendanaan belum ada | public/data/izin_kontrak.json klausul: harga, eskalasi, busbar, baterai, mata uang, faktor kapasitas, feedstock, excess, waktu proses, pedoman, peralihan; tidak ada deemed dispatch padahal ringkasan permen-esdm-5-2025 menyebutnya | Tambah dari naskah Permen 5/2025. | - |
| sempurnakan 2/1 | Angka AMDAL ke COD dari 3 proyek dijadikan sorotan utama **Belum dicek ulang.** | public/data/izin_kontrak.json lead_time.ringkas n=3, median 32 bulan; COD target bukan realisasi | Pindahkan dari ubin kepala ke catatan bawah, atau sorot batas 90 dan 180 hari yang berdasar aturan. | - |
| sempurnakan 2/2 | PP 28/2025 disebut sebagai dasar izin tetapi isinya belum dibaca **Belum dicek ulang.** | public/data/izin_kontrak.json tanya oss: "isi pasalnya belum dibaca di sini"; butuh_unduhan.pp28 | Baca lampiran sektor ESDM, tulis jenis izin, tingkat risiko, dan lama layanan. | - |

### /perizinan

| Jenis | Temuan | Bukti | Usul | Rencana |
| --- | --- | --- | --- | --- |
| perbaiki 3/1 | Provinsi yang punya Perda RUED diberi skor RUED 0 "tidak tercatat" **Juga di /pemda, /investasi.** | public/data/perizinan_provinsi.json komponen.rued skor 0 untuk Aceh, Jawa Barat, Jawa Tengah; rued.json memuat Aceh 4/2019 (target 25,5%), Jawa Barat 2/2019 (17%), Jawa Tengah 12/2018 (21,32%) | Bangun ulang dengan scripts/pipa perizinan dari rued.json terkini dan tambah uji: tiap provinsi di rued.json harus berskor di atas 0. | - |
| sempurnakan 3/1 | Nama indeks "kemudahan perizinan" tidak cocok dengan isinya | public/data/perizinan_provinsi.json bobot rued 30, perda 25, wkp 20, berita 15, oss 10; oss null di semua baris; wkp hanya panas bumi | Ganti nama menjadi "kesiapan aturan daerah", keluarkan WKP atau jadikan khusus panas bumi. | - |
| tambah 2/1 | Status dan kapasitas WKP kosong padahal tersedia di data proyek **Belum dicek ulang.** | public/data/wkp.json Ulubelu dan Lahendong terpasang_mw null; proyek.json "Ulubelu Geothermal Power Station" 110 MW beroperasi, "Lahendong geothermal" 80 MW beroperasi | Isi dari sumber proyek dengan catatan sumbernya, atau tautkan baris WKP ke proyek. | - |
| tambah 2/3 | Tidak ada kontak dan tautan PTSP atau dinas ESDM per provinsi **Belum dicek ulang.** | public/data/perizinan_provinsi.json meta celah: "Layanan OSS dan PTSP daerah: belum dipanen" | Tambah tautan resmi DPMPTSP dan dinas ESDM per provinsi. | - |

### /proyek

| Jenis | Temuan | Bukti | Usul | Rencana |
| --- | --- | --- | --- | --- |
| perbaiki 3/2 | Jumlah proyek terlambat berbeda antara halaman proyek dan ringkasan **Ada angka ketiga: proyek_terpadu.json meta.terlambat = 46.** | public/data/ringkasan_eksekutif.json proyek.tambahan terlambat=45 (basis 607); dari proyek.json (rumus proyek.js baris 95: COD paling awal sebelum 2026, belum beroperasi) terhitung 41 | Ambil angka terlambat dari satu basis. | 100 poin #33 |
| perbaiki 3/3 | Satu kepala halaman mencampur dua basis | public/proyek.js gambarHero: terlacak dari REKON (607), konstruksi dan beroperasi dari ringkasan (66, 135), kapasitas dan terlambat dari proyek.json (548; konstruksi 63, beroperasi 169 termasuk pinjaman Bank Dunia) | Pindahkan daftar dan grafik ke proyek_terpadu, atau tampilkan hanya satu basis per blok. | 100 poin #33 |
| kurangi 2/1 | Pinjaman dan program Bank Dunia tampil sebagai proyek | public/data/proyek.json: 60 baris id wb_, 41 tanpa teknologi, mis. "Indonesia Energy Sector DPL" status beroperasi (asal "Closed"), tanpa kapasitas | Keluarkan 41 baris dari daftar dan peta proyek, pindahkan ke pembiayaan di /investasi. | 100 poin #32 |
| perbaiki 2/1 | Entri ganda atau bernama sama membingungkan | public/data/proyek.json pj_0081 "Jatiluhur Dam" 180 MW beroperasi dan pj_0082 "Jatiluhur hydro" 186 MW tanpa status; pj_0334 "Cirata floating solar" 192 MW beroperasi dan pj_0335 "PLTS Terapung Cirata" 1.250 MWp tanpa status | Gabungkan Jatiluhur; ganti nama pj_0335 menjadi perluasan atau penawaran 2026 dan beri status. | - |
| perbaiki 2/2 | 37 proyek dengan seluruh target COD sebelum 2026 masih berstatus belum beroperasi | public/data/proyek.json: mis. PLTBm Tanjung Semanto, PLTM Titab, PLTA Peusangan 1-2 target 2025, status konstruksi | Cek status terbaru untuk yang konstruksi; tulis tanggal status terakhir di baris. | - |
| tambah 2/3 | Banyak proyek tanpa status, kapasitas, atau jadwal **Belum dicek ulang.** | public/data/proyek.json 548 baris: 67 tanpa status, 87 tanpa kapasitas, 306 tanpa COD target, 98 tanpa koordinat | Isi dahulu status proyek besar (PLTS 2026 di lelang.json); tampilkan kelengkapan. | - |

### /pelacak

| Jenis | Temuan | Bukti | Usul | Rencana |
| --- | --- | --- | --- | --- |
| kurangi 2/2 | Cetakan 14 teknologi kini hanya melayani tiga yang datanya tipis | public/inti/rumah_tek.js MODUL_PELACAK mengalihkan 11 id; public/pelacak_cfg.js sisanya hibrida, efisiensi (p: () => false), daur-ulang | Pindahkan hibrida ke /surya atau /baterai-ev dan efisiensi serta daur ulang ke /topik, lalu pensiunkan halaman ini; atau tampilkan pemilih tiga itu saja. | - |
| tambah 2/2 | Pelacak hibrida hanya menemukan proyek dari nama, padahal dedieselisasi punya data sendiri **Belum dicek ulang.** | public/pelacak_cfg.js hibrida p: /hibrid/hybrid/i pada nama; proyek.json hanya 3 nama cocok; ada public/data/dedieselisasi.json | Sambungkan data dedieselisasi ke pelacak hibrida. | - |
| tambah 2/2 | Efisiensi energi tanpa angka apa pun tentang capaian **Belum dicek ulang.** | public/pelacak_cfg.js efisiensi: p () => false, ind null; isinya hanya berita, aturan, pakar | Tambah target dan capaian intensitas energi dari ESDM dengan tahun dan sumber. | - |

### /rantai-global

| Jenis | Temuan | Bukti | Usul | Rencana |
| --- | --- | --- | --- | --- |
| perbaiki 3/1 | Status pabrik yang sama berbeda antarberkas | public/data/rantai_plts.json fasilitas_lain: BCI (Yingfa) 'beroperasi' 7500 MWp, PT Trina Mas Agra (sel) 'beroperasi' 1000 MWp. public/data/global/pabrik_dunia.json: Yingfa Ruineng 7.5 GW dan PT Trina Mas Agra 1 GW sama-sama 'belum-dipastikan'. | Satukan status per pabrik di satu berkas. Bila sumber berbeda, tulis keduanya dengan tanggal. | - |
| perbaiki 3/1 | Data kebijakan dagang AS belum diperbarui sejak putusan ITC | public/data/global/kebijakan_dagang.json baris AD/CVD: status 'putusan akhir Commerce 2026-09-16; ITC afirmatif 2026-11-05; perintah (order) belum diperiksa', tanggal data 2026-11-08. Hari ini 25 Des 2026. radar_rantai.json berita terakhir 2026-11-03. | Cek perintah AD/CVD di Federal Register dan isi tanggal serta tarif setoran. Tampilkan 'data per 8 Nov 2026' di tab Kebijakan dan Risiko. | - |
| tambah 3/3 | Arus dagang Indonesia per negara, termasuk ekspor modul surya ke AS, sebagai gambar utama | public/data/dagang_komponen.json: ekspor surya 2023 US$228 juta, 2024 US$564 juta (US$554 juta ke AS, kode mitra 842). Ekspor baterai 2023 US$16 juta, 2024 US$597 juta (US$571 juta ke Korea). Kepala halaman hanya menampilkan pangsa impor modul dari Tiongkok (rg3.u.cn). | Peta aliran impor dan ekspor per barang dan tahun, beri catatan seri surya putus pada 2022. | P22 |
| perbaiki 2/1 | Total pemasok menghitung perusahaan yang sama dua kali | Kepala halaman menjumlah pemasok_surya (107) + pemasok_lain (74) + pemasok_wte (29) = 210 tanpa hapus ganda. Nama ganda: Andritz, Schneider Electric, TBEA, Valmet, Sumitomo SHI FW (public/rantai-global.js fungsi kepala, kunci rg3.lead). | Hitung perusahaan unik menurut id organisasi atau nama. | - |
| kurangi 2/2 | Tab WTE dan PSEL mengulang halaman /sampah-energi | public/rg3_wte.js dan public/sampah-energi.js (swe_*) sama-sama memuat public/data/psel.json. Halaman rantai-global punya 9 tab. | Sisakan pemasok teknologi WTE di tab Pemasok, lalu tautkan ke /sampah-energi. | - |
| sempurnakan 2/3 | Perusahaan Tiongkok dominan tetapi belum punya profil yang dalam **Belum dicek ulang.** | Dari 210 pemasok, 77 berkode negara CN (public/data/global/pemasok_*.json). Kunci data ada: pemilik dan nilai usaha tidak ada di kolom pemasok_surya.json (kolom: kapasitas, pangsa_pasar, pabrik_indonesia, mitra_indonesia). | Profil per perusahaan: pabrik, pemilik, pendapatan, kaitan dengan Indonesia. | P19 |

### /industri

| Jenis | Temuan | Bukti | Usul | Rencana |
| --- | --- | --- | --- | --- |
| perbaiki 3/1 | Judul peta hilirisasi menghitung semua fasilitas, bukan yang menghasilkan angka nikel | public/industri.js hilirKerangka: n = HI.meta.jumlah = 20 pada kunci in3.h.peta.j '{hl} nikel per tahun sudah beroperasi di {n} fasilitas'. public/data/hilirisasi.json: 586.966 ton berasal dari 5 smelter beroperasi berkapasitas (vale-sorowako, harita-rkef, nic-rkef, hnc-hpal, antam-pomalaa). 20 baris termasuk ... | Pakai n = jumlah fasilitas nikel beroperasi yang punya kapasitas, dan sebut berapa yang tanpa angka. | - |
| perbaiki 3/1 | Pabrik baterai CATL Karawang masih tertulis konstruksi | public/data/hilirisasi.json baris catl-ibc: status 'konstruksi'. public/data/global/pabrik_dunia.json CATL-IBC (CATIB): 'operasi', 'operasi bertahap sejak 21 Agu 2026'. public/data/rantai_plts.json CATIB: 'beroperasi' 6,9 GWh. | Ubah status dan isi kapasitas 6,9 GWh dengan sumbernya. | - |
| perbaiki 3/1 | MW captive nikel punya dua angka | public/data/captive_power.json meta.mw_operasi_nikel 15742 (80% dari 19644) dan meta.per_industri.nikel 14062 (72%). /industri memakai 14062 (industri.js pctNikel), /baterai-ev memakai 15742 (be_ekstra.js, kunci bev.j.captive). | Pilih satu definisi (dibagi rata atau seluruhnya untuk pembangkit multi-industri), pakai di dua halaman, tulis definisinya. | - |
| sempurnakan 2/1 | Angka nikel beroperasi tidak memberi tahu bahwa banyak smelter besar tanpa kapasitas **Belum dicek ulang.** | itss-imip, smi-imip, gni-morut, vdni-konawe, iwip-weda, harita-hpal berstatus operasi dengan ton_logam_tahun null; ubin in3.kh.nikel menulis 'Kapasitas nikel beroperasi' tanpa catatan. | Tambah 'batas bawah, 6 fasilitas belum ada datanya' di ubin dan judul. | - |

### /kawasan

| Jenis | Temuan | Bukti | Usul | Rencana |
| --- | --- | --- | --- | --- |
| tambah 3/1 | Klaster PLTU captive Morowali Utara (GNI, IHIP) tidak muncul | public/data/captive_power.json kawasan 'morut' 'Morowali Utara (GNI, IHIP)' mw_operasi 1490, mw_konstruksi 330, tanpa kawasan_id. | Tambahkan sebagai baris kawasan atau tautkan ke kawasan yang ada. | - |
| perbaiki 3/2 | PLTU di Bintan dimasukkan ke Kabil Industrial Park di Batam | public/data/captive_power.json kawasan 'bintan' kawasan_id ki_kabil_dir. public/data/kawasan_industri.json ki_kabil_dir (Kabil Industrial Park) memuat 'Nanshan Industrial Park power station' (Bintan, 0.91/104.65), juga PLTU Rempang dan Tanjung Sauh. KEK Galang Batang (tempat Bintan Alumina) berkolom captive null. | Petakan Nanshan ke kek_galang-batang, pecah PLTU Batam, Rempang, Tanjung Sauh ke kawasannya masing-masing. | - |
| sempurnakan 2/2 | Kebutuhan listrik KEK memakai proyeksi Februari 2020 **Belum dicek ulang.** | public/data/kawasan_industri.json meta.celah: 'tabel Sekretariat Dewan Nasional KEK Februari 2020 ... sudah 6 tahun'; kek_galang-batang kebutuhan_sampai 2020. | Cari data kebutuhan terbaru dari Dewan Nasional KEK. Sebelum ada, tulis tahun proyeksi di sebelah angka. | - |
| sempurnakan 2/3 | Sebagian besar kawasan belum berisi **Belum dicek ulang.** | public/data/kawasan_industri.json: meta.jumlah_diriset 42 dari 141; tenant terisi 12; luas_ha null 65; pengelola null 62. | Riset bertahap mulai dari KEK dan kawasan ber-PLTU. Tampilkan persen kelengkapan per kawasan. | - |

### /sektor

| Jenis | Temuan | Bukti | Usul | Rencana |
| --- | --- | --- | --- | --- |
| perbaiki 3/1 | Lead menyatakan semua organisasi masuk sektor, padahal 244 tidak **Angka dikoreksi: menurut aturan sektor.js, 305 dari 902 organisasi tidak masuk sektor mana pun (bukan 244).** | public/sektor.js halamanSemua: n = semua baris organisasi.json (902) pada kunci sk.lead '{n} organisasi EBT masuk ke {m} sektor'. Dihitung dari public/data/organisasi.json: 244 tanpa kepakaran teknologi dan tanpa peran; 485 tanpa teknologi; 414 tanpa peran. | Tulis jumlah yang benar-benar masuk sektor dan tampilkan jumlah 'belum dikelompokkan'. | - |
| tambah 2/2 | Tidak ada potensi, terpasang, atau target per teknologi di halaman sektor **Belum dicek ulang.** | public/sektor.js hanya memuat organisasi.json, proyek.json, anggota_asosiasi.json; kolom tabel: org, berproyek, proyek, MW, bagian. | Di /sektor?id=<teknologi> tambah satu baris ringkas potensi, terpasang, rencana 2034, dengan tautan ke halaman teknologi. | P6 |

### /asean

| Jenis | Temuan | Bukti | Usul | Rencana |
| --- | --- | --- | --- | --- |
| tambah 3/1 | Target ASEAN ada di data tetapi tidak ditampilkan | public/data/asean_energi.json sumber.regional (AEO9): APAEC 2030 pasokan energi primer 30%, kapasitas 45%; realisasi_2024 14,1% dan 33%. Tidak ada satu pun rujukan 'regional' atau 'APAEC' di public/asean*.js. | Tambah kartu 'Kawasan lawan target 2030' dengan dua batang dan sumber AEO9. | P5 |
| perbaiki 3/2 | Peringkat pangsa listrik terbarukan mencampur tahun | public/data/asean.json bauran_persen: Indonesia, Laos, Myanmar, Brunei tahun 2024; Vietnam, Filipina, Thailand, Malaysia, Singapura, Kamboja tahun 2025. Indonesia 18,09 (2024, OWID) padahal P20 mencatat 15,8 (2025, Ember). | Bandingkan pada tahun yang sama sebagai tampilan awal, atau tambahkan 2025 Indonesia dan jelaskan selisih sumbernya. | P20 |
| sempurnakan 2/3 | Kebijakan, tarif, dan target nasional per negara ASEAN kosong di data ASEAN **Belum dicek ulang.** | public/data/asean_energi.json baris: kebijakan_kunci, tarif_feed_in_atau_lelang, target_ebt_nasional = null (meta.celah). public/data/global/negara_pembanding.json hanya memuat ID, VN, PH, TH, MY dari ASEAN. | Isi 10 negara dari dokumen resmi; yang belum ada ditulis 'belum ada datanya'. | P5 |

### /banding

| Jenis | Temuan | Bukti | Usul | Rencana |
| --- | --- | --- | --- | --- |
| sempurnakan 1/1 | BPP di pembanding masih angka lama **Belum dicek ulang.** | public/banding_hitung.js METRIK_PROV bpp ditandai indikasi ('angka lama yang hanya memberi gambaran'); public/data/radar_kabupaten.json celah: 'BPP terbaru yang ada di berkas adalah BPP 2020'. | Tulis tahun BPP di label baris, ganti bila ada keputusan BPP baru. | - |

### /radar

| Jenis | Temuan | Bukti | Usul | Rencana |
| --- | --- | --- | --- | --- |
| sempurnakan 3/2 | Peringkat kabupaten sebenarnya hampir peringkat provinsi | public/data/radar_kabupaten.json dasar: 'provinsi' 398, 'provinsi+kabupaten' 116; hanya 96 skor unik; tiga teratas Sumba Barat, Sumba Timur, Kupang sama-sama 68,9. | Tampilkan peringkat provinsi dulu, lalu kabupaten yang punya bukti sendiri. Tandai skor warisan di tabel. | - |
| perbaiki 2/1 | Lead menjanjikan skor untuk 514 kabupaten, 23 tidak punya skor | public/data/radar_kabupaten.json: jumlah 514, baris dengan skor null = 23 (prov 93, 94, 95, 96, Papua pemekaran). Kunci rd2.lead 'Skor 0 sampai 100 untuk 514 kabupaten dan kota'. | Tulis '491 dari 514' dan sebut 23 yang belum ada datanya. | - |
| sempurnakan 2/2 | Potensi dan biaya yang mendasari skor sudah lama **Belum dicek ulang.** | public/data/radar_kabupaten.json celah: 'Potensi RUEN bertahun 2015; BPP terbaru ... BPP 2020'. | Tulis tahun data di dekat skor; pakai potensi kajian lebih baru bila sumbernya ada. | P6 |

### /jejaring

| Jenis | Temuan | Bukti | Usul | Rencana |
| --- | --- | --- | --- | --- |
| tambah 2/1 | Graf tidak menampilkan sumber dan tanggal data **Belum dicek ulang.** | public/jejaring.js hanya mengimpor cariHtml dan hitungHtml dari inti/komponen.js; tidak ada sumberHtml atau tanggal di modul. | Tambah ikon sumber dan tanggal di kepala graf serta di panel simpul. | T7 |
| sempurnakan 2/3 | Graf 140 simpul tidak menjawab siapa pemain terbesar **Belum dicek ulang.** | public/jejaring.js MAKS=140, dipilih menurut jumlah hubungan; keterangan jj.ket. Tidak ada MW atau peran pemodal/pengembang pada pilihan. | Sajikan tabel pemain terbesar (MW, proyek, peran) di atas graf. | P16 |

### /rekonsiliasi

| Jenis | Temuan | Bukti | Usul | Rencana |
| --- | --- | --- | --- | --- |
| tambah 3/1 | Beda bauran listrik terbarukan 2024 dan 2025 tidak ada di daftar | public/data/rekonsiliasi.json hanya 9 besaran (kapasitas dan pembangkitan per teknologi); tidak ada bauran persen. P20 mencatat 18,1% lawan 15,8%. | Tambah besaran bauran listrik terbarukan. | P20 |
| tambah 3/2 | Angka resmi ESDM belum ikut disandingkan | public/data/dokumen/heesi-2025.json kapasitas-on-grid 2024: hidro 4929,16 MW, panas bumi 2638,05, bayu 151,82. public/data/rekonsiliasi.json kapasitas-hidro-2024 'selaras' hanya IRENA 7052,47 dan Ember 7,05 GW. | Masukkan HEESI dan Statistik Ketenagalistrikan sebagai sumber dan jelaskan beda cakupan (on-grid lawan total). | - |
| sempurnakan 2/1 | Dua sumber ditulis dalam satuan berbeda **Belum dicek ulang.** | rekonsiliasi.json: IRENA '27290 GWh' dan Ember '33.351 TWh'; IRENA '940.97 MW' dan Ember '0.94 GW'. rekonsiliasi.js nilaiHtml menampilkan satuan asli. | Ubah ke satu satuan saat tampil, satuan asli di rincian. | - |

### /indeks-keyakinan

| Jenis | Temuan | Bukti | Usul | Rencana |
| --- | --- | --- | --- | --- |
| sempurnakan 2/1 | Pintu masuk ke survei sedikit, padahal hasil butuh minimal lima penjawab **Belum dicek ulang.** | Tautan /indeks-keyakinan hanya ada di public/bidang.js dan public/metode_halaman.js; ky.tutup 'Hasil tampil setelah minimal {m} akun menjawab'. | Ajakan di beranda anggota /saya tiap awal triwulan. | - |

### /data

| Jenis | Temuan | Bukti | Usul | Rencana |
| --- | --- | --- | --- | --- |
| kurangi 3/1 | Katalog penuh berkas internal | public/data/katalog_data.json: 548 berkas pemangku/*, 26 berkas cari/* (indeks pencarian), kembaran 8. 928 dari 969 deskripsinya buatan otomatis ('Berkas data 14 baris, kolom a, b, p, t, s, c'). | Keluarkan cari/*, gabungkan pemangku/* menjadi satu entri, sorot berkas utama di atas. | - |
| perbaiki 3/2 | Lead menjanjikan sumber, tanggal, dan lisensi lengkap | Kunci kdt.lead 'lengkap dengan sumber, tanggal, dan lisensi'. public/data/katalog_data.json (969 berkas): lisensi terisi 26, sumber nama dan url kosong 766, dibangun null 660. | Ubah kalimat menjadi apa adanya, lalu isi lisensi dan sumber mulai dari berkas utama. IRENASTAT nonkomersial perlu tertulis. | - |
| sempurnakan 2/2 | Judul dan deskripsi berkas tidak bisa dipahami **Belum dicek ulang.** | katalog_data.json air_energi.json: judul 'Air energi', deskripsi 'Berkas data 156 baris, kolom id, nama, jenis, mw, status, prov.' | Tulis judul dan satu kalimat isi untuk berkas utama. | - |

### /dokumen-data

| Jenis | Temuan | Bukti | Usul | Rencana |
| --- | --- | --- | --- | --- |
| sempurnakan 2/1 | Bauran energi primer hanya dalam ribu BOE **Belum dicek ulang.** | public/data/dokumen/heesi-2025.json tabel bauran-primer satuan 'ribu BOE', tanpa persen. | Tambah kolom atau grafik persen EBT per tahun berlabel EST. | - |
| sempurnakan 2/2 | Kandidat target RUED seluruhnya belum dibaca manusia **Belum dicek ulang.** | public/data/dokumen_data.json tabel kandidat-mw: jumlah_baris 56, perlu_tinjau 56. | Tinjau 56 baris atau beri label 'kandidat, belum ditinjau' di judul tabel. | - |
| tambah 2/2 | Dokumen acuan jangka panjang belum ada **Belum dicek ulang.** | public/data/dokumen_data.json: 5 dokumen (BPP, HEESI 2025, RUED, RUPTL 2025-2034, Statistik Ketenagalistrikan 2024). Tidak ada KEN atau RUKN. | Tambahkan tabel target KEN dan RUKN bersitasi halaman. | P7 |

### /kebijakan

| Jenis | Temuan | Bukti | Usul | Rencana |
| --- | --- | --- | --- | --- |
| tambah 3/1 | Aturan kunci harga listrik EBT (Perpres 112/2022) tidak muncul di 'Dampak aturan' maupun ringkasan cetak karena daftar dibatasi aturan sejak 2024. | public/data/kebijakan_info.json regulasi_terbaru: 21 butir, tertua 2024-01-29; kebijakan.js bagRingkas hanya perpres-110-2025, pp-40-2025, perpres-89-2025, pp-28-2025; regulasi.json punya perpres 112/2022 berlaku | Buat daftar 'aturan yang masih menentukan' terpisah dari 'aturan baru', isinya minimal Perpres 112/2022, Permen ESDM 5/2025, Permen ESDM 10/2025 | - |
| tambah 3/2 | Pelacak rancangan hanya berisi 1 (RUU EBET). Rancangan lain yang disebut di data sendiri belum dilacak. | public/data/kebijakan_info.json pelacak.length=1; posisi menyebut 'Raperpres PLTS 100 GWp'; isu.json harga-patokan-112 menyebut rencana revisi Perpres 112/2022; dpr_energi.json ruu_ebet.status menyebut revisi UU Ketenagalistrikan | Tambah baris Raperpres PLTS 100 GW, revisi Perpres 112/2022, revisi UU Ketenagalistrikan, masing-masing dengan tahap dan sumber | - |
| perbaiki 3/2 | Data basi: target RUU EBET selesai 2026 tinggal 6 hari dan B50 penuh 1 Okt 2026 sudah lewat, tanpa kabar lanjutan. | kebijakan_info.json dibangun_pada 2026-11-08; pelacak[0].tanggal 2026-09-08; program b50 tahap_ket 'penyaluran penuh ditargetkan 1 Oktober 2026' | Panen ulang dan tampilkan 'lewat tenggat, belum ada kabar' otomatis | - |
| sempurnakan 3/3 | Peta aturan per bidang hanya hitungan jumlah; pembaca tidak tahu apa yang berubah bagi proyek. | kebijakan.js bagDampak: batang jumlah aturan per topik; teks dampak.narasi 'dampak sebenarnya perlu dibaca dari naskahnya' | Tiap aturan kunci diberi satu kalimat 'apa yang berubah, siapa terkena, mulai kapan' | P8 |
| perbaiki 2/1 | Status RUU EBET disebut belum bisa dicek ke DPR, padahal /dpr-energi memakai artikel resmi dpr.go.id untuk status yang sama. | kebijakan_info.json pelacak[0].dpr_terverifikasi=false, url=liputan6, tanggal 2026-09-08; dpr_energi.json ruu_ebet: sumber dpr_ebet (dpr.go.id, tingkat_bukti resmi), tanggal 2026-08-14, 'prioritas Prolegnas 2026, target selesai 2026' | Pakai sumber resmi yang sama di dua halaman; tulis apa yang resmi (prioritas Prolegnas 2026) dan apa yang dari media | - |
| kurangi 2/1 | Bagian 'Target dan NDC' (tabel 12 target dan grafik realisasi) mengulang /target. | kebijakan.js bagTarget() memakai d.target (12) dan d.realisasi; /target memuat target_realisasi.json | Sisakan satu grafik dan tautan ke /target | - |

### /regulasi

| Jenis | Temuan | Bukti | Usul | Rencana |
| --- | --- | --- | --- | --- |
| perbaiki 3/1 | UU 20/2002 Ketenagalistrikan berstatus 'berlaku'. UU ini dibatalkan seluruhnya oleh Mahkamah Konstitusi (perkara 001-021-022/PUU-I/2003, pengetahuan umum hukum, cek ulang) dan diganti UU 30/2009. **Status di data terbukti. Pembatalan oleh MK berasal dari pengetahuan umum: cek di peraturan.bpk.go.id sebelum diubah.** | public/data/regulasi.json: uu 20/2002 status=berlaku (https://peraturan.bpk.go.id/Details/44467); uu 30/2009 status=diubah | Ubah status jadi dibatalkan MK setelah dicek ke halaman BPK; audit status aturan lama | - |
| perbaiki 3/1 | Perpres 5/2006 (KEN lama) berstatus 'berlaku', padahal ringkasannya sendiri menyebut sudah digantikan. | public/data/regulasi.json: perpres 5/2006 status=berlaku, ringkasan '...telah digantikan peraturan berikutnya'; pp 79/2014 dicabut; pp 40/2025 pengganti | Ubah jadi dicabut setelah dicek; tambah uji: ringkasan berkata digantikan tidak boleh berstatus berlaku | - |
| tambah 3/1 | UU 30/2007 tentang Energi, payung seluruh kebijakan energi, tidak ada di basis regulasi. | public/data/regulasi.json: daftar jenis uu tidak memuat 30/2007; hukum/katalog.json juga tidak (nomor 30 tahun 2007 kosong) | Masukkan UU 30/2007 berikut naskahnya | - |
| tambah 3/2 | Tidak ada Kepmen ESDM di basis regulasi: penetapan RUPTL 2025-2034 dan B50 tidak bisa ditemukan. | public/data/regulasi.json jenis: uu,perppu,pp,perpres,keppres,inpres,permen,perda,ojk,lainnya (tanpa kepmen); program_analisis.json b50 dasar_hukum 'Kepmen ESDM 257.K/EK.01/MEM.E/2026' reg_id=null, url null; hukum/katalog.json 0 dokumen kepmen | Tambah jenis Kepmen ESDM untuk yang dirujuk program dan tarif | - |
| sempurnakan 2/2 | 195 dari 499 aturan adalah perda; jawaban 'aturan apa yang wajib untuk PLTS/PLTA di provinsi X' masih harus disaring sendiri. **Belum dicek ulang.** | regulasi.json: perda 195, permen 131, total 499; status dicabut 133 | Tambah tampilan 'paket aturan per jenis proyek' yang berlaku saja, urut dari UU ke teknis | P8 |

### /target

| Jenis | Temuan | Bukti | Usul | Rencana |
| --- | --- | --- | --- | --- |
| perbaiki 2/1 | 'Pensiun dini PLTU: 15 unit' diperlakukan sebagai target 2030 dengan capaian 0% dan laju dibutuhkan, padahal catatannya sendiri berkata bukan target resmi. Roadmap menyebut 28 kandidat. | target_realisasi.json pensiun-pltu nilai=15, butuhPerTahun=3.836, catatan 'angka 15 adalah kandidat, bukan target resmi'; roadmap.json MACET 'Pensiun dini 0 dari 28 kandidat' | Pindahkan jadi catatan status, bukan kartu target; selaraskan 15 atau 28 dengan sumber | - |
| perbaiki 2/1 | Kartu kuota PLTS atap memakai kuota 2025, padahal kuota 2026 sudah ada di data program; realisasi terakhir Mei 2025. | target_realisasi.json plts-atap-2025 nilai=1004, terbaru 445 (2025-05); program_analisis.json plts-atap: 'Kuota nasional 2026' 1.065 MW | Ganti ke kuota 2026 (1.065) dan cari realisasi terbaru | - |
| tambah 2/1 | Target RUPTL 34,3% bauran EBT 2034 tidak punya kartu; yang tampil hanya RUKN 29,4% untuk 2034. Pembaca /kebijakan melihat 34,3%. **Belum dicek ulang.** | target_realisasi.json: hanya rukn-2034=29.4; kebijakan_info.json target ruptl-2034-bauran=34.3 | Tambah kartu RUPTL di sebelah RUKN dengan penjelasan mengapa beda | - |
| perbaiki 2/1 | Penyaluran B50 100% (tenggat 1 Okt 2026) masih 'tidak ada data' dengan angka Juli. | target_realisasi.json b50-sebar nilai=100, terbaru 67 (2026-07-20), status=tidak-ada-data | Panen ulang; bila lewat tenggat tanpa data, tulis itu | - |
| tambah 2/2 | Capaian RUED hanya 30 provinsi, dan NDC kedua belum dibaca. **Belum dicek ulang.** | target_realisasi.json rued.length=30; target.json meta.celah 'Second NDC ... tidak terbaca' | Tandai 8 provinsi yang belum ada; unduh Second NDC | P20 |

### /roadmap

| Jenis | Temuan | Bukti | Usul | Rencana |
| --- | --- | --- | --- | --- |
| perbaiki 3/2 | Ambisi 100 GW disebut 'pada 2036', sedangkan /target dan /program menyebut 2029, dan /insight membaginya 10 tahun. Posisi METI sendiri mencatat ada tiga horizon. **Juga di /insight.** | i18n/id.json rm.nas.lead 'ambisi 100 GW pada 2036'; target_realisasi.json plts-100gw tahun=2029; program_analisis.json 'hingga 100 GW pada 2029'; i18n ins.plt.cara 'dibagi 10 tahun'; kebijakan_info.json posisi 'tiga horizon (30 GW tahun ini, 2029, 2034)' | Satu blok penjelasan horizon bersumber, dipakai di empat halaman; tulis bahwa 100 GW PLTS berbeda dari 100 GW EBT bila memang berbeda | - |
| tambah 3/2 | Tonggak tidak punya status. K4 2026 hampir habis, pembaca tidak tahu mana yang selesai. | roadmap.json KUARTAL[0]='K4 2026'; PROGRAM[].tonggak hanya [kuartal, teks]; seratusHari 'Hari 1 sampai 25' tanpa status; versi 2026-11-09 | Tambah status per tonggak (belum, jalan, selesai) dan tanggal diperbarui | P15 |
| perbaiki 2/1 | Angka kondisi nasional di roadmap ditulis tanpa tautan sumber per angka. | roadmap.json MACET: array [angka, label, keterangan] tanpa sumber ('26% RUPTL bernama', '37% target transmisi 2025', '19,6 GW PLTU captive'); i18n rm.sumber_versi hanya 'Buku Saku METI 2026 dan data platform METI' | Tiap angka diberi sumber dan tahun | T7 |

### /kinerja

| Jenis | Temuan | Bukti | Usul | Rencana |
| --- | --- | --- | --- | --- |
| sempurnakan 2/1 | Batas bawah per provinsi untuk PLTS dan biomassa mendekati nol sehingga mudah disalahbaca sebagai pembangkit rusak. **Belum dicek ulang.** | kinerja_pembangkit.json: Riau bio fk=0.2, Aceh surya fk=0, nasional bio fk_batas_bawah=1.5 lawan fk_aktual=30.5 | Sembunyikan PLTS dan biomassa dari peringkat provinsi, atau tampilkan 'tidak dapat dihitung' | - |
| tambah 2/2 | Hanya tahun 2024; tidak bisa dilihat apakah kinerja membaik atau turun. **Belum dicek ulang.** | public/data/kinerja_pembangkit.json tahun_data=2024, satu titik per teknologi | Tambah deret 2019-2024 dari Statistik Ketenagalistrikan | P26 |
| tambah 2/2 | Tidak ada pembanding luar negeri atau penjelasan mengapa angka rendah. **Belum dicek ulang.** | kinerja.js: pembanding hanya RUPTL 2025 untuk 4 jenis; PLTS, bayu, bio kosong (alasan 'tumbuh'/'cakupan') | Tambah rentang faktor kapasitas IRENA per teknologi sebagai garis acuan | P17 |

### /dpr-energi

| Jenis | Temuan | Bukti | Usul | Rencana |
| --- | --- | --- | --- | --- |
| tambah 3/2 | Agenda berhenti di 9 Sep 2026 dan tidak ada jadwal atau langkah berikutnya. | public/data/dpr_energi.json agenda terbaru 2026-09-09; meta.celah 'Agenda rapat Oktober-November 2026 tidak ditemukan'; dibangun_pada 2026-11-08 | Tambah agenda terbaru dan baris 'langkah berikutnya RUU EBET' | - |
| perbaiki 2/1 | Daftar anggota diambil dari Wikipedia dan diakui mungkin kurang pergantian antarwaktu. | dpr_energi.json meta.celah[0] dan [1]: daftar dari Wikipedia, dapil belum dicek ke dpr.go.id | Pemilik mencocokkan sekali dengan halaman resmi Komisi XII lalu catat tanggalnya | P18 |
| sempurnakan 2/2 | Hanya 8 pernyataan sikap untuk 45 anggota; grafik topik terlalu tipis untuk dibaca sebagai peta politik. **Belum dicek ulang.** | dpr_energi.json sikap.length=8, anggota.length=45; dpr-energi.js bar topik maks 6 | Perbanyak sikap dari risalah dan berita, atau ubah judul jadi 'pernyataan yang tercatat' dan hapus grafik topik | - |

### /isu

| Jenis | Temuan | Bukti | Usul | Rencana |
| --- | --- | --- | --- | --- |
| perbaiki 3/1 | 89 dari 91 isu berstatus 'aktif', termasuk 44 yang kabar terakhirnya sebelum 2026. **Dicek: 44 isu aktif berkabar terakhir sebelum 2026, ditambah 18 isu aktif tanpa tanggal.** | public/data/isu.json: status aktif 89, mereda 2; 44 aktif dengan terbaru < 2026; sorik-marapi terbaru 2024-02 aktif | Tambah status 'tidak ada kabar baru' bila lebih dari 6 bulan; urutkan menurut terbaru | - |
| kurangi 2/2 | 63 dari 91 isu dibuat otomatis dengan kalimat cetakan per provinsi (proyek berhenti, desa energi mati), menenggelamkan isu yang ditulis. | isu.json meta.auto=63; proyek-henti-11..51 judul dan ringkas seragam | Gabung jadi satu peta panas 'proyek berhenti per provinsi', daftar isu hanya yang ditulis | - |
| tambah 2/2 | Tidak ada isu nasional tentang B50/sawit, hidrogen, atau nikel dan baterai. **Belum dicek ulang.** | isu.json: tidak ada id atau judul yang memuat b50, biodiesel, nikel, hidrogen | Tambah tiga isu bersumber | - |

### /insight

| Jenis | Temuan | Bukti | Usul | Rencana |
| --- | --- | --- | --- | --- |
| perbaiki 2/1 | '30 hari terakhir' dan 'bulan ini' dihitung dari tanggal data dibekukan (8 Nov), bukan hari ini. | insight.js sekarang() = berita.dibangun_pada (2026-11-08); ringkasan_eksekutif.json dibangun_pada 2026-11-07 | Tulis rentang tanggalnya di judul, dan bangun ulang berkala | - |
| kurangi 2/2 | Ringkasan eksekutif, lembar fakta, dan ringkasan cetak /kebijakan adalah tiga 'satu halaman' dengan angka yang tumpang tindih. | ringkasan.js (8 angka), lembar.js (/lembar?j=indonesia), kebijakan.js bagRingkas | Satu lembar utama; dua lainnya jadi tautan | - |

### /sikap

| Jenis | Temuan | Bukti | Usul | Rencana |
| --- | --- | --- | --- | --- |
| sempurnakan 3/2 | 24 butir posisi per program sudah publik di /kebijakan tetapi /sikap hanya menampilkan naskah yang disahkan dan tidak menautkannya. | kebijakan_info.json posisi.length=24; sikap.js hanya GET /api/sikap; i18n skp.kosong 'Belum ada sikap resmi yang diterbitkan.' (isi D1 tidak saya periksa; migrations/0047 tidak mengisi data) | Bila kosong, tampilkan tautan ke butir posisi dengan label 'belum disahkan'; pengurus mengesahkan beberapa sikap awal (RUU EBET, PLTS 100 GW, power wheeling) | - |
| perbaiki 2/1 | Tautan naskah mengarah ke /otorisasi yang untuk pengurus, sehingga pembaca publik kemungkinan buntu. | sikap.js kartuHtml: href="/otorisasi#sah" untuk naskah | Tampilkan judul naskah tanpa tautan bagi non-staf | A1 |

### /lembar

| Jenis | Temuan | Bukti | Usul | Rencana |
| --- | --- | --- | --- | --- |
| perbaiki 3/1 | Pembangkitan listrik bayu 2024 tertulis 7,7 GWh, sedangkan Statistik ESDM mencatat 465 GWh. Angka 7,7 sama persis tiap tahun sejak 2018. **Juga di /rekonsiliasi.** | public/data/lembar_fakta.json bayu pembangkitan=7.7 GWh (IRENA); kinerja_pembangkit.json bayu produksi_gwh=465.39; kapasitas_tren.json bayu pembangkitan_gwh=7.7 pada 2018, 2020, 2022 | Ganti dengan angka ESDM atau sembunyikan; beri pemeriksa faktor kapasitas di bawah 5% | - |
| tambah 2/1 | Lembar nasional tidak punya target PLTS 100 GW, investasi, emisi, atau bauran target 2034. **Belum dicek ulang.** | lembar_fakta.json indonesia: 10 angka, tidak ada butir investasi atau emisi | Tambah 3 butir: emisi listrik, pendanaan, target RUPTL 2034 | - |
| sempurnakan 2/1 | Lembar bioenergi menulis 3.185 MW terpasang di sebelah '0 proyek beroperasi' tanpa penjelasan. **Belum dicek ulang.** | lembar_fakta.json bioenergi: kapasitas 3184.61 MW, proyek_beroperasi 0, proyek_terlacak 11 | Tulis bahwa daftar proyek tidak memuat pembangkit captive, atau buang butir proyek | - |
| perbaiki 2/2 | Penduduk dan PDRB provinsi di lembar 'siap dikutip' bersumber Wikipedia. | lembar_fakta.json provinsi: sumber 'Wikipedia bahasa Indonesia, artikel ...' | Ambil dari BPS | - |

### /pustaka

| Jenis | Temuan | Bukti | Usul | Rencana |
| --- | --- | --- | --- | --- |
| kurangi 3/1 | Sebagian besar koleksi adalah salinan daftar regulasi, sehingga kajian tenggelam. | public/data/pustaka.json 457 butir: regulasi 434, kajian 18, laporan 2, panduan 2, paparan 1; 181 regulasi daerah | Jadikan regulasi tautan ke /regulasi; bawaan pustaka menampilkan kajian dan laporan | - |
| tambah 2/3 | Kajian hanya sekitar dua puluh dan tab Buku belum berisi rekomendasi. **Belum dicek ulang.** | pustaka.json non-regulasi 23 butir; PLATFORM-LENGKAP P12 'datanya belum' | Isi kajian IESR, IRENA, IEA, ADB serta buku | P12 |
| perbaiki 1/1 | Janji 'tiap dokumen punya overview, insight yang tertaut' lebih luas daripada datanya. | i18n pu.pengantar; pustaka.json terkait terisi 263 dari 457; pustaka_ulasan.json ulasan 36; ada teks pu.insight.kosong | Ubah kalimat jadi 'Tiap dokumen punya ringkasan; sebagian punya temuan dan tautan' | - |

### /program

| Jenis | Temuan | Bukti | Usul | Rencana |
| --- | --- | --- | --- | --- |
| perbaiki 3/1 | Butir PSN 'PLTS Atap Nasional' diberi investasi Rp1.140 triliun dan kapasitas 100 GWp milik program PLTS 100 GW, yang menurut catatannya belum terkonfirmasi sebagai butir yang sama. | public/data/psn.json: investasi rp_triliun 1140 'perkiraan resmi untuk program 100 GW'; kapasitas 'program PLTS nasional, terpisah dari butir PLTS Atap ... belum dikonfirmasi dokumen' | Kosongkan angka di butir PSN, pindahkan ke halaman program PLTS 100 GW | - |
| perbaiki 3/2 | Realisasi program berhenti di pertengahan 2026 (atap Mei 2025, B50 Juli 2026) sementara tanggal sekarang 25 Des 2026. | program_analisis.json dibangun_pada 2026-11-08; plts-atap realisasi per 2025-05; b50 per 2026-07 | Panen ulang realisasi; tampilkan umur data di kartu | - |
| tambah 3/3 | Tidak ada cara ikut: syarat, pintu pendaftaran, jadwal lelang. | program.js bagian: target, realisasi, proyek, pihak, isu; program_analisis.json kunci: tahap, dasar_hukum, target, tonggak, realisasi (tanpa cara ikut) | Tambah blok 'Peluang dan cara ikut' per program yang punya pintu resmi | P8 |
| kurangi 2/1 | Daftar 16 program juga tampil utuh sebagai tabel dan matriks di /kebijakan. | kebijakan_info.json program.length=16; program_analisis.json jumlah=16 | Di /kebijakan cukup ringkasan tahap dan tautan ke /program | - |
| kurangi 1/1 | Beberapa program tanpa proyek atau realisasi tetap menyediakan ruang kosong. | program.json b50 dan e20 jumlah_proyek=0, 0 MW; program_analisis.json realisasi [] pada e20, ruptl, psn, nuklir, super-grid | Sembunyikan hitungan proyek 0; isi atau hapus bagian realisasi | - |

### /wilayah

| Jenis | Temuan | Bukti | Usul | Rencana |
| --- | --- | --- | --- | --- |
| perbaiki 2/1 | Cara membaca warna peta tidak sesuai kode. Teks menyebut skala akar kuadrat, kode memakai lima kelas kuantil. | public/i18n/id.json wl.cara2: 'skala akar kuadrat' (en.json: 'square-root scale'). public/wilayah.js kelasPeta: 'kelas 5 tingkat berdasar kuantil', q(0.2) q(0.4) q(0.6) q(0.8). Teks yang sama tampil di /metode (public/metode_halaman.js l: wl.cara2). | Tulis: warna dibagi lima kelompok dengan jumlah provinsi kurang lebih sama. | - |
| perbaiki 2/1 | Halaman menyebut target RUED dikosongkan, tetapi metrik 'Capaian RUED (%)' di halaman yang sama memakai target. | id.json wl.cara3: 'Target RUED dikosongkan sampai ditinjau manusia.' vs public/data/rued_capaian.json baris[].target_2025_persen terisi (32: 17, 33: 21.32) dan wilayah.js METRIK.capaian membaca rasio_persen dari berkas itu. wilayah.json rued.target_ebt_persen masih null. | Pilih satu: perbarui wl.cara3 bahwa capaian berlabel Hipotesis memakai target dari Perda, atau sembunyikan metriknya. | - |
| sempurnakan 2/2 | Penduduk dan PDRB provinsi diambil dari Wikipedia, padahal angka dasarnya BPS. Ini menjadi penyebut grafik watt per orang. **Belum dicek ulang.** | public/data/wilayah.json baris[0].identitas: sumber 'Wikipedia bahasa Indonesia', tingkat_bukti 'via-pihak-ketiga'. id.json wpr.orang.penduduk. | Ambil penduduk dan PDRB dari berkas BPS, atau tulis tahun dan asal BPS-nya di sumber. | - |
| tambah 2/2 | Keandalan listrik (lama dan frekuensi padam) tidak muncul, padahal datanya sudah ada di repo. **Belum dicek ulang.** | public/data/keandalan.json: tren_nasional saidi_jam dan saifi_kali, sumber Statistik Ketenagalistrikan 2024 Tabel 47; wilayah.js, pemda.js, akses-energi.js tidak memuat berkas itu. | Tambah satu metrik peta atau kartu profil bila rinciannya per provinsi ada; kalau hanya nasional, taruh di /akses-energi. | P24 |
| perbaiki 1/1 | rued_capaian.json punya dua baris untuk satu provinsi (kode 65). | public/data/rued_capaian.json: 30 baris, kode '65' muncul dua kali; wilayah.json hanya 29 provinsi ber-Perda RUED. Map di wilayah.js dan meti-wilayah_papan.js diam-diam memakai baris terakhir. | Gabungkan di pipa dan tambah uji kode unik. | - |

### /desa-energi

| Jenis | Temuan | Bukti | Usul | Rencana |
| --- | --- | --- | --- | --- |
| perbaiki 2/2 | Total hidro kecil menghitung proyek yang sama dua kali. | public/data/desa_akses.json hidro_kecil (91 butir, 399,85 MW): 'PLTM Setanggi' 5 MW (proyek) dan 'Pembangkit Listrik Tenaga Minihidro (PLTM) Setanggi' 5 MW (amdal); 'SIMOLAP' dua butir amdal 8 MW; 'PLTM Rabi Jonggor' 4,5 MW dan AMDAL Rabi Jonggor 4,5 MW; 'PLTM Titab' dan 'Bendungan Titab' 1,27 MW. | Tautkan di pipa dan hitung satu kali; judul seksi ikut berubah. | - |
| tambah 2/2 | Tidak satu pun dari 91 hidro kecil berstatus beroperasi, jadi pembaca tidak tahu mana yang sudah menyala. **Belum dicek ulang.** | desa_akses.json hidro_kecil status: rencana 49, konstruksi 23, pengumuman-amdal 14, kosong 5, beroperasi 0. | Lengkapi status dari Statistik Ketenagalistrikan atau daftar PLN, atau tulis di judul bahwa daftar ini proyek yang belum beroperasi atau belum diketahui. | - |
| sempurnakan 2/2 | Halaman hanya punya satu contoh koperasi energi, sedangkan pertanyaan 'ada yang sudah berhasil?' tidak terjawab. **Belum dicek ulang.** | desa_akses.json contoh_koperasi[1]: PLTS Pulau Sembur, progres sekitar 80 persen (2026-06, media). | Tambah contoh yang sudah beroperasi beserta kapasitas, pengelola, dan sumber. | - |
| sempurnakan 1/1 | Angka kerusakan pembangkit desa hanya dari 2018 dan 24 kasus kurasi. Mudah terbaca sebagai keadaan sekarang. **Belum dicek ulang.** | public/data/desa_energi_mandiri.json meta: persen_rusak 5, unit 719, pernyataan Desember 2018; baris: 9 rusak, 11 mati, 4 hidup. | Tulis tahun 2018 di judul angka dan tegaskan 24 kasus bukan sampel. | - |
| perbaiki 1/1 | Nama halaman tidak sama antara menu dan judul. | id.json de2.nav: 'Desa energi mandiri' (dipakai bidang.js). data/teks_desa.json kh.judul: 'Desa dan akses energi'. | Pakai satu nama. | - |

### /akses-energi

| Jenis | Temuan | Bukti | Usul | Rencana |
| --- | --- | --- | --- | --- |
| perbaiki 3/1 | Ubin 'Rasio elektrifikasi 2026' 98,83 persen lebih rendah dari 99,83 persen tahun 2024 tanpa penjelasan di dekat angka. Sumber lain di berkas menyebut 98,56. | public/data/akses_energi.json nasional.re_2024_persen 99.83; re_2026.re_persen 98.83; re_2026.re_pln_persen 98.56; sumber re-papua-2026 berjudul 'Rasio elektrifikasi RI 98,56%'. id.json akn.u.re, akn.d.tren.c hanya menjelaskan ukuran desa. | Tulis di ubin apa yang dihitung (semua sumber atau PLN saja) dan jangan disandingkan dengan 2024 tanpa catatan. | - |
| perbaiki 2/1 | Klaim target SPKLU tidak punya sumber dan angkanya kabur. | id.json akn.v.nas.c: 'Target pemerintah menyebut puluhan ribu SPKLU pada 2030'. | Isi angka, dokumen, dan tahun, atau hapus. | - |
| tambah 2/1 | Belum ada mutu listrik (jam padam) dan tarif, padahal 'berlistrik' belum berarti listrik yang bisa diandalkan. **Belum dicek ulang.** | akses_energi.json tidak punya kunci keandalan atau tarif; public/data/keandalan.json sudah punya SAIDI dan SAIFI. | Tambah grafik SAIDI dan SAIFI dengan sumber Statistik Ketenagalistrikan 2024. | P26 |
| kurangi 2/2 | Daftar desa non-PLN dan persen desa berlistrik per provinsi sama dengan /desa-energi. | akses-energi.js tabel t-desa (nonpln) dan desa-energi.js peta kerentanan memakai angka yang sama (jumlah non_pln 5751 di akses_energi.json, desa_akses.json, desa_listrik.json). | Satu tempat saja untuk tabel desa; halaman lain cukup angka ringkas dan tautan. | - |
| perbaiki 1/1 | Rincian kendaraan listrik Kemenperin tidak berjumlah ke totalnya. | akses_energi.json kendaraan_listrik[kemenperin]: jumlah 486231; ket 'roda dua sekitar 242 ribu, roda empat sekitar 223 ribu' (465 ribu). Selisih sekitar 21 ribu tidak dijelaskan. | Sebut jenis lainnya bila ada di sumber, atau hapus rincian. | - |
| kurangi 1/3 | Kendaraan listrik, bangunan hijau, dan gender membuat halaman akses listrik melebar, sementara pertanyaan utamanya tenggelam. | akses-energi.js BAGIAN: listrik, desa, kendaraan, efisiensi, gender; ubin SPKLU, EDGE, Greenship, gender berdampingan dengan rasio elektrifikasi. | Pindahkan kendaraan ke /baterai-ev dan bangunan hijau ke topik efisiensi; sisakan tautan. | - |

### /pemda

| Jenis | Temuan | Bukti | Usul | Rencana |
| --- | --- | --- | --- | --- |
| perbaiki 3/2 | Status 'Tercapai' membandingkan target bauran energi dengan pangsa kapasitas listrik. Dua ukuran berbeda, sehingga provinsi terlihat sudah lolos target. | paket_pemda.json: Sulawesi Barat target_2025 23, realisasi 86.7; Sumatera Utara 23.98 vs 48; status 'tercapai'. teks_pemda.json lembar.b_rued menyebut 'ukuran keduanya berbeda'. | Ganti pil menjadi 'tidak bisa dibandingkan' sampai ada realisasi bauran energi daerah, atau beri nama 'Pangsa kapasitas di atas angka target'. | - |
| perbaiki 3/2 | Tabel kabupaten/kota memuat nama sampah dari teks AMDAL dan nama ganda berbahasa Inggris. | paket_pemda.json kabkota[].nama: 'Provinsi Pakualam Darmaraja Sumedang Jawa Barat Karang Pakuan...', 'Sukabumi. Secara geografis kecamatan Waluran terletak', 'Konawe. Rencana kegiatan penambangan bijih', 'Central Tapanuli', 'East Luwu', 'North Minahasa', 'West Lampung'. | Cocokkan ke daftar 514 kabupaten/kota; yang tidak cocok dibuang. | P24 |
| tambah 3/2 | Tidak ada daftar langkah per provinsi: apa yang harus dilakukan dinas, dengan dasar dan tenggat. | teks_pemda.json lembar.* memuat skor, proyek, desa, dasar Perpres 112/2022, dan 'Belum tersedia'; tidak ada kunci langkah atau tugas. | Tambah 'langkah berikutnya' di lembar keputusan dari komponen indeks yang rendah. | P8 |
| kurangi 2/1 | Seksi anggaran APBD kosong dan kolom status pelaporan GRK berisi 'Belum tersedia' di semua baris. | pemda.js bagAnggaran hanya butuhDaftar; bagGrk kolom lapor f: () => labelPil('butuh.pil'); teks_pemda.json anggaran.judul 'belum bisa ditampilkan'. | Sembunyikan sampai ada data; cukup satu daftar 'data yang belum ada' di metode. | - |
| tambah 2/2 | Kontak dinas hanya situs web, dan 18 provinsi belum punya. **Belum dicek ulang.** | paket_pemda.json: 20 dari 38 provinsi punya kontak[]; butuh_unduhan.kontak: alamat dan telepon belum dipanen. | Isi situs, alamat, dan telepon kantor resmi. | - |

### /meti-wilayah

| Jenis | Temuan | Bukti | Usul | Rencana |
| --- | --- | --- | --- | --- |
| perbaiki 2/1 | Catatan dan tabel perbedaan angka antar dokumen tidak pernah tampil karena elemennya tidak ada. | public/meti-wilayah.js catatan(): menulis ke $('catatan'); public/meti-wilayah.html tidak punya id='catatan'. Kunci mw.catatan, mw.catatan_isi dan meti-wilayah.json versi_angka (6/5/25, 8/5/23, 4/5/-) jadi mati. | Tambah wadah di HTML atau hapus fungsi dan kuncinya. | - |
| perbaiki 2/1 | Dokumen terbaru menyebut 8 wilayah berdiri, sedangkan status awal platform 6 menurut dokumen 8 September. Perlu konfirmasi admin. **Selisih antar dokumen terbukti. Isi D1 produksi tidak bisa dicek.** | public/data/meti-wilayah.json versi_angka: 2026-09-08 berdiri 6; 2026-10-28 berdiri 8. migrations/0015_meti_wilayah.sql: berdiri 11, 12, 13, 32, 71, 21 (status_per 2026-09-08). Isi D1 produksi tidak dicek. | Admin memastikan status terkini per provinsi beserta sumber dan tanggal. | - |
| perbaiki 2/1 | Kepulauan Riau berstatus berdiri, padahal dasar yang dicatat adalah draf SK belum bernomor. | migrations/0015_meti_wilayah.sql komentar 'Kepri: draft SK progres 21 Jul 2026 (belum bernomor)', baris '21', 'berdiri'. | Konfirmasi; bila belum ber-SK, ubah ke segera. | - |
| sempurnakan 2/2 | Sebagian besar kolom ketua, anggota, dan kegiatan kosong, sehingga papan 38 provinsi didominasi strip. **Belum dicek ulang.** | meti-wilayah.json provinsi[]: hanya 7 provinsi punya angka individu atau organisasi; seed 0015 tidak mengisi ketua. | Isi ketua dari SK; sembunyikan kolom yang seluruhnya kosong. | - |

### /direktori

| Jenis | Temuan | Bukti | Usul | Rencana |
| --- | --- | --- | --- | --- |
| perbaiki 2/2 | Banyak tombol dan label tetap berbahasa Indonesia saat situs diganti ke Inggris. | public/direktori.html: hanya 6 baris ber-data-i18n; 'Profesional', 'Praktisi', 'Akademisi dan pakar', 'Pakar baru bulan ini', 'Urutkan', 'Cari nama, kampus, atau topik riset' ditulis langsung. | Pindahkan ke kunci dir.* di id.json dan en.json. | - |
| perbaiki 1/1 | Ubin 'program' membuka halaman proyek, bukan halaman program. | public/direktori.js siapkan(), TIL: ['program','akProgN','/proyek'; public/program.html ada. | Arahkan ke /program. | - |
| sempurnakan 1/1 | Isi data direktori tidak bisa diperiksa di repo karena berasal dari potret R2; angka dan tanggalnya perlu ditinjau di produksi. **Belum dicek ulang.** | src/direktori.js potret(): R2 potret/anggota/*.json; repo hanya punya data/contoh/*. | Tinjau isi produksi terpisah (jumlah, tanggal periksa, entri tanpa sumber). | - |

### /o

| Jenis | Temuan | Bukti | Usul | Rencana |
| --- | --- | --- | --- | --- |
| sempurnakan 3/3 | Sebagian besar profil hanya nama, kategori, dan bidang. Deskripsi, proyek, dan pengurus jarang ada. | public/data/organisasi.json (902 baris): deskripsi 102, lokasi 308, tahun_berdiri 90, kontak 122, proyek_ids 88, pengurus 50, anggota 20, keuangan 6. | Lengkapi mulai dari pengembang dengan proyek; tampilkan persentase kelengkapan dan 'belum ada datanya'. | P19 |

### /p

| Jenis | Temuan | Bukti | Usul | Rencana |
| --- | --- | --- | --- | --- |
| tambah 3/3 | Banyak proyek tanpa status, tanggal operasi, pihak, atau kapasitas. | public/data/proyek.json (548 baris): status kosong 65, cod_target kosong 306, pihak kosong 165, kapasitas kosong 87. | Isi dari RUPTL, GEM, dan AMDAL; tampilkan 'belum ada datanya' per kolom, bukan hanya disembunyikan. | - |
| perbaiki 2/1 | Nama proyek rusak karena kata diulang. | proyek.json: pj_0003 'PLTB Banten Banten', pj_0054 'PLTSa PLTSa Palembang', pj_0179 'PLTM Riorita Sulbagsel Sulbagsel Sulbagsel', pj_0267 'PLTP 2030 2030 (FTP2)', pj_0290 'BESS BESS Smoothing'. | Bersihkan di pipa nama proyek dan tambah uji. | - |
| tambah 2/3 | Tidak ada nilai investasi, produksi listrik, atau kontrak jual beli per proyek. **Belum dicek ulang.** | proyek.json kunci baris: id, nama, teknologi, program_ids, lokasi, kapasitas, status, cod_target, pihak, tingkat_bukti, sumber. | Tambah kolom opsional nilai investasi dan status PPA hanya bila ada sumbernya. | - |

### /bidang

| Jenis | Temuan | Bukti | Usul | Rencana |
| --- | --- | --- | --- | --- |
| sempurnakan 2/2 | Halaman hanya kumpulan tautan; pembaca tidak tahu apa yang baru atau mendesak di bidangnya. **Belum dicek ulang.** | public/bidang.js komentar: 'Tanpa data jaringan, tanpa angka'; lencana angka hanya untuk lembaga, regulasi, program. | Tampilkan satu angka atau temuan terbaru per bidang dari data yang sudah ada. | - |
| tambah 1/1 | Ruang UMKM dan koperasi hanya berisi desa energi, akses energi, dan rantai pasok; tidak ada pembiayaan usaha kecil atau panduan usaha. **Belum dicek ulang.** | bidang.js BIDANG.umkm.alat: /desa-energi, /akses-energi, /rantai-global?tab=tkdn. | Tautkan seksi pembiayaan desa (/desa-energi#pembiayaan) dan panduan usaha. | P13 |

### /kerja

| Jenis | Temuan | Bukti | Usul | Rencana |
| --- | --- | --- | --- | --- |
| kurangi 3/2 | Bagian pertama menampilkan nol lowongan dari situs karier. | public/data/kerja.json lowongan [] ; periksa: diperiksa 211, halaman_karir 77, dengan_lowongan 0. Lowongan anggota di D1 tidak dicek. | Bila kosong, taruh analisis kebutuhan dan sertifikasi di atas, dan beri tautan halaman karier resmi. | P25 |
| perbaiki 3/2 | Kebutuhan tenaga kerja dihitung dari 11.119 MW, padahal RUPTL yang sama merencanakan sekitar 42,6 GW. Angka puncak bisa terbaca jauh terlalu kecil. | public/data/kerja.json analisis.proyek 221, mw 11119, dikeluarkan.penyimpanan_mw 6641; public/data/peristiwa_ebt.json kapasitas '42,6 gigawatt' (42600 MW). id.json kj.s.analisis '{n} proyek EBT RUPTL 2025-2034'. | Pakai total RUPTL per teknologi, atau tulis di judul bahwa hanya proyek bernama yang dihitung (sekitar seperempat). | - |
| perbaiki 2/1 | Lowongan anggota yang menunggu moderasi diberi status 'Menunggu data operator', teks milik halaman lain. | public/kerja.js pilStatus: t('kj.st.'+s); id.json kj.st.menunggu 'Menunggu data operator' (en 'Awaiting operator data'), dipakai juga seksi sumber jaringan (kj.sb.*). | Beri kunci sendiri, misalnya kj.status.menunggu: 'Menunggu moderasi'. | - |
| sempurnakan 2/1 | Seksi sertifikasi hanya menampilkan 3 rujukan, sedangkan repo punya 29 LSP bersekema energi yang hanya dipakai sebagai hitungan peta. **Belum dicek ulang.** | kerja.json lsp[3]; kerja_vokasi.json lsp[29]; kerja.js bagianSertifikasi memakai D.lsp. | Daftar 29 LSP dengan skema, provinsi, dan tautan BNSP. | P11 |
| perbaiki 1/1 | Label ubin tidak bisa dipahami. | id.json kj.u.situs: 'Situs karir diperiksa, {n} bermuat' (en: '{n} with listings'). | Tulis '{n} memuat lowongan'. | - |

### /produk-meti

| Jenis | Temuan | Bukti | Usul | Rencana |
| --- | --- | --- | --- | --- |
| sempurnakan 3/1 | Masukan RUU EBET hanya menyebut 22 butir dalam 5 pilar tanpa nama pilar atau isinya. | public/data/produk_meti.json baris masukan: ringkas '22 substansi pokok dalam 5 pilar', butir 22; catatan: 'hanya jumlahnya'; sumber antaranews. | Bila pengurus mengizinkan, tampilkan nama 5 pilar yang sudah diberitakan publik; kalau tidak, tautkan ke artikel dengan jelas. | - |
| tambah 2/2 | Pembaca tidak tahu nasib usulan: diterima, dibahas, atau belum. **Belum dicek ulang.** | produk_meti.json hanya punya tanggal dan status 'ajuan' pada roadmap; celah: tahap RUU EBET belum dicek ke situs DPR. | Tambah tahap RUU EBET terakhir dengan tanggal dan sumber berita. | - |
| sempurnakan 1/2 | Hanya enam butir, dan sikap tertua dari 2021 berdampingan dengan yang baru tanpa penanda. **Belum dicek ulang.** | produk_meti.json jumlah 6; sikap 2021-02-15 idxchannel dan 2026-04-08 liputan6. | Kumpulkan sikap publik 2022 sampai 2026 dari situs METI dan media, urut waktu. | - |

### /berita

| Jenis | Temuan | Bukti | Usul | Rencana |
| --- | --- | --- | --- | --- |
| perbaiki 3/2 | Sekitar seperlima judul soal harga BBM, SPBU, atau ganjil genap, bukan energi terbarukan. Ada juga berita pidana karhutla. | public/data/berita.json: 158 dari 737 judul cocok pola harga BBM/Pertamax/SPBU/ganjil-genap; 481 dari 737 tanpa label kepakaran; id 0032c180a3 '4 Orang Ditangkap ... Karhutla', id 637861ca30 'Harga BBM Terbaru Hari Ini 22 September 2026'. | Saring di pipa panen: wajib ada kata EBT atau kelistrikan, buang judul harga BBM harian. | - |
| kurangi 2/2 | Halaman panjang: angka ringkas, sorotan, empat blok teknologi, sampai enam grafik peringkat, peta, rekap, analisis, lalu baru daftar semua berita. Peringkat media dan pelaku tidak menjawab 'apa kabar terbaru'. | public/berita.js gambarRingkas (ex-volume, ex-teknologi, ex-pelaku, ex-program, ex-regulasi, ex-media), gambarBagian, gambarPeta, gambarRekap, gambarAnalisis. | Taruh daftar berita dan rekap di atas; grafik dipindah ke tab Analisis; hapus peringkat media. | T1 |

### /siaran-pers

| Jenis | Temuan | Bukti | Usul | Rencana |
| --- | --- | --- | --- | --- |
| sempurnakan 2/1 | Tab bawaan Siaran Pers hanya berisi 1 butir. Dari 41 butir, 36 liputan media baru tampil setelah memilih tahun. **Belum dicek ulang.** | public/data/siaran_pers.json: siaran_pers 1, liputan_kegiatan 4, liputan_media 36; public/siaran-pers.js: TAMPIL membuang liputan_media, S.jenis = 'siaran_pers'. | Tampilkan semua jenis dalam satu daftar urut tanggal dengan saringan jenis; lengkapi siaran pers lama dari metiires.or.id bila ada. | - |
| kurangi 1/1 | Grafik arsip per tahun diletakkan di atas daftar, padahal datanya hanya 41 butir. | public/siaran-pers.js: arsip disisipkan dengan document.getElementById('sp-ex').before(arsip). | Pindahkan grafik ke bawah daftar. | - |

### /cerita

| Jenis | Temuan | Bukti | Usul | Rencana |
| --- | --- | --- | --- | --- |
| perbaiki 3/1 | Panel pertama 'Target lawan realisasi' membandingkan energi primer dengan target yang sudah dicabut. | public/data/cerita.json target/primer: 10,95% (2024) lawan 23% (2025); public/data/target_realisasi.json ken-2025-lama: 'dicabut PP 40/2025'; target berlaku ken-2030 = 19-23% (2030). Angka realisasi dari OWID, bukan ESDM (catatan di berkas yang sama). | Bandingkan dengan KEN 2025 (19-23% pada 2030), dan tulis bahwa realisasi bukan angka resmi ESDM. | - |
| sempurnakan 2/1 | Kapasitas EBT dan PLTS muncul dengan dua angka dari tahun dan sumber berbeda tanpa penjelasan. **Belum dicek ulang.** | public/data/cerita.json: seabad/tumbuh 15,18 GW (2025, IRENA) dan komposisi surya 1.494 MW; target/ruptl 13,86 GW dan target/plts 0,91 GW (2024, Statistik Ketenagalistrikan). | Satu kalimat di 'Cara menghitung' tentang beda cakupan, atau pakai satu deret dan tahun. | P20 |
| perbaiki 2/1 | Sumber yang tampil ke pembaca memuat path berkas internal, dan daftar pabrikan modul tidak punya tautan. | public/data/cerita.json surya/butuh sumber 'RUPTL 2025-2034 (public/data/ruptl.json), ...' url null; surya/pabrik, pasar, komponen 'DJEBTKE ESDM, Daftar Pabrikan Modul Surya di Indonesia, hlm 12' url null. | Perbaiki di scripts/pipa/cerita_bangun.mjs: sebut dokumen RUPTL dan taut resminya. | - |
| sempurnakan 2/1 | Cerita potensi hanya panas bumi dan memakai potensi 23,2 GW, sedangkan data panas bumi situs mencatat 23.742 MW dan terpasang 2.744 MW lawan 2.757,4 MW di cerita. **Belum dicek ulang.** | public/data/cerita.json potensi/potensi total 23,2 GW, potensi/terpakai 2757,4 MW; public/data/panas_bumi.json sumber_daya.potensi_mw 23742 (media) dan kutipan 2.744 MW. | Samakan angka acuan atau sebut bahwa sumbernya berbeda (HEESI 2025 lawan pernyataan di media). | - |

### /kalender

| Jenis | Temuan | Bukti | Usul | Rencana |
| --- | --- | --- | --- | --- |
| perbaiki 2/1 | Perda perusahaan air minum masuk kalender energi karena namanya memuat kata 'Surya'. | public/data/kalender.json: 'PERDA 1/2025: Perusahaan Umum Daerah Air Minum Surya Sembada Kota Surabaya', 2025-02-28, jenis regulasi. | Keluarkan dari kalender (cek juga di regulasi.json) dan perketat kata kunci. | - |
| sempurnakan 2/2 | Tab Konsultasi hanya satu butir (RUU EBET), tanpa tenggat, belum dicek ke DPR, dengan tanggal periksa 8 Nov 2026. **Belum dicek ulang.** | public/data/konsultasi.json: jumlah 1, tahap 'pembahasan', tenggat null, tingkat_bukti 'cuplikan', tanggal_periksa 2026-11-08; meta.celah: RPP/RPerpres/RPermen lain belum dimuat. | Cek tahap ke situs DPR dan tambah rancangan aturan lain yang membuka masukan. | - |

### /event/<slug>

| Jenis | Temuan | Bukti | Usul | Rencana |
| --- | --- | --- | --- | --- |
| sempurnakan 2/2 | Banyak acara tanpa lokasi atau deskripsi. **Belum dicek ulang.** | public/data/kalender.json: dari 27 baris ber-slug, 13 tanpa lokasi dan 11 tanpa deskripsi; public/event_detail.js menampilkan 'ev.latar.kosong'. | Lengkapi dari sumber yang sudah tercantum; tulis 'daring' bila memang daring; sembunyikan blok kosong untuk acara lampau. | - |
| kurangi 1/1 | Seluruh daftar paket sponsor acara masih kosong, begitu juga proposal. | public/data/event_mitra.json: proposal_url null; acara golf, sarasehan, award paket []. | Tampilkan satu baris kontak sponsorship sampai paket diisi. | - |

### /langganan

| Jenis | Temuan | Bukti | Usul | Rencana |
| --- | --- | --- | --- | --- |
| perbaiki 2/1 | Halaman berkata newsletter 'Terbit berkala' dan 'dikirim ke {surel}', padahal layanan surel newsletter belum ada. | public/langganan.js baris 2: 'K19: belum ada layanan surel'; public/i18n/id.json lg.info_frek 'Terbit berkala...', lg.akun.surel_info 'Newsletter dikirim ke {surel}.', lawan lg.terima.isi 'begitu mulai terbit'. | Tulis satu kalimat: belum terbit, alamat disimpan untuk edisi pertama. Cek dulu apakah src/surel_keluar.js sudah mengirim newsletter. | - |
| sempurnakan 1/1 | Contoh tampilan memakai judul karangan. **Belum dicek ulang.** | id.json lg.pv.k1 'Aturan baru mempercepat izin pembangkit surya', lg.pv.k2 'Proyek PLTB baru memasuki tahap konstruksi', lg.pv.catatan 'Contoh tampilan, bukan edisi nyata.' | Ambil tiga judul nyata dari siaran pers METI. | - |
| perbaiki 1/1 | Satu hal dua nama: 'buletin' di halaman masuk, 'newsletter' di halaman langganan. | id.json masuk.langgan 'Langganan buletin'; lg.judul 'Langganan newsletter METI'. | Pakai 'buletin' di semua teks. | T8 |

### /diikuti

| Jenis | Temuan | Bukti | Usul | Rencana |
| --- | --- | --- | --- | --- |
| sempurnakan 1/1 | Keadaan kosong hanya menyuruh membuka halaman lain, tanpa tautan. **Belum dicek ulang.** | public/diikuti.js: kosongHtml('dk.kosong') tanpa aksi; id.json dk.kosong. | Tambah tombol ke /proyek, /direktori, /wilayah, /regulasi. | - |
| perbaiki 1/2 | Sapaan campur: di sini 'Anda', di daftar, langganan, dan KTA 'kamu'. | id.json dk.lead 'yang Anda ikuti', pt.klaim_bantu 'jabatan Anda', wk.lead 'provinsi Anda'; lawan dft.lead 'pendaftaranmu', kta.lead 'milikmu'. | Pilih satu sapaan untuk semua halaman akun. | T8 |

### /saya

| Jenis | Temuan | Bukti | Usul | Rencana |
| --- | --- | --- | --- | --- |
| perbaiki 1/1 | 'Hari ini' dihitung UTC, sedangkan kalender memakai WIB. Antara 00.00 dan 07.00 WIB acara kemarin masih dianggap akan datang dan sisa hari tenggat lebih satu. **Juga di /otorisasi.** | public/saya.js:37 new Date().toISOString().slice(0,10); public/event_umum.js:12 hariIni = Date.now()+7 jam (WIB). | Impor hariIni dari event_umum.js. | - |

### /portal

| Jenis | Temuan | Bukti | Usul | Rencana |
| --- | --- | --- | --- | --- |
| tambah 2/2 | Formulir ubah profil tidak menampilkan isi profil yang sekarang, jadi pengaju tidak tahu apa yang salah atau kosong. **Belum dicek ulang.** | public/portal.js bidang('profil'): textarea aDes dan isian lain dibuat tanpa nilai awal, padahal ORG sudah dimuat. | Tampilkan nilai sekarang dan persentase kelengkapan di atas formulir. | P19 |

### /masuk

| Jenis | Temuan | Bukti | Usul | Rencana |
| --- | --- | --- | --- | --- |
| tambah 2/2 | Persetujuan kebijakan privasi menaut ke kebijakan keanggotaan di situs lain; tidak ada halaman yang menjelaskan data yang disimpan platform ini. **Belum dicek ulang.** | public/masuk.html href https://metiires.or.id/policy/membership; tidak ada public/privasi.html. | Cek isi kebijakan itu; bila tidak mencakup platform, buat halaman privasi singkat. | - |
| kurangi 1/1 | Aturan sesi ditulis dua kali. | id.json masuk.catatan 'Sesi berlaku 14 hari. Percobaan masuk dibatasi.' dan masuk.aman 'Sesi 14 hari, percobaan masuk dibatasi'; keduanya ada di public/masuk.html. | Sisakan satu. | - |

### /daftar

| Jenis | Temuan | Bukti | Usul | Rencana |
| --- | --- | --- | --- | --- |
| tambah 2/1 | Tidak ada perkiraan lama peninjauan dan verifikasi pembayaran. **Belum dicek ulang.** | id.json dft.st.menunggu.d 'Sekretariat akan meninjau pendaftaranmu...', dft.alur.5.d tanpa jumlah hari. | Tulis target hari kerja yang disepakati sekretariat. | - |
| sempurnakan 1/1 | Langkah 3 menyebut rekening tampil di tautan lacak, tetapi ada keadaan rekening dikirim lewat WhatsApp atau surel. **Belum dicek ulang.** | id.json dft.alur.3.d '...rekening resmi METI yang tampil di tautan lacak' lawan dft.rek.kosong 'Nomor rekening dikirim sekretariat lewat WhatsApp atau surel.' | Pastikan rekening terisi di produksi, atau sebut kedua cara di langkah 3. | - |

### /meti-wilayah/<kode>/kelola

| Jenis | Temuan | Bukti | Usul | Rencana |
| --- | --- | --- | --- | --- |
| tambah 2/2 | Halaman hanya berisi formulir unggah dan riwayat pengajuan; tidak ada daftar data yang sudah terbit atau yang masih kosong. **Belum dicek ulang.** | public/meti-wilayah-kelola.js gambar(): kartuForm() + kartuRiwayat() saja. | Tambah daftar centang tujuh jenis data (SK, sekretariat, pengurus, bidang, keanggotaan, kegiatan, proyek) berstatus terbit atau kosong. | - |

## Temuan yang dibuang

| Halaman | Temuan | Alasan |
| --- | --- | --- |
| /tentang | Halaman ditujukan juga ke calon anggota tetapi butuh login | /tentang di balik login adalah keputusan pemilik (D19), bukan cacat. |
| /indeks-keyakinan | Tamu hanya melihat galat tanpa tautan masuk | Tamu tidak pernah sampai ke halaman ini: D19 mengalihkan semua halaman ke /masuk. Galat 'belum masuk' hanya muncul bila sesi habis di tengah jalan. |
| /o | Seksi Program, Regulasi, dan Berita digambar walau jumlahnya nol. | Seksi kosong tidak digambar: kartuProgram dan tabelRegulasi mengembalikan teks kosong, lalu seksi() di public/profil.js melewatinya. |
| /insight | Jumlah proyek terlacak 607 di ringkasan dan lembar, sedangkan data proyek terpadu berisi 623. | 607 dan 623 bukan pertentangan: 623 baris dikurangi 16 pasangan diragukan, ditulis di catatan kartu beranda dan proyek_terpadu.json meta.ragu_dikecualikan. |
| /pasar-listrik-hijau | Tidak ada cara membeli listrik hijau: REC, tarif hijau, PLTS atap, captive, PPA | Halaman sekarang memuat tabel komitmen, formulir minat listrik hijau, dan klub pembeli (public/pasar_hijau.js). Sisa kebutuhan penjelasan skema sudah dicatat di /korporat. |
