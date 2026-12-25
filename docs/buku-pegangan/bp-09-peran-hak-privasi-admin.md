# BP-09 Peran, hak, privasi, dan kerja admin

| Nomor | Level | Revisi | Berlaku | Pemilik berkas |
| --- | --- | --- | --- | --- |
| BP-09 | Pedoman operasional | 01 | 25 Des 2026 | Admin platform (sekretariat METI) |

Buku ini menjawab tiga hal: siapa boleh apa, apa yang dijaga soal data pribadi, dan bagaimana admin mengerjakan tiap tab. Matriks hak dan aturan server dibaca dari kode (`src/hak/inti.js`, `src/hak/*.js`, `src/worker.js`), bukan dari dokumen lama. Bila buku ini berbeda dengan kode, kode yang berlaku dan buku ini harus diperbaiki.

## 1. Peran

Peran disimpan di akun. Urutan kolom di seluruh buku: PB publik, AN anggota, PG pengurus, KR kurator, WL wilayah, AD admin, SA super (`PERAN` di `src/hak/inti.js`).

| Peran | Siapa | Ciri hak |
| --- | --- | --- |
| publik | belum masuk, akun nonaktif, atau peran tak dikenal (`peranEfektif`) | hanya potret publik dan rute tanpa sesi |
| anggota | akun anggota METI | baca data lapis publik dan anggota, mengisi data miliknya sendiri |
| pengurus | pengurus METI | tambah lapis pengurus, tinjau pendaftaran, sikap, naskah, konsultasi, perkenalan |
| kurator | penjaga mutu data | ubah data direktori, putus koreksi, hak redaksi |
| wilayah | METI Wilayah | seperti anggota plus kontak lapis provinsinya; tanpa `cakupan_prov` hasilnya nol baris |
| admin | pengelola harian | hampir semua tulis, kecuali akun super dan beberapa sel khusus super |
| super | pengendali tertinggi | semua, termasuk akun admin, sesi super, dan daftar tolak |

Aturan turunan (semua di `src/hak/inti.js` kecuali disebut lain):

- Lapis data: publik hanya lapis publik; anggota dan wilayah mendapat publik dan anggota; pengurus, kurator, admin, super ditambah pengurus (`lapisBoleh`).
- `jagaSasaran`: tak seorang pun mengelola akunnya sendiri lewat jalur admin; admin hanya mengelola akun di bawah admin; akun admin dan super hanya oleh super.
- Akun admin baru hanya dibuat super (keputusan D26, uji `tests/akun.test.mjs`). Admin juga tidak bisa mengubah perannya sendiri.
- Super terakhir tidak bisa diturunkan, dinonaktifkan, atau dihapus (trigger pada migrasi 0001).
- Akun tidak pernah dihapus, hanya dinonaktifkan (`docs/perencanaan/OPERASIONAL.md`). Menonaktifkan menghapus sesi, tautan aktivasi, dan tiket masuk.
- Tingkatan keanggotaan (individu, mahasiswa, perusahaan, keputusan K24) berbeda dengan peran. Jenis pendaftaran di kode: pelajar, individu, ngo, usaha_kecil, usaha_besar, utama (`JENIS_DAFTAR`). Jenis KTA: individu, utama, biasa, luar biasa, kehormatan (`JENIS_KTA` di `src/hak/kta.js`). Kolom tingkat gratis "tamu" (keputusan D22) belum ada di `migrations/`.

Gerbang cepat yang dipakai modul:

| Nama | Peran | Dipakai untuk |
| --- | --- | --- |
| `gerbangMasuk` | semua akun masuk | rute milik sendiri |
| `ADM_HAK` / `gerbangAdm` | admin, super | hampir semua rute `/api/admin/*` |
| `KURASI_HAK` | kurator, admin, super | koreksi |
| `SEKRETARIAT` | pengurus, admin, super | putusan perkenalan |
| `gerbangPend` | yang boleh ubah `pendaftaran` (pengurus, admin, super) | setujui atau tolak pendaftaran |

## 2. Matriks hak lengkap

Dibaca dari `MATRIKS` di `src/hak/inti.js` (dibuat otomatis dari berkas itu saat revisi 01). Regenerasi: cetak `MATRIKS` dengan `node -e 'import("./src/hak/inti.js").then(m=>console.log(m.MATRIKS))'`. Dua uji menjaga matriks: `tests/hak.test.mjs` membandingkannya dengan salinan tangan seluruh baris, dan `tests/s-worker-matriks.test.mjs` menuntut tabel bagian 1 `docs/perencanaan/KEAMANAN-PRIVASI.md` memuat setiap jenis dengan sel identik. Ubah matriks berarti ubah ketiganya.

Kode sel:

| Sel | Arti |
| --- | --- |
| `-` | tidak ada hak |
| B | baca saja (tetap disaring lapis) |
| B prov | baca, dibatasi provinsi akun |
| T | baca, tambah, ubah; koreksi ditambah tinjau dan kirim; entitas dan orang ditambah hapus keras; riwayat, agenda, konten METI, catatan rilis ditambah hapus; naskah dan antrean otorisasi ditambah tinjau; sesi ditambah cabut |
| T diri | baca dan ubah milik sendiri (sesi: baca dan cabut) |
| T milik | baca semua, ubah hanya baris miliknya |
| T daftar | baca, tambah, ubah milik sendiri |
| T bukan-super | T kecuali baris super |
| T cabut, T cabut bukan-super | boleh mencabut sesi; yang kedua tidak untuk sesi super |
| T kirim | mengirim usulan dan membaca kirimannya sendiri |
| T kirim prov | T kirim dalam provinsinya |
| B sah | hanya naskah yang sudah disahkan |
| B konten | hanya konten yang sudah lolos otorisasi |
| T tinjau | baca dan tinjau |
| T putus | baca dan tinjau, naskah yang bukan draf |
| T catat | baca dan tambah catatan |

