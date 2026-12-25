# BP-07 Design System Platform Jaringan METI

| Nomor | Level | Revisi | Berlaku | Pemilik berkas |
| --- | --- | --- | --- | --- |
| BP-07 | Pedoman | 01 | 25 Des 2026 | `public/inti/` |

Buku ini dipakai saat membuat atau merombak layar. Isinya token, elemen, blok, pola halaman, dan resep yang sudah ada di kode, berikut cara memanggilnya. Bentuknya meniru BP-07 Sistem Pabrik. Bila buku ini beda dengan kode, kode yang benar dan buku ini diperbaiki. `docs/perencanaan/DESIGN-SYSTEM.md` versi 7 Nov memuat alasan awal; bagian token dan komponennya sudah tertinggal dari kode.

## 0. Aturan induk

1. Layar baru memakai token `public/inti/tema.css` dan komponen `public/inti/`. Tidak membuat palet, huruf, atau kelas kartu, tombol, tab, dan pil sendiri. `tests/seragam.json` mencatat utang CSS dan batasnya hanya boleh turun.
2. Tanpa kerangka kerja dan tanpa langkah bangun untuk menulis layar: HTML, CSS, dan ES module biasa.
3. CSP menolak skrip dan gaya sebaris (`public/_headers`: `script-src 'self'; style-src 'self'`). Jangan menulis atribut `style=""` atau `onclick=""` di HTML rakitan. Ukuran dinamis lewat atribut SVG, kelas, atau `el.style.setProperty` dari JS.
4. Semua teks data yang masuk `innerHTML` lewat `esc()`. Fungsi yang namanya berakhiran `Html` mengembalikan HTML yang sudah aman; argumen berakhiran `Html` wajib sudah aman dari pemanggil. Dijaga `tests/gerbang-innerhtml.test.mjs`.
5. Semua teks antarmuka lewat `t("kunci")` di tiga bahasa (bagian 8).
6. Kontrol berchrome (tab, pil, paginasi, urut, saringan) berubah tampilannya seketika; kerja berat menyusul lewat `nanti(fn)` dari `/inti/umum.js`.
7. Semua tabel bisa diurutkan, semua daftar panjang berhalaman bernomor, semua grafik punya tooltip.

## 1. Token

Sumber tunggal: blok `:root` di `public/inti/tema.css`. Hex hanya boleh ada di berkas itu. Ada tiga tempat nilai gelap: `@media (prefers-color-scheme:dark)` untuk `:root:not([data-theme="light"])`, `:root[data-theme="dark"]`, dan dua blok itu wajib sama persis (`tests/seragam.test.mjs`). `/tema.js` memasang `data-theme` dari `localStorage` kunci `jm-tema` sebelum cat pertama. Kolom Gelap berisi "sama" bila blok gelap tidak menimpanya.

### 1.1 Warna merek

| Token | Terang | Gelap | Dipakai untuk |
| --- | --- | --- | --- |
| `--meti-navy` | `#0A5C47` | sama | Hijau tua logo; dasar mode kontras tinggi |
| `--meti-petrol` | `#1E7FA8` | sama | Biru petrol logo; gradien kaki |
| `--meti-teal` | `#12896B` | sama | Teal logo. Bukan warna teks |
| `--meti-cyan` | `#4AA9E0` | sama | Biru langit logo; isian dan gradien |
| `--meti-lime` | `#9DC94F` | sama | Lime logo; garis aksen kaki dan teks di atas hijau tua |
| `--meti-cloud` | `#F2F8F5` | sama | Latar kanvas kartu anggota (`public/kta_kartu.js`) |
| `--meti-oranye` | `#C55A11` | sama | Oranye pelengkap; direktori dan mode kontras |
| `--brand` | `#0A5C47` | `#0B3D31` | Pita kepala, thead tabel, latar kaki |
| `--brand2` | `#12896B` | `#12896B` | Ujung gradien `--brand` |
| `--on-brand` | `#FFFFFF` | sama | Teks di atas `--brand` |
| `--accent` | `#00705A` | `#4FD3AD` | Teks, tautan, ikon aktif, tombol utama |
| `--accent-isi` | `#108569` | `#12896B` | Isian aksen (batang grafik sorot). Bukan warna teks |
| `--on-accent` | `#FFFFFF` | `#020A08` | Teks di atas `--accent` dan `--accent-isi` |
| `--sorot` | `#9DC94F` | sama | Sorotan lime di beranda, radar, berita |
| `--kaki-bg` | `#06261D` | `#041912` | Latar kaki situs |

### 1.2 Permukaan, garis, teks

| Token | Terang | Gelap | Dipakai untuk |
| --- | --- | --- | --- |
| `--paper` | `#FFFFFF` | `#0E1A17` | Latar halaman |
| `--surface` | `#F2F8F5` | `#14241F` | Latar redup, baris selang-seling, kerangka muat |
| `--card` | `#FFFFFF` | `#14241F` | Kartu, dialog, isian |
| `--soft-biru` | `#E3F3FA` | `#153A4A` | Latar lembut biru |
| `--soft-hijau` | `#E2F3EC` | `#123A2F` | Latar lembut hijau: hover baris, eyebrow, kepala halaman |
| `--akun-isi` | `#E4F3EE` | `#153A4A` | Isian lembut akun, juga kalender dan bidang |
| `--akun-krem` | `#FBF1DC` | `#3A2E1C` | Latar krem (tentang, konsultasi, direktori) |
| `--akun-biru` | `#BFE3F4` | `#1E5E78` | Terdefinisi, belum ada pemakainya |
| `--line` | `#D3E3DC` | `#25403A` | Garis kartu dan pemisah |
| `--line-cell` | `#DCE9E3` | `#25403A` | Garis sel tabel |
| `--line-ctl` | `#667C73` | `#7E9A8F` | Garis isian, tombol, pil pilih |
| `--ink` | `#0E1B17` | `#E8F2EE` | Teks isi |
| `--ink2` | `#46594F` | `#A7BDB4` | Teks bantu |
| `--head` | `#0B3D31` | `#FFFFFF` | Judul dan angka besar |
| `--ic` | `var(--ink2)` | sama | Warna ikon netral |
| `--hitam` | `black` | sama | Hitam mutlak: kontras tinggi dan cetak |
| `--putih` | `white` | sama | Putih mutlak: kontras tinggi dan cetak |
| `--fokus` | `#1E7FA8` | `#5BB8EC` | Cincin `:focus-visible` |

### 1.3 Keadaan

| Token | Terang | Gelap | Dipakai untuk |
| --- | --- | --- | --- |
| `--ok` / `--ok-bg` | `#066B52` / `#E2F3EC` | `#4FD3AD` / `#123A2F` | Berhasil, berlaku, resmi |
| `--warn` / `--warn-bg` | `#A8480A` / `#FBEBDD` | `#F2955A` / `#3A2616` | Perlu perhatian, diubah, label media |
| `--bad` / `--bad-bg` | `#B3261E` / `#FBE7E5` | `#FF8A80` / `#3A1B19` | Galat, aksi merusak, dicabut |
| `--info` / `--info-bg` | `#186C90` / `#E3F3FA` | `#5BB8EC` / `#153A4A` | Netral berinformasi, pil bawaan |

Status tidak pernah hanya warna: selalu ada teks, dan bila bisa ikon.

### 1.4 Data dan grafik

| Token | Terang | Gelap | Dipakai untuk |
| --- | --- | --- | --- |
| `--data1` | `#0A5C47` | `#5BB8EC` | Seri 1 (kelas `.an-s0`) |
| `--data2` | `#12896B` | `#4FD3AD` | Seri 2 (`.an-s1`), label EST |
| `--data3` | `#4AA9E0` | `#B3DB6E` | Seri 3 (`.an-s2`), label Hipotesis |
| `--data4` | `#9DC94F` | `#9FB8AE` | Seri 4 (`.an-s3`), label Turunan |
| `--data5` | `#1E7FA8` | `#3E9BCB` | Seri 5 (`.an-s4`) |
| `--data6` | `#D08A2A` | `#E0A24A` | Seri 6 (`.an-s5`) |
| `--data-teks` | `#0E1B17` | sama | Teks gelap di atas `--data3` dan `--data4` (`public/analisis/kartu.css`) |
| `--isi-data` | `var(--brand)` | `var(--accent)` | Isi peta, batang, garis data. Di gelap `--brand` menyatu dengan kartu |

Kelas `.an-s6` memakai `--line-ctl` sebagai abu konteks. Tingkat peta panas `.an-h0` sampai `.an-h5` memakai campuran 0, 10, 19, 28, 38, 47 persen.

### 1.5 Warna topik dan teknologi

