# BP-08 Pedoman Mata Pemilik

| Nomor | Level | Revisi | Berlaku | Pemilik berkas |
| --- | --- | --- | --- | --- |
| BP-08 | Pedoman | 01 | 25 Des 2026 | Sesi induk |

Dibaca sebelum membuat atau mengubah layar, data, rute, migrasi, atau teks, dan dipakai lagi sebagai daftar periksa sebelum bilang selesai. Bentuknya meniru BP-08 Sistem Pabrik; isinya disarikan dari `docs/perencanaan/KEPUTUSAN-METI.md`, `docs/ATURAN-PEMILIK.md`, `docs/perencanaan/GAYA-TULIS.md`, `AGENTS.md`, dan uji di `tests/`. Rincian rupa ada di BP-07 `docs/buku-pegangan/bp-07-design-system.md`. Bila bertentangan: kata pemilik terbaru, lalu KEPUTUSAN-METI (butir E menang atas D dan K lama), lalu kode berjalan.

Cara membaca kode butir: awalan AP berarti butir di `docs/ATURAN-PEMILIK.md` (AP-K1, AP-D7, dan seterusnya). K, D, C, dan E tanpa awalan berarti butir di KEPUTUSAN-METI. Nomor yang sama di dua berkas itu berbeda isinya.

## 1. Dua belas hukum selera

Kutipan hanya yang sudah tertulis di dokumen repo. "Belum ada kutipan" berarti aturannya tertulis tanpa kalimat asli pemilik; kode di kurung menunjuk butirnya.

| No | Hukum | Kata pemilik | Diperiksa oleh |
| --- | --- | --- | --- |
| 1 | Angka bersumber dan bertanggal. Angka utama dari Kementerian ESDM, sumber lain pembanding bernama (E-15, E-36). Angka tanpa sumber tetap tampil dengan label (E-16); perkiraan bertanda EST, skor yang belum diuji berlabel Hipotesis (C-16). | "tidak ada angka tanpa sumber" (KEPUTUSAN D5) | `tests/angka_kunci.test.mjs`, `tests/basis_angka.test.mjs`, `tests/lembar.test.mjs`, `tests/hak.test.mjs`, `tests/umur-data.test.mjs` (umur dan status segar dihitung dari hari ini) |
| 2 | Satu angka satu rumah. Satu modul hitung untuk satu pertanyaan; semua layar membaca hasil yang sama (E-37, E-42). Yang bertentangan dipilih satu, sisanya pembanding. | Belum ada kutipan (AP-D9, E-37) | `tests/gerbang-konsistensi-data.test.mjs`, `tests/angka_kunci.test.mjs`, `tests/kurs-satu-sumber.test.mjs`, `tests/potong-data.test.mjs` |
| 3 | Tidak ada yang dempet, tidak ada ruang kosong. Antar kartu 16 sampai 24px, sisi kanan kepala halaman berisi, tanpa gulir mendatar di 375px (AP-T1 sampai T3, T25). | Belum ada kutipan (AP-T1, T3) | `tests/gerbang-kepala-halaman.test.mjs`, `tests/e2e-browser/asap.spec.mjs` |
| 4 | Tab, segmen, dan deretan pilihan ujung ke ujung, lebar item sama, isi rata tengah (AP-K1). Paling banyak enam tab per halaman (E-41). | Belum ada kutipan (AP-K1) | `tests/gerbang-ujung.test.mjs` |
| 5 | Grafik sungguhan yang bisa disentuh: sumbu, nilai tertulis, tooltip. Bukan baris teks, bukan batang progres (AP-G1 sampai G4). Bentuk dipilih menurut pesan; tanpa donat banyak irisan, sumbu ganda, atau radar (E-35). | Belum ada kutipan (AP-G1, G2, E-35) | `tests/gerbang-grafik-tooltip.test.mjs`, `tests/gerbang-tanpa-progress.test.mjs` |
| 6 | Semua saling menaut. Nama proyek, organisasi, orang, regulasi, provinsi membuka halamannya; profil punya panel Terkait; tiap halaman punya satu rumah di peta situs (E-05, E-41). | "agar ini bisa terintegrasi dengan semua sistem jadi bisa menjadi data yang terintegrasi atau berhubungan punya dampak" (KEPUTUSAN K22); "setiap halaman ada fungsinya, dibuat MECE" (ARSITEKTUR-INFORMASI) | `tests/gerbang-bertaut.test.mjs`, `tests/gerbang-tautan-internal.test.mjs`, `tests/gerbang-peta-situs.test.mjs`, `tests/gerbang-konsistensi-data.test.mjs` |
| 7 | Bahasa lugas tanpa gaya AI: fakta dulu, kata biasa, tanpa sanjungan, ajakan iklan, atau tanda pisah panjang; tanpa huruf kapital penuh; "energi terbarukan" (E-07). | Belum ada kutipan (AP-L1 sampai L5, GAYA-TULIS) | `tests/gerbang-tulisan.test.mjs`, `tests/gerbang-tanpa-kapital.test.mjs`, `tests/gerbang-tanpa-panah.test.mjs`, `tests/gerbang-istilah.test.mjs`, `tests/i18n-zh.test.mjs` |
| 8 | Tiga bahasa (Indonesia, Inggris, Mandarin). Semua teks antarmuka lewat `t("kunci")`; tidak ada kalimat tertanam di JS. | "Bisa dalam bahasa Indonesia dan bahasa inggris ya ada toggle nya" (KEPUTUSAN K8) | `tests/gerbang-i18n.test.mjs`, `tests/i18n-zh.test.mjs`, `tests/gabung-i18n.test.mjs` |
| 9 | Wajib login dan hak diperiksa di server. Rute tanpa sesi terdaftar (D19, D24); tiap sel matriks peran punya uji ditolak; akun admin hanya dibuat super (D26). | "1. Admin untuk buat email dll 2. RLS 3. Login" (K9); "batasi pembuatan admin ke super" (D26) | `tests/sesi.test.mjs`, `tests/hak.test.mjs`, `tests/hak-objek.test.mjs`, `tests/akun.test.mjs`, `tests/gerbang-cakupan-rute.test.mjs` |
| 10 | Cepat. Kontrol berubah seketika, kerja berat menyusul; data dimuat saat dibutuhkan (E-44); batas ukuran dan jumlah permintaan hanya boleh turun (E-21). | Belum ada kutipan (E-21, E-44, AP-K12) | `tests/bangun.test.mjs`, `tests/muat-malas.test.mjs`, `tests/anggaran-kinerja.test.mjs`, `tests/e2e-browser/anggaran.spec.mjs` |
| 11 | Seragam. Komponen dan token bersama (`public/inti/`); halaman baru meniru modul padanan; yang diubah komponennya, bukan satu layar. | "Gayanya tetap pakai gaya METI" (KEPUTUSAN K4) | `tests/seragam.test.mjs`, `tests/gerbang-kepala-halaman.test.mjs`, `tests/gerbang-kepala-kartu.test.mjs`, `tests/gerbang-paginasi.test.mjs`, `tests/gerbang-pilih.test.mjs`, `tests/gerbang-tipografi.test.mjs` |
| 12 | Tanpa jejak kerja internal di layar: cara memanen, nama berkas, "potret", "korpus", catatan untuk kurator (E-38). Diganti satu kalimat dari sisi pembaca. | Belum ada kutipan (E-38, K26) | `tests/gerbang-teks-internal.test.mjs`, `tests/tanpa-nama-berkas.test.mjs` |