| Jenis data | PB | AN | PG | KR | WL | AD | SA |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `entitas` | B | B | B | T | B | T | T |
| `fakta` | B | B | B | T | B | T | T |
| `ikatan` | B | B | B | T | B | T | T |
| `orang` | B | B | B | T | B | T | T |
| `kontak` | `-` | `-` | T | B | B prov | T | T |
| `terlarang` | `-` | `-` | `-` | `-` | `-` | `-` | `-` |
| `potret_publik` | B | B | B | B | B | B | B |
| `potret_anggota` | `-` | B | B | B | B | B | B |
| `potret_pengurus` | `-` | `-` | B | B | `-` | B | B |
| `akun` | `-` | T diri | T diri | T diri | T diri | T bukan-super | T |
| `sesi` | `-` | T diri | T diri | T diri | T diri | T cabut bukan-super | T |
| `koreksi` | `-` | T kirim | T kirim | T | T kirim prov | T | T |
| `riwayat` | `-` | `-` | T milik | `-` | `-` | T | T |
| `agenda` | `-` | B | B | B | B | T | T |
| `konten_meti` | `-` | B konten | B konten | B konten | B konten | T | T |
| `konten_otorisasi` | `-` | `-` | T tinjau | `-` | `-` | T | T |
| `naskah` | `-` | B sah | T putus | B sah | B sah | T | T |
| `naskah_catatan` | `-` | `-` | T catat | `-` | `-` | B sah | T catat |
| `event_atur` | `-` | B | B | B | B | T | T |
| `event_daftar` | `-` | T daftar | T daftar | T daftar | T daftar | T | T |
| `jejak` | `-` | `-` | `-` | `-` | `-` | B | B |
| `daftar_tolak` | `-` | `-` | `-` | `-` | `-` | `-` | B |
| `pendaftaran` | `-` | `-` | T | `-` | `-` | T | T |
| `konsultasi` | `-` | T daftar | T daftar | T daftar | T daftar | T | T |
| `sesi_admin` | `-` | `-` | `-` | `-` | `-` | T cabut bukan-super | T cabut |
| `surel_minta` | `-` | T daftar | T daftar | T daftar | T daftar | T | T |
| `konsultasi_putus` | `-` | `-` | T | T | `-` | T | T |
| `keyakinan` | `-` | T daftar | T daftar | T daftar | T daftar | T | T |
| `akademi_nilai` | `-` | T daftar | T daftar | T daftar | T daftar | T | T |
| `proyek_foto` | `-` | T daftar | T daftar | T daftar | T daftar | T | T |
| `permintaan_hijau` | `-` | T daftar | T daftar | T daftar | T daftar | T | T |
| `proyek_dana` | `-` | T daftar | T daftar | T daftar | T daftar | T | T |
| `kerja_minat` | `-` | T daftar | T daftar | T daftar | T daftar | T | T |
| `mentor` | `-` | T daftar | T daftar | T daftar | T daftar | T | T |
| `mentor_minta` | `-` | T daftar | T daftar | T daftar | T daftar | T | T |
| `lencana` | `-` | T daftar | T daftar | T daftar | T daftar | T | T |
| `laporan_warga` | `-` | T daftar | T daftar | T daftar | T daftar | T | T |
| `surel_keluar` | `-` | `-` | `-` | `-` | `-` | T | T |
| `minat_unit` | `-` | T daftar | T daftar | T daftar | T daftar | T | T |
| `event_stan` | `-` | T daftar | T daftar | T daftar | T daftar | T | T |
| `cek_fakta` | `-` | T daftar | T daftar | T daftar | T daftar | T | T |
| `hukum_ringkas` | `-` | B | B | B | B | T | T |
| `iuran_bayar` | `-` | T daftar | T daftar | T daftar | T daftar | T | T |
| `org_anggota` | `-` | T daftar | T daftar | T daftar | T daftar | T | T |
| `org_undangan` | `-` | T daftar | T daftar | T daftar | T daftar | T | T |
| `org_atur` | `-` | `-` | B | B | B | T | T |
| `perkenalan` | `-` | T daftar | T | T daftar | T daftar | T | T |
| `perkenalan_pilihan` | `-` | T daftar | T daftar | T daftar | T daftar | T daftar | T daftar |
| `statistik_anggota` | `-` | `-` | B | `-` | B prov | B | B |
| `macet_tinjau` | `-` | B | T | T | B | T | T |
| `klub_anggota` | `-` | T daftar | T daftar | T daftar | T daftar | T | T |
| `klub_agregat` | `-` | B | B | B | B | B | B |
| `rilis_catatan` | `-` | B | B | B | B | T | T |
| `baru_lihat` | `-` | T daftar | T daftar | T daftar | T daftar | T daftar | T daftar |
| `tur_selesai` | `-` | T daftar | T daftar | T daftar | T daftar | T daftar | T daftar |
| `sikap_meti` | `-` | B sah | T putus | B sah | B sah | T | T |
| `forum` | `-` | T daftar | T daftar | T daftar | T daftar | T | T |
| `akun_totp` | `-` | T daftar | T daftar | T daftar | T daftar | T daftar | T daftar |
| `survei_tahunan` | `-` | T daftar | T daftar | T daftar | T daftar | T daftar | T daftar |
| `survei_agregat` | `-` | `-` | B | `-` | `-` | B | B |
| `ganti_surel` | `-` | T daftar | T daftar | T daftar | T daftar | T | T |
| `riwayat_masuk` | `-` | `-` | `-` | `-` | `-` | B | B |
| `pemberitahuan` | `-` | B | B | B | B | B | B |
| `suara` | `-` | T kirim | T kirim | T kirim | T kirim | T | T |
| `pokja` | `-` | T daftar | T daftar | T daftar | T daftar | T | T |
| `ruang_kerja` | `-` | T daftar | T | T daftar | T daftar | T | T |
| `setoran` | `-` | T kirim | T kirim | T kirim | T kirim | T | T |
| `halaman_lembaga` | `-` | T daftar | T daftar | T daftar | T daftar | T tinjau | T tinjau |
| `diskusi` | `-` | T daftar | T daftar | T daftar | T daftar | T | T |
| `pengumuman` | `-` | B | B | B | B | T | T |
| `trafik` | `-` | `-` | `-` | `-` | `-` | B | B |
| `acara_materi` | `-` | B | B | B | B | T | T |
| `acara_bayar` | `-` | T kirim | T kirim | T kirim | T kirim | T | T |
| `direktori_anggota` | `-` | T daftar | T daftar | T daftar | T daftar | T | T |
| `event_usul` | `-` | T daftar | T daftar | T daftar | T daftar | T | T |
| `kta_anggota` | `-` | T daftar | T daftar | T daftar | T daftar | T | T |

Catatan penting yang tidak terlihat dari tabel:

- `terlarang` (data yang tidak boleh ada) ditolak untuk semua peran, termasuk super.
- Konten METI: non admin, super, pengurus hanya melihat berita dan unggahan pustaka yang tidak sedang menunggu di `konten_otorisasi`.
- Naskah: admin dan super melihat semua; pengurus semua kecuali draf; yang lain hanya yang disahkan. Admin membaca catatan naskah tetapi tidak menulisnya (C-29).
- Kolom rahasia (sandi, garam, hash token, kunci R2, dan sejenisnya) tidak pernah keluar lewat baca dan tidak masuk jejak (`susunJejak`, uji `tests/hak.test.mjs`).
- Akses D1 hanya lewat `src/hak.js` dan `src/hak/**` (uji `tests/gerbang-d1.test.mjs`). Ubah hak = ubah di satu tempat.

## 3. Rute tanpa sesi

Selain daftar di bawah, semua halaman dan API meminta sesi (keputusan D19). Sumber: konstanta `PUBLIK`, `API_PUBLIK`, `API_KTA_PUBLIK` di `src/worker.js`.