| Token | Terang | Gelap | Topik |
| --- | --- | --- | --- |
| `--tp-surya` | `#D99A06` | `#F2B632` | Surya |
| `--tp-bayu` | `#2B8FC7` | `#5BB8EC` | Angin |
| `--tp-hidro` | `#1F5FA8` | `#6E9FE0` | Air |
| `--tp-panas` | `#C2410C` | `#F2955A` | Panas bumi |
| `--tp-bio` | `#4D8B1F` | `#8BC34A` | Bioenergi |
| `--tp-sampah` | `#7A5A2E` | `#C9A06A` | Sampah jadi energi |
| `--tp-simpan` | `#6D4BB5` | `#A98BEB` | Penyimpanan |
| `--tp-nuklir` | `#B3261E` | `#FF8A80` | Nuklir |
| `--tp-hidrogen` | `#0E8C8C` | `#4FD3D3` | Hidrogen |
| `--tp-jaringan` | `#475569` | `#94A3B8` | Jaringan listrik |
| `--tp-kebijakan` | `#0A5C47` | `#4FD3AD` | Kebijakan |
| `--tp-industri` | `#8A3FA0` | `#CE93D8` | Industri |
| `--tp-biaya` | `#B8860B` | `#E6C04A` | Pembiayaan dan biaya |
| `--tp-adil` | `#C2185B` | `#F48FB1` | Transisi adil |
| `--tp-karbon` | `#3F4F45` | `#A7BDB4` | Karbon |
| `--tp-listrik` | `#0277BD` | `#4FC3F7` | Elektrifikasi |
| `--tp-efisiensi` | `#2E7D32` | `#81C784` | Efisiensi |

Pakai lewat kelas `.jm-tek-<kode>` yang mengisi `--tk`, atau `pilTek(kode)`. Jangan menulis hex topik di CSS modul.

### 1.6 Tingkat (lencana jenjang), media sosial, hiasan

| Token | Terang | Gelap | Dipakai untuk |
| --- | --- | --- | --- |
| `--lg-diamond` | `#BFE6F7` | `#1F5F80` | Jenjang diamond |
| `--lg-platinum` | `#CBD5E1` | `#44566B` | Jenjang platinum |
| `--lg-ruby` | `#F4B6C0` | `#7A2C3C` | Jenjang ruby |
| `--lg-gold` | `#F3D27A` | `#7A5C12` | Jenjang gold |
| `--lg-silver` | `#DDE3E8` | `#4D5A62` | Jenjang silver |
| `--lg-bronze` | `#E3B48C` | `#7A4A24` | Jenjang bronze |
| `--lg-ink` | `#1B2623` | `#FFFFFF` | Teks di atas warna jenjang |
| `--sos-youtube` | `#c4302b` | sama | Warna merek YouTube |
| `--sos-instagram` | `#c13584` | sama | Warna merek Instagram |
| `--sos-facebook` | `#1877f2` | sama | Warna merek Facebook |
| `--sos-linkedin` | `#0a66c2` | sama | Warna merek LinkedIn |
| `--batik-pola` | SVG kawung 40px | sama | Topeng pola batik (`.jm-batik`, kaki) |
| `--batik-pudar` | gradien pudar ke bawah | sama | Topeng pudar; `.jm-batik-rata` menggantinya jadi rata |
| `--batik` | `currentColor` | sama | Warna pola |
| `--batik-op` | `.1` | sama | Kepekatan pola |
| `--pendar` | cincin dan bayangan biru | sama | Sorot lembut (konsultasi, istilah) |

### 1.7 Bayangan, sudut, ukuran

| Token | Terang | Gelap | Dipakai untuk |
| --- | --- | --- | --- |
| `--shadow` | `0 2px 14px rgb(10 60 45/.08)` | `0 2px 14px rgb(0 0 0/.35)` | Kartu |
| `--shadow-lg` | `0 8px 28px rgb(10 60 45/.16)` | `0 8px 28px rgb(0 0 0/.5)` | Dialog, popover, kartu terangkat |
| `--r-sm` | `10px` | sama | Isian, ubin kecil |
| `--r` | `14px` | sama | Kartu, gulir tabel |
| `--r-lg` | `16px` | sama | Exhibit, dialog, kepala halaman |
| `--r-pil` | `999px` | sama | Tombol, pil, cari |
| `--top` | `60px` | sama | Tinggi kepala; `top` subnav dan `scroll-margin` |
| `--maks` | `1600px` | sama | Lebar isi maksimum |
| `--gut` | `16px`; `24px` mulai 600; `32px` mulai 1000 | sama | Jarak tepi halaman |
| `--gap` | `12px` | sama | Jarak antar kartu |
| `--target` | `44px` | sama | Tinggi sentuh minimum |
| `--tepi` | `max(12px, (100vw - --maks)/2 + --gut)` | sama | Panel di atas peta selebar layar rata dengan tepi isi |

### 1.8 Huruf

Keluarga: `--display` (judul) dan `--font` (isi) sama-sama Inter yang dihosting sendiri (`/fonts/inter-{400,500,600,700}.woff2`), dengan cadangan Arial, system-ui, lalu huruf CJK sistem untuk Mandarin. Angka memakai `tabular-nums`.

| Token | Dasar | Mulai 768 | Huruf besar (dasar / 768) | Sangat besar (dasar / 768) | Peran |
| --- | --- | --- | --- | --- | --- |
| `--t-raksasa` | `clamp(52px,6.4vw,92px)` | sama | tetap | tetap | Satu angka utama per halaman |
| `--t-display` | 30px | 44px | 34 / 50 | 39 / 56 | h1 kepala halaman, angka ubin |
| `--t-h1` | 24px | 32px | 27 / 37 | 31 / 41 | h1 |
| `--t-h2` | 18px | 22px | 21 / 25 | 23.5 / 28 | h2, judul exhibit |
| `--t-h3` | 17px | sama | 19.5 | 22 | h3, lead |
| `--t-angka` | 28px | 40px | 32 / 46 | 36 / 52 | Angka sorot kartu |
| `--t-body` | 15px | sama | 17 | 19.5 | Isi |
| `--t-tombol` | 13px | sama | 15 | 17 | Tombol, tab, label |
| `--t-kecil` | 12.5px | sama | 14.5 | 16 | Bantu, sumber, pil |
| `--t-label` | 12px | sama | 13 | 14.5 | Label kecil, label sel ponsel |
| `--t-th` | 14px | sama | 16 | 18 | Kepala tabel |
| `--t-masukan` | 16px | sama | 18 | 21 | Isian (mencegah zoom iOS) |
| `--t-presentasi` | `clamp(30px,4.4vw,64px)` | sama | tetap | tetap | Mode presentasi |

| Token | Nilai | Dipakai untuk |
| --- | --- | --- |
| `--lh-judul` | 1.2 | Judul dan angka |
| `--lh-rapat` | 1.35 | Sel, label, pil dua baris |
| `--lh-isi` | 1.5 | Paragraf |
| `--ls-label` | .08em | Jarak huruf label (tur, ontologi, ringkasan) |

Aturan: CSS lain tidak menulis `font-size` literal (`tests/gerbang-tipografi.test.mjs`); tanpa `text-transform:uppercase` atau small-caps (`tests/gerbang-tanpa-kapital.test.mjs`). Ukuran huruf besar diatur `public/inti/baca.css`, dipilih lewat tombol di kaki (`bacaHtml`, `pasangBaca` di `/inti/baca.js`, kunci `jm-huruf`). Mode kontras tinggi (`data-kontras="tinggi"`, kunci `jm-kontras`) menimpa token warna di berkas yang sama.

### 1.9 Token per elemen

Token ini punya nilai bawaan di `:root` dan sengaja ditimpa per elemen oleh CSS modul atau JS. Jangan pakai sebagai warna global.

| Token | Bawaan | Dipakai untuk |
| --- | --- | --- |
| `--kemajuan` | 0 | Garis kemajuan gulir di dok `.jm-rel` |
| `--h`, `--w` | 0% | Tinggi dan lebar batang yang dipasang dari JS |
| `--a`, `--b` | 0% | Dua titik ujung (peluang) |
| `--x` | 50% | Posisi penanda |
| `--tk`, `--tc`, `--ref` | `var(--accent)` | Warna teknologi, warna topik, warna acuan |
| `--sk` | `var(--ink2)` | Warna status proyek (`.jm-st-*`) |
| `--nk` | 3 | Jumlah kolom (topik, tentang) |

Gelap: semuanya sama.

## 2. Aturan rupa yang dijaga

| Aturan | Penjaga |
| --- | --- |
| Kontras teks minimal 4,5:1, terang dan gelap | `tests/gerbang-kontras-token.test.mjs`, `tests/gerbang-aksesibilitas-dasar.test.mjs` |
| Blok gelap kembar, hex gelap punya pasangan terang | `tests/seragam.test.mjs` |
| Utang warna literal, hex, font literal, breakpoint, kartu, tombol, tab, pil hanya turun | `tests/seragam.json` |
| Tanpa gaya progress bar (batang isi di atas lintasan abu) | `tests/gerbang-tanpa-progress.test.mjs` |
| Tanpa garis bawah pada tautan diam | `tests/gerbang-tanpa-garis-bawah.test.mjs` |
| Tanpa panah teks; "Lihat semua" memakai `lihatSemuaHtml` | `tests/gerbang-tanpa-panah.test.mjs` |
| Kepala halaman standar, sisi kanan terisi | `tests/gerbang-kepala-halaman.test.mjs` |
| Kartu konten berkepala exhibit | `tests/gerbang-kepala-kartu.test.mjs` |
| Paginasi hanya `paginasiHtml`, tanpa "Tampilkan lagi" | `tests/gerbang-paginasi.test.mjs` |
| Ikon menu unik dan ada | `tests/gerbang-ikon-nav.test.mjs` |
| Tooltip grafik | `tests/gerbang-grafik-tooltip.test.mjs` |

### 2.1 Titik lebar layar

Baku (SR-008): min-width 480, 600, 640, 768, 900, 1000, 1100, 1200; max-width satu kurangnya (479, 599, 639, 767, 899, 999, 1099, 1199). CSS lama masih memakai 760, 420, 1023, 1279, 1440, 1600; jangan ditambah.

