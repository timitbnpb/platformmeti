# BP-01 Rujukan dari Buku Pegangan Lain

| Nomor | Level | Revisi | Berlaku | Pemilik berkas |
| --- | --- | --- | --- | --- |
| BP-01 | L0 | 01 | 25 Des 2026 | Sesi induk (perencana) |

Buku ini mencatat apa yang diambil dari buku pegangan dan repo lain, bentuknya di Platform METI, dan apa yang sengaja tidak dibawa. Dipakai sebelum meniru pola baru, supaya yang sudah ditolak tidak masuk lagi. Keputusan yang mengikat tetap `docs/perencanaan/KEPUTUSAN-METI.md`; rangkuman selera lintas proyek ada di `docs/ATURAN-PEMILIK.md`.

## Ringkasan sumber

| Sumber | Peran bagi METI | Dasar di repo | Dibaca lewat |
| --- | --- | --- | --- |
| Direktori Jaringan Kebencanaan | Kerangka kode dan bentuk direktori | K1, K2, K10 | `riset/R1-DIREKTORI-ASAL.md`, `riset/R10-PRAKTIK-POSKOKARHUTLA.md` |
| Sistem Pabrik | Bentuk buku pegangan, percepatan terbit, model admin | E-21, E-24 | Buku Pegangan Sistem Pabrik |
| Garuda-Eagle Forum | Fitur cerita data dan kebijakan | K27 | `ADAPTASI-GEF.md` |
| pangantara | Praktik infrastruktur, hak, gerbang | `riset/R11-PRAKTIK-PANGANTARA.md` | R11, `INFRASTRUKTUR.md`, `OPERASIONAL.md` |
| Gemah Ripah | Armada agen dan selera tabel | `AGENTS.md` | `docs/ATURAN-PEMILIK.md` |
| 1001startup.id | Cara menyajikan informasi; sebagian data | K7, K11, D15 | `riset/R9-1001STARTUP.md`, `riset/R13-PANEN-1001.md`, `TIRU-1001STARTUP.md` |
| neraca-papua | Model data bersumber | K12, D5 | `riset/R7-NERACA-PAPUA.md`, `riset/R12-PRAKTIK-NERACA-PAPUA.md` |

## Direktori Jaringan Kebencanaan

| Yang dibawa | Bentuknya di METI | Sengaja tidak dibawa | Sebabnya |
| --- | --- | --- | --- |
| Kode direktori (porting, bukan tulis ulang) | `src/direktori.js`, `public/direktori.*` | Berkas khusus kebencanaan: menu bencana, posko, relawan, laporan lapangan | Domain berbeda (D3, kelas [K] di R1 bagian 9) |
| Model peta: MapLibre, panel bisa ditarik, legenda, terbang ke provinsi | `/peta`, `public/inti/panel_geser.js`, `tests/gerbang-panel-geser.test.mjs` | Data dan lapisan bencana | K10 meminta bentuk peta, datanya energi |
| Daftar tolak dan prinsip "Kita" | D13 (Kita = METI), D14 | Daftar nama lama | Daftar dibuat untuk METI; berkasnya privat |
| Penyatuan orang di semua tab, satu profil per orang | `src/direktori.js`, klaim entri orang | Nama kelas lama di luar `.ak-*` | D3 hanya mempertahankan `.ak-*` |
| Gerbang yang menurunkan kebutuhan dari kode (binding, cron, header), registri cakupan rute | `tests/gerbang-*`, `tests/e2e/cakupan.json` | Sandi SHA-256 dibanding biasa; CSP `unsafe-inline`; berkas HTML raksasa; logo hotlink; MapLibre tanpa SRI; staging berbagi D1 dan R2 produksi | R10 bagian 8; diganti PBKDF2 (D8), CSP tanpa inline, lingkungan pratinjau terpisah (`wrangler.jsonc`) |
| Integrasi uji dengan D1 lokal sungguhan | `tests/` (Miniflare) | Tabel dan tombol dummy | K15 |

## Sistem Pabrik