| Kelompok | Rute |
| --- | --- |
| Beranda | `/`, `/index.html`, `beranda.js` dan `beranda.css`, `/data/beranda*.json`, `/data/angka_kunci.json`, `/spekulasi.json` |
| Aset | `/a/*`, `/inti/*`, `/i18n/`, `/fonts/`, ikon, logo mitra, sebagian bendera, `/img/beranda/*`, `tema.js`, `i18n.js`, `404.js`, `kta.css`, `/favicon`, `/robots.txt` |
| Masuk dan akun | `/masuk`, `/aktivasi`, `/ganti-sandi`, `/404` beserta skripnya |
| Daftar dan langganan | `/daftar`, `/daftar/lacak`, `/langganan`, `/berhenti` |
| Verifikasi | `/kta/v/<token>`, `/sertifikat/v/<token>`, `/sertifikat/a/<token>`, `/data/keanggotaan.json` |
| Berbagi | `/og/*`, `/sematan/*`, `/kalender.ics` (sesi atau token HMAC berversi yang bisa dicabut) |
| API | `/api/masuk`, `/api/masuk/totp`, `/api/masuk/google`, `/api/keluar`, `/api/masuk/google/kembali`, `/api/status`, `/api/aktivasi`, `/api/saya`, `/api/langganan`, `/api/langganan/berhenti`, `/api/daftar` beserta `foto`, `lacak`, `bukti`, `bayar-online`, `midtrans/notifikasi`, `/api/wa/tanya` dan `/api/wa/pengumuman` (butuh `WA_RAHASIA`), verifikasi KTA dan sertifikat |

Halaman terkunci di server: `/direktori` untuk akun apa pun yang masuk; `/admin` hanya admin dan super (lainnya 403). Gagal membaca sesi berarti tamu, tidak pernah "lolos". Aturan D19 dan E-02: seluruh situs wajib masuk, kecuali ringkasan beranda agregat.

## 4. Sesi, sandi, dan verifikasi dua langkah

| Hal | Aturan | Berkas |
| --- | --- | --- |
| Kuki sesi | `sesi`, HttpOnly, Secure, SameSite=Lax, 14 hari; D1 hanya menyimpan hash SHA-256 | `src/sesi.js` |
| Sandi | PBKDF2-SHA256 sasaran 210.000 iterasi, turun ke 100.000 bila runtime menolak; garam 16 byte; panjang 12 sampai 128; tidak boleh sama dengan surel; di-hash ulang saat masuk | `src/sandi.js` |
| Gagal masuk | 10 per 15 menit per IP, 50 per 15 menit per surel; pesan seragam; surel tak dikenal dihitung sama | `src/sesi.js` |
| Tautan aktivasi | berlaku 72 jam, sekali tampil; 10 percobaan per jam per IP | `src/akun.js`, `src/sesi.js` |
| Ganti sandi | 10 per jam; sandi baru tidak boleh sama; sesi lain dicabut | `src/sesi.js` |
| Akun wajib ganti sandi | hanya boleh ganti sandi, keluar, saya, status | `src/worker.js` |
| TOTP | RFC 6238, 30 detik, 6 angka, toleransi satu langkah, kode tidak bisa dipakai ulang; rahasia terenkripsi AES-GCM dengan `TOTP_RAHASIA`; 10 kode pemulihan sekali pakai; tiket 5 menit; 5 percobaan per 15 menit per akun, 20 per IP | `src/totp.js` |
| TOTP wajib | admin dan super tanpa TOTP ditolak `totp_wajib` 403 pada tindakan kelola akun (ubah akun, tautan aktivasi, sandi sementara, ganti surel, matikan 2FA, cabut sesi akun, usul surel; fungsi `pengelola` di `src/akun_kelola.js`), kecuali `TOTP_LONGGAR=1` atau `TOTP_RAHASIA` kosong | `src/akun_kelola.js` |
| Sidik IP | SHA-256 dari garam, tanggal, dan IP (IPv6 /64), 16 heksa; garam berganti harian; tanpa `IP_SALT` galat | `src/util.js` |
| Keluar | menghapus cache peramban lewat `clear-site-data` | `src/worker.js` |

Fitur TOTP mati bila `TOTP_RAHASIA` kosong. Jangan ganti kuncinya sesudah ada akun ber-TOTP: rahasia lama tak terbaca dan hanya kode pemulihan yang jalan (`.dev.vars.example`).

## 5. CSRF, CSP, dan header

- CSRF (`csrfSah`): tiap permintaan tulis wajib header `x-pb: 1`; `Sec-Fetch-Site` harus same-origin bila ada; `Origin` harus cocok; tanpa keduanya ditolak. Pengecualian: `/api/statistik` dan `/api/trafik` memakai cek asal; notifikasi Midtrans diverifikasi tanda tangan SHA512.
- Badan permintaan: wajib `application/json`, batas bawaan 64 KB, dibaca bertahap (`bacaBody`).
- Header ada di `public/_headers` dan cerminannya `HEADER_KEAMANAN` di `src/util.js`: HSTS satu tahun, nosniff, `X-Frame-Options: DENY`, referrer ketat, Permissions-Policy mematikan kamera, mikrofon, lokasi, pembayaran, USB, COOP same-origin.
- CSP: `default-src 'self'`, skrip dan gaya hanya dari sendiri, gambar tambahan `tiles.openfreemap.org` dan `i.ytimg.com`, bingkai hanya YouTube nocookie, Instagram, LinkedIn, `frame-ancestors 'none'`, `object-src 'none'`.
- `/direktori`, `/admin`, `/masuk`, `/aktivasi`, `/berhenti`: `noindex` dan `no-store`.
- Penangan inline (`onerror`, `onload`) tidak pernah jalan karena CSP (uji `tests/gerbang-tanpa-onerror.test.mjs`).
- Gerbang: `tests/gerbang-headers.test.mjs`. Baris CSP harus di bawah 2.000 karakter, batas Cloudflare (lihat BP-02).

## 6. Data pribadi dan UU PDP

Rujukan rinci: `docs/perencanaan/KEAMANAN-PRIVASI.md` bagian 3 dan 11.

| Hal | Aturan |
| --- | --- |
| Data yang tidak boleh dikumpulkan | agama, status kawin, tanggal lahir, alamat rumah, NIK, biometrik, kesehatan, keuangan, data anak (bagian 3 dokumen keamanan) |
| Dasar dan persetujuan | halaman masuk meminta setuju pada kebijakan privasi METI; kontak narahubung acara hanya tampil bila disetujui |
| Akses kontak | hanya pengurus, kurator, admin, super, dan wilayah untuk provinsinya (baris `kontak`) |
| Statistik | sel kecil disembunyikan (`src/anon.js`, ambang di `public/inti/anon.js`) |
| Foto | berkas pribadi di R2; unggahan foto agenda, kiriman, profil, dan halaman lembaga menolak metadata EXIF/XMP |
| Ekspor | potret publik melewati pemindai data pribadi |
| Repo publik | tanpa rahasia, data pribadi, atau `account_id` |

### 6.1 Masa simpan yang benar-benar dijalankan

Fungsi `sapu` di `src/hak/inti.js`, dipanggil cron harian (`wrangler.jsonc`, jadwal `0 18 * * *`).

| Data | Masa simpan |
| --- | --- |
| Sesi kedaluwarsa | dihapus |
| Baris batas laju | jendela ditambah satu hari |
| Tiket masuk kedaluwarsa; pemasangan TOTP belum selesai | dihapus; lebih dari satu hari |
| Catatan gagal masuk per akun | 90 hari (`sapuGagalMasuk`, `SIMPAN_GAGAL`) |
| Riwayat masuk berhasil | layar menampilkan 90 hari; barisnya tetap ada di `jejak` (tidak disapu) |
| Perkenalan | kedaluwarsa 30 hari; hapus permanen 365 hari sesudah selesai |
| Undangan organisasi | 7 hari sesudah kedaluwarsa |
| Pendaftaran ditolak | 90 hari, **hanya bila `RETENSI_DAFTAR=1`** (bawaan mati, belum diputus) |