| Lebar | Yang berubah |
| --- | --- |
| sampai 599 | Kepala exhibit satu kolom, `--gut` 16px |
| sampai 639 | Ubin kepala dua kolom, menu aksi jadi lembar bawah |
| sampai 760 | `.jm-saring` dua kolom; cari, hapus, dan anak terakhir yang genap selebar baris |
| sampai 767 | Tabel berlabel jadi kartu, kolom `.jm-no` disembunyikan, `perLayar()` membatasi 8 baris, `ringkasPonsel` aktif |
| 768 ke atas | Token judul dan angka membesar; `.jm-tab` membagi lebar sama rata |
| 1000 ke atas | Kepala halaman dua kolom, `--gut` 32px |
| 1600 ke atas | Dok bagian `.jm-rel` tampil, bila halaman punya tiga bagian atau lebih |

Di luar rentang itu `.jm-saring` berkisi `minmax(220px,2fr)` lalu kolom 170px.

## 3. Elemen

### 3.1 Ikon: `ikon(nama, ukuran)`

Di `/inti/umum.js`. Sprite `public/img/ikon.svg`, id `i-<nama>`. Bawaan 20px, `aria-hidden`.

```js
ikon("unduh")        // 20px
ikon("lonceng", 24)
```

Ikon teknologi berwarna terpisah: `ikonTek(kode)` dan `IKON_TEK` di `/inti/ikon_tek.js` (surya, bayu, hidro, panas-bumi, bioenergi, biomassa-sampah, nuklir, penyimpanan, hidrogen, laut, jaringan, kebijakan, industri, pembiayaan, transisi-adil, karbon, elektrifikasi, efisiensi). Ikon status proyek: `ikonStatus(kode)`.

Daftar id sprite, dikelompokkan menurut pemakaian (cara menghitung ulang: `grep -o '<symbol id="[^"]*"' public/img/ikon.svg | wc -l`):

| Kelompok | Id (tanpa `i-`) |
| --- | --- |
| Rangka dan navigasi | burger, tutup, silang, tema, bahasa, masuk, keluar, beranda, panah-kiri, panah-kanan, balik, kompas, globe |
| Aksi | cari, cari2, info, peringatan, centang, tanya, salin, tambah, ubah, blokir, kunci, unduh, unggah, bagikan, tautan, sambung, kutip, suka, diskusi, lonceng, putar |
| Berkas dan media | pdf, csv, xlsx, gambar, video, kamera, mikrofon, buku, kamus, kartu, qr, presentasi, teks |
| Daftar dan data | daftar, daftar2, tabel, grafik, analisis, insight, ringkasan, banding, linimasa, metode, kalkulator, kajian, jenis, tahun, status, topik, tingkat, jejak, survei, sasaran |
| Orang dan lembaga | orang, direktori, gedung, perisai, parlemen, wisuda, akademi, koper, tag, bendera, tiket, bintang, berlian, mahkota, piala, medali, lencana |
| Kegiatan dan waktu | kalender, kalender-bintang, jam, berita, siaran |
| Tempat | peta, lokasi, wilayah, denah, asean, kawasan, desa, menara |
| Kebijakan dan ekonomi | regulasi, palu, lelang, transaksi, karbon, industri, proyek, rantai, kapal, daur, labu, beliung |
| Energi | petir, sistem-listrik, air-energi, energi-baru, bioenergi, hidrogen, baterai, mobil, colokan, pabrik, pltu, hidro, panas-bumi, panel-surya, sampah-energi, nuklir, angin, gas, tek-surya, tek-panas, tek-bio, tek-listrik |
| Kontak dan sosial | surel, facebook, x, linkedin, whatsapp, youtube, telegram |
| Perangkat | laptop, ponsel, tablet |

Ikon yang tampil di menu harus unik (`public/inti/peta_situs.js`).

### 3.2 Dasar teks dan data: `/inti/umum.js` dan `/i18n.js`

| Fungsi | Cara panggil | Kapan |
| --- | --- | --- |
| `esc(s)` | `esc(r.nama)` | Semua teks data ke HTML. Juga mengubah tanda pisah panjang jadi "-" |
| `api(jalur, { metode, badan, signal })` | `await api("/api/saran", { metode: "POST", badan: { isi } })` | Semua panggilan server; melempar `GalatApi` berisi `kode`. GET yang gagal sesaat diulang sekali, tulis tidak pernah |
| `galatTeks(kode)` | `galatTeks(e.kode)` | Kalimat galat dari kamus, tidak pernah pesan mentah server |
| `nanti(fn)` | `nanti(() => gambar())` | Kerja berat sesudah satu bingkai tercat |
| `debounce(fn, ms = 120)` | `debounce(cari)` | Ketikan pencarian |
| `rupiah(n, { ringkas, desimal })` | `rupiah(2500000000, { ringkas: true })` | Satu pintu format rupiah; hasilnya teks, tetap `esc` |
| `judulHuruf(v)` | `judulHuruf(judul)` | Judul Kapital Tiap Kata jadi huruf kalimat |
| `amanKe(ke)` | `location.href = amanKe(ke)` | Tujuan pengalihan dari parameter |
| `fotoBerita(peta, id)` | `fotoBerita(peta, b.id)` | Alamat foto berita lewat Worker |
| `angka(n, { desimal })` | `angka(mw, { desimal: 1 })` | Semua angka tampil; null jadi "-" |
| `tanggal(s, { gaya })` | `tanggal("2026-12-25", { gaya: "panjang" })` | Semua tanggal; masukan `YYYY-MM-DD` |
| `tanggalDariUnix(u)`, `jam(u)` | `jam(b.waktu)` | Waktu server, zona WIB |

`toLocaleString` dan `toLocaleDateString` dilarang di luar `public/i18n.js`.

### 3.3 Tombol: `.jm-tbl`

Tinggi minimum `--target` (44px), sudut pil, garis `--line-ctl`, huruf 600.

```html
<button type="button" class="jm-tbl">Batal</button>
<button type="submit" class="jm-tbl jm-tbl-utama">Simpan</button>
<button type="button" class="jm-tbl jm-tbl-bahaya">Hapus</button>
<a class="jm-tbl jm-tbl-kecil" href="/proyek">Buka daftar proyek</a>
```

| Kelas | Arti |
| --- | --- |
| `.jm-tbl-utama` | Satu aksi utama per kelompok; isi `--accent` |
| `.jm-tbl-bahaya` | Aksi merusak; garis dan teks `--bad` |
| `.jm-tbl-kecil` | Di dalam kartu atau bilah; huruf `--t-tombol` |
| `[disabled]`, `[aria-busy="true"]` | Redup .6; pasang saat mengirim |

Label menyebut hasilnya ("Buka daftar proyek"), bukan "Jelajahi". Ikon di depan teks: `ikon(nama, 16)` atau 18. Tombol ikon di kepala: `.iconbtn`, wajib `aria-label` dan `title`. "Lihat semua" memakai `lihatSemuaHtml`, bukan tombol.

### 3.4 Pil dan label

| Elemen | Cara panggil | Arti |
| --- | --- | --- |
| `.jm-pil` | `<span class="jm-pil jm-pil-ok">Berlaku</span>` | Status umum: tanpa varian = info, `-ok`, `-warn`, `-bad` |
| `pilTek(kode)` | `pilTek("surya")` | Pil teknologi berikon; kode kosong jadi "-" |
| `pilTekTaut(kode)` | `pilTekTaut("surya")` | Sama, bertaut ke `/teknologi/<kode>`. Jangan di dalam `<a>` lain |
| `pilStatus(kode)` | `pilStatus("konstruksi")` | rencana, izin, pendanaan, konstruksi, beroperasi, ditunda, dibatalkan, tidak-diketahui |
| `buktiHtml(kode, opsi)` | `buktiHtml("est", { sumber, tanggal, cara, tag: "span" })` | Tingkat bukti, `/inti/bukti.js` |
| `estPil(o)`, `hipPil(o)` | `estPil()` | Pintasan EST dan Hipotesis |
| `buktiAtau(kode, cadanganHtml, o)` | `buktiAtau(r.tingkat, pilSendiri)` | Kosakata halaman yang lebih kaya |

Kode bukti: `resmi`, `media`, `est`, `hipotesis` atau `hip`, `kata-pihak`, `kajian` atau `via-pihak-ketiga`, `tinjau`, `turunan`. Tiap label punya ikon, warna, dan tooltip (arti, sumber, tanggal, cara hitung, tautan `/metode#tingkat-bukti`). Opsi `lapor: { entitas, id, nama, kolom, nilai }` menambah aksi koreksi. `pasangBukti()` sudah dipanggil `kepala.js`. Pakai `tag: "span"` bila label berada di dalam tautan atau tombol.

### 3.5 Isian dan formulir

| Kelas | Arti |
| --- | --- |
| `.jm-medan` | Label di atas isian |
| `.jm-isian`, `.jm-pilih` | Input, textarea, select; tinggi 44, sudut `--r-sm` |
| `.jm-bantu` | Keterangan kecil |
| `.jm-cek` | Kotak centang berlabel, 20px |
| `.jm-form`, `.jm-form-grid` | Susunan formulir |

```html
<div class="jm-medan">
  <label for="nama" data-i18n="x.nama">Nama</label>
  <input id="nama" class="jm-isian" maxlength="160">
</div>
```

