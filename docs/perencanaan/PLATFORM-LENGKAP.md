# Rencana platform EBT serba ada

Permintaan pemilik 25 Des 2026, dikumpulkan dari satu sesi. Sasarannya: satu tempat untuk semua hal tentang energi terbarukan Indonesia. Dokumen ini daftar kerja; urutannya mengikuti gelombang di bawah. Bahasa: `GAYA-TULIS.md`. Media: `MEDIA-TULISAN.md`.

## Isi baru

| Kode | Permintaan | Hasil | Memakai yang sudah ada |
| --- | --- | --- | --- |
| P1 | Top 100 perusahaan EBT dunia, startup luar negeri, padanan di Indonesia | Profil berisi skala proyek, inovasi, model bisnis, pemilik, pendapatan, negara operasi, jejak dan mitra di Indonesia, pendanaan, risiko, peluang kerja sama | `/o/<id>`, `pelaku_global.json` |
| P2 | Organisasi EBT Indonesia dan dunia | Direktori organisasi bersaring lingkup, jenis, teknologi | `/direktori` |
| P3 | Forum internasional besar: kapan, siapa penyelenggara | Kalender forum dunia, unduh ICS | `/kalender` |
| P4 | Potensi kerja sama Indonesia dengan negara lain | Profil negara mitra: perjanjian, pendanaan, proyek, perusahaan, celah | `/rantai-global`, `/investasi` |
| P5 | Lanskap bisnis ASEAN, Asia, dunia | Perbandingan kapasitas, investasi, harga, pemain, model bisnis | `/asean` |
| P6 | Potensi dan arah tiap energi, potensi pengembangan | Potensi, terpasang, rencana 2034 dan 2060, kendala, perbedaan antarkajian | `/teknologi`, `potensi_atlas.json` |
| P7 | Strategi dan skenario transisi | Pembanding skenario KEN, RUKN, RUPTL, JETP, NDC dan kajian luar; penggeser asumsi berlabel EST | `/target`, `/roadmap` |
| P8 | Apa yang harus dilakukan tiap pihak | Tugas per pihak (pemerintah pusat, daerah, PLN, swasta, lembaga keuangan, kampus, masyarakat sipil, rumah tangga) dengan dasar aturan, tenggat, dan ukuran. Rekomendasi per pihak diturunkan dari P7, P9, dan P17, dengan alasan dan buktinya; bukan sikap resmi METI sampai disahkan pengurus | `/roadmap`, `/kebijakan` |
| P9 | Aturan, bisnis, dan strategi luar negeri yang belum ada di Indonesia | Kartu praktik: isi, negara, hasil terukur, yang dibutuhkan di Indonesia, dampak ekonomi, sosial, lingkungan, risiko | `/kebijakan` |
| P10 | Tren EBT dunia ke depan | Tren berdata deret waktu dan proyeksi bersumber | `teknologi_tren.json` |
| P11 | Sertifikasi lengkap | Tiap skema: prinsip, kriteria, langkah, dokumen, lembaga, lama, biaya, masa berlaku. Untuk orang, produk, bangunan, pembangkit, dan karbon | `kerja_vokasi.json`, `prodi_pelatihan.json` |
| P12 | Rekomendasi buku seperti Direktori BNPB | Tab Buku di Pustaka `/direktori` diisi; tampilannya sudah ada, datanya belum | `direktori/pustaka.js` |
| P13 | 300 poin PDF "METI 300 Poin Tambahan Bagian 1" | 300 topik (rumah tangga, usaha dan industri, investor dan pengembang; masing-masing nomor 51 sampai 150) jadi panduan berkelompok, dengan kalkulator dan daftar centang | `/panduan` |
| P15 | Peta jalan kolaborasi | Siapa bekerja dengan siapa, untuk apa, kapan: tahap 2026-2030, 2030-2040, 2040-2060; tiap langkah punya pihak, prasyarat, dan ukuran | `/roadmap`, `/jejaring` |
| P16 | Peta pemain besar | Graf dan matriks pemain per teknologi dan peran (pengembang, pembuat, pemodal, pembeli, regulator) dengan MW, proyek, dan hubungan kepemilikan | `/jejaring`, `/kuadran`, `rantai_org.json` |
| P17 | State of the art | Per teknologi: rekor dan angka terbaik dunia (efisiensi, biaya, skala, TRL), posisi Indonesia, dan jaraknya | `teks_kematangan.json`, `riset.json`, `paten.json` |
| P18 | Petinggi diperbarui, semua orang berfoto | Jabatan terkini dicek ke situs resmi lembaga; yang berganti dipindah ke riwayat, bukan dihapus. Foto dari situs resmi, Wikimedia Commons, atau siaran pers, dicocokkan nama, jabatan, dan lembaga, berikut kredit dan lisensinya. Yang tidak ketemu memakai inisial nama; wajah tidak dibuat dengan AI dan tidak memakai foto orang lain | `foto_orang.mjs`, `kredit_foto.mjs`, `orang_wikidata.mjs` |
| P19 | Semua perusahaan berprofil lengkap | Untuk 779 perusahaan di direktori dan yang baru dari P1: tahun berdiri, kantor, pemilik dan induk, direksi, bidang dan produk, proyek dan MW, pendapatan dan laba (yang terbuka), jumlah karyawan, sertifikat, TKDN, mitra, model bisnis, berita, risiko, kontak resmi. Perusahaan Tiongkok pemasok surya, baterai, dan angin didahulukan: pabrik, kapasitas, pemilik, nilai usaha, dan kaitannya dengan Indonesia. Kolom tanpa sumber ditulis "belum ada datanya"; tiap profil menampilkan persentase kelengkapan | `organisasi.json`, `/o/<id>` |
| P20 | Celah ideal dan kenyataan, cara menutupnya | Satu halaman: target, posisi kini, celah, laju yang dibutuhkan, penyebab, lalu langkah dengan pelaku, tenggat, prasyarat, dan ukuran. Tiap langkah punya status dan bisa disaring per pihak dan tahun. Rekonsiliasi dulu bauran listrik 2024 (18,1 persen, OWID) dan 2025 (15,8 persen, Ember) sebelum digambar satu garis | `target_realisasi.json`, `/target`, P8, P15 |
| P21 | Alat EBT dalam 3D dan denah hidup | Lihat `ALAT-3D.md`: fungsi, cara kerja, komponen, jenis, kapan dipakai, pasangannya, pembuatnya | `/teknologi`, `harga_komponen.json`, `penyedia_teknologi.json` |
| P22 | Jalur dagang rantai pasok EBT | Peta aliran seperti rujukan pemilik (25 Des 2026): pilih barang, arah impor atau ekspor, dan tahun; garis berpenebalan menurut nilai, tabel negara di sampingnya, total, dan perubahan tahunan. Barang: nikel dan turunannya, sel dan modul surya, inverter, baterai, komponen angin, trafo, polisilikon, kaca surya. Tiap negara membuka daftar perusahaannya. Lapisan pelabuhan hanya bila data BPS per pelabuhan bisa diambil; tanpa itu garis berakhir di Indonesia, dan peta diberi catatan "garis skematis" | `dagang_komponen.json`, `baterai_ev.json`, `/rantai-global`, peta MapLibre |
| P23 | Sepuluh besar dunia tiap teknologi | Surya, angin, air, panas bumi, bioenergi, penyimpanan: kapasitas, pertumbuhan sejak 2015, kebijakan yang mendorongnya, hasil terukur, dan yang bisa ditiru Indonesia berikut syaratnya | IRENASTAT, P9 |
| P24 | Atlas energi per wilayah | Peta bertingkat provinsi ke kabupaten/kota seperti rujukan "Peta Desil" (25 Des 2026): pilih ukuran, cari wilayah, klik untuk masuk, satu angka besar, tabel peringkat, unduh PNG dan CSV pilihan. Batas 519 kabupaten/kota tersedia di geoBoundaries (BPS 2020, CC BY 3.0 IGO). Nilai provinsi tidak diwariskan ke kabupaten seolah-olah data kabupaten | `radar_kabupaten.json`, `/wilayah`, `/desa-energi` |
| P25 | Karier dan magang EBT | Halaman `/kerja` diperluas: bidang kerja, magang, lokasi, info gaji, perusahaan berlogo, "diperbarui kapan", jalur dari jurusan ke pekerjaan, sertifikat yang diminta, tautan ke program resmi. Lowongan dari situs karier resmi yang mengizinkan dan kiriman anggota; LinkedIn dan situs lowongan lain hanya ditautkan karena syaratnya melarang pengambilan otomatis | `/kerja`, `lowongan` (0028), `kerja_vokasi.json` |
| P26 | 1.000 informasi baru bergambar | Lihat bagian "Seribu informasi" | semua halaman |
| P27 | 20 alat hitung EBT dipandu dari lokasi sampai izin dan pendanaan | Rancangan dan kontrak di `ALAT-HITUNG.md`, rumah `/hitung` | `model_keuangan_rumus.js`, `kelayakan_rumus.js`, `biaya_bangun.json` |
| A3 | Dashboard admin bergaya Sistem Pabrik | Kotak cari yang sekaligus menyaring, tabel yang bisa diurut, atur akun dan sandi sementara, lonceng pemberitahuan, ubah nama, surel, dan sandi sendiri | `/admin`, `/otorisasi`, `/profil-saya` |
| A4 | Alamat surel METI | Pengajuan `nama@metiires.or.id` dari `/saya` dan putusan admin sudah ada (migrasi 0030). Dirapikan: saran nama, antrean admin, pemberitahuan. Kotak surelnya tetap dibuat admin di penyedia surel | `/saya`, `/admin` |
| P14 | Media ala Kompas, kirim tulisan | Lihat `MEDIA-TULISAN.md` | tetap wajib login |