### 6.2 Hak subjek data

Target balasan 14 hari kerja (angka bawaan `KEAMANAN-PRIVASI.md` bagian 3, perlu konfirmasi hukum). Dokumen itu merencanakan surel privasi, halaman Privasi, atau tombol di profil; ketiganya belum ditemukan di aplikasi (halaman masuk hanya menautkan kebijakan privasi di metiires.or.id). Sementara ini terima lewat pesan ke METI dan catat tanggal terimanya.

| Permintaan | Cara memenuhi sekarang |
| --- | --- |
| Lihat data | akun sendiri di halaman profil; selain itu admin menyiapkan manual |
| Perbaiki | pemilik data mengusulkan koreksi (tab koreksi) atau admin mengubah |
| Cabut tampil di direktori | cabut klaim portal atau tandai dirahasiakan |
| Nonaktifkan akun | tab Akun |
| Hapus permanen | **belum ada jalur**. Kendala `ON DELETE SET NULL` bertabrakan dengan `CHECK`; butuh migrasi dulu (`docs/perencanaan/OPERASIONAL.md`) |
| Unduh salinan data sendiri | **belum ada** tombol ekspor mandiri |

### 6.3 Pelanggaran data

Pemberitahuan tertulis ke subjek dan lembaga dalam 3 x 24 jam (UU PDP Pasal 46, dirujuk di `docs/perencanaan/KEAMANAN-PRIVASI.md`). Laporan kerentanan lewat alamat di `SECURITY.md`. Pejabat pelindungan data belum ditunjuk (KP-2).

Langkah awal saat dicurigai bocor: cabut sesi terkait (tab Keamanan), ganti rahasia Cloudflare yang terdampak, catat waktu temuan, kumpulkan jejak (tab Jejak), lalu eskalasi ke super.

## 7. Pemisahan tugas dan dua kunci

| Keputusan | Pengaju | Pemutus | Penegak |
| --- | --- | --- | --- |
| Naskah disahkan | admin atau super mengajukan | pengurus atau super, bukan pembuat atau penyunting | `src/hak/naskah.js` |
| Sikap resmi METI | admin membuat draf dari naskah sah | pengurus atau super, bukan pembuat atau penyunting | trigger migrasi 0047 dan 0051 |
| Pemungutan suara | admin membuat | admin lain mengesahkan | `src/hak/suara.js` |
| Klaim, ajuan, wilayah, orang | anggota | admin, bukan pengaju | `src/hak/klaim.js` |
| Usul event | anggota | admin, bukan pengusul | `src/hak/event_usul.js` |
| Setoran dokumen | anggota | admin, bukan penyetor | `src/hak/setoran.js` |
| Tulisan media | anggota | redaksi, bukan penulis | migrasi 0076 |
| Koreksi data | anggota, pengurus, wilayah | kurator, admin, super; bukan pengaju | `src/hak/admin.js` |
| Perkenalan | anggota | sekretariat, bukan pemohon atau sasaran | `src/hak/perkenalan.js` |
| Laporan pesan | pelapor | admin yang bukan pelapor maupun terlapor | `src/hak/surat.js` |
| Diskusi disembunyikan | pelapor | admin; tidak boleh meloloskan komentarnya sendiri | `src/hak/diskusi.js` |
| Bukti iuran, bukti acara, sertifikat anggota, halaman lembaga | pemilik | admin lain | modul masing-masing |
| Akun admin atau super | super | super | `jagaSasaran` |

Konsekuensi praktis: dengan hanya satu admin aktif, sebagian antrean tidak bisa diputus. Selalu jaga minimal dua akun admin (atau admin dan super) yang benar-benar dipakai, plus dua super agar aturan super terakhir tidak mengunci.

### 7.1 Siapa memutus apa

| Urusan | Pemutus akhir | Dicatat di |
| --- | --- | --- |
| Arah produk dan aturan platform | pemilik (METI) | `docs/perencanaan/KEPUTUSAN-METI.md`, `docs/ATURAN-PEMILIK.md` |
| Sikap dan naskah resmi | pengurus atau super | tabel naskah dan sikap |
| Mutu data | kurator, admin | jejak |
| Keanggotaan dan akun | admin; akun pengelola oleh super | jejak |
| Keuangan kas | admin, tanpa hapus, hanya balik | tab Kas |
| Pemilihan pengurus | belum boleh memakai fitur suara sampai ada panitia, simulasi, dan pasal AD/ART (E-25) | KEPUTUSAN-METI |

## 8. Bekerja sebagai admin

Aturan umum untuk semua prosedur:

1. Masuk di `/masuk`, pasang TOTP bila belum (wajib untuk admin dan super saat `TOTP_RAHASIA` terisi). Simpan 10 kode pemulihan di luar perangkat.
2. Mulai dari tab Hari ini lalu Kotak masuk. Ambil tugas di Kotak sebelum mengerjakan agar tidak dikerjakan dua orang.
3. Setiap putusan tolak, cabut, atau balik tulis alasan yang bisa dibaca pemohon. Server menolak alasan kosong di banyak rute.
4. Jawaban 409 `konflik` berarti data sudah diputus orang lain. Muat ulang, jangan paksa.
5. Jawaban 503 `fitur_belum_aktif` berarti tabel belum ada di D1. Itu urusan migrasi, bukan salah input. Laporkan ke pemegang teknis.
6. Bukti baku semua tindakan: tab Jejak (siapa, peran, aksi, tabel, baris, waktu, ringkasan). Sebagian isi panjang hanya dicatat sebagai panjang karakter.
7. `/admin` ditolak untuk peran lain di server. Daftar tab di `public/inti/tab_admin.js` menyebut kurator, tetapi kurator mendapat 403 di `/admin`; kurator bekerja lewat `/otorisasi` (koreksi, macet). Lihat bagian 10.

### 8.1 Kelompok Hari ini

#### Ringkasan (`hariini`)
- Tujuan: melihat beban hari ini dan kesehatan data.
- Pelaku: admin, super.
- Pemicu: awal hari kerja.
- Langkah: buka tab; lihat angka antrean (`/api/admin/kotak?hitung=1`), ringkasan rentang tanggal, statistik 14 hari, dan pemberitahuan; klik kartu untuk melompat ke tab terkait.
- Bukti: tidak mengubah data.
- Bila gagal: kartu kosong atau galat: muat ulang; bila tetap, cek `/api/status` dan tab Kesehatan.

#### Kotak masuk (`kotak`)
- Tujuan: satu antrean dari semua yang menunggu.
- Pelaku: admin, super.
- Pemicu: angka antrean tidak nol.
- Langkah: pilih butir; tekan ambil tugas (PUT `/api/admin/kotak/tugas`); kerjakan di tab asalnya; lepas bila batal (DELETE).
- Bukti: penanggung tugas tercatat per butir.
- Bila gagal: 409 saat ambil berarti sudah diambil orang lain.

### 8.2 Kelompok Anggota