Jangan menulis formulir dialog dengan tangan; pakai `borang.js`:

```js
import { jendelaBorang, medanHtml, bacaBorang, kirimBorang, batangHtml } from "/inti/borang.js";

jendelaBorang({
  judul: t("x.tambah"), tombol: t("jm.simpan"),
  medan: [{ nama: "judul", label: "x.judul", jenis: "teks", wajib: true, maks: 160 }],
  kirim: (d) => api("/api/x", { metode: "POST", badan: d }),
});
```

`medan`: `{ nama, label (kunci i18n), jenis: teks|panjang|angka|tanggal|waktu|jam|pilih|cek|tautan, opsi: [[nilai, teks]], wajib, min, maks, nilai, bantu, penuh }`. Butir medan juga menerima `teks` (label siap pakai pengganti `label`), `bulat` (angka bulat), dan `nomor` (nilai dikirim sebagai Number). `jendelaBorang` menerima `ikonTombol` dan `isiHtml()`, dan `kirim(data, form)` yang melempar galat membuat dialog tetap terbuka. `bacaBorang` mengubah kosong jadi `null`, angka jadi Number, waktu jadi detik unix. `kirimBorang(form, fn)` mengunci tombol kirim dan menaruh galat di `.bo-status`. `batangHtml(persen, dari)` batang capaian SVG tanpa lintasan.

Unggah berkas: `unggahHtml` dari `/inti/unggah.js`.

```js
el.innerHTML = unggahHtml({ id: "berkas", terima: "application/pdf,image/*", maks: 5 * 1048576, bantu: t("x.bantu"), ikon: "unggah" });
el.addEventListener("unggah:ubah", (e) => { const f = e.detail; });
```

### 3.6 Pemilih: `pasangPilih()`

`/inti/pilih.js`. Sudah dipanggil `kepala.js`: semua `<select>` otomatis jadi tombol pil dan menu kartu; `<select>` asli tetap sumber nilai dan peristiwa `change`. Kecualikan dengan atribut `data-asli`. Ikon lewat `data-ikon` pada select atau option: nama sprite, `tek:kode`, `st:kode`, `prov:11`, atau `img:/img/...`. Lebih dari 12 opsi (`AMBANG_CARI`) otomatis ada kotak cari; `multiple` didukung dengan opsi bernilai `""` atau `"semua"`. Halaman tidak perlu memanggilnya lagi. Ekspor lain, dipakai pemilih sendiri dan uji: `ikonHtml("tek:surya")` ikon 18px, `modelOpsi(sel)` daftar opsi, `menuHtml(model)` isi menu, `labelTombol(sel)` teks dan ikon tombol.

### 3.7 Baris saringan: `.jm-saring`

```js
import { cariHtml, pilihHtml, hapusHtml, hitungHtml } from "/inti/komponen.js";
el.innerHTML = `<div class="jm-saring">
  ${cariHtml({ id: "q", label: t("reg.cari") })}
  ${pilihHtml({ id: "jenis", ikon: "jenis", label: t("reg.jenis"), opsi: [["", t("jm.semua")], ["uu", "UU"]], nilai: "" })}
  ${hapusHtml({ id: "hapus", label: t("jm.hapus_filter") })}
  ${hitungHtml({ id: "hitung", teks: angka(n) })}
</div>`;
```

`opsi` pilihan: `[nilai, teks, ikon, hitungan, grup, judul]`. `hapusHtml` mulai `hidden`; buka saat ada saringan aktif. `.jm-hitung` disembunyikan CSS di dalam `.jm-saring`; jumlah baris ditampilkan oleh paginasi.

### 3.8 Keadaan komponen

Tiap wadah data punya empat keadaan. Tidak ada kerangka abu yang dibiarkan selamanya: `kepala.js` menggantinya dengan galat sesudah 20 detik atau saat skrip halaman gagal.

| Keadaan | Cara | Catatan |
| --- | --- | --- |
| Memuat | `el.innerHTML = hantuHtml(4)` | Balok berdenyut, `role="status"` |
| Kosong | `kosongHtml("x.kosong", { data: "tambah", kunci: "x.tambah" })` | Argumen pertama kunci kamus, kedua opsional |
| Kosong karena saringan | `kosongHtml("jm.kosong.cocok")` plus tombol reset (`jm.kosong.reset`) | Pola `admin_tabel.js` |
| Galat | `galatHtml(e.kode)` | Ada tombol `data-aksi="ulang"`; pemanggil wajib menanganinya |
| Belum aktif | `keadaan("fitur_belum_aktif")` | Tab admin, `/admin_umum.js` |
| Luring | halaman `public/offline.html`; galat jaringan `galatHtml("jaringan")` | `api` memberi kode `jaringan` bila fetch gagal |
| Pesan formulir | `pesanHtml("ok", teks)` atau `pesanHtml("galat", teks)` | Role status atau alert |

Data yang tidak ada ditulis "belum ada datanya" atau "-", tidak ditebak dan tidak diganti nol.

### 3.9 Kabar, konfirmasi, dan bagikan

Konfirmasi aksi merusak memakai `confirm(t("kunci"))` bawaan peramban (contoh `public/kiriman.js`); tidak ada komponen dialog konfirmasi.

| Fungsi | Berkas | Cara |
| --- | --- | --- |
| `kabar(teks)` | `aksi_ex.js` | Pesan singkat 2,6 detik |
| `bagikanHtml({ url, judul, kelas, lengkap })` | `komponen.js` | `bagikanHtml({ url: "/siaran-pers/abc", judul, kelas: "kecil" })` |
| `urlMutlak(url)`, `tautanBagi(url, judul)` | `bagi.js`, diekspor ulang `komponen.js` | Alamat kanonik dan tautan jaringan sosial |

## 4. Blok

### 4.1 Semua ekspor `/inti/komponen.js`

| Fungsi | Guna | Kapan tidak |
| --- | --- | --- |
| `cariHtml({ id, label, placeholder })` | Kotak cari berpil | Tabel admin: pakai `pasangTabel({ cari: true })` |
| `pilihHtml({ id, ikon, label, opsi, nilai })` | Pil pilih | Di formulir: pakai `.jm-pilih` atau `jendelaBorang` |
| `hapusHtml({ id, label })` | Tautan hapus saringan | |
| `hitungHtml({ id, teks })` | Pil jumlah, `aria-live` | |
| `tabTautan(items)` | Tab antarhalaman, `[{ href, ikon, label, aktif }]` | Tab dalam satu halaman: `tabHalaman` |
| `subnavHtml(jalur)` | Halaman sesubkelompok dari peta situs; kosong bila satu | Sudah dipasang `kepala.js` |
| `judulIkon(deret)` | Deret `.jm-ikon-saja` dapat `title` | |
| `remahHtml(jalur)` | Remah roti | Sudah dipasang `kepala.js` |
| `sumberHtml(isiHtml, label)` | Ikon info, klik membuka sumber | `isiHtml` wajib sudah di-escape |
| `jenisPemilikHtml(r)` | Sel pemilik proyek PLN atau IPP | Di luar tabel proyek |
| `exHtml({ id, ikon, topik, judulHtml, subHtml, aksiHtml, isiHtml, kakiHtml, tingkat, kelas })` | Kartu exhibit, bagian 4.2 | Ubin angka kecil |
| `pasangUrutTabel(akar)` | Urut kolom tiap `.jm-tabel`; otomatis | Tabel berhalaman server: urut data penuh sendiri. Matikan dengan `data-urut="tidak"` |
| `unduhRegHtml(r)` | Ikon PDF dan sumber tiap penyebutan regulasi (`r.url_pdf`, `r.url_sumber`, `r.judul`) | |
| `bagikanHtml(o)` | Tombol bagikan | |
| `lihatSemuaHtml(href, label, n)` | Pil "Lihat semua", `{n}` diisi `n`; `href` kosong jadi span | |
| `terkaitHtml(jenis, id, { kecuali })` | Panel Terkait bertab, 9 kartu per halaman; async, "" bila kosong | |
| `pasangAngkaLain(akar)` | Tautan "angka lain" pada `[data-besaran]` ke rekonsiliasi | |
| `urlMutlak`, `tautanBagi` | Diekspor ulang dari `bagi.js` | |

### 4.2 Exhibit: `.jm-ex`

Satuan isi halaman. Isinya judul yang menyebut temuan dan angkanya, sub, lalu isi dan kaki. Eyebrow (topik) tampil di kanan atas sejajar judul dan tombol aksi di bawahnya (di `jm.css`, walau di HTML eyebrow ditulis sebelum judul). Eyebrow dihilangkan bila sama dengan judul.

```js
el.innerHTML = exHtml({
  id: "kapasitas", ikon: "petir", topik: t("x.topik"),
  judulHtml: esc(t("x.judul", { n: angka(n) })),
  subHtml: `${esc(t("x.cakupan"))} ${buktiHtml("resmi", { tag: "span" })}`,
  aksiHtml: aksiHtml({ csv: true }),
  isiHtml: tabelHtml,
  kakiHtml: lihatSemuaHtml("/proyek", t("x.semua")),
});
```

| Kelas | Arti |
| --- | --- |
| `.jm-ex` | Kartu: `--card`, garis `--line`, sudut `--r-lg`, `--shadow` |
| `.jm-ex-hd`, `.jm-ex-teks` | Kepala berlatar gradien; padding 18px 22px (16px di bawah 600) |
| `.jm-ex-ey` | Pil topik hijau lembut |
| `.jm-ex-j` | Judul `--t-h2`, maks 68ch; `.jm-hl` menyorot angka |
| `.jm-ex-sub`, `.jm-ex-aksi`, `.jm-ex-bd`, `.jm-ex-ft` | Sub, tombol, isi, kaki (kaki kosong disembunyikan) |