Disebut sebagai "Sistem Pabrik butir N" bila merujuk butir aturan di buku pegangannya. Isi perusahaan pabrik tidak dibawa.

| Yang dibawa | Bentuknya di METI | Sengaja tidak dibawa | Sebabnya |
| --- | --- | --- | --- |
| Susunan buku pegangan: induk, rujukan, temuan, katalog, register, pedoman data, design system, mata pemilik | `docs/buku-pegangan/` BP-00 sampai BP-10 | SOP, formulir, uraian jabatan, kebijakan mutu dan pengupahan pabrik | Tidak ada padanan di direktori |
| Percepatan terbit: modul digabung, nama bersidik, komentar dibuang, kamus per halaman, data beralamat versi, batas hanya turun | E-21; `scripts/mesin/bangun.mjs`, `tests/bangun.test.mjs` | Aturan bisnis bersama pabrik | Bukan domain METI |
| Admin: sidebar berkelompok, satu kotak masuk semua antrean | E-24; `public/admin.js` | Persetujuan produksi, gudang, keuangan pabrik | Alur METI hanya konten, akun, pendaftaran, koreksi |
| Urutan layar tetap dan keadaan kosong berkata tetap (Sistem Pabrik butir 83 dan 84) | Sebagai rujukan; di METI berlaku D21 dan `public/inti/modul.js` | Tanpa tab "Semua" pada strip status (Standar tabel butir 8) | METI direktori: saringan "Semua" dipakai (ATURAN-PEMILIK K10) |
| Layar harus bisa dipakai orang awam (Sistem Pabrik butir 110) | Panduan, istilah, daftar periksa | Sambutan pop-up harian (butir 115) | Pengguna METI bukan pegawai harian |
| Perubahan pada komponen bersama, bukan satu layar (Sistem Pabrik butir 97) | Komponen `public/inti/` | Gerak, ukuran, dan warna navy pabrik | METI berwarna hijau (E-08) |
| Prinsip aturan bergerbang dan fitur ditolak tidak dibangun lagi (butir 117) | Prinsip kerja BP-00 nomor 6; K18 | Daftar fitur yang ditolak pabrik | Khusus pabrik |
| Rupiah, persen satu desimal, tanggal tetap (Standar tabel butir 3 sampai 5) | Formatter D17 | Nomor dokumen JENIS-YYMM-NNNN | METI tidak menerbitkan dokumen transaksi bernomor |

## Garuda-Eagle Forum

| Yang dibawa | Bentuknya di METI | Sengaja tidak dibawa | Sebabnya |
| --- | --- | --- | --- |
| Cerita data gulir, garis waktu berlajur, balapan kapasitas | `/cerita`, `/sejarah` (GM-01 sampai GM-03) | Ringkas 30 detik, kuadran, jejaring tokoh, rantai pasok | METI sudah punya yang lebih lengkap |
| Rapor triwulanan, angka kunci berderet mini, Tahukah Anda | `/target#rapor`, `/insight`, beranda (GM-04 sampai GM-06) | Duta besar, kunjungan, remitansi, penerbangan, negara bagian | Konteks bilateral, bukan energi |
| Banding negara, skenario bea, jalur investasi, peringkat pemberi dana | `/asean`, `/rantai-global`, `/investasi` (GM-07 sampai GM-11) | Unduhan data terbuka, kartu OG, API baca publik, sitemap | Dibatalkan 7 Nov; situs wajib login (D19). Kode kini punya `/og/` (`src/og.js`); lihat BP-00 Perlu dicek |
| Daftar centang panduan, kontras tinggi, pantauan resmi, matriks program | `/panduan`, `/kebijakan` (GM-12 sampai GM-15) | CRM klien, peta kunjungan | Riwayat organisasi sudah ada (C-17); peta akan kosong |
| Peta panas isu, poster provinsi, treemap, linimasa pimpinan | `/risiko`, `/wilayah/<kode>`, `/sistem`, `/o/<id>` | Matriks peran lembaga, sankey pemilik | Tidak ada sumbernya atau terlalu banyak data kosong |
| Gerbang kontras, sintaks, tautan, pemantau situs | `tests/`, `.github/workflows/` | Agenda strategis, risiko politik berskor editorial, komitmen integritas | Menyatakan sikap METI; isinya harus dari pengurus |