#### Persetujuan (`persetujuan`)
- Tujuan: mengubah pendaftaran menjadi akun.
- Pelaku: admin, super (pengurus berhak lewat API, lihat bagian 10).
- Pemicu: pendaftaran berstatus menunggu.
- Langkah: buka daftar menunggu; periksa data dan foto; periksa bukti bayar (terima atau tolak); tekan Setujui; salin tautan aktivasi (tampil sekali, 72 jam) dan kirim ke pendaftar; atau Tolak dengan catatan (wajib, 3 sampai 500 karakter). Pengaturan formulir ada di `pengaturan-daftar`.
- Bukti: jejak `pendaftaran setuju` atau `pendaftaran tolak`, dan jejak tambah akun. Akun yang disetujui tanpa bayar lunas ditandai `tanpa_lunas`.
- Bila gagal: 409 sudah diputus; tautan hilang: buat ulang dari tab Akun; surel sudah punya akun: periksa di tab Akun.

#### Akun (`akun`)
- Tujuan: membuat, mengubah, menonaktifkan, dan memulihkan akun.
- Pelaku: admin (hanya akun di bawah admin), super.
- Pemicu: orang baru, lupa sandi, ganti surel, keluar organisasi.
- Langkah: buat dengan surel, nama (maks 120), peran (wilayah wajib `cakupan_prov` dua angka) dan kirim tautan aktivasi; ubah status atau peran; reset lewat tautan aktivasi baru atau sandi sementara (20 karakter, alasan 5 sampai 200, sekali tampil, berlaku 72 jam); matikan 2FA bila perangkat hilang; cabut sesi; putus permintaan ganti surel; lihat riwayat masuk 90 hari (akun super hanya oleh super).
- Bukti: jejak tabel `akun`.
- Bila gagal: `dilarang` berarti sasaran di atas hak Anda atau diri sendiri; `totp_wajib` berarti pasang TOTP dulu; batas 30 tindakan kelola per jam per admin; akun yang belum pernah punya sandi dan diaktifkan kembali menjadi menunggu.

#### Anggota METI (`anggota`)
- Tujuan: memelihara daftar anggota METI (data pribadi).
- Pelaku: admin, super. Rute `/api/admin/anggota-meti` menolak peran lain, termasuk pengurus (`src/direktori.js`).
- Pemicu: perubahan keanggotaan.
- Langkah: cari dan saring; tambah, ubah, atau hapus baris lewat formulir (`/api/admin/anggota-meti`); pilih banyak bila perlu; unduh CSV.
- Bukti: jejak.
- Bila gagal: galat validasi per kolom. Berkas CSV berisi data pribadi; hapus sesudah dipakai.

#### KTA (`kta`)
- Tujuan: menerbitkan dan mengelola kartu anggota, sekaligus memutus bukti iuran.
- Pelaku: admin, super.
- Pemicu: klaim KTA masuk, masa berlaku habis, bukti iuran diunggah.
- Langkah: terbitkan (anggota, nama, tahun masuk 1999 sampai 2100) atau putus klaim: setujui (jenis dan tanggal berlaku wajib), tolak (hanya klaim tertunda tanpa nomor), perpanjang, cabut; atur masa massal (`/api/admin/kta/masa`); unduh CSV; periksa bukti iuran lalu setuju atau tolak (tolak isi alasan).
- Bukti: jejak tabel `kta`; verifikasi publik hanya menampilkan nama, jenis, status, masa berlaku.
- Bila gagal: cabut membuat tautan verifikasi menampilkan tidak aktif; `konflik` pada iuran berarti bukan lagi menunggu atau bukti milik Anda sendiri.

#### Iuran (`iuran`)
- Tujuan: mengingatkan iuran yang akan habis.
- Pelaku: admin, super.
- Pemicu: 60, 30, atau 7 hari sebelum masa habis.
- Langkah: buka daftar pengingat (`/api/admin/iuran-ingat`); pilih anggota; cetak surat pengingat dan kirim sendiri.
- Bukti: tab ini tidak mengirim surel; simpan salinan surat sendiri.
- Bila gagal: daftar kosong berarti tidak ada yang mendekati habis atau masa berlaku KTA belum diisi.

#### Sertifikat (`sertifikat`)
- Tujuan: memutus sertifikat yang diajukan anggota untuk profil direktori anggota.
- Pelaku: admin, super.
- Pemicu: sertifikat menunggu.
- Langkah: buka, periksa berkas, setujui atau tolak (`/api/admin/direktori-anggota/sertifikat`).
- Bukti: jejak.
- Bila gagal: sertifikat milik sendiri ditolak (`sendiri`).

#### Keanggotaan (`keanggotaan`)
- Tujuan: melihat statistik agregat anggota.
- Pelaku: pengurus, admin, super, wilayah (dibatasi provinsi).
- Pemicu: laporan berkala.
- Langkah: pilih periode; baca grafik (`/api/admin/keanggotaan/statistik`).
- Bukti: hanya baca.
- Bila gagal: angka disembunyikan karena sel kecil; itu disengaja.

#### Surel (`surel`)
- Tujuan: memutus permintaan alamat surel organisasi dan mengelola antrean surel keluar.
- Pelaku: admin, super.
- Pemicu: permintaan berstatus diajukan.
- Langkah: setujui dengan alamat yang diminta atau tolak dengan catatan; **buat kotak suratnya manual di penyedia**; kembali dan tandai dibuat. Untuk surel keluar: rakit, setujui, atau batalkan buletin.
- Bukti: jejak tabel `surel_minta`.
- Bila gagal: alamat tidak sah ditolak; tombol kirim tidak ada karena pengiriman mati (K19).

#### Keamanan (`keamanan`)
- Tujuan: memantau sesi, gagal masuk, dan matriks hak.
- Pelaku: admin, super.
- Pemicu: laporan akun dicurigai, tinjauan mingguan.
- Langkah: lihat sesi aktif dan cabut yang mencurigakan (sesi super hanya oleh super); tinjau gagal masuk 30 hari; baca matriks hak (baca saja).
- Bukti: jejak cabut sesi.
- Bila gagal: sesi milik sendiri yang sedang dipakai diakhiri lewat Keluar.

### 8.3 Kelompok Organisasi

#### Pokja (`pokja`)
- Tujuan: mengelola kelompok kerja (migrasi 0070).
- Pelaku: admin, super.
- Pemicu: pokja baru atau perubahan arah kerja.
- Langkah: buat atau ubah pokja dan bidangnya (`/api/admin/pokja`); lihat keaktifan 90 hari. Anggota diatur di ruang pokja, bukan di tab ini.
- Bukti: jejak.
- Bila gagal: cek kolom wajib.

#### Kas (`kas`)
- Tujuan: mencatat kas dengan bukti.
- Pelaku: admin, super.
- Pemicu: transaksi terjadi.
- Langkah: catat transaksi dengan berkas bukti; salah catat: balik dengan alasan minimal 5 karakter (membuat baris pembalik).
- Bukti: baris kas dan jejak; tidak ada hapus.
- Bila gagal: 409 berarti transaksi sudah pernah dibalik.