`hlHtml(kunci, hl, param)` dari `aksi_ex.js` menyisipkan angka tersorot ke kalimat berparameter `{hl}`. Jangan membungkus `.jm-ex` di dalam `.jm-ex` untuk dilipat. `.jm-kartu` (kartu polos) hanya untuk isian, bukan konten data.

### 4.3 Menu aksi kartu: `aksiHtml`

`/inti/aksi_ex.js`. Satu tombol unduh per kartu, isinya dimuat saat dibuka (`/inti/aksi_menu.js`).

```js
aksiHtml({ csv: true })                       // csv, png, pdf, bagi, sajian, kutip
aksiHtml({ csv: false, sajian: false })
```

Isi menu: data (CSV, XLSX), alat tabel (pilih kolom, tampilan tersimpan), gambar (PNG, SVG, kartu angka), bagikan, kutip (APA, BibTeX, teks), presentasi dan PPT, cetak PDF. Tabel `.jm-tabel` tanpa menu mendapatkannya otomatis. Data penuh untuk tabel berhalaman server diberikan lewat peristiwa:

```js
ex.addEventListener("jm:csv", (e) => { e.detail.baris = [kepala, ...baris]; });
```

`data-per="YYYY-MM-DD"` pada `.jm-ex` dan `.jm-sumber-isi` di kartu dipakai untuk tanggal data dan sitasi.

| Ekspor `aksi_ex.js` | Guna |
| --- | --- |
| `TV`, `diurut` | Tampilan dari tautan `?tv=`; tabel yang diurut pengguna |
| `aksiHtml`, `kartuDari`, `idSeksi`, `judul`, `hlHtml` | Menu dan identitas kartu |
| `sumberTeks`, `perData`, `sitasi` | Sumber, tanggal data, kalimat kutipan |
| `kabar`, `unduhBlob`, `dataUrl` | Pesan dan unduhan |
| `renderPng`, `unduhPng`, `unduhCsv`, `cetak` | Gambar, data, PDF |
| `jenisSematan` | Halaman yang punya kartu sematan publik |

`aksi_menu.js` dimuat sendiri saat menu pertama dibuka. Halaman biasanya cukup memakai `aksiHtml` dan `jm:csv`.

| Ekspor `aksi_menu.js` | Guna |
| --- | --- |
| `unduhSendiri(ex)` | Benar bila kartu sudah punya unduhan sendiri (`data-aksi="csv"`, `data-unduh`, tautan `.csv`); unduhan data tidak ditawarkan dua kali |
| `await unduhData(ex, "csv")` | Unduh data kartu, `"csv"` atau XLSX |
| `terapKolom()`, `ubahKolom(menu, cek)` | Terapkan dan ubah kolom yang disembunyikan |
| `simpanTampilan(menu, nama)`, `pakaiTampilan(menu, nama, hapus)` | Tampilan tersimpan per halaman di `localStorage` |
| `terapkan(tampilan, { kosongkan })`, `pulihkan()` | Pasang saringan, urut, dan kolom dari tautan `?tv=` |
| `isiMenu(menu)`, `jalankan(aksi, ex)` | Gambar isi menu dan jalankan satu butirnya |

### 4.4 Tabel

```html
<div class="jm-gulir"><table class="jm-tabel">
  <thead><tr><th scope="col">Nama</th><th scope="col" class="jm-num">MW</th></tr></thead>
  <tbody><tr>
    <td data-label="Nama"><span class="jm-id"><b>Nama</b><small>meta</small></span></td>
    <td data-label="MW" class="jm-num">120</td>
  </tr></tbody>
</table></div>
```

| Unsur | Spesifikasi |
| --- | --- |
| `.jm-gulir` | Gulir mendatar di dalam kartu, garis `--line-cell`, sudut `--r`; beri `tabindex="0" role="region" aria-label` |
| thead | Gradien `--brand` ke `--brand2`, teks `--on-brand` di tengah, huruf `--t-th` |
| td | Padding 7px 14px, garis bawah `--line-cell`, baris genap diredupkan, hover `--soft-hijau` |
| `.jm-num` | Rata kanan, tabular, tidak membungkus |
| `.jm-tengah`, `.jm-nowrap`, `.jm-no`, `.jm-rank-top` | Tengah, tanpa bungkus, nomor urut 56px, peringkat atas |
| `.jm-id` | Identitas dua baris, boleh berlogo 32px |
| `.jm-urut` | Tombol urut; `aria-sort` pada th menggambar segitiganya |

Di bawah 768px: tabel bertanda `data-label`, `data-l`, atau `.jm-tabel--kartu` jadi kartu; sel pertama judul, sisanya dua kolom dengan label di atas nilai, sel kosong disembunyikan. Tanpa `data-label` tabel hanya bergulir.

### 4.5 Tabel admin: `pasangTabel(el, opsi)`

`/admin_tabel.js`, rumus murni di `/admin_tabel_rumus.js`.

```js
import { pasangTabel } from "/admin_tabel.js";
const tb = pasangTabel(el, {
  kolom: [
    { k: "nama", judul: t("x.nama") },
    { k: "status", judul: t("x.status"), saring: true, label: (v) => t("x.st." + v), tampil: (r) => pilStatus(r.status) },
  ],
  baris, per: 10, cari: true, url: true, csv: true, satuan: "jm.pag.u.data",
  awal: { k: "nama", arah: 1 },
  aksi: [{ k: "terima", label: t("x.terima"), ikon: "centang", jalankan: (isi) => kirim(isi) }],
});
```

| Opsi | Arti |
| --- | --- |
| `kolom` | Array atau fungsi `(st)`: `{ k, judul, num, nilai(r), tampil(r), urut, saring, faset(r), label(v), teks(r), cari, kls, sembunyi }` |
| `baris` atau `muat({ q, pil, urut, hal, signal })` | Data di layar, atau dari server (`{ baris, total, hitungan }`) |
| `cari`, `url` | Kotak cari berpil, chip saringan, pintasan "/", keadaan di alamat |
| `aksi` | Pilih banyak |
| `csv` | `true` atau `{ nama, kepala, baris(r) }` |
| `per`, `kosong`, `satuan`, `awal`, `pilAwal`, `idBaris`, `atributHtml`, `galatHtml`, `kelas`, `onUbah` | Penyetelan |

Kembalian: `{ st, perbarui(baris), muatUlang(), setel(k, v) }`. Urut berlaku pada data penuh lalu baru dihalamankan. Chip dipakai bila pilihan sampai 7; lebih dari itu jadi isian berdaftar. Ubin ringkasan yang bisa diklik memanggil `setel`. Ekspor rumus: `norm`, `cocok` (tahan salah ketik), `mentah`, `nilaiFaset`, `labelNilai`, `teksSel`, `saringBaris`, `faset`, `saranNilai`, `urutkan`, `putarUrut`, `bacaUrl`, `tulisUrl`, `csvSel` (menetralkan awalan rumus spreadsheet), `csvIsi`.

Untuk antrean berhalaman yang harus disaring di layar: `semuaHalaman((hal) => url)` dari `/admin_umum.js` (maksimum 20 halaman).

### 4.6 Paginasi: `/inti/paginasi.js`

| Fungsi | Guna |
| --- | --- |
| `paginasiHtml({ hal, total, per, satuan, n, ada })` | Strip bernomor; `total` null = server tanpa total (pakai `n` baris di halaman ini dan `ada`) |
| `perLayar(n)` | Di ponsel paling banyak 8 |
| `nomorHalaman(hal, jumlah)` | Daftar nomor dengan elipsis |
| `sorotHalaman(tombol, n)` | Sorot nomor seketika sebelum isi digambar |
| `navLokal({ total, per, satuan, hal })`, `pasangLokal(akar, ambilBaris)` | Halaman untuk baris yang sudah ada di DOM |

```js
el.addEventListener("click", (e) => {
  const b = e.target.closest("[data-hal]");
  if (!b || b.disabled) return;
  hal = +b.dataset.hal;
  sorotHalaman(b, hal);
  nanti(gambar);
});
```

Satu halaman hanya menampilkan jumlah. `satuan` adalah kunci kamus (`jm.pag.u.data` dan sejenis).

### 4.7 Tab

| Kebutuhan | Pakai |
| --- | --- |
| Tautan antarhalaman satu bagian | `subnavHtml` (otomatis) atau `tabTautan` |
| Beberapa isi dalam satu halaman, tiap isi modul malas | `tabHalaman` (`/inti/tab_halaman.js`) |
| Halaman energi: kepala ringkas, paling banyak enam tab, bagian dilipat | `halamanModul` atau `tabModul` (`/inti/modul.js`) |
| Tab kecil dalam kartu | `<div class="jm-tab" role="tablist">` dengan `<button role="tab" aria-selected>` |

```js
import { tabHalaman, pasangSekali } from "/inti/tab_halaman.js";
tabHalaman("tabHal", { label: "x.aria", judul: "x.judul_halaman", tab: [
  { k: "daftar", ikon: "tabel", teks: "x.daftar", panel: "pnDaftar", muat: pasangSekali("/x.js", "pnDaftar") },
  { k: "peta", ikon: "peta", teks: "x.peta", panel: "pnPeta", muat: () => import("/x_peta.js") },
] });
```