Catatan P13: PDF menyebut dirinya rekonstruksi editorial dan meminta klaim serta status regulasi diperiksa ulang sebelum terbit. Rujukan R1 sampai R240 di dalamnya kebanyakan hanya alamat situs. Jadi tiap angka dan aturan dicari sumbernya dulu; poin yang tidak menemukan sumber tetap masuk sebagai langkah praktis tanpa angka.

## Tampilan dan alat

| Kode | Permintaan | Hasil |
| --- | --- | --- |
| T1 | Semua yang bisa digambar jadi grafik, mudah dicerna | Tiap halaman dibuka satu gambar yang menjawab pertanyaan utamanya, rincian menyusul |
| T2 | Tiap grafik bisa disorot dan diklik, muncul data lengkap | Klik membuka panel data: nilai, satuan, tahun, pembanding, sumber, tautan profil. Dipasang sekali di `inti/tip_grafik.js` |
| T3 | Kurva dan grafik dipercantik | Diubah di `grafik.js` dan `grafik.css`, sehingga semua halaman ikut |
| T4 | Tabel dipercantik | Diubah di gaya tabel bersama: kepala lengket, angka rata kanan, urut, saring, kartu di ponsel |
| T5 | Ekspor dan bagikan: PDF, Excel, PNG, PowerPoint | PDF, PNG, CSV, dan PowerPoint sudah ada di ikon aksi; Excel ditambah, lalu cakupannya disamakan di semua grafik dan tabel |
| T6 | Informasi saling menaut ala Wikipedia | Penaut otomatis untuk istilah, organisasi, orang, proyek, provinsi, aturan, program |
| T7 | Ikon seru dalam lingkaran: sumber dan tanggal | Setiap angka, grafik, dan tabel |
| T8 | Semua teks bebas gaya AI | `GAYA-TULIS.md` dan gerbangnya |