#### Suara (`suara`)
- Tujuan: menyelenggarakan pemungutan suara non-pemilihan pengurus.
- Pelaku: admin, super (dua orang berbeda).
- Pemicu: agenda yang butuh keputusan anggota.
- Langkah: buat (draf); bangun daftar pemilih (hanya saat draf); jalankan periksa data (misalnya akun tanpa KTA); admin lain mengesahkan; bila perlu batalkan dengan alasan.
- Bukti: jejak; pembuat dan pengesah tercatat.
- Bila gagal: sahkan ditolak bila pembuat sendiri, daftar pemilih atau kandidat kosong, atau tanggal akhir lewat. Jangan untuk pemilihan pengurus (E-25).

#### METI Wilayah (`metiwilayah`)
- Tujuan: memelihara status dan profil METI Wilayah dan memproses pengajuan.
- Pelaku: admin, super.
- Pemicu: pengajuan provinsi baru.
- Langkah: baca berkas pengajuan; majukan tahap berurutan diajukan, ditinjau, sk_terbit, pelantikan, berdiri, atau tolak dengan catatan; ubah status (berdiri, segera, rencana, belum) dan profil.
- Bukti: jejak.
- Bila gagal: tahap tidak boleh meloncat; satu ajuan terbuka per akun per provinsi, paling banyak tiga per akun.

#### Portal (`portal`)
- Tujuan: memutus klaim organisasi, ajuan, wilayah, dan profil orang, serta menautkan akun ke wilayah.
- Pelaku: admin, super.
- Pemicu: klaim atau ajuan masuk.
- Langkah: pilih tipe (klaim, ajuan, wilayah, orang); periksa bukti hubungan; setuju atau tolak (catatan wajib untuk tolak dan cabut); profil orang juga bisa dicabut; tautkan akun wilayah dengan akun_id atau surel dan kode provinsi; hapus tautan bila perlu.
- Bukti: jejak.
- Bila gagal: tidak boleh menyetujui klaim milik sendiri.

#### Halaman lembaga (`halaman`)
- Tujuan: meninjau halaman organisasi yang diajukan.
- Pelaku: admin, super (hak tinjau).
- Pemicu: halaman menunggu.
- Langkah: buka rincian; bandingkan dengan sumber; putus dengan versi yang sedang dibaca; cabut bila sudah tayang tetapi keliru.
- Bukti: jejak.
- Bila gagal: versi basi ditolak, muat ulang; tidak bisa memutus ajuan sendiri.

#### Klub pembeli hijau (`klub`)
- Tujuan: menyetujui anggota klub.
- Pelaku: admin, super.
- Pemicu: permintaan bergabung.
- Langkah: setujui, tolak, atau cabut; tolak dan cabut pakai alasan 3 sampai 500 karakter.
- Bukti: jejak.
- Bila gagal: statistik klub disembunyikan di bawah ambang.

#### Perkenalan (`perkenalan`)
- Tujuan: menjembatani permintaan kenalan lewat sekretariat.
- Pelaku: pengurus, admin, super.
- Pemicu: permintaan baru.
- Langkah: tinjau; tanya (sasaran punya akun menjawab sendiri; tanpa akun, catat jawaban ya atau tidak dan kanalnya: telepon, surel, tatap muka, tanpa isi percakapan); teruskan atau tolak dengan alasan; selesai.
- Bukti: jejak; permintaan kedaluwarsa 30 hari.
- Bila gagal: pemohon atau sasaran tidak boleh memutus; alasan tanpa kontak; kuota pemohon 3 aktif dan 5 per bulan.

### 8.4 Kelompok Data

#### Setoran dokumen (`setoran`)
- Tujuan: meninjau dokumen setoran anggota.
- Pelaku: admin, super.
- Pemicu: setoran menunggu.
- Langkah: buka berkas, cek hak terbit dan data pribadi di dalamnya, rapikan judul, jenis, topik, lalu setuju, tolak, atau cabut (alasan wajib untuk tolak dan cabut).
- Bukti: jejak.
- Bila gagal: admin tidak memutus setorannya sendiri; "sudah" berarti status sudah berubah.

#### Koreksi (`koreksi`)
- Tujuan: memperbaiki data lewat usulan bersumber.
- Pelaku: kurator (di `/otorisasi`), admin, super.
- Pemicu: usulan baru.
- Langkah: baca nilai lama dan nilai benar; buka sumber dan dokumen pendukung (wajib sejak migrasi 0060, E-22); setuju atau tolak dengan catatan maksimum 500 karakter (server tidak mewajibkannya; tetap tulis saat menolak).
- Bukti: jejak tabel koreksi; perubahan data tampil pada riwayat.
- Bila gagal: usulan sendiri ditolak 403; sudah diputus: konflik.

#### Kiriman (`kiriman`)
- Tujuan: meninjau kiriman anggota (foto proyek, hijau, dana, laporan warga, mentor, dan lainnya) serta klaim cek fakta.
- Pelaku: admin, super.
- Pemicu: kiriman menunggu.
- Langkah: pilih jenis; periksa isi dan izin foto; setuju atau tolak (alasan minimal 3); untuk cek fakta pilih putusan benar, sebagian, keliru, atau tidak pasti beserta sumber.
- Bukti: jejak.
- Bila gagal: kiriman sudah ditarik pengirim (status ditarik) tidak bisa diputus.

#### Proyek macet (`macet`)
- Tujuan: meninjau proyek yang tidak bergerak.
- Pelaku: kurator dan pengurus (di `/otorisasi`), admin, super.
- Pemicu: daftar proyek macet terbit.
- Langkah: pilih proyek; putus abaikan (wajib alasan dan tanggal "sampai" yang belum lewat), pantau, atau selesai; alasan 5 sampai 300 karakter.
- Bukti: jejak.
- Bila gagal: tanggal lewat ditolak.

#### Kesehatan data (`kesehatan`)
- Tujuan: melihat data basi, galat peramban, tugas terjadwal, kecepatan halaman, dan kelengkapan data.
- Pelaku: admin, super.
- Pemicu: awal hari, laporan pengguna.
- Langkah: baca bagian atas (`kesegaran.json` dan `/api/admin/pantau`); klik ubin kelengkapan untuk memilih daftar masalah; perbaiki lewat tab terkait atau pipa data.
- Bukti: hanya baca.
- Bila gagal: laporkan ke pemegang teknis bila galat Worker berulang atau tugas cron tidak jalan.

#### Kesegaran (`kesegaran`)
- Tujuan: memastikan data tidak basi.
- Pelaku: admin, super.
- Pemicu: mingguan.
- Langkah: baca `kesegaran.json`, `riwayat/perubahan_terbaru.json`, dan `konsistensi.json` (tanpa panggilan server); untuk yang lewat ambang jalankan panen lewat workflow GitHub.
- Bukti: tanggal potret.
- Bila gagal: angka "segar" tidak berarti data baru bila potretnya lama; bandingkan dengan tanggal hari ini (temuan di `docs/perencanaan/ULASAN-ISI.md`).

### 8.5 Kelompok Konten

#### Konten beranda (`beranda`)
- Tujuan: mengatur isi beranda.
- Pelaku: admin, super.
- Pemicu: kampanye atau agenda baru.
- Langkah: ubah isian; simpan (PUT `/api/admin/konten-beranda`); periksa beranda dalam dua bahasa.
- Bukti: jejak.
- Bila gagal: beranda publik hanya boleh angka agregat; tautan harus sah.