Rincian dan seratus poin lanjutan ada di `ADAPTASI-GEF.md`.

## pangantara

Sumber: `riset/R11-PRAKTIK-PANGANTARA.md`.

| Yang dibawa | Bentuknya di METI | Sengaja tidak dibawa | Sebabnya |
| --- | --- | --- | --- |
| Urutan penerapan: matriks hak diuji, header dan CSP, galat terbungkus, skema ber-CHECK, sebelum rute pertama | `src/hak.js`, `tests/hak.test.mjs`, `tests/gerbang-headers.test.mjs` | Supabase, Vercel, RLS PostgreSQL | METI di Cloudflare; padanannya di R11 bagian 9 |
| Cadangan D1 ke R2 dan uji pemulihan sebelum pengguna | `.github/workflows/cadangan-d1.yml`, `scripts/mesin/pulih_d1.mjs` | Tombol dummy berjejak di staging | K15 |
| Cadangan diperiksa (ukuran, tabel lengkap, ada akun) | `INFRASTRUKTUR.md` bagian cadangan | Dua peran dipegang satu orang tanpa cadangan | Titik gagal manusia (R11 bagian 8) |
| Penjaga perintah produksi dan rahasia disebut namanya bila kurang | `OPERASIONAL.md`, `.github/workflows/rilis.yml` | Aturan domain katering (PO, dapur, pemasok) | Bukan domain METI |
| Standar "lihat sebagai" lewat sesi asli, tabel kosong tetap tampil, grup wilayah tertutup | `docs/ATURAN-PEMILIK.md` S9, B13, K13 | Merek, palet, dan nama proyeknya | Tiap proyek bermerek sendiri (X7) |

Perlu dicek: isi `scripts/rilis/penjaga.mjs` yang dirancang di `INFRASTRUKTUR.md` tidak ditemukan sebagai folder `scripts/rilis/` di repo.

## Gemah Ripah

| Yang dibawa | Bentuknya di METI | Sengaja tidak dibawa | Sebabnya |
| --- | --- | --- | --- |
| Mesin armada agen ramping (roster, ilmu per agen, pembangkit) | `scripts/agents/`, `.claude/ilmu-agent/`, `AGENTS.md`, `tests/gerbang-model-agent.test.mjs` | Pola stok, PO, piutang, HPP toko | Bukan domain METI |
| Sel tabel satu baris, tanpa teks terpotong, status berikon dengan legenda, toolbar cari dan ekspor | ATURAN-PEMILIK B8, B10, B16 | Emoji sebagai ikon | METI formal; ikon SVG (ATURAN-PEMILIK X9) |
| Kop surel tanpa gambar | ATURAN-PEMILIK I8 | Warna hijau hutan toko | Palet METI dari logo METI (E-08) |

## 1001startup.id

| Yang dibawa | Bentuknya di METI | Sengaja tidak dibawa | Sebabnya |
| --- | --- | --- | --- |
| Sensus: angka ringkas, cari, chip sektor, tabel urut berlogo, laci profil | Sensus organisasi energi terbarukan | Ilustrasi gedung isometrik per perusahaan | Mahal, ditunda (`TIRU-1001STARTUP.md`) |
| Halaman sektor dan profil bersumber: jawaban, kutip, fakta, skor keyakinan, sebanding | `/sektor`, `/o/<id>` | Valuasi, unicorn, penilaian likuiditas startup, nilai tambah IDR | Tidak relevan untuk energi |
| Rapor berbentuk temuan berangka, "yang tidak diklaim", alasan sel kosong, akuntansi kapasitas tanpa hitung ganda | `/metode`, E-37, rapor triwulan | Teks deskripsi, estimasi, skor, dan logo mereka | Hak cipta dan etika (D15) |
| Peringkat pendana dan rantai pasok per perusahaan | `/investasi`, `/rantai-global` | Data mentah hasil panen di repo | `.gitignore` (`data-panen/`) |
| Fakta dan tautan sumber primer mereka, dengan atribusi dan tanggal ambil | `riset/R13-PANEN-1001.md` | Panen crawler pelatihan dan jalur `/api` mereka | Robots mereka melarang; izin tertulis masih diminta (C-13) |