### Celah antara hukum dan gerbangnya

Gerbang hanya menangkap yang ia baca. Yang berikut tetap diperiksa dengan mata.

| Hukum | Yang belum dijaga mesin |
| --- | --- |
| 1 | `tests/lembar.test.mjs` hanya lembar; angka di layar lain tidak dipindai satu per satu. Label E-16 juga tidak. |
| 3 | Dempet antar kartu dan kolom kosong di badan halaman. Uji hanya kepala halaman dan gulir mendatar. |
| 4 | Gerbang membaca CSS, bukan hasil di layar. Batas enam tab tidak dihitung. |
| 5 | Tooltip hanya diperiksa pada berkas yang cocok polanya. `KECUALI` di gerbang batang progres masih memuat beberapa berkas (baca daftarnya di uji itu). |
| 7 | `tests/gerbang-tulisan.test.mjs` hanya menahan pelanggaran supaya tidak bertambah (utang lama 36). Daftar "Dibaca orang" di GAYA-TULIS tidak dijaga. |
| 8 | Tidak ada uji bahwa setiap kunci `id.json` punya terjemahan `zh.json`; yang kosong jatuh ke Inggris. Pindai teks tertanam hanya pada JS layar baru, bukan berkas warisan direktori. |
| 10 | `uji:browser` tidak jalan di gerbang push lokal, hanya di CI (`.github/workflows/uji.yml`). |
| 12 | `tests/gerbang-teks-internal.test.mjs` hanya mencari beberapa frasa. Kata "potret" dan "korpus" tidak ditangkap. |

## 2. Memeriksa seperti pemilik