`muat` dari `pasangSekali` mengimpor modul dan memanggil `pasang(el, saya)` sekali. Elemen `panel` harus sudah ada di HTML. Contoh wadah: `<div id="tabHal"></div>`. Tab antarhalaman: `tabTautan([{ href: "/proyek", ikon: "proyek", label: t("ps.h.proyek"), aktif: true }])`. Alamat tab: hash atau `?tab=`. Muat yang gagal tampil sebagai galat dengan tombol ulang (memuat ulang halaman). `jangkarDalam` menjaga tab tidak berganti bila hash menunjuk elemen di panel aktif. Panah, Home, End, dan roving tabindex untuk semua `role="tablist"` sudah ditangani `umum.js`; jangan menulis pendengar papan ketik sendiri.

Modul energi:

```js
import { halamanModul } from "/inti/modul.js";
halamanModul({
  kode: "angin", muat: async () => !!(await ambilData()), kosong: "angin.kosong",
  kepala: () => ({ lead: t("angin.lead"), ubin: [{ ikon: "angin", nilai: angka(mw), satuan: "MW", label: t("angin.u1") }] }),
  tab: [{ k: "potensi", ikon: "peta", g: "sumber", mod: "/angin_potensi.js" }],
});
```

HTML halamannya menyediakan `section.jm-kh.jm-md-kepala` berisi `p#jawab.jm-kh-lead`, wadah `div#jmdTab`, dan `div#isi` (contoh `public/angin.html`), serta memuat `/inti/modul.css`. Modul tiap bagian mengekspor `mulai(panel, k)`. `modul.js` juga mengekspor `kepalaModul({ lead, ubin })`, `kelompokTab(tab)`, serta `num`, `urlGet`, `kosong`, `bukti` dari `/rg3_umum.js`. Gaya: `/inti/modul.css` (`.jm-md-*`).

### 4.8 Kepala halaman: `.jm-kh`

Anatomi: eyebrow berikon, h1, lead, dan sisi kanan yang tidak boleh kosong.

```html
<section class="jm-kh">
  <div class="jm-kh-teks">
    <p class="jm-kh-ey"><svg class="jm-ik" width="16" height="16" aria-hidden="true"><use href="/img/ikon.svg#i-proyek"/></svg><span data-i18n="x.ey">Proyek</span></p>
    <h1 data-i18n="x.judul">Judul halaman</h1>
    <p class="jm-kh-lead" data-i18n="x.lead">Satu kalimat.</p>
  </div>
</section>
```

Sisi kanan dipasang dari `/inti/kh.js` (CSS `/inti/kh.css`):

| Fungsi | Guna |
| --- | --- |
| `khSisi(kh, { ubin, gambar, fakta, aksi })` | Pasang yang pertama ada: ubin, gambar, fakta |
| `khUbin(id, items)` | Isi wadah `.jm-kh-ubin` yang sudah ada |
| `khUbinHtml(items)` | `[{ ikon, nilai, satuan, label }]` |
| `khGambarHtml({ src, alt, logo, judul, cap, poster })` | Gambar atau logo di atas gradien batik |
| `khFaktaHtml(items)` | `[{ ikon, label, nilai, href }]`, nilai kosong dilewati |
| `khTautanOtomatis()` | Kepala statis: atribut `data-kh-tautan="profil,kta"` |

`.jm-kh-satu` = satu kolom; `.jm-kh-tab` = kepala tab admin; `.jm-md-kepala` = kepala ringkas modul.

### 4.9 Dialog, popover, panel

| Blok | Cara |
| --- | --- |
| Dialog | `<dialog class="jm-dlg">` lalu `showModal()`; lebar maks 440px; Esc bawaan; hapus saat `close` |
| Formulir dialog | `jendelaBorang` (3.5) |
| Popover sumber | `sumberHtml` |
| Menu aksi | `aksiHtml` (atribut `popover`) |
| Lonceng | `pasangLonceng(kepala, saya)` dari `/inti/lonceng.js`; dimuat `kepala.js`; hanya untuk yang masuk; dialog jadi lembar bawah di ponsel; data `/api/pemberitahuan`, tanda dibaca di `localStorage` |
| Panel geser | `geserPanel(el, { kunci, batas })` (`/inti/panel_geser.js`), elemen `position:absolute`, lebar 220 sampai 900px, posisi disimpan |
| Dok bagian | `pasangRel()` (`/inti/rel.js`), otomatis, tampil mulai 1600px |
| Ringkas ponsel | `ringkasPonsel({ buka, per, daftar })` (`/inti/ringkas_ponsel.js`), sekali per halaman; otomatis di ponsel (kecuali beranda) bila halaman lebih dari sepuluh layar |

### 4.10 Kepala situs: `/inti/kepala.js`

Semua halaman memanggil `const saya = await mulaiHalaman();` dan menyediakan `<header class="top" id="kepala"></header>`, opsional `<div id="pita"></div>`, dan `<footer class="jm-kaki" id="kaki"></footer>`.

`mulaiHalaman` memasang: bahasa, menu dari `peta_situs.js`, cari, menu akun, titik "baru", lonceng, subnav, remah, label bukti, rel, gerak angka, pemilih, pesan dan pengumuman (hanya yang masuk), analisis kaki halaman, ringkas ponsel. Ekspor lain: `PITA_DRAF` (false), `gulirKeHash`. Halaman akun dan tamu tampil tanpa menu dan kaki (`jm-fokus-akun`). Halaman baru didaftarkan di `SITUS` pada `public/inti/peta_situs.js` (dipakai menu, subnav, remah, cari), dengan `kodeHal`, `SEMUA`, `rumah`, `induk`, `saudara` sebagai pembantunya.

`pasangBukti` dan `pasangPilih` tidak perlu dipanggil lagi oleh halaman. `pasangPeriksa(el)` dipanggil sekali oleh halaman yang menampilkan daftar periksa.

### 4.11 Istilah, diagram, daftar periksa

| Komponen | Cara | Catatan |
| --- | --- | --- |
| Penjelasan istilah | Otomatis (diimpor `kepala.js`) | `/inti/istilah.js` memindai `p, li, td, dd` di `main` memakai `/data/istilah_hover.json`; kemunculan pertama per bagian; hanya pada kalimat utuh (blok 60 huruf atau lebih); maks 60 per halaman. Lewati dengan `data-no-ist`. `hoverAktif()`, `aturHover(hidup)` |
| Diagram | `diagramHtml(g)` | `/inti/diagram.js`. `g = { id, jenis, judul, ringkas, isi, sumber: [{ nama, url }], catatan }`, teks `{ id, en }`; data `/data/pengetahuan/figur/<buku>.json`. `jenis`: `langkah`, `linimasa`, `siklus`, `banding`, `lapis` (`isi: [{ ikon, judul, ket, waktu }]`), `matriks` (plus `sumbu`, `isi: [{ x, y, judul, ket }]` skala 0 sampai 100), `rumus` (`rumus`, `isi: [{ simbol, judul, nilai, satuan }]`, `hasil`), `batang` (`satuan`, `isi: [{ judul, nilai, ket }]`) |
| Daftar periksa | `periksaHtml(d)` lalu `pasangPeriksa(el)` | `/inti/daftar_periksa.js`. `d = { id, judul, ringkas, acuan: { label, arah }, butir: [{ k, teks, ket, hari, dasar }], sumber, catatan }`; centang tersimpan di peramban |

### 4.12 Terkait dan sumber

Tiap fakta membawa sumber: `sumberHtml` di kartu atau baris, `buktiHtml` untuk tingkat bukti, `unduhRegHtml` untuk regulasi, `terkaitHtml` untuk sambungan antarentitas. Regulasi tanpa ikon unduh dianggap belum selesai.

## 5. Grafik

Ada dua mesin. Keduanya SVG tanpa pustaka, teks minimal 12px, semua punya tooltip (`/inti/tip_grafik.js`).

| Mesin | Dipakai | Bentuk |
| --- | --- | --- |
| `/grafik.js` | Insight, beranda, berita, halaman modul | kolom, batang, dumbbell, garis, treemap, sebar, gantt |
| `/inti/analisis_grafik.js` dan `/inti/analisis_konsultan.js` | Ruang Analisis dan kartu analisis | 9 bentuk dasar plus 14 bentuk kajian |

### 5.1 `/grafik.js`

Semua mengembalikan string `<jm-grafik>` yang menggambar ulang selebar wadah. Muat `/grafik.css`.

| Fungsi | Panggilan |
| --- | --- |
| `kolom(items, { rata, teksRata, d, label, nilai })` | `items: [{ label, v, sorot, tip }]` |
| `batang(rows, { maks, ref, teksRef, label })` | `[{ label, v, v0, teks, sorot, img }]` |
| `dumbbell(rows, { kepA, kepB, d, label })` | `[{ label, a, b, sorot }]` |
| `garis(labels, seri, { area, d, label, teksAkhir })` | `seri: [{ nama, v: [], sorot }]` |
| `treemap(items, { label, satuan, d })` | `[{ label, v, tip, href }]` |
| `sebar(titik, { kepX, kepY, d, terluar, label })` | `[{ label, x, y }]` |
| `gantt(baris, { dari, sampai, label })` | `[{ label, rentang: [{ mulai, selesai }] }]` |
| `pil(x, y, teks, opsi)`, `susunTreemap(items, w, h)`, `median(a)` | Pembantu |
| `itemKapasitas`, `barisMandiri`, `titikDesa`, `BATAS_BEDA_BASIS` | Penyiap data murni halaman sistem dan desa |