#### Unduhan pustaka (`pustaka`)
- Tujuan: rekap unduhan dokumen pustaka.
- Pelaku: admin, super.
- Pemicu: laporan bulanan.
- Langkah: telusuri halaman demi halaman.
- Bukti: hanya baca.
- Bila gagal: tidak ada data berarti belum ada unduhan.

#### Agenda (`agenda`)
- Tujuan: mencatat kegiatan METI beserta bukti.
- Pelaku: tulis hanya admin dan super.
- Pemicu: kegiatan dijadwalkan atau selesai.
- Langkah: buat kegiatan atau pilih yang ada; isi tempat dan notulensi; unggah foto (maks 5 MB, 40 buah, diperkecil di peramban) dan dokumen (PDF, PPTX, DOCX, XLSX maks 20 MB); tandai dokumen sumber resmi bila berpenerbit.
- Bukti: jejak tanpa teks notulensi.
- Bila gagal: foto bermetadata EXIF/XMP atau tipe salah ditolak.

#### Event (`event`)
- Tujuan: membuka pendaftaran dan mengelola acara.
- Pelaku: admin, super.
- Pemicu: acara dijadwalkan.
- Langkah: atur buka, kuota, batas, narahubung (hanya tampil bila disetujui); unduh peserta CSV; catat hadir dengan kode tiket; tutup acara (membuka sertifikat dan survei); kelola tarif, materi, dan antrean bukti bayar.
- Bukti: jejak; tiket sekali catat.
- Bila gagal: kode tidak sah untuk acara itu; bukti bayar milik sendiri ditolak.

#### Usul event (`eventusul`)
- Tujuan: memutus event usulan anggota atau organisasi.
- Pelaku: admin, super.
- Pemicu: usul menunggu.
- Langkah: baca; setuju, tolak, atau cabut (alasan wajib selain setuju). Setuju membuka pendaftaran otomatis.
- Bukti: jejak `event_usul` dan `event_atur`.
- Bila gagal: usul sendiri ditolak; versi berubah atau tanggal lewat: konflik; pengusul tidak lagi pengelola organisasi: ditolak; event tayang yang disunting kembali ke antrean.

#### Berita METI (`metiberita`)
- Tujuan: menerbitkan liputan media, liputan kegiatan, dan siaran pers.
- Pelaku: admin, super.
- Pemicu: ada berita.
- Langkah: isi judul, jenis, tautan atau isi, foto (maks 5 MB); tanpa centang terbit menjadi draf; terbitan melewati otorisasi (`/otorisasi`).
- Bukti: jejak dan antrean otorisasi.
- Bila gagal: draf tidak tampil di situs; tunggu otorisasi.

#### Dokumen pustaka (`dokpustaka`)
- Tujuan: mengunggah dokumen METI.
- Pelaku: admin, super.
- Pemicu: dokumen baru.
- Langkah: unggah PDF, PPTX, DOCX, XLSX maks 50 MB; pilih akses anggota atau pengurus; isi judul dan sumber.
- Bukti: jejak tanpa kunci R2.
- Bila gagal: tipe atau ukuran ditolak; laporan lembaga berbentuk PDF tidak boleh masuk repo.

#### Media sosial (`sosmed`)
- Tujuan: menempel tautan LinkedIn untuk tampil di umpan.
- Pelaku: admin, super.
- Pemicu: unggahan resmi baru.
- Langkah: tempel URL; hapus yang salah. Umpan Instagram dan Facebook ditarik cron bila `META_TOKEN` terisi.
- Bukti: daftar umpan.
- Bila gagal: URL tidak sah ditolak; fitur tarik mati bila rahasia kosong.

#### Catatan rilis (`rilis`)
- Tujuan: memberi tahu pengguna apa yang baru.
- Pelaku: admin, super.
- Pemicu: rilis tayang.
- Langkah: isi teks Indonesia (wajib) dan Inggris; tautan hanya jalur dalam situs; terbitkan, ubah, atau hapus.
- Bukti: jejak.
- Bila gagal: tautan luar ditolak.

### 8.6 Kelompok Komunikasi

#### Pengumuman (`pengumuman`)
- Tujuan: menayangkan pengumuman bertenggat.
- Pelaku: admin, super.
- Pemicu: informasi untuk anggota.
- Langkah: judul 5 sampai 140, isi 10 sampai 1.500, tingkat (info, penting, mendesak), sasaran (semua, anggota, pengelola, wilayah), mulai dan selesai; centang WhatsApp hanya untuk sasaran semua; cabut bila keliru.
- Bukti: jejak.
- Bila gagal: selesai harus sesudah mulai dan sekarang, maksimum 366 hari.

#### Saran (`saran`)
- Tujuan: menanggapi saran anggota.
- Pelaku: admin, super.
- Pemicu: saran baru.
- Langkah: ubah status, tulis tanggapan, pilih tayang atau tidak.
- Bukti: jejak.
- Bila gagal: sebelum menayangkan, pastikan tidak memuat data pribadi.

#### Pesan (`pesan`)
- Tujuan: menjawab pesan ke METI.
- Pelaku: admin, super.
- Pemicu: pesan belum dibalas.
- Langkah: buka utas; balas (lampiran maks 5 MB); ubah status.
- Bukti: utas pesan.
- Bila gagal: lampiran terlalu besar ditolak.

#### Surat antar anggota (`surat`)
- Tujuan: memutus laporan atas pesan antar anggota.
- Pelaku: admin, super.
- Pemicu: laporan baru.
- Langkah: baca hanya pesan yang dilaporkan beserta lima pesan sekitarnya; tindak atau abaikan; bila perlu tutup percakapan atau hentikan pengirim beberapa hari.
- Bukti: jejak.
- Bila gagal: tidak boleh memutus laporan yang Anda pelapor atau terlapor.

#### Diskusi (`diskusi`)
- Tujuan: memoderasi komentar.
- Pelaku: admin, super.
- Pemicu: laporan; tiga laporan berbeda menyembunyikan sementara.
- Langkah: sembunyikan dengan alasan atau tampilkan kembali.
- Bukti: jejak.
- Bila gagal: tidak boleh meloloskan komentar sendiri.

#### Konsultasi (`konsultasi`)
- Tujuan: mengelola usulan konsultasi kebijakan.
- Pelaku: pengurus, kurator, admin, super.
- Pemicu: konsultasi dibuka atau usulan masuk.
- Langkah: baca usulan; tolak atau gabung dengan alasan; unggah berkas maks 15 MB.
- Bukti: jejak; bagian yang sudah dikomentari tidak bisa diganti.
- Bila gagal: cek tenggat; masukan lewat batas ditutup.

#### Langganan (`langganan`)
- Tujuan: daftar pelanggan buletin.
- Pelaku: admin, super.
- Pemicu: persiapan buletin.
- Langkah: telusuri; unduh CSV bila perlu.
- Bukti: hanya baca.
- Bila gagal: berkas CSV berisi data pribadi; hapus sesudah dipakai.

### 8.7 Kelompok Analitik

#### Trafik (`trafik`)
- Tujuan: melihat pemakaian situs tanpa pelacak luar.
- Pelaku: admin, super.
- Pemicu: tinjauan mingguan.
- Langkah: pilih rentang hari (bawaan 7).
- Bukti: hanya baca.
- Bila gagal: angka bot disampel (`SAMPEL_BOT`).