## Admin dan hak akses

| Kode | Permintaan | Hasil |
| --- | --- | --- |
| A1 | Sempurnakan fitur admin | Audit semua tab admin dan otorisasi: alur buntu, aksi tanpa konfirmasi, saring, cari, ekspor, jejak |
| A2 | RLS | D1 tidak punya RLS bawaan. Penggantinya sudah ada: satu pintu `src/hak/` dan trigger. Yang dikerjakan: uji tiap sel matriks hak, rute yang melewati pintu, dan tabel tanpa trigger pelindung |

## Gelombang

1. **100 poin** selesai, diperiksa, lalu di-commit.
2. **Tampilan bersama** T1 sampai T8, karena semua halaman baru memakainya.
3. **Riset** P1 sampai P13 dan P15 sampai P27 dengan pemeriksa sumber terpisah.
4. **Halaman** untuk P1 sampai P13 dan P15 sampai P27, dibagi per berkas.
5. **Media** P14, lalu **admin dan hak** A1, A2.
6. Uji penuh, tinjauan browser, ukur waktu muat, commit per kelompok.

## Aturan yang tidak dilonggarkan

- Tiap angka punya sumber dan tanggal. Yang dihitung sendiri berlabel EST, yang dugaan berlabel Hipotesis.
- Tidak ada peringkat resmi untuk "Top 100"; pemilihan per segmen dengan ukuran yang bisa dicek, dan caranya ditulis.
- Dampak kebijakan luar negeri yang diterapkan di Indonesia adalah perkiraan; asumsinya ditampilkan.
- Biaya sertifikasi memakai tarif resmi (mis. PP tarif PNBP) atau daftar harga lembaga, dengan tanggalnya. Tanpa sumber ditulis "tanya lembaganya".
- Maksimal lima agen bersamaan, satu pemilik per berkas. Migrasi produksi dan deploy dijalankan pemilik.