Selalu isi `label`: menjadi teks alternatif.

### 5.2 Pilih bentuk menurut pesan

`h` adalah data bentuk; teks boleh string, `{ k: "kunci" }`, atau `{ id, en }` (fungsi `L`).

| Bentuk | Pesan yang cocok | Bidang `h` |
| --- | --- | --- |
| `batang` | Peringkat kategori, ada garis acuan | `baris: [{ label, v }]`, `ref` |
| `kolom` | Perbandingan beberapa waktu atau kategori pendek; `kurung` menulis kelipatan | `baris: [{ label, v }]` |
| `tumpuk` | Komposisi per kategori | `seri: [{ k, nama, w }]`, `baris` |
| `garis` | Kecenderungan waktu | `seri`, `baris` |
| `sebar` | Hubungan dua ukuran, pencilan | `baris: [{ label, x, y }]`, `sumbu`, `median`, `sorot` |
| `panas` | Matriks dua kategori | `baris: [{ label, kolom, v }]` |
| `dumbbell` | Sebelum dan sesudah | `baris: [{ label, a, b }]`, `kepA`, `kepB` |
| `tabel` | Angka persis, beberapa kolom | `baris`, `kolom: [{ k, judul, d }]` |
| `peta` | Sebaran provinsi | `baris: [{ kode, label, v }]` |
| `mekko` | Besar kelompok sekaligus komposisinya | `seri`, `baris` |
| `jembatan` | Dari angka awal ke akhir, langkah per langkah | `baris: [{ label, v, total }]` |
| `biaya` | Kurva biaya: seberapa banyak pada harga berapa | `baris: [{ label, v, lebar }]`, `sumbu`, `ref`, `refNama` |
| `gelembung` | Tiga ukuran, kuadran | `baris: [{ label, x, y, r, kel }]`, `sumbu`, `batas`, `kuadran`, `logX`, `kelompok` |
| `rentang` | Terendah ke tertinggi dengan acuan | `baris: [{ label, a, b, t }]`, `ref`, `refNama`, `tengahNama` |
| `harvey` | Penilaian 0 sampai 4 per kriteria | `baris: [{ label, kolom, v, teks }]`, `skala: [arti 0, arti 4]` (wajib) |
| `tornado` | Kepekaan terhadap anggapan | `baris: [{ label, a, b, na, nb }]`, `ref`, `refNama` |
| `aliran` | Dari mana ke mana | `baris: [{ dari, ke, v, lapis }]`, `kepala` |
| `panel` | Banyak seri, satu panel tiap seri | `seri`, `baris`, `skalaSendiri` |
| `susut` | Porsi jumlah lawan porsi nilai (persen) | `baris: [{ label, a, b }]`, `kepA`, `kepB` |
| `kipas` | Kenyataan, rentang skenario, target | `baris: [{ label, v, bawah, tengah, atas }]`, `target`, `kipasNama` |
| `peringkat` | Urutan bertukar antarwaktu | `seri`, `baris`, `sorot` |
| `linimasa` | Kejadian per wilayah pada tahunnya | `baris: [{ label, v, titik: [{ x, r, k, nama }] }]`, `zona`, `kelompok` |
| `wafel` | Porsi dari 100 kotak | `baris: [{ label, v, redup }]` |

Aturan rupa: satu aksen, sisanya diredupkan; angka ditulis di datanya; legenda hanya bila nama tidak muat; judul menyebut temuan; keterangan menyebut satuan, tahun, sumber. Data kosong jadi keadaan "belum ada", bukan nol.

```js
import { grafikHtml, tabelData } from "/inti/analisis_grafik.js";
wadah.innerHTML = await grafikHtml("batang", h, { lebar: wadah.clientWidth, judul, d: 1, satuan: "GW", ringkas: false });
const [kepala, ...baris] = tabelData("batang", h, "GW"); // untuk CSV
```

`analisis_grafik.js` juga mengekspor `L`, `nf`, `pxHtml`, `W1`, `huruf`, `lipat`, `warnaSeri`, `teksHtml`, `kotakHtml`, `titikHtml`, `labelHtml`, `garisHtml`, `svgHtml`, `legendaHtml`, `atap`, `bagi`, `ringkasAngka`, `BENTUK_ADA` sebagai bahan bentuk baru. `analisis_konsultan.js` mengekspor satu fungsi per bentuk kajian: `mekko`, `jembatan`, `biaya`, `gelembung`, `rentang`, `harvey`, `tornado`, `aliran`, `panel`, `susut`, `kipas`, `peringkat`, `linimasa`, `wafel`. Bentuk baru ditambahkan ke daftar `KONSULTAN` atau `BENTUK` dan ke `susun` untuk CSV.

### 5.3 Kartu analisis: `kartuAnalisis(id, el, param)`

```js
import { kartuAnalisis } from "/inti/analisis_kartu.js";
kartuAnalisis("st-kapasitas-teknologi", el, { ringkas: true, provinsi: "32", onUbah: (p) => simpan(p) });
```

Katalog berupa paket `/data/ruang_analisis*.json` dengan indeks `/data/indeks_grafik.json`; fungsi hitung murni `/analisis/<grup>.js` (`modul.hitung[id]`). Kartu memuat CSS sendiri, punya angka sorot, pil pilihan, grafik, cara menghitung, penjelasan kalimat (`analisis_jelas.js`), sumber, sematkan ke papan, salin laporan, dan menu aksi. Ekspor lain: `katalog`, `ikonGrup`, `hitungAnalisis`, `PAPAN_KUNCI`, `papan`, `sematkan`, `tautanAnalisis`. Analisis di kaki halaman didaftarkan di `SISIP` pada `/inti/analisis_halaman.js` (maksimum 6 per halaman, id harus ada di katalog, `tests/analisis-halaman.test.mjs`).

## 6. Kelas utama `jm-*` (ringkas)

CSS bersama: `jm.css` (komponen), `gaya.css` (dasar, tombol, isian, kartu, keadaan, kaki), `kepala.css`, `kh.css`, `baca.css`, `modul.css`, `lonceng.css`, `borang.css`, `istilah.css`.

| Kelas | Arti |
| --- | --- |
| `.jm-wadah` | Lebar maks dan jarak tepi global |
| `.jm-halaman` | `<main>` berkisi dengan `--gap` |
| `.jm-kartu`, `.jm-sempit`, `.jm-kisi` | Kartu polos; kolom 440px; kisi `auto-fit` 240px |
| `.jm-ex*` | Exhibit (4.2) |
| `.jm-kh*` | Kepala halaman (4.8) |
| `.jm-tbl*` | Tombol (3.3) |
| `.jm-medan`, `.jm-isian`, `.jm-pilih`, `.jm-cek`, `.jm-bantu` | Isian (3.5) |
| `.jm-saring`, `.jm-cari`, `.jm-pil-pilih`, `.jm-hapus`, `.jm-hitung` | Saringan (3.7) |
| `.jm-gulir`, `.jm-tabel*`, `.jm-num`, `.jm-id`, `.jm-urut` | Tabel (4.4) |
| `.jm-pag*` | Paginasi |
| `.jm-tab`, `.jm-subnav`, `.jm-remah` | Tab, subnav, remah |
| `.jm-pil*`, `.jm-pil-tek`, `.jm-pil-st`, `.jm-bukti` | Pil dan label |
| `.jm-hantu`, `.jm-kosong`, `.jm-galat`, `.jm-pesan*` | Keadaan |
| `.jm-dlg`, `.jm-menu*`, `.jm-bagi*`, `.jm-sumber*` | Dialog, menu aksi, bagikan, sumber |
| `.jm-terkait*`, `.jm-tk*` | Panel Terkait dan kartu entitas |
| `.jm-angka`, `.jm-hl`, `.jm-lihat` | Angka besar `--t-angka`; sorot; pil lihat semua |
| `.jm-batik`, `.jm-batik-rata` | Pola batik halus di latar |
| `.jm-jawab`, `.jm-taut`, `.jm-404` | Jawaban singkat, kotak tautan aktivasi, halaman 404 |
| `.sr` | Hanya pembaca layar |

## 7. Pola halaman

| Pola | Susunan |
| --- | --- |
| Halaman daftar | Kepala `.jm-kh`, saringan `.jm-saring`, tabel atau kisi kartu, paginasi |
| Halaman rincian (proyek, lembaga, provinsi) | Kepala berfakta atau gambar, exhibit per topik, `terkaitHtml`, sumber |
| Halaman data atau analisis | Kepala ber-ubin, kartu analisis, unduhan, cara menghitung |
| Halaman bertab | Kepala, `tabHalaman` atau `tabModul`, isi dimuat saat tab dibuka |
| Halaman kerja dan formulir | Kartu formulir `.jm-sempit` atau dialog; tanpa tombol presentasi |
| Tab admin | `kepalaTab`, `ubinKepala`, `pasangTabel` |

Prinsip isi: satu pertanyaan per halaman, jawaban singkat di atas, angka dengan penyebut, sumber dan tanggal per butir.

## 8. Aturan tiga bahasa

Urutan tombol: Indonesia (`id`), Mandarin (`zh`), Inggris (`en`). Kamus `public/i18n/<b>.json`.