Buka layarnya di 1440, 1280, dan 375px, terang dan gelap, lalu jawab berurutan. Satu jawaban "tidak" berarti belum selesai.

1. Dalam lima detik, ketahuan halaman ini menjawab pertanyaan apa, dan angka jawabannya terlihat tanpa menggulir?
2. Setiap angka punya sumber, tanggal data, satuan, dan tingkat bukti yang bisa dibuka?
3. Angka yang sama di Beranda, daftar, peta, dan profil sama persis? Bila beda, ketahuan cakupan bedanya?
4. Tidak ada kartu menempel, menimpa, atau tingginya beda dengan tetangganya?
5. Tidak ada ruang kosong di kanan, kolom setengah kosong, atau blok tanpa isi?
6. Tab dan pilihan memenuhi lebar, sama besar, dan item terpilih jelas?
7. Data angka tampil sebagai grafik bila memang membandingkan atau bergerak, dengan sumbu dari nol untuk batang, dan bisa disentuh?
8. Setiap nama entitas membuka halamannya, dan dari sana ada jalan ke yang terkait?
9. Ada judul, kalimat, kolom, atau tombol yang bila dihapus tidak ada yang kehilangan?
10. Ada kalimat yang terdengar seperti iklan atau mesin, atau menceritakan cara kerja internal?
11. Ganti ke Inggris dan Mandarin: tidak ada teks tertinggal, terpotong, atau mendorong tata letak?
12. Saring, urutkan, pindah halaman, dan ganti provinsi: semua yang di bawahnya ikut berubah, seketika?
13. Data kosong, gagal muat, dan luring: tabel tetap tergambar, galat punya tombol Coba lagi, bukan layar putih?
14. Masuk sebagai anggota, kurator, wilayah, pengurus, admin, super, dan tanpa sesi: hanya haknya yang terlihat dan yang lain ditolak server?
15. Halaman sejenis punya cacat yang sama? Betulkan di komponennya sekalian.

## 3. Membaca permintaan pemilik

Contoh kalimat diambil dari `docs/perencanaan/KEPUTUSAN-METI.md`.

| Kata pemilik | Artinya |
| --- | --- |
| "Gas semua", "Oke gas", "Gas selesaikan" | Daftar yang baru dibahas disetujui. Kerjakan seluruhnya; yang tidak ada di daftar itu tidak ikut (lihat C-21). |
| "Lu tiru semuanya. Buat yang relevan" | Ambil pola dan isinya, saring yang tidak cocok dengan energi, sesuaikan gaya METI. |
| "ambil aja semua backbone dan codingnya tapi sesuaikan grand design METI" | Porting kode yang sudah ada, bukan menulis ulang. |
| "Cari semua infonya dan datanya dulu" | Riset dan data bersumber lebih dulu, baru bangun. |
| "Kembangkan jika ada yang lain menurut lu atau lu kategoriin sendiri" | Keputusan teknis dan pengelompokan boleh diambil, lalu dicatat di KEPUTUSAN bagian B. |
| "tombol dummy gausah" | Larangan khusus repo ini, menang atas aturan global. |
| "caranya gmana yah biar update terus" | Yang diminta mekanisme berkala, bukan sekali isi. |
| "Petanya miripin kaya yang Direktori Jaringan Kebencanaan" | Rujukan yang disebut adalah acuannya; buka dan tiru. |
| Teguran pendek berulang | Kesalahan terulang. Cari kenapa gerbang yang ada lolos, betulkan akarnya, pasang gerbang di giliran yang sama (AP-A7). |

## 4. Praktik terbaik tambahan

1. Urutan layar: jawaban singkat, angka kunci, grafik, daftar, metode, sumber (D6). Beranda: kondisi nasional, yang berubah minggu ini, peluang proyek (E-11).
2. Judul grafik menyebut temuan dan angkanya; keterangan menyebut cakupan, satuan, tahun, dan sumber.
3. Yang belum ada datanya ditulis apa adanya; nilai kosong di sel "-" bertooltip (AP-B12). Tidak ada nol palsu.
4. Tabel tetap tergambar saat kosong: kepala kolom plus satu baris keterangan (AP-B13). Semua tabel bisa diurutkan dan yang panjang berhalaman bernomor (AP-B4).
5. Kontrol berchrome berubah seketika; kerja berat lewat `nanti(fn)` dari `public/inti/umum.js`.
6. Konfirmasi tindakan yang tidak bisa diurungkan menyebut dampaknya (AP-K18).
7. Penolakan menyebut apa yang salah dan cara membetulkannya. Galat tidak memuat rincian teknis (AP-S7).
8. Kontras teks minimal 4,5:1 di terang dan gelap, sasaran sentuh 44px, ikon punya nama untuk pembaca layar.
9. Uji yang ditolak sama pentingnya dengan yang lolos. Perilaku D1, rute, dan migrasi diuji pada D1 lokal sungguhan (`tests/_bantu.mjs`), bukan mock.
10. Coba dengan data kosong, satu baris, ribuan baris, dan nama sangat panjang.
11. Tiap penyebutan regulasi punya unduhan PDF dan tautan sumber (AP-B6, `unduhRegHtml`).
12. Selesai berarti sudah dilihat sendiri di layar, bukan hanya uji hijau (AP-A6).