#### Statistik (`statistik`)
- Tujuan: statistik halaman dan halaman tak terpakai.
- Pelaku: admin, super.
- Pemicu: keputusan menggabung atau menutup halaman.
- Langkah: pilih rentang (kini, 24 jam, 7 hari, 30 hari, semua); lihat daftar tak terpakai 30 atau 90 hari.
- Bukti: hanya baca.
- Bila gagal: data baru terkumpul sejak pencatat aktif.

#### Jejak (`jejak`)
- Tujuan: audit semua tindakan.
- Pelaku: admin, super (baca saja).
- Pemicu: sengketa, pemeriksaan, insiden.
- Langkah: saring menurut tabel, aktor, waktu.
- Bukti: jejak itu sendiri; tidak ada hapus lewat aplikasi.
- Bila gagal: kolom panjang hanya menyebut nama kolom atau panjangnya; itu disengaja.

#### Lapis akses (`lapis`)
- Tujuan: melihat tiap halaman dan jenis data, siapa yang boleh melihatnya sekarang, dan mana yang diusulkan dibuka untuk umum.
- Pelaku: admin, super.
- Pemicu: usul membuka halaman, atau sesudah menambah halaman.
- Langkah: buka tab; saring; cocokkan dengan matriks bagian 2. Sumber tabelnya `public/inti/lapis.js`; membuka halaman untuk umum butuh keputusan pemilik dan perubahan kode.
- Bukti: hanya baca.
- Bila gagal: halaman tidak muncul berarti belum terdaftar di `public/inti/peta_situs.js`.

## 9. Prosedur di `/otorisasi`

Halaman untuk putusan resmi. Tab dan peran (`public/otorisasi.js`).

#### Ajukan naskah (`masuk`)
- Tujuan: memasukkan naskah untuk disahkan. Pelaku: admin, super.
- Pemicu: notulensi, bahan, kajian, keputusan, laporan, atau lainnya siap.
- Langkah: pilih jenis; judul minimal 5; tanggal wajib; lampiran PDF, PPTX, DOCX, XLSX maks 50 MB; ajukan dari draf atau revisi.
- Bukti: versi naskah dan jejak.
- Bila gagal: isian kurang ditolak.

#### Menunggu putusan (`tunggu`)
- Tujuan: memutus naskah. Pelaku: pengurus, super.
- Pemicu: status menunggu.
- Langkah: baca versi terbaru; setujui, tolak, atau minta revisi (catatan wajib untuk tolak dan revisi, minimal 3).
- Bukti: putusan beserta versi yang dibaca.
- Bila gagal: pembuat atau penyunting tidak boleh memutus; versi berubah: 409, buka ulang.

#### Sudah disahkan (`sah`)
- Tujuan: membaca naskah resmi. Pelaku: semua akun.
- Pemicu: mencari dokumen resmi.
- Langkah: cari dan unduh. Admin atau super bisa menarik (catatan wajib).
- Bukti: jejak tarik.
- Bila gagal: tidak ada berarti belum disahkan.

#### Riwayat (`riwayat`)
- Tujuan: melihat jejak putusan. Pelaku: pengurus, admin, super.
- Pemicu: audit. Langkah: telusuri. Bukti: jejak. Bila gagal: muat ulang.

#### Redaksi tulisan (`redaksi`)
- Tujuan: memutus tulisan anggota. Pelaku: kurator, admin, pengurus, super.
- Pemicu: tulisan dikirim.
- Langkah: baca pernyataan kepentingan dan sumber; minta perbaikan, terbitkan, tolak, atau tarik (alasan minimal 5 untuk selain terbit). Versi tidak bisa diubah.
- Bukti: jejak versi; tidak ada hapus.
- Bila gagal: penulis tidak memutus tulisannya; penyunting tidak menerbitkan; versi basi ditolak; maksimum 5 kiriman menunggu per penulis.

#### Sikap resmi (`sikap`)
- Tujuan: menetapkan sikap METI. Pelaku: pengurus, admin, super (sahkan: pengurus atau super).
- Pemicu: naskah keputusan atau kajian sudah disahkan.
- Langkah: admin membuat draf dari naskah; pengesah menyetujui (cap "diubah" wajib bila isi diubah) atau mencabut dengan alasan 5 sampai 500.
- Bukti: jejak; sikap yang pernah berlaku tidak bisa dihapus.
- Bila gagal: pembuat atau penyunting tidak bisa mengesahkan.

#### Perkenalan, Keanggotaan, Proyek macet, Koreksi, Survei
- Prosedur sama dengan tab bernama sama di bagian 8. Perbedaannya hanya pintu masuk: peran pengurus, kurator, atau wilayah yang ditolak di `/admin` bekerja dari sini.
- Survei tahunan: pengurus, admin, super membaca hasil agregat saja; jawaban perorangan tidak ditampilkan. Bila gagal: hasil kosong sampai jawaban cukup.

## 10. Belum diputus

| No | Pertanyaan | Keadaan sekarang |
| --- | --- | --- |
| 1 | Masa simpan jejak | `KEAMANAN-PRIVASI.md` menulis 2 tahun, keputusan C-26 menulis 12 bulan. Sapu jejak belum ada di kode yang dibaca. Perlu diputus. |
| 2 | `RETENSI_DAFTAR` dinyalakan atau tidak | bawaan mati |
| 3 | Penghapusan akun permanen atas permintaan subjek | butuh migrasi dan keputusan hukum |
| 4 | Ekspor data mandiri | belum ada |
| 5 | Penunjukan pejabat pelindungan data (KP-2) dan butir KP-1 sampai KP-6 | terbuka |
| 6 | Konfirmasi hukum atas tenggat 14 hari kerja | terbuka |
| 7 | Keanggotaan "tamu" gratis (D22) | tidak ada di skema |

## 11. Perlu dicek

- Kurator tercantum pada daftar tab `/admin` (`public/inti/tab_admin.js`) tetapi server menolak `/admin` untuk kurator. Pilih satu: buang dari daftar tab atau buka akses terbatas.
- Pengurus berhak memutus pendaftaran lewat `gerbangPend` tetapi tidak punya halaman `/admin`, dan `/otorisasi` tidak punya tab persetujuan.
- Teks `KEAMANAN-PRIVASI.md` bagian 8 (CSP) sudah basi; ikut `public/_headers`.
- Bagian "foto orang tidak disimpan" di dokumen lama bertentangan dengan `public/img/orang` dan foto pengurus.
- Halaman Privasi dan surel privasi yang disebut `KEAMANAN-PRIVASI.md` bagian 3 belum ditemukan di aplikasi.
- Rute `GET /api/admin/anggota-meti` hanya admin dan super, sedangkan komentar di `public/admin_anggota.js` masih menulis pengurus ke atas.
- Langkah di bagian 8 ditulis dari kode, belum dicoba di layar satu per satu; coba sekali sebelum dipakai melatih admin baru.
- Beberapa rute admin tanpa tab sendiri: lowongan (`/api/admin/kerja`), kuis rekaman (`/api/admin/kuis/:rekaman`), sembunyi forum. Pastikan ada pintu masuknya.