1. Semua teks antarmuka lewat `t("kunci", { param })`; di HTML statis `data-i18n="kunci"` dan `data-i18n-attr="atribut:kunci;atribut:kunci"`.
2. `id.json` dan `en.json` punya kunci dan parameter `{x}` yang sama; teks awal HTML sama persis dengan `id.json` (`tests/gerbang-i18n.test.mjs`).
3. `zh.json` boleh sebagian; yang kosong jatuh ke Inggris lalu Indonesia. Cara melihat cakupan: bandingkan jumlah kunci `zh.json` dan `id.json`.
4. Sumbu data dwibahasa `{ id, en }` dibaca dengan `bahasaData()`, bukan `bahasa()`.
5. Tidak ada kalimat Indonesia tertanam di JS layar.
6. `t()` tidak meng-escape parameternya; `esc()` hasilnya sebelum masuk HTML bila parameter berasal dari data.
7. Komponen yang digambar JS dan berbahasa harus digambar ulang saat peristiwa `jm:bahasa`.
8. Teks mengikuti `docs/perencanaan/GAYA-TULIS.md`: fakta dulu, kata kerja biasa, judul grafik menyebut temuan, satu hal satu nama, tanpa tanda pisah panjang, emoji, dan tanda seru.
9. Fungsi `i18n.js` lain: `ada(kunci)`, `bahasa`, `bulat`, `namaBulan`, `tanggalSah`, `pilihBahasa`, `mulaiBahasa`, `gantiBahasa`, `terapkanDom`, `BAHASA`, `hilang`.

## 9. Resep

Sebelum membuat apa pun: cari komponen yang sudah ada di buku ini, lalu di `public/inti/`.

### 9.1 Halaman daftar

1. `public/x.html`: `<head>` memuat `<script src="/tema.js">` lalu `/inti/tema.css`, `/inti/kepala.css`, `/inti/gaya.css`, `/inti/jm.css`, `/inti/kh.css`, kemudian CSS halaman (contoh nyata `public/proyek.html`); `<body data-halaman="x">` berisi `header#kepala`, `main.jm-wadah` atau `main.jm-halaman`, `footer#kaki`, `<script type="module" src="/x.js">`.
2. Kepala `.jm-kh` berikon dengan sisi kanan (ubin lewat `khSisi`).
3. `public/x.js`:

```js
import { mulaiHalaman } from "/inti/kepala.js";
import { esc, hantuHtml, kosongHtml, galatHtml, nanti, debounce } from "/inti/umum.js";
import { cariHtml, hapusHtml, hitungHtml } from "/inti/komponen.js";
import { paginasiHtml, sorotHalaman, perLayar } from "/inti/paginasi.js";
import { t, angka } from "/i18n.js";

await mulaiHalaman();
const isi = document.getElementById("isi");
isi.innerHTML = hantuHtml(4);
// muat data; gagal: isi.innerHTML = galatHtml(e.kode); kosong: kosongHtml("x.kosong")
```

4. Saringan `.jm-saring`, tabel `.jm-gulir > .jm-tabel` ber-`data-label`, paginasi.
5. Daftarkan di `peta_situs.js` dengan ikon unik, tambahkan `ps.h.x` di kamus tiga bahasa.
6. Jalankan `npm run uji` untuk gerbang peta situs, i18n, kepala, paginasi.

### 9.2 Halaman rincian

1. Ambil id dari alamat; tidak sah atau 404 tampil `kosongHtml`.
2. Kepala: `khSisi(".jm-kh", { fakta: [...] })` atau `gambar`, `aksi: bagikanHtml(...)`.
3. Isi: beberapa `exHtml`, tiap kartu punya sumber (`sumberHtml`) dan menu aksi.
4. Penutup: `await terkaitHtml("proyek", id)` disisipkan bila tidak kosong.
5. Judul `h1` mengisi remah otomatis.

### 9.3 Kartu analisis

1. Data di `public/data/`, lengkap dengan `dibangun_pada`.
2. Entri di `baris` salah satu paket katalog `public/data/ruang_analisis*.json`: `id`, `grup`, `bentuk`, `judul`, `tanya`, `inti`, `satuan`, `metode`, `bukti`, `sumber` (nama berkas data), `tautan`; opsional `pilihan`, `desimal`, `satuanNilai`, `modul`. Lalu bangun ulang indeks dengan `node scripts/pipa/indeks_analisis.mjs` (kesegarannya diuji).
3. Fungsi hitung murni di `/analisis/<grup>.js` mengembalikan `{ ringkas: { nilai, nama }, baris, ... }` menurut tabel 5.2.
4. Tanam dengan `kartuAnalisis`, atau daftarkan di `SISIP`.
5. Uji fungsi hitung di `tests/`, termasuk data kosong.

### 9.4 Tab admin

1. Tambah butir `[kunci, kunci i18n, ikon, menu]` di `public/inti/tab_admin.js` (menu: hariini, anggota, organisasi, data, konten, komunikasi, analitik); peran `kurator` hanya sebagian, `admin` dan `super` lengkap. Server tetap hakim hak.
2. Modul `public/admin_x.js` mengekspor `panelX(panel)`; impor dan sambungkan ke rantai `k === "..."` di `public/admin.js`. Isinya:

```js
import { kepalaTab, ubinKepala, keadaan } from "/admin_umum.js";
import { pasangTabel } from "/admin_tabel.js";
import { api } from "/inti/umum.js";
import { t } from "/i18n.js";

export async function panelX(panel) {
const kolom = [{ k: "nama", judul: t("x.nama") }];
panel.innerHTML = kepalaTab("daftar", "x.ey", "x.judul", "x.lead") + '<div id="xIsi"></div>';
try {
  const d = await api("/api/admin/x");
  ubinKepala(panel, [{ ikon: "daftar", nilai: d.baris.length, label: t("x.jumlah") }]);
  pasangTabel(panel.querySelector("#xIsi"), { kolom, baris: d.baris, cari: true, csv: true });
} catch (e) { panel.querySelector("#xIsi").innerHTML = keadaan(e.kode); }
}
```

3. Aksi tambah atau ubah lewat `jendelaBorang`; sesudah berhasil `tabel.perbarui(barisBaru)`.
4. Aksi merusak memakai `.jm-tbl-bahaya` dan `confirm()`.
5. Kamus tiga bahasa.

### 9.5 Daftar periksa sebelum selesai

- [ ] Token saja, tanpa hex, tanpa `px` pada huruf.
- [ ] Terang dan gelap dilihat; lebar 375, 768, 1280 dilihat.
- [ ] Memuat, kosong, galat, dan jaringan putus ditangani.
- [ ] Tabel bisa diurutkan, daftar berhalaman, grafik bertooltip.
- [ ] Sumber dan tanggal data tampil.
- [ ] Teks di tiga kamus; `npm run uji` hijau.

## 10. Bukti kelengkapan

Jalankan dari akar repo. Keluaran harus kosong.

```sh
B=docs/buku-pegangan/bp-07-design-system.md
for k in $(grep -oE '\-\-[a-zA-Z0-9-]+:' public/inti/tema.css | tr -d ':' | sort -u); do grep -q -- "\`$k\`" $B || echo "token $k"; done
for f in $(grep -oE '^export (const|function|async function) [A-Za-z0-9_]+' public/inti/komponen.js | awk '{print $NF}'); do grep -qE "\`$f[\`(]" $B || echo "fungsi $f"; done
grep -q '`urlMutlak`' $B || echo urlMutlak
for i in $(grep -o '<symbol id="i-[^"]*"' public/img/ikon.svg | sed 's/.*id="i-//;s/"$//'); do grep -qE "[ |]${i}(,| \|)" $B || echo "ikon $i"; done
```

## 11. Belum diputus

- Apakah cakupan `zh.json` wajib penuh. Sekarang jatuh ke Inggris.
- Apakah `--akun-biru` dihapus karena tidak dipakai.

## 12. Perlu dicek

- `public/inti/jm.css` mendefinisikan `.jm-tek-*` dua kali; definisi belakangan (`--tp-*`) yang berlaku, definisi pertama (`--data*`) tidak berpengaruh, kecuali `.jm-tek-lain` yang hanya ada di situ.
- Komentar `tema.css` menyebut `gerbang-token-meti`, `gerbang-tema-kembar`, dan `tests/gerbang-kontras-aksen.test.mjs`; berkas dengan nama itu tidak ada. Penjaganya sekarang di bagian 2.
- Kebanyakan halaman HTML masih memasang `<meta name="theme-color" content="#122B4A">` (navy lama), sebagian kecil sudah `#0A5C47`. Hitung: `grep -ho 'name="theme-color" content="[^"]*"' public/*.html | sort | uniq -c`. Halaman baru memakai `#0A5C47`.
- Paginasi panel Terkait (`terkaitHtml`) tidak menyembunyikan apa pun: pendengarnya di `public/inti/komponen.js` mencari `li.jm-tr`, sedangkan kartunya berkelas `jm-tk`. Ini cacat kode, belum dibetulkan.
- Dua mesin grafik (`grafik.js` dan `analisis_grafik.js`) tumpang tindih pada batang, kolom, garis, sebar, dumbbell. Belum ada keputusan menyatukan.
- Ubin `.jm-kh` diatur berlapis (`kh.css`, lalu `jm.css` dengan `html body .jm-kh`); aturan `jm.css` yang menang di halaman yang memuat keduanya.