## neraca-papua

Sumber: `riset/R12-PRAKTIK-NERACA-PAPUA.md`. Banyak praktik repo itu masih berupa rencana tertulis, bukan mekanisme berjalan (R12 bagian 0).

| Yang dibawa | Bentuknya di METI | Sengaja tidak dibawa | Sebabnya |
| --- | --- | --- | --- |
| Model entitas, fakta, ikatan dengan sumber, tanggal periksa, tingkat bukti | D5, `migrations/0003_*` | Gerbang sumber yang hanya memeriksa kolom tidak kosong dan empat kosakata tingkat bukti | R12 8.1: pakai enum ber-CHECK dan tolak saat impor |
| Celah data dicatat beralasan | Belum ada tabel `celah`; "belum ada data" di layar | Membuang baris tanpa sumber tanpa jejak | R12 8.2 |
| Kalimat temuan berangka sebelum bukti | ATURAN-PEMILIK G6 | Pencarian menimpa daftar tiap ketukan, grafik digambar ulang sinkron | R12 8.8; skala METI lebih besar |
| Penarik tidak menimpa data bagus dengan kosong | Jaga unggah potret (`scripts/pipa/unggah_potret.mjs`) | Artefak build terlacak di git, build tidak deterministik, dua dokumen desain tanpa wasit | R12 8.5, 8.6, 8.9 |
| Citra satelit sebagai dasar peta | Tidak dipakai | Palet tembaga | Bukan kebutuhan METI (ATURAN-PEMILIK P9, X7) |

## Selera yang bentrok dan putusannya

Sumber: `docs/ATURAN-PEMILIK.md` tabel "Aturan yang bertentangan" dan KEPUTUSAN.

| Hal | Sumber lain | Dipakai di METI | Dasar |
| --- | --- | --- | --- |
| Tombol data dummy | Aturan global dan neraca, pangantara: wajib atau berjejak | Tanpa tombol dummy | K15, X1 |
| Perataan angka tabel | Sebagian proyek: tengah | Kepala tengah, label kiri, angka rata kanan `tabular-nums` | X2, D21 |
| Kepala tabel huruf besar | S200: uppercase | Huruf awal kapital | X3, `tests/gerbang-tanpa-kapital.test.mjs` |
| Worktree agen | `AGENTS.md` lama: `isolation: worktree` | Hanya `main`; `AGENTS.md` bagian 3.3 sudah diselaraskan | X4 |
| Ikon berbingkai | S200 #49 | Ikon polos tanpa garis luar | X5 |
| Keadaan kosong | S200 #94: keadaan kosong ramah | Tabel tetap digambar; keadaan kosong besar hanya layar non-tabel | X6 |
| Palet | Navy, emas, tembaga proyek lain | Hijau METI (`public/inti/tema.css`) | X7, E-08 |
| Emoji untuk menu | MBG | Ikon SVG garis | X9 |
| Bahasa sapaan | Kasual "kamu" | Lugas dan formal; "Anda" di layar | X10, riwayat commit 24 Des |

## Belum diputus

| Hal | Bawaan sementara | Dampaknya |
| --- | --- | --- |
| Palet teks ATURAN-PEMILIK masih menyebut Midnight Energy | E-08 menang (hijau) | `ATURAN-PEMILIK.md` perlu diperbarui |
| Angka rata kanan atau tengah | Kanan | Ubah `.jm-tabel` dan gerbang serentak bila diminta |
| Izin tertulis 1001startup.id (C-13) | Fakta dan sumber primer beratribusi | Panen diaktifkan penuh atau dibuang |

## Riwayat revisi

| Revisi | Tanggal | Ringkasan perubahan | Disetujui |
| --- | --- | --- | --- |
| 01 | 25 Des 2026 | Terbit pertama dalam set BP | Menunggu tinjauan pemilik |