## Data publik yang sudah diambil (25 Des 2026)

Mentahannya belum masuk repo. Yang masuk hanya hasil olahan yang sudah diperiksa.

| Sumber | Isi | Untuk | Lisensi |
| --- | --- | --- | --- |
| IRENASTAT 2026 H2 | Kapasitas 224 negara dan wilayah, 11 kelompok teknologi, 2015, 2024, 2025 | P4, P5, P6, P20 | Nonkomersial dengan atribusi; jangan masuk produk berbayar |
| Ember, data tahunan | Produksi, kapasitas, emisi per negara, sejak 2000 | P5, P7, P20 | CC BY 4.0 |
| World Bank, WDI | 7 indikator, 26 negara dan 3 kawasan | P4, P5, P9 | CC BY 4.0 |
| World Bank, proyek | 79 proyek Indonesia dari pencarian "renewable"; perlu disaring | P4, P15 | CC BY 4.0 |
| Green Climate Fund | 394 proyek, 23 menyangkut Indonesia, banyak yang multinegara | P4, P15 | Belum diperiksa |
| Wikidata | 233 organisasi direktori, 587 perusahaan EBT, 137 pejabat Indonesia | P1, P18, P19 | CC0 |
| Wikimedia Commons | 18 foto: 14 domain publik, 4 CC BY-SA 4.0 | P18 | Per foto, kredit wajib untuk CC BY-SA |
| GLEIF | Nama resmi, negara, tanggal berdiri badan hukum | P19 | CC0, periksa ulang sebelum terbit |
| Open Library | Metadata buku per topik; banyak yang tidak relevan, dipilih tangan | P12 | Belum diperiksa |

Menolak akses otomatis atau minta kunci, tidak diakali: IDX, ADB, RISE (ESMAP), DOAB, OAPEN, IATI, Google Books (kuota habis).

## Pola dari rujukan "Import routes" (25 Des 2026)

Yang ditiru adalah susunannya: satu angka besar, satu peta, satu tabel, semuanya mengikuti pilihan periode yang sama. Pola ini dibuat sekali sebagai komponen `aliran`, lalu dipakai untuk:

| Pemakaian | Dari | Ke | Tebal garis |
| --- | --- | --- | --- |
| Barang rantai pasok (P22) | Negara asal | Indonesia, atau pelabuhan bila datanya ada | US$ atau ton |
| Ekspor nikel, sel, dan modul (P22) | Indonesia | Negara tujuan | US$ |
| Pendanaan EBT (P4) | Negara atau lembaga pemberi | Proyek atau provinsi | US$ |
| Investor dan pemilik proyek (P16) | Negara asal perusahaan | Provinsi proyek | MW |
| Biomassa untuk PLTU | Provinsi penghasil | PLTU | Ton |
| Listrik antarpulau | Pulau sumber | Pulau beban | MW, terpasang dan rencana |
| Kredit karbon (P11) | Proyek | Negara pembeli | Ton CO2e |

Aturan tampilan: warna tetap milik satu negara di peta dan tabel; aliran kecil disembunyikan dengan tombol, tidak dibuang dari total; garis diberi catatan skematis; klik garis atau baris membuka rincian perusahaan dan sumber. Data per aliran dicek dulu; pemakaian tanpa data tidak dibuat.

Ulasan isi semua halaman: `ULASAN-ISI.md`.

## Seribu informasi

Satu informasi = satu pertanyaan yang dijawab satu gambar, dengan angka, satuan, tahun, sumber, dan tautan. Baris tabel yang berbeda negaranya saja tidak dihitung sebagai informasi baru. Yang sudah tampil di situs juga tidak dihitung.

| Tema | Jumlah | Contoh pertanyaan |
| --- | --- | --- |
| Sumber daya dan potensi | 80 | Bulan apa surya paling lemah di tiap pulau? |
| Teknologi dan alat | 100 | Berapa daya modul terbaik tiap tahun? |
| Biaya dan harga | 80 | Berapa bagian bunga dalam harga listrik PLTS? |
| Sistem listrik dan jaringan | 80 | Jam berapa beban puncak tiap sistem? |
| Penyimpanan | 50 | Kapan baterai lebih murah dari PLTG pemuncak? |
| Pendanaan dan investasi | 80 | Siapa pemberi dana terbesar tiap tahun? |
| Rantai pasok dan perdagangan | 80 | Dari mana tiap komponen PLTS datang? |
| Kebijakan dan aturan | 80 | Berapa lama izin PLTP dari awal sampai operasi? |
| Perbandingan negara | 100 | Apa yang terjadi sebelum surya Vietnam melonjak? |
| Emisi, iklim, dan karbon | 60 | Berapa emisi per kWh tiap provinsi? |
| Lingkungan, lahan, dan air | 50 | Berapa hektare per MW tiap teknologi? |
| Sosial, kesehatan, dan akses | 50 | Berapa biaya kesehatan yang dihindari? |
| Pekerjaan dan keterampilan | 40 | Pekerjaan apa yang paling banyak dicari? |
| Rumah tangga dan UMKM | 40 | Alat apa yang paling boros di rumah? |
| Industri dan pusat data | 30 | Industri mana yang butuh panas rendah? |
| **Jumlah** | **1.000** | |

Cara kerjanya:

1. Tiap tema menulis daftar pertanyaan, lalu dicek kembarannya terhadap situs dan tema lain.
2. Pertanyaan yang tidak ada datanya diganti, bukan diisi taksiran.
3. Data masuk satu bentuk: `public/data/informasi/<tema>.json` berisi `{id, tanya, jawab, bentuk, satuan, titik, sumber, tanggal, label, tautan}`. Satu penggambar bersama membaca bentuknya (batang, garis, sebar, peta, donat, tangga, sankey, sebelum-sesudah), jadi tidak ada seribu grafik yang ditulis satu per satu.
4. Pemeriksa terpisah membuka sumber tiap angka. Yang tidak cocok dibuang.
5. Terbit per 100, masing-masing di halaman topiknya dan di galeri `/galeri` yang bisa dicari dan diekspor.