## 5. Yang tetap diputus pemilik

Pedoman ini menggantikan mata pemilik, bukan persetujuannya. Yang selalu ditanyakan:

1. Fitur, layar, tabel, atau rute yang tidak tertulis di paket perencanaan (aturan berhenti KEPUTUSAN-METI).
2. Membuka halaman atau data tanpa login, dan menambah rute publik (D24, E-30).
3. Migrasi D1 produksi dan unggah R2 produksi: dijalankan pemilik (`AGENTS.md`).
4. Mengubah atau menghapus data produksi, menggabung dua entitas tanpa bukti sama.
5. Hak, peran, tier, isi yang dikunci, dan besaran iuran.
6. Program yang mengikat organisasi: sertifikasi, kode etik, produk data berbayar (K25); pemakaian pemungutan suara untuk pemilihan pengurus (E-25).
7. Mengirim pesan ke luar, domain, akun layanan, dan kunci API (E-04, C-25).
8. Sumber bersyarat, lisensi, foto, dan logo di luar aturan C-13, C-15, C-24.
9. Pustaka luar baru (DESIGN-SYSTEM hanya mengizinkan MapLibre) dan selera baru yang belum pernah disinggung.
10. Aturan baru yang bertentangan dengan aturan lama (AP-A8).

Pertanyaan yang masih terbuka punya bawaan di KEPUTUSAN-METI bagian C; kerja jalan dengan bawaan itu.

### Belum diputus

- E-02 membuka ringkasan tanpa login, tetapi E-30 menyebut halaman terbuka baru berupa usulan dan gerbang masuk tidak berubah sampai pemilik memutuskan. Kode yang berjalan masih mengunci data di balik sesi (`tests/sesi.test.mjs` R15). Sampai dijawab, ikuti kode.

### Perlu dicek

- Bahasa Mandarin: KEPUTUSAN-METI hanya menyebut Indonesia dan Inggris (K8), dan `docs/perencanaan/gelombang-4/KEPUTUSAN.md` Q-24 memberi bawaan "disembunyikan". Kode berjalan sudah memuat `public/i18n/zh.json` dan `tests/i18n-zh.test.mjs`. Keputusan yang membukanya belum tertulis.

## 6. Gerbang otomatis

| Perintah atau berkas | Kapan | Isinya |
| --- | --- | --- |
| `npm run uji` | Saat mengerjakan (cukup berkas yang disentuh: `node --test tests/<nama>.test.mjs`) | Semua uji `node:test` di `tests/` dan `tests/e2e/` |
| `.githooks/pre-push` | Tiap push; dipasang `npm install` | Pindai rahasia, lalu uji yang tersentuh pada salinan bersih (`scripts/agents/uji-pilih.mjs`). Paksa penuh: `UJI_PENUH=1 git push` |
| `.github/workflows/uji.yml` | Tiap push dan PR | `npm run uji`, lalu `npm run uji:browser` |
| `npm run uji:browser` | Saat menyentuh layar | Asap semua halaman (galat peramban, teks rusak, gulir di 375px) dan anggaran muat |
| `npm run dorong` | Terbit | Samakan dengan GitHub, tahan bila migrasi belum diterapkan, dorong, periksa situs (`scripts/agents/dorong.sh`) |
| `npm run uji:live` | Sesudah tayang | Belum lulus berarti belum tayang (`AGENTS.md`) |
| `node scripts/mesin/periksa_tulisan.mjs` | Saat menulis teks | Daftar pelanggaran GAYA-TULIS; gerbangnya `tests/gerbang-tulisan.test.mjs` |
| `tests/buku-pegangan.test.mjs` | Ikut `npm run uji` | Buku ini: halaman, modul, skrip, dan berkas yang dirujuk masih ada |
| `.github/workflows/rilis.yml` | Push ke `main`, hanya bila `RILIS_AKTIF` bernilai `true` | Uji, terbit, uji asap live, mundur bila rusak |

Teguran baru: catat aturannya, pasang uji yang menolak pelanggarannya di giliran yang sama, lalu perbarui tabel bab 1. Ambang dan batas tidak dinaikkan untuk meloloskan kerja sendiri. `tests/buku-pegangan.test.mjs` memastikan berkas yang disebut ada, tetapi tidak memastikan uji itu sungguh memeriksa hukumnya; baca isinya sebelum menambahkannya ke tabel.

## 7. Daftar periksa sebelum bilang selesai

Selalu: uji yang tersentuh hijau (dijalankan, bukan dikira), 15 pertanyaan bab 2 untuk yang terlihat, tidak ada rahasia atau data pribadi (repo publik), dan laporan menyebut apa yang belum tayang.

### 7.1 Halaman baru

1. Tertulis di paket perencanaan atau diminta pemilik; modul padanan yang ditiru sudah disebut.
2. Terdaftar tepat satu kali di `public/inti/peta_situs.js` (`tests/gerbang-peta-situs.test.mjs`).
3. `<h1>` di dalam `.jm-kh` dengan eyebrow berikon dan sisi kanan berisi; kartu berkepala exhibit.
4. Memakai `public/inti/tema.css` dan komponen `public/inti/`; utang di `tests/seragam.json` tidak naik.
5. Keadaan memuat, kosong, galat, dan luring; CSP tanpa inline (`tests/gerbang-layar-statis.test.mjs`).
6. Terlindung sesi; panel Terkait bila halaman profil.
7. `npm run uji:browser` lulus; waktu muat diukur dan dilaporkan bersama rekomendasinya.
8. Alur desain `AGENTS.md` bagian 5 jalan (lihat, audit, tinjau terpisah).
9. Bloknya ada di `docs/buku-pegangan/bp-03-katalog-halaman.md` (`tests/buku-pegangan.test.mjs`).

### 7.2 Data baru

1. Sumber dibuka sendiri, beralamat, bertanggal periksa, berlabel tingkat bukti (D5).
2. Cara panen sesuai aturan: robots, jeda, berhenti di 403 atau 429, tanpa data pribadi (AP-D7, K21).
3. Lisensi boleh dipakai; daftar tolak dihormati (D14).
4. Masuk lewat pipa di `scripts/pipa/`, bukan diketik di layar; potret dibangun ulang dan sama dengan keluaran skrip.
5. Terhubung ke entitas yang ada; tidak membuat kembar (`tests/gerbang-data-kembaran.test.mjs`, `tests/gerbang-konsistensi-data.test.mjs`).
6. Angka yang sudah ada tidak mendapat rumah kedua.
7. Tidak ada catatan kerja di kolom yang tampil.

### 7.3 Rute baru

1. Sesi dan peran diperiksa di server lewat `src/hak.js`; input divalidasi.
2. Terdaftar di daftar `diuji` pada `tests/e2e/cakupan.json` (daftar `belum` tidak boleh bertambah), dengan uji peran benar dan peran salah DITOLAK.
3. Rute tulis: tamu ditolak, ada jejak, tidak ada efek saat ditolak.
4. Rute tanpa sesi: disetujui pemilik, masuk D24 dan bagian `publik`, berbatas laju.
5. Rute lama yang diganti dialihkan 301, bukan 404 (E-06).
6. Modul `src/` baru dicatat di `docs/buku-pegangan/bp-10-operasi-dan-infrastruktur.md` (`tests/buku-pegangan.test.mjs`).

### 7.4 Migrasi

1. Berkas baru bernomor berikutnya di `migrations/`; yang sudah jalan tidak disunting.
2. Hash migrasi sebelumnya ditambahkan ke `BEKU` di `tests/migrasi-beku.test.mjs`.
3. Status berCHECK, aman dijalankan pada data lama, diuji pada D1 lokal termasuk yang DITOLAK.
4. Sel `hak.js` dan uji hak untuk tabel baru.
5. Tidak diterapkan ke produksi oleh agent. Ikuti `docs/perencanaan/OPERASIONAL.md` bagian (d); `npm run dorong` menahan push sebelum diterapkan.

### 7.5 Teks

1. Ditulis lewat berkas JSON kecil lalu digabung `scripts/mesin/gabung_i18n.mjs`, bukan menyunting kamus langsung (`docs/perencanaan/PROGRAM-24-DES.md`).
2. Tiga bahasa, parameter `{x}` sama; teks awal HTML sama dengan `id.json`.
3. Fakta dulu, satu hal satu nama, tidak mengulang judul, ketidakpastian ditulis sekali.
4. `node scripts/mesin/periksa_tulisan.mjs`: temuan pada teks yang disentuh dibereskan.
5. Dilihat di layar 375px pada ketiga bahasa.
