# BP-10 Operasi dan Infrastruktur

| Nomor | Level | Revisi | Berlaku | Pemilik berkas |
| --- | --- | --- | --- | --- |
| BP-10 | L1 | 01 | 25 Des 2026 | Pengelola repo Platform METI |

Buku ini menjawab di mana platform hidup, apa isi server, bagaimana kode dan data sampai ke produksi, apa yang dikerjakan rutin, dan apa yang dilakukan saat rusak. Dipakai sebelum merilis, saat situs bermasalah, dan saat menyerahkan pekerjaan. Sumbernya kode (`src/`, `migrations/`, `.github/workflows/`, `wrangler.jsonc`); bila buku beda dengan kode, kode yang benar dan buku ini diperbaiki. Menggantikan bagian operasi di `docs/perencanaan/INFRASTRUKTUR.md` yang ditulis sebelum kode ada.

## 1. Arsitektur yang berjalan

Satu Cloudflare Worker (`platformmeti`, pintu `src/worker.js`) melayani API dan halaman. Tidak ada server lain kecuali bot WhatsApp yang dirancang jalan di Mac mini.

```
peramban
  |  https://direktori.metiires.or.id (cadangan: workers.dev)
  v
Worker src/worker.js
  |-- /fonts/*, /inti/*, /i18n/*   langsung dari aset, tanpa Worker
  |-- /api/*    CSRF, sesi, peran -> src/<modul>.js -> src/hak.js -> D1
  |-- halaman   gerbang masuk, alih 301, judul dari data -> aset dist/
  |-- unggahan  R2 (BERKAS)
  |-- Tanya     Workers AI (AI) + Vectorize (VECTORIZE)
  `-- cron      sekali sehari (bagian 7)

GitHub Actions: uji, rilis, panen data, cadangan D1, pantau, tautan
```

Urutan satu permintaan `/api/*` (`src/worker.js` fungsi `api`):

1. Cari rute di tabel `METODE /jalur/:param`. Tidak ada: 404; jalur ada tapi metode beda: 405.
2. Metode tulis wajib lolos CSRF (`x-pb: 1` dan asal sama). Pengecualian: `/api/statistik` dan `/api/trafik` cukup asal sama; notifikasi Midtrans diverifikasi di rutenya.
3. Sesi dibaca dari kuki `sesi` (14 hari, `src/sesi.js`). Sesi tidak sah, akun nonaktif, atau galat baca diperlakukan sebagai tamu.
4. Tanpa sesi hanya daftar `API_PUBLIK` dan verifikasi bertoken (`API_KTA_PUBLIK`); selain itu 401.
5. Akun `wajib_ganti` hanya boleh ganti sandi, keluar, `saya`, dan `status`.
6. Fungsi rute memeriksa peran (`perlu` di `src/util.js`), memvalidasi, membatasi laju, lalu memanggil `hak.js`.
7. Semua respons API keluar `private`; galat memakai katalog kode di `src/util.js`. Tabel yang belum dimigrasi menghasilkan 503 untuk fitur itu saja.

Invarian yang tidak boleh dilanggar: hanya `src/hak.js` dan `src/hak/` menyentuh D1; nilai SQL lewat `.bind()`; menyembunyikan tombol bukan pengaman; tidak ada data dummy di produksi (K15); PBKDF2 per akun di `src/sandi.js`; header keamanan `src/util.js` sama dengan `public/_headers`.

## 2. Modul server (`src/`)

Satu berkas satu urusan. Modul rute mengekspor `rute` lalu digabung di `src/worker.js`. Daftar berkas: `ls src/*.js`.

| Berkas | Tugas |
| --- | --- |
| `src/worker.js` | Pintu masuk: router, penjaga halaman, alih 301, header, cron |
| `src/tahan.js` | Mode baca saat D1 mati: kuki jaga, pemutus arus, halaman gangguan |
| `src/util.js` | Pembantu murni: galat, JSON, baca badan terbatas, cache, `perlu`, header keamanan |
| `src/hak.js` | Satu-satunya pintu D1: mengekspor ulang inti dan fungsi domain di `src/hak/` |
| `src/sesi.js` | Masuk, keluar, saya, aktivasi, ganti sandi |
| `src/sandi.js` | PBKDF2-SHA256 WebCrypto, iterasi per akun |
| `src/google.js` | Masuk dengan Google (OIDC + PKCE); hanya akun yang sudah ada |
| `src/totp.js` | Masuk dua langkah TOTP (opsional per akun) |
| `src/ua.js` | Ringkasan perangkat dan kota dari permintaan; UA mentah dan IP tidak disimpan |
| `src/akun.js` | Admin kelola akun |
| `src/akun_kelola.js` | Sandi sementara, ganti surel, matikan dua langkah, riwayat masuk, pemberitahuan |
| `src/jejak.js` | Pembentuk isi jejak dan rute baca jejak admin |
| `src/admin.js` | Koreksi data, statistik, konten beranda, kotak masuk kurasi, keamanan |
| `src/daftar.js` | Pendaftaran anggota mandiri, persetujuan, bukti iuran, Midtrans opsional |
| `src/iuran.js` | Perpanjangan iuran dan bukti bayar |
| `src/iuran_ingat.js` | KTA hampir habis (60, 30, 7 hari) untuk surat tagihan |
| `src/kta.js` | Kartu Tanda Anggota dan verifikasi QR |
| `src/kas.js` | Buku kas organisasi (hanya tambah dan baris balik) |
| `src/profil_akun.js` | Profil saya, riwayat, foto, privasi, sesi sendiri |
| `src/profil.js` | Halaman `/o/<id>` dan `/p/<id>` dengan judul dan og dari data |
| `src/org_pengguna.js` | Akun perusahaan multi-pengguna |
| `src/portal.js` | Klaim organisasi dan ajuan pembaruan data lembaga |
| `src/direktori.js` | Rute `/api/direktori/*`, data anggota METI, logo dan foto |
| `src/direktori_anggota.js` | Direktori anggota sukarela dan sertifikat kompetensi |
| `src/jejaring.js` | Mentor dan forum per bidang |
| `src/perkenalan.js` | Permintaan perkenalan lewat sekretariat |
| `src/pesan.js` | Percakapan akun dengan admin |
| `src/surat.js` | Kontak langsung antar-akun dan kotak masuk |
| `src/diskusi.js` | Suka, komentar, lapor, moderasi artikel |
| `src/konsultasi.js` | Konsultasi naskah RUU/RPP dan masukan METI |
| `src/naskah.js` | Portal otorisasi dua kunci |
| `src/sikap.js` | Sikap resmi METI (dua kunci) |
| `src/suara.js` | Pemungutan suara |
| `src/pokja.js` | Kelompok kerja: anggota, dokumen, notulen |
| `src/ruang_kerja.js` | Tugas, KPI, pendataan, verifikasi |
| `src/agenda.js` | Kegiatan, notulensi, foto, dokumen agenda |
| `src/event.js` | Pendaftaran acara, tiket, hadir, sertifikat, survei |
| `src/event_usul.js` | Event buatan anggota dan perusahaan |
| `src/acara_materi.js` | Tarif acara, bukti bayar, materi dan rekaman |
| `src/konten_meti.js` | Berita METI dan pustaka unggahan admin |
| `src/tulisan.js` | Media tulisan dan alur redaksi |
| `src/pengumuman.js` | Pengumuman pengelola |
| `src/rilis.js` | Tur dan "apa yang baru" |
| `src/pustaka.js` | Daftar dokumen, unduh tercatat, rekap |
| `src/setoran.js` | Dokumen setoran pengguna yang ditinjau admin |
| `src/halaman_lembaga.js` | Halaman buatan organisasi dan METI Wilayah |
| `src/meti_wilayah.js` | Status METI Wilayah dan pengajuan pembentukan |
| `src/wilayah_kelola.js` | Data wilayah yang diunggah pengurus provinsi |
| `src/wilayah_lengkap.js` | Halaman wilayah lengkap: pengurus dan masa jabatan, laporan kegiatan, angka daerah, dokumen, isu daerah, status SK, muat massal wilayah |
| `src/riwayat.js` | Riwayat hubungan dengan METI (lapis pengurus) |
| `src/ikuti.js` | Ikuti entitas, ringkasan mingguan, status regulasi |
| `src/kerja.js` | Lowongan hijau dan minat pelamar |
| `src/kiriman.js` | Kiriman pengguna yang ditinjau: foto proyek, minat, dana, lencana, laporan warga, cek fakta |
| `src/klub.js` | Klub Pembeli Hijau |
| `src/keyakinan.js` | Indeks keyakinan bisnis triwulanan |
| `src/survei.js` | Survei anggota tahunan |
| `src/roadmap.js` | Suka dan komentar program peta jalan |
| `src/akademi.js` | Nilai kuis (dihitung server) dan sertifikat |
| `src/akademi_kunci.js` | Kunci jawaban kuis; tidak pernah disajikan sebagai aset |
| `src/macet.js` | Putusan kurator atas peringatan proyek macet |
| `src/hukum.js` | Cari dan baca pustaka hukum, ringkasan, tanya berkutipan |
| `src/hukum_spek.js` | Fungsi murni pustaka hukum (sintaks FTS aman) |
| `src/ringkas_pasal.js` | Ringkasan per peraturan, fungsi murni |
| `src/tanya.js` | Tanya data: pencarian bersitasi |
| `src/tanya_alat.js` | Jawaban angka dari data terstruktur tanpa model |
| `src/tanya_bahasa.js` | Padanan Inggris dan Mandarin untuk aturan alat data Tanya |
| `src/tanya_spek.js` | Fungsi murni pemeriksa jawaban |
| `src/ai_pintu.js` | Satu pintu Workers AI, plafon harian, catatan tanpa isi |
| `src/kelayakan.js` | Proksi klimatologi NASA POWER |
| `src/kalender_ics.js` | Menyisipkan tenggat konsultasi ke `kalender.ics` |
| `src/foto_berita.js` | Proksi thumbnail berita (daftar putih host) |
| `src/sosmed.js` | Feed media sosial METI lewat jalur resmi |
| `src/og.js` | Kartu bagikan `/og/*.svg` dan meta og |
| `src/og_png.js` | Berkas dibangkitkan `scripts/pipa/og_render.mjs`, jangan sunting |
| `src/sematan.js` | Kartu `/sematan/*` untuk iframe |
| `src/siaran.js` | Halaman siaran pers dengan og |
| `src/alih_tek.js` | Alih 301 tautan teknologi lama ke modul |
| `src/beranda_saya.js` | Ringkasan beranda per peran |
| `src/statistik_anggota.js` | Agregat keanggotaan, sel kecil ditekan |
| `src/anon.js` | Adaptor anonimisasi di atas `public/inti/anon.js` |
| `src/docx.js` | Sisa kecil; penulis berkas pindah ke `public/inti/xlsx.js` |
| `src/langganan.js` | Newsletter: daftar, berhenti, daftar admin |
| `src/surel.js` | Permintaan alamat surel METI (kotak dibuat manual) |
| `src/surel_keluar.js` | Antrean pengingat dan draf buletin; tidak mengirim surel |
| `src/kesehatan.js` | Galat dan kecepatan dari peramban, catatan tugas terjadwal |
| `src/lalin.js` | Klasifikasi lalu lintas orang, AI, mesin pencari |
| `src/trafik.js` | Beacon kunjungan per sesi |
| `src/saran.js` | Saran pengguna |
| `src/wa.js` | Pintu bot WhatsApp, bersecret, tanpa sesi |
| `src/persuratan.js` | Surat bernomor, surat masuk, disposisi, templat, arsip |
| `src/sekretariat.js` | Persetujuan Ketua Umum, verifikasi surat, perwakilan, barang, akun resmi, laporan |
| `src/urai_undangan.js` | Usulan tanggal dan tempat dari teks undangan |
| `src/pengurus.js` | Jabatan menurut SK, usul kursi, nonaktif dan keberatan |
| `src/surat_templat_isi.js` | Teks templat surat bawaan |
| `src/anggota_basis.js` | Muat basis dan calon anggota, angka resmi, akun massal |
| `src/anggota_layanan.js` | Tagihan iuran, hak suara, manfaat mitra, peran, calon pengurus |
| `src/unit.js` | Profil dan pimpinan unit, muat massal unit |
| `src/proker.js` | Program kerja unit dan buktinya |
| `src/tindak_lanjut.js` | Tugas tindak lanjut, rapor bulanan, percontohan, draf berita, tanya pakar |
| `src/adart.js` | AD dan ART, catatan pasal, kewajiban |
| `src/kalender_gabungan.js` | Satu kalender dari semua sumber |
| `src/ruang_acara.js` | Ruang acara: tim, sesi, undangan, tugas, dokumen, risalah, setoran, muat massal |
| `src/acara_sponsor.js` | Sponsor, booth, dan kewajiban per ruang acara (khusus keuangan) |
| `src/pengingat.js` | Pengingat acara, kalender ICS, dan antrean WhatsApp |
| `src/naskah_kebijakan.js` | Naskah kebijakan, izin penulis, nomor seri, kliping, dan muat massalnya |
| `src/mitra.js` | Register mitra, hubungan, logo berizin, permintaan kerja sama masuk, dan muat massalnya |
| `src/isian.js` | Isian data berskema dan peninjauannya |
| `src/isian_saji.js` | Menggabungkan isian terbit ke JSON saat disajikan |
| `src/kabar_langsung.js` | Mengambil berita energi, berita situs METI, rilis kementerian, peraturan baru, dan kurs tiap jam; disimpan di R2, digabung saat disajikan |
| `src/panen_murni.js` | Pengurai umpan dan penyaring judul, dipakai Worker dan `scripts/panen` |
| `src/arsip.js` | Arsip dokumen internal dan berkas resmi |
| `src/kotak_aman.js` | Kotak aman: berkas identitas terenkripsi, catatan akses, hapus otomatis harian |
| `src/galeri_album.js` | Album foto per acara |
| `src/sponsor.js` | Halaman sponsor dan minat sponsor |
| `src/wilayah_admin.js` | Rute admin METI Wilayah, dibatasi provinsi akun |
| `src/iklan.js` | Iklan yang dikelola admin, hitungan tayang dan klik |
| `src/baca_artikel.js` | Jumlah dibaca artikel Siaran pers |

`src/hak/inti.js` memuat peran, `MATRIKS`, klausa cakupan, sesi, laju, dan sapu. Berkas domain di `src/hak/`: `acara_materi.js`, `acara_sponsor.js`, `adart.js`, `admin.js`, `ai.js`, `akademi.js`, `akun.js`, `anggota.js`, `anggota_basis.js`, `anggota_layanan.js`, `beranda.js`, `direktori_anggota.js`, `diskusi.js`, `event.js`, `event_usul.js`, `halaman_lembaga.js`, `hukum.js`, `ikuti.js`, `iuran.js`, `iuran_ingat.js`, `isian.js`, `kalender_gabungan.js`, `jejaring.js`, `kas.js`, `keamanan.js`, `kerja.js`, `kesehatan.js`, `keyakinan.js`, `kiriman.js`, `klaim.js`, `klub.js`, `konsultasi.js`, `kotak.js`, `kta.js`, `lalin.js`, `langganan.js`, `macet.js`, `meti_wilayah.js`, `naskah.js`, `org.js`, `pendaftaran.js`, `pengingat.js`, `pengumuman.js`, `perkenalan.js`, `persuratan.js`, `pesan.js`, `pokja.js`, `profil.js`, `proker.js`, `pustaka.js`, `rilis.js`, `roadmap.js`, `ruang_acara.js`, `ruang_kerja.js`, `saran.js`, `setoran.js`, `sikap.js`, `sosmed.js`, `statistik.js`, `suara.js`, `surat.js`, `surel.js`, `surel_keluar.js`, `survei.js`, `tindak_lanjut.js`, `totp.js`, `trafik.js`, `tulisan.js`, `unit.js`, `wilayah.js`. Domain mengimpor inti, inti tidak mengimpor domain, dan modul lain hanya mengimpor `./hak.js`, `naskah_kebijakan.js`, `mitra.js`.

## 3. Daftar rute API

Total 512 rute pada 25 Des 2026; dihitung dari objek `rute` tiap modul plus tiga rute di `src/worker.js`. Cara menghitung ulang: jumlahkan `Object.keys(rute)` semua modul yang diimpor `src/worker.js`. Gerbang cakupan: `tests/gerbang-cakupan-rute.test.mjs`.

Arti kolom Gerbang:

- `publik`: tanpa sesi. `publik bertoken`: tanpa sesi, token HMAC di jalur, salah = 404, berbatas laju.
- `sesi`: ada di `API_PUBLIK` tetapi fungsinya tetap menagih sesi.
- `masuk`: akun masuk apa pun. Sering masih disaring lagi di `src/hak/` menurut peran lewat `MATRIKS`, pemilik baris, keanggotaan pokja, pengelola organisasi, atau KTA aktif.
- daftar peran: `perlu` menolak peran lain dengan 403. `semua peran` = anggota, pengurus, kurator, wilayah, admin, super.
- `dua langkah`: admin dan super wajib sudah memasang TOTP (`TOTP_LONGGAR=1` mematikan paksaan, hanya lokal atau darurat).

### `src/sesi.js`

| Metode | Jalur | Gerbang |
| --- | --- | --- |
| POST | `/api/masuk` | publik |
| POST | `/api/keluar` | sesi |
| GET | `/api/saya` | publik |
| POST | `/api/aktivasi` | publik |
| POST | `/api/ganti-sandi` | masuk |

### `src/google.js`

| Metode | Jalur | Gerbang |
| --- | --- | --- |
| GET | `/api/masuk/google` | publik |
| GET | `/api/masuk/google/kembali` | publik |

### `src/totp.js`

| Metode | Jalur | Gerbang |
| --- | --- | --- |
| POST | `/api/masuk/totp` | publik |
| GET | `/api/profil/saya/totp` | masuk |
| POST | `/api/profil/saya/totp/mulai` | masuk |
| POST | `/api/profil/saya/totp/aktifkan` | masuk |
| POST | `/api/profil/saya/totp/matikan` | masuk |

### `src/akun.js`

| Metode | Jalur | Gerbang |
| --- | --- | --- |
| GET | `/api/admin/jejak` | admin, super (matriks) |
| POST | `/api/admin/akun/:id/sandi-sementara` | admin, super + dua langkah |
| PUT | `/api/admin/akun/:id/surel` | admin, super + dua langkah |
| POST | `/api/admin/akun/:id/matikan-dua-langkah` | admin, super + dua langkah |
| GET | `/api/admin/akun/:id/riwayat-masuk` | admin, super |
| GET | `/api/akun/ganti-surel` | masuk |
| POST | `/api/akun/ganti-surel` | masuk |
| GET | `/api/admin/ganti-surel` | admin, super |
| POST | `/api/admin/ganti-surel/:id` | admin, super + dua langkah |
| POST | `/api/admin/surel-usul` | admin, super + dua langkah |
| GET | `/api/pemberitahuan` | masuk |
| GET | `/api/admin/akun` | admin, super |
| POST | `/api/admin/akun` | admin, super + dua langkah |
| PATCH | `/api/admin/akun/:id` | admin, super + dua langkah |
| POST | `/api/admin/akun/:id/aktivasi` | admin, super + dua langkah |
| DELETE | `/api/admin/akun/:id/sesi` | admin, super + dua langkah |

### `src/agenda.js`

| Metode | Jalur | Gerbang |
| --- | --- | --- |
| GET | `/api/agenda/foto/:id` | semua peran |
| PATCH | `/api/agenda/foto/:id` | admin, super |
| DELETE | `/api/agenda/foto/:id` | admin, super |
| GET | `/api/agenda/sumber-resmi` | semua peran |
| POST | `/api/agenda/kegiatan` | admin, super |
| PATCH | `/api/agenda/kegiatan/:ref` | admin, super |
| DELETE | `/api/agenda/kegiatan/:ref` | admin, super |
| GET | `/api/agenda/dokumen/:id` | semua peran |
| PATCH | `/api/agenda/dokumen/:id` | admin, super |
| DELETE | `/api/agenda/dokumen/:id` | admin, super |
| GET | `/api/agenda` | semua peran |
| GET | `/api/agenda/:ref` | semua peran |
| PUT | `/api/agenda/:ref` | admin, super |
| POST | `/api/agenda/:ref/dokumen` | admin, super |
| POST | `/api/agenda/:ref/foto` | admin, super |

### `src/riwayat.js`

| Metode | Jalur | Gerbang |
| --- | --- | --- |
| GET | `/api/riwayat` | pengurus, admin, super |
| POST | `/api/riwayat` | pengurus, admin, super |
| PATCH | `/api/riwayat/:id` | pengurus, admin, super |
| DELETE | `/api/riwayat/:id` | pengurus, admin, super |

### `src/konten_meti.js`

| Metode | Jalur | Gerbang |
| --- | --- | --- |
| GET | `/api/berita-meti/foto/:ref` | semua peran |
| GET | `/api/berita-meti` | semua peran |
| GET | `/api/berita-meti/:ref` | semua peran |
| POST | `/api/berita-meti` | admin, super |
| PATCH | `/api/berita-meti/:ref` | admin, super |
| DELETE | `/api/berita-meti/:ref` | admin, super |
| PUT | `/api/berita-meti/:ref/foto` | admin, super |
| DELETE | `/api/berita-meti/:ref/foto` | admin, super |
| GET | `/api/pustaka-unggah` | semua peran |
| POST | `/api/pustaka-unggah` | admin, super |
| PATCH | `/api/pustaka-unggah/:ref` | admin, super |
| DELETE | `/api/pustaka-unggah/:ref` | admin, super |
| GET | `/api/pustaka-unggah/:ref/unduh` | semua peran |

### `src/naskah.js`

| Metode | Jalur | Gerbang |
| --- | --- | --- |
| GET | `/api/naskah` | semua peran |
| GET | `/api/naskah/:ref` | semua peran |
| POST | `/api/naskah` | admin, super |
| PATCH | `/api/naskah/:ref` | admin, super |
| POST | `/api/naskah/:ref/ajukan` | admin, super |
| POST | `/api/naskah/:ref/setujui` | pengurus, super |
| POST | `/api/naskah/:ref/tolak` | pengurus, super |
| POST | `/api/naskah/:ref/revisi` | pengurus, super |
| POST | `/api/naskah/:ref/tarik` | admin, super |
| POST | `/api/naskah/:ref/catatan` | pengurus, super |
| PUT | `/api/naskah/:ref/lampiran` | admin, super |
| GET | `/api/naskah/:ref/unduh` | semua peran |
| GET | `/api/otorisasi` | pengurus, admin, super |
| GET | `/api/otorisasi/:sumber/:ref` | pengurus, admin, super |
| POST | `/api/otorisasi/:sumber/:ref/setujui` | pengurus, super |
| POST | `/api/otorisasi/:sumber/:ref/tolak` | pengurus, super |
| POST | `/api/otorisasi/:sumber/:ref/revisi` | pengurus, super |
| POST | `/api/otorisasi/:sumber/:ref/catatan` | pengurus, super |

### `src/kabar_langsung.js`

| Metode | Rute | Peran |
| --- | --- | --- |
| GET | `/api/kabar-langsung` | masuk; status tiap sumber hanya untuk pengurus, admin, super |

### `src/sosmed.js`

| Metode | Jalur | Gerbang |
| --- | --- | --- |
| GET | `/api/sosmed/feed` | masuk |
| GET | `/api/sosmed/gambar` | masuk |
| POST | `/api/admin/sosmed-linkedin` | admin, super |
| POST | `/api/admin/sosmed-linkedin-hapus` | admin, super |

### `src/event.js`

| Metode | Jalur | Gerbang |
| --- | --- | --- |
| GET | `/api/event` | masuk |
| POST | `/api/event/:id/daftar` | masuk |
| DELETE | `/api/event/:id/daftar` | masuk |
| PUT | `/api/event/:id/atur` | admin, super |
| GET | `/api/event/:id/peserta` | admin, super |
| GET | `/api/event/:id/peserta.csv` | admin, super |
| GET | `/api/event/:id/tiket` | masuk |
| POST | `/api/event/:id/hadir` | admin, super |
| PUT | `/api/event/:id/tutup` | admin, super |
| GET | `/api/event/sertifikat/:token` | publik bertoken |
| POST | `/api/event/:id/survei` | masuk |
| GET | `/api/event/:id/laporan` | admin, super |

### `src/direktori.js`

| Metode | Jalur | Gerbang |
| --- | --- | --- |
| GET | `/api/admin/anggota-meti` | admin, super |
| POST | `/api/admin/anggota-meti` | admin, super |
| PATCH | `/api/admin/anggota-meti/:id` | admin, super |
| DELETE | `/api/admin/anggota-meti/:id` | admin, super |
| GET | `/api/direktori` | semua peran |
| GET | `/api/direktori/kampus` | semua peran |
| GET | `/api/direktori/kontak` | pengurus, kurator, admin, super, wilayah |
| GET | `/api/direktori/data/:nama` | semua peran |
| GET | `/api/direktori/karya/:id` | semua peran |
| GET | `/api/direktori/riset/:id` | semua peran |
| GET | `/api/direktori/keahlian/:id` | semua peran |
| GET | `/api/direktori/potret/:benda` | semua peran |
| GET | `/api/direktori/sinta/:id` | semua peran |
| POST | `/api/direktori/ringkasan` | semua peran |
| GET | `/api/direktori/terdekat` | semua peran |
| GET | `/api/direktori/lembaga/terdekat` | semua peran |
| GET | `/api/gambar/logo/:id` | masuk |
| GET | `/api/gambar/foto/:id` | semua peran |

### `src/foto_berita.js`

| Metode | Jalur | Gerbang |
| --- | --- | --- |
| GET | `/api/foto-berita/:id` | masuk |

### `src/admin.js`

| Metode | Jalur | Gerbang |
| --- | --- | --- |
| POST | `/api/koreksi` | masuk |
| GET | `/api/koreksi/saya` | masuk |
| GET | `/api/koreksi/:id/dokumen` | masuk |
| GET | `/api/koreksi/terbit/:entitas/:id` | masuk |
| GET | `/api/admin/koreksi` | kurator, admin, super |
| POST | `/api/admin/koreksi/:id` | kurator, admin, super |
| GET | `/api/admin/statistik` | admin, super |
| GET | `/api/admin/lalin` | admin, super |
| GET | `/api/admin/lalin/tak-terpakai` | admin, super |
| POST | `/api/statistik` | masuk |
| GET | `/api/konten-beranda` | masuk |
| PUT | `/api/admin/konten-beranda` | admin, super |
| GET | `/api/admin/ringkas` | admin, super |
| GET | `/api/admin/persiapan` | admin, super |
| POST | `/api/admin/akun-massal/pengurus` | admin, super |
| GET | `/api/admin/kotak` | admin, super |
| PUT | `/api/admin/kotak/tugas` | admin, super |
| DELETE | `/api/admin/kotak/tugas` | admin, super |
| GET | `/api/admin/keamanan/sesi` | admin, super |
| DELETE | `/api/admin/keamanan/sesi/:sid` | admin, super |
| GET | `/api/admin/keamanan/gagal` | admin, super |
| GET | `/api/admin/keamanan/matriks` | admin, super |

### `src/langganan.js`

| Metode | Jalur | Gerbang |
| --- | --- | --- |
| POST | `/api/langganan` | publik |
| GET | `/api/langganan/saya` | masuk |
| POST | `/api/langganan/berhenti` | publik |
| GET | `/api/admin/langganan` | admin, super |

### `src/kelayakan.js`

| Metode | Jalur | Gerbang |
| --- | --- | --- |
| GET | `/api/kelayakan/power` | masuk |

### `src/pustaka.js`

| Metode | Jalur | Gerbang |
| --- | --- | --- |
| GET | `/api/pustaka` | masuk |
| POST | `/api/pustaka/:id/unduh` | masuk |
| GET | `/api/pustaka/:id/berkas/:bid` | masuk, tautan bertoken milik akun itu |
| GET | `/api/admin/pustaka/unduhan` | admin, super |

### `src/meti_wilayah.js`

| Metode | Jalur | Gerbang |
| --- | --- | --- |
| GET | `/api/meti-wilayah` | masuk |
| GET | `/api/meti-wilayah/ajuan/saya` | masuk |
| GET | `/api/meti-wilayah/:kode` | masuk |
| POST | `/api/meti-wilayah/ajuan` | masuk |
| POST | `/api/meti-wilayah/ajuan/:id/berkas` | masuk |
| GET | `/api/meti-wilayah/ajuan/:id/berkas/:n` | masuk |
| GET | `/api/meti-wilayah/kit/:nama` | masuk |
| GET | `/api/admin/meti-wilayah` | admin, super |
| PATCH | `/api/admin/meti-wilayah/:kode` | admin, super |
| POST | `/api/admin/meti-wilayah/ajuan/:id/tahap` | admin, super |

### `src/pesan.js`

| Metode | Jalur | Gerbang |
| --- | --- | --- |
| GET | `/api/pesan` | masuk |
| GET | `/api/pesan/:id` | masuk |
| POST | `/api/pesan` | masuk |
| GET | `/api/pesan/:id/berkas/:pid` | masuk |
| GET | `/api/admin/pesan-belum` | admin, super |
| GET | `/api/admin/pesan` | admin, super |
| GET | `/api/admin/pesan/:id` | admin, super |
| POST | `/api/admin/pesan/:id/balas` | admin, super |
| POST | `/api/admin/pesan/:id/status` | admin, super |
| GET | `/api/admin/pesan/:id/berkas/:pid` | admin, super |

### `src/profil_akun.js`

| Metode | Jalur | Gerbang |
| --- | --- | --- |
| GET | `/api/profil/saya` | masuk |
| PUT | `/api/profil/saya` | masuk |
| POST | `/api/profil/saya/foto` | masuk |
| DELETE | `/api/profil/saya/foto` | masuk |
| POST | `/api/profil/saya/riwayat` | masuk |
| PUT | `/api/profil/saya/riwayat/:rid` | masuk |
| DELETE | `/api/profil/saya/riwayat/:rid` | masuk |
| GET | `/api/profil/saya/sesi` | masuk |
| DELETE | `/api/profil/saya/sesi/:sid` | masuk |
| POST | `/api/profil/saya/sesi/keluar-lain` | masuk |
| GET | `/api/profil/:id` | masuk |
| GET | `/api/profil/:id/foto` | masuk |

### `src/kta.js`

| Metode | Jalur | Gerbang |
| --- | --- | --- |
| GET | `/api/kta/saya` | masuk |
| GET | `/api/kta/anggota` | masuk |
| POST | `/api/kta/klaim` | masuk |
| PUT | `/api/kta/foto` | masuk |
| GET | `/api/kta/foto/:id` | masuk |
| PUT | `/api/kta/bukti` | masuk |
| GET | `/api/kta/verifikasi/:token` | publik bertoken |
| GET | `/api/admin/kta` | admin, super |
| POST | `/api/admin/kta` | admin, super |
| POST | `/api/admin/kta/masa` | admin, super |
| POST | `/api/admin/kta/banyak` | admin, super |
| PATCH | `/api/admin/kta/:id` | admin, super |
| GET | `/api/admin/kta/:id/bukti` | admin, super |

### `src/ikuti.js`

| Metode | Jalur | Gerbang |
| --- | --- | --- |
| GET | `/api/ikuti` | masuk |
| POST | `/api/ikuti` | masuk |
| DELETE | `/api/ikuti/:jenis/:ref` | masuk |
| PUT | `/api/ikuti/surel` | masuk |
| GET | `/api/ikuti/ringkasan` | masuk |
| POST | `/api/ikuti/lihat` | masuk |

### `src/portal.js`

| Metode | Jalur | Gerbang |
| --- | --- | --- |
| GET | `/api/portal/saya` | masuk |
| POST | `/api/portal/klaim` | masuk |
| GET | `/api/portal/orang-saya` | masuk |
| POST | `/api/portal/orang-klaim` | masuk |
| GET | `/api/orang/revisi` | masuk |
| POST | `/api/portal/ajuan` | masuk |
| GET | `/api/pembaruan/:jenis/:id` | masuk |
| GET | `/api/admin/portal` | admin, super |
| POST | `/api/admin/portal/:tipe/:id` | admin, super |

### `src/wilayah_kelola.js`

| Metode | Jalur | Gerbang |
| --- | --- | --- |
| GET | `/api/wilayah/kelola` | masuk |
| POST | `/api/wilayah/kelola` | masuk |
| GET | `/api/wilayah/terbit/:kode` | masuk |
| GET | `/api/wilayah/berkas/:id` | masuk |
| GET | `/api/admin/wilayah-akun` | admin, super |
| POST | `/api/admin/wilayah-akun` | admin, super |
| DELETE | `/api/admin/wilayah-akun/:id` | admin, super |

### `src/wilayah_lengkap.js`

| Metode | Jalur | Gerbang |
| --- | --- | --- |
| GET | `/api/meti-wilayah/:kode/lengkap` | masuk |
| GET | `/api/meti-wilayah/:kode/kelola` | admin wilayah provinsi itu, admin, super |
| POST, PATCH | `/api/meti-wilayah/:kode/jabatan` | admin wilayah provinsi itu, admin, super |
| POST | `/api/meti-wilayah/:kode/laporan` | pengurus provinsi itu yang masa jabatannya berjalan, admin wilayah, admin, super |
| POST | `/api/meti-wilayah/:kode/laporan/:id/putus` | admin wilayah provinsi itu, admin, super |
| POST | `/api/meti-wilayah/laporan/:id/berkas` | pengirim selagi menunggu, pengelola |
| GET | `/api/meti-wilayah/laporan/berkas/:id` | masuk, hanya laporan yang disetujui |
| POST | `/api/meti-wilayah/:kode/angka`, `/angka/:id/tarik` | admin wilayah provinsi itu, admin, super |
| POST | `/api/meti-wilayah/:kode/arsip`, `/arsip/:id/tarik` | admin wilayah provinsi itu, admin, super; jenis SK hanya admin dan super |
| GET | `/api/meti-wilayah/arsip/:id` | masuk |
| POST, PATCH | `/api/meti-wilayah/:kode/isu`, `/isu/:id/tarik` | admin wilayah provinsi itu, admin, super |
| GET, POST | `/api/admin/muat/wilayah`, `/:id/batal` | admin, super |

Provinsi admin wilayah selalu dibaca `lingkupWilayah()`; kode di alamat hanya memilih halaman. `hak.wilayahJabatanBerakhir(env, { hari })` dibaca modul pengingat (bawaan 183 hari sebelum masa jabatan berakhir).

### `src/daftar.js`

| Metode | Jalur | Gerbang |
| --- | --- | --- |
| POST | `/api/daftar` | publik |
| POST | `/api/daftar/foto` | publik |
| POST | `/api/daftar/lacak` | publik |
| POST | `/api/daftar/bukti` | publik |
| POST | `/api/daftar/bayar-online` | publik |
| POST | `/api/daftar/midtrans/notifikasi` | publik, tanda tangan Midtrans |
| GET | `/api/admin/pendaftaran` | pengurus, admin, super |
| GET | `/api/admin/pendaftaran/:id` | pengurus, admin, super |
| POST | `/api/admin/pendaftaran/:id/setujui` | pengurus, admin, super |
| POST | `/api/admin/pendaftaran/:id/tolak` | pengurus, admin, super |
| POST | `/api/admin/pendaftaran/:id/tautan-lacak` | pengurus, admin, super |
| GET | `/api/admin/pendaftaran/bukti/:bid` | pengurus, admin, super |
| GET | `/api/admin/pendaftaran/:id/foto` | pengurus, admin, super |
| POST | `/api/admin/pendaftaran/bukti/:bid` | pengurus, admin, super |
| GET | `/api/admin/pengaturan-daftar` | admin, super |
| PUT | `/api/admin/pengaturan-daftar` | admin, super |

### `src/konsultasi.js`

| Metode | Jalur | Gerbang |
| --- | --- | --- |
| GET | `/api/konsultasi` | masuk |
| GET | `/api/konsultasi/anggota` | masuk |
| POST | `/api/konsultasi` | pengurus, kurator, admin, super (matriks) |
| GET | `/api/konsultasi/:id` | masuk |
| PUT | `/api/konsultasi/:id` | pengurus, kurator, admin, super (matriks) |
| POST | `/api/konsultasi/:id/status` | pengurus, kurator, admin, super (matriks) |
| POST | `/api/konsultasi/:id/utas` | masuk |
| POST | `/api/konsultasi/:id/ikuti` | masuk |
| PATCH | `/api/konsultasi/utas/:uid` | masuk |
| DELETE | `/api/konsultasi/utas/:uid` | masuk |
| POST | `/api/konsultasi/utas/:uid/balasan` | masuk |
| POST | `/api/konsultasi/utas/:uid/dukung` | masuk |
| POST | `/api/konsultasi/utas/:uid/selesai` | masuk |
| POST | `/api/konsultasi/utas/:uid/putus` | pengurus, kurator, admin, super (matriks) |
| POST | `/api/konsultasi/utas/:uid/sembunyi` | pengurus, kurator, admin, super (matriks) |
| PATCH | `/api/konsultasi/balasan/:bid` | masuk |
| DELETE | `/api/konsultasi/balasan/:bid` | masuk |
| POST | `/api/konsultasi/balasan/:bid/sembunyi` | pengurus, kurator, admin, super (matriks) |
| GET | `/api/konsultasi/:id/rekap` | masuk |
| GET | `/api/konsultasi/:id/rekap.docx` | pengurus, kurator, admin, super |
| POST | `/api/konsultasi/:id/berkas` | pengurus, kurator, admin, super |
| GET | `/api/konsultasi/:id/berkas` | pengurus, kurator, admin, super |

### `src/roadmap.js`

| Metode | Jalur | Gerbang |
| --- | --- | --- |
| GET | `/api/roadmap/ringkas` | masuk |
| GET | `/api/roadmap/komentar` | masuk |
| POST | `/api/roadmap/suka` | masuk |
| POST | `/api/roadmap/komentar` | masuk |
| DELETE | `/api/roadmap/komentar/:id` | masuk |

### `src/kerja.js`

| Metode | Jalur | Gerbang |
| --- | --- | --- |
| GET | `/api/kerja` | masuk |
| GET | `/api/kerja/saya` | masuk |
| POST | `/api/kerja` | masuk |
| GET | `/api/kerja/minat` | masuk |
| POST | `/api/kerja/:id/minat` | masuk |
| DELETE | `/api/kerja/:id/minat` | masuk |
| GET | `/api/kerja/:id/peminat` | masuk |
| GET | `/api/admin/kerja` | admin, super |
| POST | `/api/admin/kerja/:id` | admin, super |

### `src/surel.js`

| Metode | Jalur | Gerbang |
| --- | --- | --- |
| GET | `/api/surel/cek` | masuk |
| GET | `/api/surel/saya` | masuk |
| POST | `/api/surel` | masuk |
| GET | `/api/admin/surel` | admin, super |
| POST | `/api/admin/surel/:id` | admin, super |

### `src/hukum.js`

| Metode | Jalur | Gerbang |
| --- | --- | --- |
| GET | `/api/hukum/ringkasan` | masuk |
| POST | `/api/hukum/ringkasan` | admin, super |
| GET | `/api/hukum/cari` | masuk |
| GET | `/api/hukum/dok` | masuk |
| GET | `/api/hukum/ringkas` | masuk |
| POST | `/api/hukum/tanya` | masuk |

### `src/tanya.js`

| Metode | Jalur | Gerbang |
| --- | --- | --- |
| POST | `/api/tanya/nilai` | masuk |
| POST | `/api/tanya` | masuk |

### `src/wa.js`

| Metode | Jalur | Gerbang |
| --- | --- | --- |
| POST | `/api/wa/tanya` | rahasia WA_RAHASIA |
| POST | `/api/wa/pengumuman` | rahasia WA_RAHASIA |

### `src/keyakinan.js`

| Metode | Jalur | Gerbang |
| --- | --- | --- |
| GET | `/api/keyakinan` | masuk |
| POST | `/api/keyakinan` | masuk |

### `src/survei.js`

| Metode | Jalur | Gerbang |
| --- | --- | --- |
| GET | `/api/survei-tahunan` | masuk |
| POST | `/api/survei-tahunan` | masuk |
| GET | `/api/survei-tahunan/agregat` | pengurus, admin, super |

### `src/akademi.js`

| Metode | Jalur | Gerbang |
| --- | --- | --- |
| GET | `/api/akademi/nilai` | masuk |
| POST | `/api/akademi/kuis` | masuk |
| GET | `/api/akademi/sertifikat/:token` | publik bertoken |
| GET | `/api/kuis/:rekaman` | masuk |
| POST | `/api/kuis/:rekaman` | masuk |
| GET | `/api/admin/kuis/:rekaman` | admin, super |
| PUT | `/api/admin/kuis/:rekaman` | admin, super |

### `src/kiriman.js`

| Metode | Jalur | Gerbang |
| --- | --- | --- |
| GET | `/api/kiriman/saya` | masuk |
| DELETE | `/api/kiriman/:jenis/:id` | masuk |
| GET | `/api/proyek/:id/foto` | masuk |
| POST | `/api/proyek/:id/foto` | masuk |
| GET | `/api/proyek-foto/:fid` | masuk |
| GET | `/api/permintaan-hijau` | masuk |
| POST | `/api/permintaan-hijau` | masuk |
| GET | `/api/proyek-dana` | masuk |
| POST | `/api/proyek/:id/dana` | masuk |
| GET | `/api/organisasi/:id/lencana` | masuk |
| POST | `/api/organisasi/:id/lencana` | masuk |
| GET | `/api/proyek/:id/laporan` | masuk |
| POST | `/api/proyek/:id/laporan` | masuk |
| GET | `/api/minat-unit` | masuk |
| POST | `/api/minat-unit` | masuk |
| POST | `/api/event/:id/stan` | masuk |
| GET | `/api/cek-fakta` | masuk |
| POST | `/api/cek-fakta` | masuk |
| POST | `/api/admin/cek-fakta/:id` | admin, super |
| GET | `/api/admin/kiriman` | admin, super |
| POST | `/api/admin/kiriman/:jenis/:id` | admin, super |

### `src/jejaring.js`

| Metode | Jalur | Gerbang |
| --- | --- | --- |
| GET | `/api/mentor` | masuk |
| POST | `/api/mentor` | masuk |
| POST | `/api/mentor/:id/minta` | masuk |
| GET | `/api/mentor/permintaan` | masuk |
| GET | `/api/forum` | masuk |
| GET | `/api/forum/utas/:id` | masuk |
| POST | `/api/forum` | masuk |
| POST | `/api/forum/utas/:id/balasan` | masuk |
| POST | `/api/forum/lapor` | masuk |
| GET | `/api/admin/forum/laporan` | admin, super |
| POST | `/api/admin/forum/sembunyi` | admin, super |

### `src/iuran.js`

| Metode | Jalur | Gerbang |
| --- | --- | --- |
| GET | `/api/iuran` | masuk |
| POST | `/api/iuran/bayar-online` | masuk |
| POST | `/api/iuran/bukti` | masuk |
| GET | `/api/iuran/:id/bukti-bayar` | masuk |
| GET | `/api/admin/iuran` | admin, super |
| GET | `/api/iuran/:id/bukti` | masuk |
| POST | `/api/admin/iuran/:id` | admin, super |

### `src/org_pengguna.js`

| Metode | Jalur | Gerbang |
| --- | --- | --- |
| GET | `/api/org/saya` | masuk |
| GET | `/api/org/:oid/pengguna` | masuk |
| POST | `/api/org/:oid/undangan` | masuk |
| DELETE | `/api/org/:oid/undangan/:id` | masuk |
| POST | `/api/org/undangan/terima` | masuk |
| PATCH | `/api/org/:oid/pengguna/:akun` | masuk |
| DELETE | `/api/org/:oid/pengguna/:akun` | masuk |
| POST | `/api/org/:oid/pemilik` | masuk |
| GET | `/api/admin/org` | admin, super |
| PUT | `/api/admin/org/:oid/atur` | admin, super |

### `src/perkenalan.js`

| Metode | Jalur | Gerbang |
| --- | --- | --- |
| POST | `/api/perkenalan` | masuk |
| GET | `/api/perkenalan` | masuk |
| GET | `/api/perkenalan/masuk` | masuk |
| GET | `/api/perkenalan/pilihan` | masuk |
| PUT | `/api/perkenalan/pilihan` | masuk |
| DELETE | `/api/perkenalan/:id` | masuk |
| POST | `/api/perkenalan/:id/jawab` | masuk |
| GET | `/api/admin/perkenalan` | pengurus, admin, super |
| POST | `/api/admin/perkenalan/:id/:aksi` | pengurus, admin, super |

### `src/statistik_anggota.js`

| Metode | Jalur | Gerbang |
| --- | --- | --- |
| GET | `/api/admin/keanggotaan/statistik` | pengurus, admin, super, wilayah |

### `src/macet.js`

| Metode | Jalur | Gerbang |
| --- | --- | --- |
| GET | `/api/macet/tinjauan` | masuk |
| GET | `/api/admin/macet` | kurator, pengurus, admin, super |
| PUT | `/api/admin/macet/:proyek` | kurator, pengurus, admin, super |

### `src/sikap.js`

| Metode | Jalur | Gerbang |
| --- | --- | --- |
| GET | `/api/sikap` | masuk |
| GET | `/api/sikap/:ref` | masuk |
| POST | `/api/admin/sikap` | admin, super |
| PATCH | `/api/admin/sikap` | admin, super |
| POST | `/api/admin/sikap/:ref/:aksi` | pengurus, super |

### `src/klub.js`

| Metode | Jalur | Gerbang |
| --- | --- | --- |
| GET | `/api/klub/saya` | masuk |
| POST | `/api/klub/gabung` | masuk |
| POST | `/api/klub/keluar` | masuk |
| GET | `/api/klub/agregat` | masuk |
| GET | `/api/admin/klub` | admin, super |
| POST | `/api/admin/klub/:id/:aksi` | admin, super |

### `src/naskah_kebijakan.js`

| Metode | Jalur | Gerbang |
| --- | --- | --- |
| GET | `/api/naskah-kebijakan` | masuk |
| GET | `/api/naskah-kebijakan/:id` | masuk |
| GET | `/api/naskah-kebijakan/:id/berkas` | masuk |
| POST | `/api/admin/naskah-kebijakan` | admin, super |
| PATCH | `/api/admin/naskah-kebijakan/:id` | admin, super |
| POST | `/api/admin/naskah-kebijakan/:id/berkas` | admin, super |
| POST | `/api/admin/naskah-kebijakan/:id/izin` | admin, super |
| GET | `/api/kliping` | masuk |
| POST | `/api/admin/kliping` | admin, super |
| PATCH | `/api/admin/kliping/:id` | admin, super |
| GET | `/api/admin/muat/naskah-kebijakan` | admin, super |
| POST | `/api/admin/muat/naskah-kebijakan` | admin, super |
| POST | `/api/admin/muat/naskah-kebijakan/:id/batal` | admin, super |
| GET | `/api/admin/muat/kliping` | admin, super |
| POST | `/api/admin/muat/kliping` | admin, super |
| POST | `/api/admin/muat/kliping/:id/batal` | admin, super |

### `src/mitra.js`

| Metode | Jalur | Gerbang |
| --- | --- | --- |
| GET | `/api/mitra` | masuk |
| GET | `/api/mitra/logo/:id` | masuk |
| POST | `/api/mitra/ajakan` | masuk |
| GET | `/api/admin/mitra` | admin, super |
| PUT | `/api/admin/mitra/:tabel/:id` | admin, super |
| POST | `/api/admin/mitra/:id/logo` | admin, super |
| POST | `/api/admin/mitra/masuk/:id` | admin, super |
| GET | `/api/admin/muat/mitra` | admin, super |
| POST | `/api/admin/muat/mitra` | admin, super |
| POST | `/api/admin/muat/mitra/:id/batal` | admin, super |

### `src/setoran.js`

| Metode | Jalur | Gerbang |
| --- | --- | --- |
| GET | `/api/setoran` | masuk |
| GET | `/api/setoran/saya` | masuk |
| POST | `/api/setoran` | masuk |
| GET | `/api/setoran/:id/berkas` | masuk |
| DELETE | `/api/setoran/:id` | masuk |
| GET | `/api/admin/setoran` | admin, super |
| POST | `/api/admin/setoran/:id` | admin, super |

### `src/halaman_lembaga.js`

| Metode | Jalur | Gerbang |
| --- | --- | --- |
| GET | `/api/halaman/:jenis/:ref` | masuk |
| GET | `/api/halaman-kelola/:jenis/:ref` | masuk |
| PUT | `/api/halaman-kelola/:jenis/:ref` | masuk |
| POST | `/api/halaman-kelola/:jenis/:ref/kirim` | masuk |
| POST | `/api/halaman-kelola/:jenis/:ref/berkas` | masuk |
| GET | `/api/halaman-berkas/:id` | masuk |
| DELETE | `/api/halaman-berkas/:id` | masuk |
| GET | `/api/admin/halaman` | admin, super |
| GET | `/api/admin/halaman/:id` | admin, super |
| POST | `/api/admin/halaman/:id` | admin, super |

### `src/surat.js`

| Metode | Jalur | Gerbang |
| --- | --- | --- |
| GET | `/api/surat` | masuk |
| GET | `/api/surat/belum` | masuk |
| GET | `/api/surat/tujuan` | masuk |
| GET | `/api/surat/pilihan` | masuk |
| POST | `/api/surat/pilihan` | masuk |
| POST | `/api/surat` | masuk |
| GET | `/api/surat/:id` | masuk |
| POST | `/api/surat/:id` | masuk |
| POST | `/api/surat/:id/sikap` | masuk |
| POST | `/api/surat/:id/arsip` | masuk |
| POST | `/api/surat/:id/lapor/:pid` | masuk |
| GET | `/api/surat/:id/berkas/:pid` | masuk |
| GET | `/api/admin/surat` | admin, super |
| GET | `/api/admin/surat/:id` | admin, super |
| POST | `/api/admin/surat/:id` | admin, super |
| GET | `/api/admin/surat/:id/berkas/:pid` | admin, super |

### `src/diskusi.js`

| Metode | Jalur | Gerbang |
| --- | --- | --- |
| GET | `/api/diskusi/hitung` | masuk |
| GET | `/api/diskusi/ringkas` | masuk |
| GET | `/api/diskusi` | masuk |
| POST | `/api/diskusi/suka` | masuk |
| POST | `/api/diskusi/komentar` | masuk |
| PUT | `/api/diskusi/komentar/:id` | masuk |
| DELETE | `/api/diskusi/komentar/:id` | masuk |
| POST | `/api/diskusi/komentar/:id/suka` | masuk |
| POST | `/api/diskusi/komentar/:id/lapor` | masuk |
| GET | `/api/admin/diskusi` | admin, super |
| POST | `/api/admin/diskusi/:id` | admin, super |

### `src/pengumuman.js`

| Metode | Jalur | Gerbang |
| --- | --- | --- |
| GET | `/api/pengumuman` | masuk |
| POST | `/api/pengumuman/:id/baca` | masuk |
| GET | `/api/admin/pengumuman` | admin, super |
| POST | `/api/admin/pengumuman` | admin, super |
| POST | `/api/admin/pengumuman/:id/cabut` | admin, super |

### `src/suara.js`

| Metode | Jalur | Gerbang |
| --- | --- | --- |
| GET | `/api/suara` | masuk |
| GET | `/api/suara/:id` | masuk |
| POST | `/api/suara/:id/pilih` | masuk |
| GET | `/api/suara/:id/kertas/:kode` | masuk |
| GET | `/api/admin/suara` | admin, super |
| GET | `/api/admin/suara/periksa` | admin, super |
| GET | `/api/admin/suara/:id/pemilih` | admin, super |
| POST | `/api/admin/suara` | admin, super |
| POST | `/api/admin/suara/:id/:aksi` | admin, super |

### `src/ruang_kerja.js`

| Metode | Jalur | Gerbang |
| --- | --- | --- |
| GET | `/api/ruang-kerja` | masuk |
| POST | `/api/ruang-kerja/tugas` | masuk |
| POST | `/api/ruang-kerja/tugas/:id/maju` | masuk |
| GET | `/api/ruang-kerja/tugas/:id` | masuk |
| POST | `/api/ruang-kerja/kpi` | masuk |
| POST | `/api/ruang-kerja/kpi/:id/capaian` | masuk |
| POST | `/api/ruang-kerja/data` | masuk |
| POST | `/api/ruang-kerja/data/:id/tutup` | masuk |
| POST | `/api/ruang-kerja/data/:id/isian` | masuk |
| GET | `/api/ruang-kerja/data/:id/isian` | masuk |
| POST | `/api/ruang-kerja/verifikasi/:jenis/:id` | masuk |

### `src/saran.js`

| Metode | Jalur | Gerbang |
| --- | --- | --- |
| GET | `/api/saran` | masuk |
| POST | `/api/saran` | masuk |
| POST | `/api/saran/:id/dukung` | masuk |
| GET | `/api/admin/saran` | admin, super |
| POST | `/api/admin/saran/:id` | admin, super |

### `src/trafik.js`

| Metode | Jalur | Gerbang |
| --- | --- | --- |
| POST | `/api/trafik` | masuk |
| GET | `/api/admin/trafik` | admin, super |

### `src/pokja.js`

| Metode | Jalur | Gerbang |
| --- | --- | --- |
| GET | `/api/pokja` | masuk |
| GET | `/api/pokja/:id` | masuk |
| POST | `/api/pokja/:id/gabung` | masuk |
| POST | `/api/pokja/:id/anggota/:akun` | masuk |
| POST | `/api/pokja/:id/dokumen` | masuk |
| GET | `/api/pokja/:id/dokumen/:dok` | masuk |
| POST | `/api/pokja/:id/rapat` | masuk |
| POST | `/api/pokja/:id/rapat/:rapat` | masuk |
| POST | `/api/pokja/:id/rapat/:rapat/sahkan` | masuk |
| GET | `/api/admin/pokja` | admin, super |
| POST | `/api/admin/pokja` | admin, super |
| POST | `/api/admin/pokja/:id` | admin, super |

### `src/kas.js`

| Metode | Jalur | Gerbang |
| --- | --- | --- |
| GET | `/api/admin/kas` | admin, super |
| POST | `/api/admin/kas` | admin, super |
| POST | `/api/admin/kas/:id/balik` | admin, super |
| GET | `/api/admin/kas/:id/bukti` | admin, super |

### `src/acara_materi.js`

| Metode | Jalur | Gerbang |
| --- | --- | --- |
| GET | `/api/acara/:id` | masuk |
| PUT | `/api/acara/:id/tarif` | admin, super |
| POST | `/api/acara/:id/bayar` | masuk |
| GET | `/api/acara/bayar/:id/bukti` | masuk |
| GET | `/api/admin/acara-bayar` | admin, super |
| POST | `/api/admin/acara-bayar/:id` | admin, super |
| POST | `/api/acara/:id/materi` | admin, super |
| DELETE | `/api/acara/materi/:id` | admin, super |
| GET | `/api/acara/materi/:id/berkas` | masuk |

### `src/direktori_anggota.js`

| Metode | Jalur | Gerbang |
| --- | --- | --- |
| GET | `/api/direktori-anggota` | masuk |
| GET | `/api/direktori-anggota/saya` | masuk |
| PUT | `/api/direktori-anggota/saya` | masuk |
| POST | `/api/direktori-anggota/sertifikat` | masuk |
| DELETE | `/api/direktori-anggota/sertifikat/:id` | masuk |
| GET | `/api/admin/direktori-anggota/sertifikat` | admin, super |
| POST | `/api/admin/direktori-anggota/sertifikat/:id` | admin, super |

### `src/event_usul.js`

| Metode | Jalur | Gerbang |
| --- | --- | --- |
| GET | `/api/event-usul` | masuk |
| POST | `/api/event-usul` | masuk |
| PUT | `/api/event-usul/:id` | masuk |
| PUT | `/api/event-usul/:id/poster` | masuk |
| GET | `/api/event-usul/:id/poster` | masuk |
| POST | `/api/event-usul/:id/kirim` | masuk |
| POST | `/api/event-usul/:id/batal` | masuk |
| POST | `/api/event-usul/:id/undang` | masuk |
| GET | `/api/event-usul/undangan` | masuk |
| POST | `/api/event-usul/:id/jawab` | masuk |
| GET | `/api/event-usul/tayang` | masuk |
| GET | `/api/event-usul/:id/peserta` | masuk |
| GET | `/api/admin/event-usul` | admin, super |
| POST | `/api/admin/event-usul/:id` | admin, super |

### `src/iuran_ingat.js`

| Metode | Jalur | Gerbang |
| --- | --- | --- |
| GET | `/api/iuran-ingat/saya` | masuk |
| GET | `/api/admin/iuran-ingat` | admin, super |

### `src/beranda_saya.js`

| Metode | Jalur | Gerbang |
| --- | --- | --- |
| GET | `/api/beranda/saya` | masuk |

### `src/rilis.js`

| Metode | Jalur | Gerbang |
| --- | --- | --- |
| GET | `/api/tur` | masuk |
| POST | `/api/tur/:tur/selesai` | masuk |
| GET | `/api/baru` | masuk |
| POST | `/api/baru/lihat` | masuk |
| GET | `/api/admin/rilis` | admin, super |
| POST | `/api/admin/rilis` | admin, super |
| PATCH | `/api/admin/rilis` | admin, super |
| DELETE | `/api/admin/rilis` | admin, super |

### `src/tulisan.js`

| Metode | Jalur | Gerbang |
| --- | --- | --- |
| GET | `/api/tulisan` | masuk |
| GET | `/api/tulisan/:slug` | masuk |
| GET | `/api/tulisan-saya` | masuk |
| POST | `/api/tulisan-saya` | masuk |
| GET | `/api/tulisan-saya/:id` | masuk |
| PATCH | `/api/tulisan-saya/:id` | masuk |
| POST | `/api/tulisan-saya/:id/kirim` | masuk |
| GET | `/api/redaksi/tulisan` | kurator, admin, pengurus, super |
| GET | `/api/redaksi/tulisan/:id` | kurator, admin, pengurus, super |
| PATCH | `/api/redaksi/tulisan/:id` | kurator, admin, pengurus, super |
| POST | `/api/redaksi/tulisan/:id/putus` | kurator, admin, pengurus, super |
| POST | `/api/redaksi/tulisan/:id/koreksi` | kurator, pengurus, super |

### `src/surel_keluar.js`

| Metode | Jalur | Gerbang |
| --- | --- | --- |
| GET | `/api/admin/surel-keluar` | admin, super |
| POST | `/api/admin/buletin/rakit` | admin, super |
| POST | `/api/admin/buletin/:id` | admin, super |

### `src/kesehatan.js`

| Metode | Jalur | Gerbang |
| --- | --- | --- |
| POST | `/api/pantau` | masuk |
| GET | `/api/admin/pantau` | admin, super |

### `src/worker.js`

| Metode | Jalur | Gerbang |
| --- | --- | --- |
| GET | `/api/kalender/tautan` | masuk |
| POST | `/api/kalender/tautan/cabut` | masuk |
| GET | `/api/status` | publik |

## 4. Basis data D1

Basis `jaringan-meti` (pratinjau: `jaringan-meti-pratinjau`). Skema hanya berubah lewat berkas baru di `migrations/`, idempoten, dan kompatibel mundur karena kode lama harus tetap jalan sesaat sesudah migrasi diterapkan. Jumlah berkas: `ls migrations/*.sql | wc -l` (76 pada 25 Des 2026). Kolom Tabel hanya memuat tabel yang dibuat berkas itu; tabel sementara pembangunan ulang tidak ditulis.

| Migrasi | Tabel | Isi |
| --- | --- | --- |
| `0001_akun.sql` | `akun`, `sesi` | akun, peran, sesi (JM-B01) |
| `0002_jejak.sql` | `jejak` | jejak tulis, append-only (JM-B07) |
| `0003_entitas.sql` | `sumber`, `entitas`, `label`, `alias`, `fakta`, `pasangan_ikatan`, `ikatan`, `entitas_cari` | kurasi entitas, fakta, ikatan, sumber (JM-D01) |
| `0004_koreksi.sql` | `koreksi` | usulan koreksi dan permintaan keluar (JM-E06) |
| `0005_riwayat.sql` | `riwayat` | riwayat dengan METI, lapis pengurus (JM-F09) |
| `0006_laju.sql` | `laju` | batas laju jendela tetap, satu tulis per permintaan |
| `0007_program.sql` | `akun`, `sesi`, `entitas`, `label`, `alias`, `fakta`, `ikatan`, `riwayat`, `koreksi` | jenis entitas 'program' (ARSITEKTUR-INFORMASI 7), kategori organisasi K19(d), kelompok orang K19(c), kepakaran dan jalur K16 lewat label, akun.telepon K19(a) |
| `0008_program_ikatan.sql` | (tanpa tabel baru) | pasangan ikatan untuk entitas jenis 'program' (ARSITEKTUR-INFORMASI 7) |
| `0009_anggota_ubah.sql` | `anggota_ubah` | penyunting basis Anggota METI dari layar admin |
| `0010_agenda_bukti.sql` | `agenda_bukti`, `agenda_foto` | bukti agenda METI di Kalender (KP K20, JM-F11): notulensi + foto per kegiatan |
| `0011_admin.sql` | `koreksi_usul`, `statistik_harian`, `konten_beranda` | usulan koreksi publik, statistik harian agregat, konten beranda |
| `0012_pustaka.sql` | `akun_profil`, `dokumen_unduh` | Pustaka dokumen (unduh bertanggung jawab) |
| `0013_event.sql` | `event_atur`, `event_daftar` | pendaftaran (RSVP) acara dan pengaturannya |
| `0014_newsletter.sql` | `langganan` | langganan newsletter METI (ajakan publik, halaman /langganan terbuka untuk tamu) |
| `0015_meti_wilayah.sql` | `meti_wilayah`, `meti_wilayah_ajuan` | modul METI Wilayah (status per provinsi + pengajuan pembentukan) |
| `0016_pesan.sql` | `pesan_utas`, `pesan` | chat akun ke admin (utas percakapan + pesan) |
| `0017_kta.sql` | `kta` | Kartu Tanda Anggota (KTA) virtual METI |
| `0018_profil.sql` | `profil`, `profil_riwayat` | Profil saya (profil anggota yang bisa disunting sendiri) |
| `0019_ikuti_portal.sql` | `ikuti`, `ikuti_lihat`, `org_klaim`, `org_ajuan`, `sesi_info`, `wilayah_akun`, `wilayah_ajuan`, `profil_tambah` | (A) ikuti entitas + penanda "terakhir dilihat"; (B) portal pembaruan data lembaga (klaim organisasi + ajuan, dikurasi admin) |
| `0020_lalu_lintas.sql` | `lalin`, `lalin_tamu`, `lalin_garam`, `lalin_ip`, `lalin_kini` | lalu lintas "orang dan AI, dihitung terpisah" (tab Statistik /admin) |
| `0021_pendaftaran.sql` | `pendaftaran`, `pendaftaran_bukti`, `pengaturan_daftar`, `pembayaran_online` | pendaftaran anggota mandiri + persetujuan admin + iuran (pemilik 8 Nov 2026) |
| `0022_sosmed_feed.sql` | `sosmed_feed` | feed terbaru media sosial METI di /galeri#sosmed |
| `0023_pendaftaran_kategori.sql` | `pendaftaran`, `pendaftaran_bukti`, `pembayaran_online`, `pengaturan_daftar` | 6 kategori keanggotaan resmi (metiires.or.id/membership, tarif 1 Juli 2026) |
| `0024_konsultasi.sql` | `kons_dokumen`, `kons_bagian`, `kons_utas`, `kons_balasan`, `kons_dukung`, `kons_sebut` | forum diskusi anggota atas naskah RUU/RPP dan dokumen "Masukan METI" (tab Konsultasi di /regulasi) |
| `0025_beranda_keamanan.sql` | `sesi_aktif` | beranda admin (hitungan antrean murah) dan keamanan akun |
| `0026_masuk_google.sql` | `akun_google` | tautan akun ke sub Google (OpenID Connect) |
| `0027_ikuti_topik.sql` | (tanpa tabel baru) | jenis ikuti 'topik' (ref = slug topik) |
| `0028_lowongan.sql` | `lowongan` | Green jobs /kerja |
| `0029_hukum.sql` | `hukum_dok`, `hukum_segmen`, `hukum_fts`, `hukum_relasi` | Pustaka hukum EBT (docs: scripts/hukum/hukum.py) |
| `0030_surel_minta.sql` | `surel_minta` | permintaan alamat surel @metiires.or.id |
| `0031_keyakinan.sql` | `keyakinan_jawab` | indeks keyakinan bisnis EBT. Survei triwulanan untuk akun masuk: 8 butir skala 1-5, SATU jawaban per akun per periode (PRIMARY KEY) |
| `0032_agenda_kegiatan.sql` | `agenda_kegiatan`, `agenda_dokumen` | kegiatan agenda buatan admin (di luar kalender.json) + dokumen per bukti agenda |
| `0033_konten_meti.sql` | `berita_meti`, `pustaka_unggah` | berita METI input admin (melengkapi public/data/siaran_pers.json) + dokumen Pustaka unggahan admin (melengkapi public/data/pustaka.json) |
| `0034_kotak_tugas.sql` | `kotak_tugas` | penugasan "ambil butir" di Kotak masuk kurasi terpadu (tab Admin) |
| `0035_roadmap_masukan.sql` | `roadmap_suka`, `roadmap_komentar` | suka dan komentar anggota atas program di /roadmap |
| `0036_naskah.sql` | `naskah`, `konten_otorisasi`, `naskah_catatan` | Portal otorisasi METI, konsep dua kunci: Admin memasukkan naskah, Pengurus mengotorisasi dan memberi evaluasi, Anggota hanya melihat yang sah |
| `0037_orang_klaim.sql` | `orang_klaim` | akun mengklaim entri orang di direktori (id data panen, mis |
| `0038_event_hadir.sql` | `event_hadir`, `event_tutup`, `event_survei` | tiket dan hadir, penutupan acara, survei pasca acara |
| `0039_kiriman.sql` | `akademi_nilai`, `kuis_rekaman`, `proyek_foto`, `permintaan_hijau`, `proyek_dana` | nilai kuis akademi di akun, kuis per rekaman, dan tiga kiriman pengguna yang ditinjau admin (foto tonggak proyek, minat listrik hijau, kebutuhan dana proyek) |
| `0040_jejaring.sql` | `kerja_minat`, `mentor`, `mentor_minta`, `forum_utas`, `forum_balasan`, `forum_lapor` | minat lowongan, program mentor, forum per bidang |
| `0041_lencana_laporan_surel.sql` | `lencana`, `laporan_warga`, `ikuti_surel`, `surel_penanda`, `surel_draf`, `surel_antre` | lencana verifikasi organisasi, laporan warga atas proyek, pilihan pengingat surel, antrean surel keluar, draf buletin |
| `0042_minat_fakta.sql` | `minat_unit`, `event_stan`, `cek_fakta` | papan minat REC dan karbon, minat stan pameran, antrean cek fakta |
| `0043_ringkas_iuran.sql` | `hukum_ringkas`, `iuran_bayar` |  |
| `0044_ics_versi.sql` | `akun_ics` | Pencabutan tautan kalender ICS per akun (tinjauan keamanan 23) |
| `0045_org_pengguna.sql` | `org_atur`, `org_anggota`, `org_undangan` | akun perusahaan multi-pengguna |
| `0046_perkenalan.sql` | `perkenalan`, `perkenalan_pilihan` | permintaan perkenalan antar-pihak lewat sekretariat |
| `0047_sikap_meti.sql` | `sikap_meti` | sikap resmi METI per isu, berpijak pada naskah yang SUDAH disahkan lewat Portal otorisasi (0036) |
| `0048_klub_pembeli.sql` | `klub_anggota` | keanggotaan Klub Pembeli Hijau per ORGANISASI |
| `0049_rilis_tur.sql` | `rilis_catatan`, `baru_lihat`, `tur_selesai` |  |
| `0050_macet_tinjau.sql` | `macet_tinjau` | putusan kurator atas peringatan proyek macet |
| `0051_sikap_penyunting.sql` | `sikap_penyunting` | dua kunci sikap juga melarang pengesah yang PERNAH MENYUNTING draf |
| `0052_totp.sql` | `akun_totp`, `akun_totp_pulih`, `masuk_tiket` | masuk dua langkah TOTP, OPT-IN per akun |
| `0053_ikuti_teknologi.sql` | (tanpa tabel baru) | jenis ikuti 'teknologi' (ref = kode teknologi, daftar putih NAMA_TEKNOLOGI di Worker) |
| `0054_regulasi_status.sql` | `regulasi_status` | status terakhir yang tercatat untuk regulasi yang DIIKUTI (potret regulasi.json) |
| `0055_survei_tahunan.sql` | `survei_tahunan` | survei anggota tahunan |
| `0056_koreksi_dataset.sql` | `koreksi_dataset` | usulan koreksi publik juga untuk entitas 'dataset' (entitas_id = nama berkas potret di katalog_data.json) |
| `0057_ai_log.sql` | `ai_log` | catatan pemakaian Workers AI (satu baris per panggilan, lewat src/ai_pintu.js) |
| `0058_kesehatan.sql` | `pantau_galat`, `pantau_cepat`, `tugas_jalan` | pantauan galat peramban, kecepatan halaman, dan catatan tugas terjadwal (B71 sampai B73) |
| `0059_ai_nilai.sql` | `ai_nilai` | jempol naik/turun untuk jawaban Tanya (B64) |
| `0060_koreksi_bukti.sql` | `koreksi_bukti` | dokumen bukti dan pengusul untuk usulan koreksi (koreksi_usul, 0056) |
| `0061_setoran.sql` | `setoran` | dokumen yang disetor pengguna, ditinjau admin |
| `0062_halaman_lembaga.sql` | `halaman_draf`, `halaman_terbit`, `halaman_berkas` | halaman lembaga buatan organisasi dan METI Wilayah (draf, versi terbit, berkas di R2) |
| `0063_surat.sql` | `surat_percakapan`, `surat_pesan`, `surat_keadaan`, `surat_pilihan`, `surat_henti`, `surat_lapor` | kontak langsung antar-akun dan kotak masuk |
| `0064_diskusi.sql` | `diskusi_komentar`, `diskusi_suka`, `diskusi_suka_komentar`, `diskusi_lapor` | diskusi artikel (suka, komentar dengan balasan satu tingkat, laporan) |
| `0065_pengumuman.sql` | `pengumuman`, `pengumuman_baca` | pengumuman pengelola di situs dan, bila dipilih, lewat bot WhatsApp |
| `0066_suara.sql` | `suara_acara`, `suara_calon`, `suara_pemilih`, `suara_kertas` | pemungutan suara satu orang satu suara (pemilu METI, keputusan, jajak pendapat) |
| `0067_ruang_kerja.sql` | `rk_kpi`, `rk_capaian`, `rk_tugas`, `rk_catatan`, `rk_data`, `rk_isian` | manajemen organisasi: tugas, KPI per orang, pendataan, dan verifikasi |
| `0068_saran.sql` | `saran`, `saran_dukung` | saran dan masukan pengguna, ditanggapi pengelola |
| `0069_trafik.sql` | `trafik_sesi` | kunjungan per sesi peramban: orang, agen otomatis, bot (tab Trafik /admin) |
| `0070_pokja.sql` | `pokja`, `pokja_anggota`, `pokja_dok`, `pokja_rapat` | kelompok kerja per bidang: anggota, dokumen, notulen |
| `0071_kas.sql` | `kas` | buku kas organisasi |
| `0072_acara_materi.sql` | `acara_tarif`, `acara_bayar`, `acara_materi` | tarif acara, bukti bayar peserta, materi dan rekaman |
| `0073_direktori_anggota.sql` | `dir_profil`, `dir_sertifikat` | direktori anggota sukarela (bawaan mati) dan sertifikat kompetensi |
| `0074_event_usul.sql` | `event_usul`, `event_undang` | event buatan anggota dan perusahaan, tayang sesudah disetujui admin, plus undangan ke anggota |
| `0075_akun_kelola.sql` | `ganti_surel`, `akun_sandi_sementara`, `masuk_gagal_akun` | pengajuan ganti surel milik sendiri, masa sandi sementara (72 jam), riwayat gagal masuk per akun |
| `0076_media.sql` | `tulisan`, `tulisan_penyunting`, `tulisan_sumber`, `tulisan_versi`, `tulisan_catatan` | tulisan EBT dari akun mana pun, ditinjau redaksi |

## 5. Binding, lingkungan, dan rahasia

### 5.1 Binding (`wrangler.jsonc`)

| Binding | Jenis | Nama sumber daya | Dipakai untuk |
| --- | --- | --- | --- |
| `ASSETS` | aset statis | folder `dist/` | halaman, data publik, peta |
| `DB` | D1 | `jaringan-meti` | akun dan semua data tulis |
| `BERKAS` | R2 | `jaringan-meti` | unggahan dan potret tertutup |
| `AI` | Workers AI | tidak bernama | Tanya data dan ringkasan |
| `VECTORIZE` | Vectorize | `meti-tanya` (1024 dimensi, cosine) | indeks Tanya data; dibuat pemilik sebelum deploy, tanpa indeks deploy gagal |
| `CF_VERSION_METADATA` | metadata versi | tidak bernama | id versi terpasang |

Setelan lain: `compatibility_date` di berkasnya, `observability.enabled` hidup, rute domain `direktori.metiires.or.id`, `workers_dev` hidup sebagai cadangan, `html_handling` `auto-trailing-slash`, 404 memakai `404-page`. `run_worker_first` membuat semua jalur lewat Worker kecuali `/fonts/*`, `/inti/*`, `/i18n/*`. `account_id` sengaja tidak ditulis; wrangler membacanya dari login lokal atau `CLOUDFLARE_ACCOUNT_ID`.

Lingkungan `--env pratinjau` (Worker `platformmeti-pratinjau`) memakai D1 dan R2 `jaringan-meti-pratinjau` serta `AI`. Binding tidak diwarisi: Vectorize, cron, dan rute domain tidak ditulis di blok pratinjau. Bucket cadangan `jaringan-meti-cadangan` tidak punya binding di Worker.

### 5.2 Rahasia dan variabel Worker

Nama saja. Nilai disimpan lewat `npx wrangler secret put <NAMA>`, lokal di `.dev.vars` (contoh nama: `.dev.vars.example`). Jangan pernah ke repo.

| Nama | Guna | Bila kosong |
| --- | --- | --- |
| `IP_SALT` | hash IP dan cadangan rahasia lain | wajib; rute berbatas laju menjawab 503 |
| `ICS_RAHASIA`, `KTA_RAHASIA`, `PUSTAKA_RAHASIA`, `EVENT_RAHASIA` | tanda tangan tautan kalender, kartu, unduhan, acara | jatuh ke nama berikutnya lalu `IP_SALT` |
| `TOTP_RAHASIA` | enkripsi rahasia dua langkah; jangan diganti sesudah ada akun ber-TOTP | dua langkah mati |
| `KOTAK_RAHASIA` | enkripsi berkas identitas di kotak aman, paling sedikit 32 karakter; jangan diganti selama masih ada berkas | kotak aman mati |
| `TOTP_LONGGAR` | `1` mematikan kewajiban dua langkah admin | paksaan berlaku |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | masuk dengan Google | tombol Google tidak tampil |
| `MIDTRANS_SERVER_KEY`, `MIDTRANS_PRODUKSI` | iuran daring | hanya bukti transfer |
| `META_TOKEN`, `FB_PAGE_ID`, `IG_USER_ID` | tarik media sosial | fitur sosmed mati |
| `OPENALEX_KEY`, `OPENALEX_MAILTO` | riset kampus | tetap jalan tanpa kunci |
| `WA_RAHASIA` | bot WhatsApp | `/api/wa/*` menjawab 503 |
| `SAMPEL_BOT` | catat 1 dari N kunjungan bot | 10 |
| `VERSI` | label di `/api/status` | `dev` |
| `RETENSI_DAFTAR` | `1` menghapus pendaftaran ditolak lebih dari 90 hari beserta berkasnya | tidak dihapus |

Variabel yang hanya dibaca skrip terminal (bukan Worker): `SEED_SANDI`, `WORKER_URL`, `METI_WA_RUMAH`, `BPS_KUNCI`, `EIA_KUNCI`, `LENS_API_TOKEN`, `YOUTUBE_API_KEY`, `METI_KONTAK`, `SERAH_NAMA`, `SERAH_SUREL`, `E2E_DASAR`, `E2E_SANDI`, `SESI_UJI`, `E2E_NEGARA`, `UJI_PENUH`, `SITUS`.

## 6. Skrip npm dan `scripts/mesin`

### 6.1 Skrip `package.json`

| Perintah | Isi |
| --- | --- |
| `npm run dev` | `wrangler dev` |
| `npm run uji` | semua uji `node --test` di `tests/` dan `tests/e2e/` |
| `npm run uji:browser` | Playwright terhadap Worker lokal sungguhan |
| `npm run uji:live` | uji asap GET terhadap produksi |
| `npm run dorong` | samakan dengan GitHub, dorong `main`, tunggu tayang, periksa situs (bagian 9) |
| `npm run turunan` | bangun ulang data turunan memakai urutan yang benar, sesudah data sumber berubah; gagal push, CI, atau tayang: `docs/perencanaan/RANJAU-DEPLOY.md` |
| `npm run prepare` | memasang `.githooks` (otomatis saat `npm install`) |
| `npm run agents:build`, `npm run agents:check` | bangkitkan dan periksa definisi agent |
| `npm run token:ukur` | ukur token pembacaan agent |
| `npm run cari:bangun` | bangun indeks pencarian |

### 6.2 `scripts/mesin`

| Berkas | Guna |
| --- | --- |
| `bangun.mjs` | `public/` menjadi `dist/` (bagian 8) |
| `seed_lokal.mjs` | data contoh fiktif ke D1 lokal atau pratinjau; menolak produksi |
| `buat_super.mjs` | akun super pertama lewat tautan aktivasi 72 jam; `--ulang` untuk tautan baru |
| `cadangkan_d1.mjs` | ekspor D1 per tabel, coba pulihkan di memori, tulis hanya bila cocok |
| `pulih_d1.mjs` | latihan pulih cadangan R2 ke pratinjau saja |
| `uji_asap_live.mjs` | uji asap produksi, laporan di `data-panen/uji-asap/` |
| `periksa_tautan.mjs` | periksa tautan sumber luar |
| `periksa_tulisan.mjs` | gaya tulis (`docs/perencanaan/GAYA-TULIS.md`) |
| `gabung_i18n.mjs` | menambah kunci kamus tiga bahasa |
| `ukur_muat.mjs` | ukur waktu muat |
| `cek_mobile.mjs` | periksa tampilan ponsel |
| `asal.mjs`, `_peramban.mjs` | pembantu skrip peramban |

Folder lain: `scripts/panen/` (pengambil data per sumber), `scripts/pipa/` (bangun data), `scripts/hukum/` (korpus peraturan), `scripts/serah/` (paket serah terima), `scripts/wa/` (bot), `scripts/agents/` (armada agent, pemilih uji, dorong); `scripts/token-ukur.mjs` mengukur token.

## 7. Jadwal otomatis

### 7.1 Cron Worker

`triggers.crons`: `0 18 * * *` (UTC, 01.00 WIB). `scheduled` di `src/worker.js` menjalankan tiap tugas terpisah; satu gagal tidak menghentikan yang lain, dan hasilnya masuk tabel `tugas_jalan` (terlihat lewat `GET /api/admin/pantau`).

| Tugas | Isi |
| --- | --- |
| `sapu` | hapus sesi dan jendela laju kedaluwarsa, tautan aktivasi, tiket dua langkah, undangan organisasi, perkenalan basi; pendaftaran ditolak bila `RETENSI_DAFTAR=1` |
| `sapu-gagal-masuk` | hapus catatan gagal masuk lama |
| `rentang-ip` | ambil rentang IP operator AI dan mesin pencari |
| `regulasi-status` | catat status regulasi yang diikuti |
| `sosmed` | tarik feed media sosial |
| `kabar-langsung` | tiap jam, bukan harian: dua sumber yang paling lama tidak dicek (berita, rilis, peraturan, kurs) |
| `pengingat` | hanya mengantrekan pengingat |
| `buletin` | Senin merakit draf buletin |

Tidak ada surel yang dikirim otomatis (K19).

### 7.2 Workflow GitHub (`.github/workflows/`)

Semua waktu cron UTC. Variabel sakelar dipasang di Settings repo; selama bukan `true`, job dilewati tanpa galat.

| Berkas | Pemicu | Sakelar | Isi | Rahasia (nama) |
| --- | --- | --- | --- | --- |
| `uji.yml` | tiap push dan pull request | tidak ada | `npm ci`, `npm run uji`, lalu job `browser`: Playwright Chromium, `npm run uji:browser` | tidak ada |
| `rilis.yml` | push ke `main` | `RILIS_AKTIF` | uji, lalu `wrangler deploy`, lalu `npm run uji:live`, gagal = `wrangler rollback`; tidak menjalankan migrasi | `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID` |
| `cadangan-d1.yml` | manual, dan tiap `panen-harian` selesai di `main` | `CADANGAN_AKTIF` | ekspor D1 per tabel, coba pulihkan, gzip, unggah ke `jaringan-meti-cadangan` kunci `d1/jaringan-meti-<waktu>.sql.gz`, hapus berkas lokal; tanpa artefak karena repo publik | `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID` |
| `pantau.yml` | manual, dan tiap `panen-harian` selesai | tidak ada | `/masuk` 200, `/api/status` 200, `/` 302 (basi, lihat Perlu dicek); gagal = surel GitHub | tidak ada |
| `panen-harian.yml` | `30 17 * * *` dan manual | `BOT_AKTIF` | berita, IDXCarbon, pengadaan; berita lolos uji digabung otomatis (D25) | `BPS_KUNCI`, `EIA_KUNCI`, `EMBER_KUNCI`, `COMTRADE_KUNCI`, `OPENALEX_KEY`, `GITHUB_TOKEN` |
| `panen-mingguan.yml` | `0 18 * * 1` dan manual | `BOT_AKTIF` | JDIH, BPK, Amdalnet, siaran pers, OpenAlex, Crossref, DOAJ, Wikidata, DPR, HBA; PR | sama |
| `panen-bulanan.yml` | `0 2 3 * *` dan manual | `BOT_AKTIF` | Ember, Bank Dunia, OWID, Pink Sheet, Comtrade, GEM, Gatrik, ICP, BPS, SBTi; PR | sama |
| `panen-kuartalan.yml` | `0 2 5 1,4,7,10 *` dan manual (`jadwal` = kuartalan atau manual) | `BOT_AKTIF` | DJPPR, BKPM, PSN, JETP, AIIB, GCF, IFC, OJK; PR | sama |
| `tautan.yml` | manual, dan tiap `panen-mingguan` selesai | tidak ada | periksa tautan luar; laporan sebagai artefak | tidak ada |

Alur panen: job `panen` (hanya baca) menjalankan `scripts/pipa/rangkai.mjs` dan mengemas hanya `public/data`, `data/direktori`, `data/bot`, `hukum`; job `uji` membongkar lewat `scripts/pipa/arsip_aman.mjs` lalu `npm run uji`; job `bot_pr` menulis cabang `data-bot` dan membuka PR, tidak pernah mendorong ke `main`. Aksi pihak ketiga dipaku ke SHA. Jumlah cron workflow dibatasi gerbang `tests/t-bot-workflow.test.mjs`, karena itu cadangan dan pantau menumpang pemicu `workflow_run`. GitHub bisa mematikan jadwal pada repo yang lama sepi; periksa bulanan.

## 8. Bangun `public/` ke `dist/`

`wrangler.jsonc` menjalankan `node scripts/mesin/bangun.mjs` sebelum `dev` dan `deploy` (E-21). Sumber tetap `public/` tanpa framework dan bisa dijalankan langsung; `dist/` hasil buang, jangan disunting.

1. Modul tiap halaman digabung dengan esbuild, komentar dibuang, nama bersidik di `/a/` sehingga boleh disimpan peramban setahun.
2. Kamus dipotong per halaman; kunci yang luput tetap tampil karena `public/inti` memuat kamus penuh sebagai cadangan.
3. HTML memuat awal semua modul dan kamusnya.
4. Berkas `.js` dan `.css` lain diperkecil, kecuali `vendor/`. `sw.js` dan `offline.js` tidak dibangun ulang.

Data berversi (`?v=` 10 heksa) disimpan peramban 30 hari (data orang dan lembaga 1 hari) dan dibersihkan saat keluar akun. Gerbang: `tests/bangun.test.mjs`.

Data terbit dibangun sebelumnya: `data/` (mentah dan kurasi) lewat `scripts/pipa/` menjadi `public/data/`; urutan di `data/rangkai.json`; potret tertutup dibuat pipa lalu diunggah ke R2 oleh koordinator, bukan oleh `rangkai.mjs`.

## 9. Lokal, uji, rilis, rollback

### 9.1 Menjalankan lokal

1. Node 22 ke atas, `npm ci`.
2. Salin `.dev.vars.example` ke `.dev.vars`, isi minimal `IP_SALT`.
3. `npx wrangler d1 migrations apply jaringan-meti --local`.
4. Data contoh: `SEED_SANDI=<sandi lokal> node scripts/mesin/seed_lokal.mjs --lokal`.
5. `npm run dev`, atau konfigurasi `meti-lokal` di `.claude/launch.json` (port 8833).

### 9.2 Macam uji

| Macam | Lokasi | Kapan |
| --- | --- | --- |
| Unit dan integrasi (termasuk D1 lokal, hak, SQL) | `tests/*.test.mjs` | tiap perubahan (yang tersentuh), CI |
| Gerbang invarian (gagal = kodenya yang dibetulkan) | `tests/gerbang-*.test.mjs` | sama |
| E2E tanpa peramban | `tests/e2e/*.test.mjs` | ikut `npm run uji` |
| Peramban (alur, anggaran muat, asap, PWA, TOTP) | `tests/e2e-browser/*.spec.mjs` | CI `browser`, atau `npm run uji:browser` |
| Uji asap produksi | `scripts/mesin/uji_asap_live.mjs` | sesudah rilis; `SESI_UJI` membuka juga tiap halaman di 1440 dan 390 |
| Gerbang push | `.githooks/pre-push` | tiap `git push` |

Hitung berkas uji: `ls tests/*.test.mjs tests/e2e/*.test.mjs | wc -l`; gerbang: `ls tests/gerbang-*.test.mjs | wc -l`. Daftar rute berikut uji peran benar dan salahnya ada di `tests/e2e/cakupan.json` (daftarkan rute baru dengan `node tests/e2e/rute-daftarkan.mjs`); utang keseragaman CSS di `tests/seragam.json` (hanya boleh turun). Buku Pegangan dijaga `tests/buku-pegangan.test.mjs` (modul, skrip npm, halaman, berkas yang dirujuk).

### 9.3 Gerbang push dan `npm run dorong`

Berkas `.githooks/`, `scripts/agents/dorong.sh`, `uji-pilih.mjs`, `uji-jejak.mjs`, dan `tests/dorong.test.mjs` dibawa dari Sistem Pabrik (25 Des 2026). Saat buku ditulis belum di-commit; periksa `git ls-files .githooks`.

`pre-push`:

1. `pindai-rahasia` menolak push yang barisnya mirip kunci atau token, atau memuat `.dev.vars`.
2. Pohon commit yang sudah lolos tidak diuji ulang; dua push bersamaan antre lewat kunci.
3. Uji jalan atas commit yang didorong di salinan bersih di folder sementara, bukan folder kerja.
4. `uji-pilih.mjs` menjalankan hanya uji yang berkas bacaannya berubah (dicatat `uji-jejak.mjs`). Penuh bila `package.json`, `package-lock.json`, hook, atau pemilih berubah, lebih dari 300 berkas berubah, dasar tak terbaca, atau `UJI_PENUH=1`.
5. Gagal = push dibatalkan. Jangan memakai `--no-verify`.

`npm run dorong` (hanya dari `main`):

| Langkah | Yang terjadi |
| --- | --- |
| Kunci | satu dorongan sekaligus per repo |
| Samakan | `git fetch`; bila tertinggal digabung; bentrok dibatalkan utuh dan berkasnya disebut |
| Migrasi | migrasi baru yang belum terterap di produksi menahan push |
| Dorong | push; gagal dicoba sekali lagi lewat HTTP/1.1 |
| Tunggu | hasil check `Workers Builds` di GitHub, paling lama sekitar 4 menit |
| Periksa | `/api/status`; tiga kali 5xx memasang kembali versi sebelumnya (`wrangler rollback`) |

`npm run dorong -- periksa` berhenti sebelum push. `npm run dorong -- terbit` menerbitkan `origin/main` dari mesin lokal bila Workers Builds mati.

### 9.4 Rilis

Penerbit saat ini Workers Builds: tiap push ke `main` tayang tanpa menunggu uji CI, jadi gerbang push lokal adalah penahan utamanya. Pindah ke rilis bergerbang (`rilis.yml`) mengikuti `docs/perencanaan/OPERASIONAL.md` bagian (a): pasang dua secret, putuskan Workers Builds agar tidak ada dua jalur, setel `RILIS_AKTIF=true`.

Urutan bila rilis memuat migrasi (OPERASIONAL bagian d):

1. `npx wrangler d1 migrations list jaringan-meti --remote`.
2. Ambil cadangan (Run workflow `cadangan-d1`, atau `node scripts/mesin/cadangkan_d1.mjs --keluar=<berkas .sql di luar repo>` lalu hapus).
3. `npx wrangler d1 migrations apply jaringan-meti --remote`.
4. Baru dorong kode.

Sesudah tayang: `npm run uji:live`, lihat `/api/status` (`db` harus `ok`).

### 9.5 Rollback

`npx wrangler versions list`, lalu `npx wrangler rollback` atau `npx wrangler rollback <id-versi>`. Rollback tidak membalik skema D1 dan tidak mengembalikan data. Data berubah salah: perbaiki maju, atau pulihkan dari cadangan sesudah dilatih di pratinjau.

## 10. Cadangan dan pemulihan

| Data | Cadangan | Catatan |
| --- | --- | --- |
| D1 produksi | `cadangan-d1.yml` ke R2 `jaringan-meti-cadangan` | hanya bila `CADANGAN_AKTIF=true`; retensi 30 hari lewat lifecycle R2 yang dipasang pemilik |
| D1 produksi, mundur waktu | D1 Time Travel: `npx wrangler d1 time-travel info jaringan-meti`, lalu `time-travel restore jaringan-meti --timestamp=<waktu>` | menimpa seluruh basis; ambil cadangan dulu. Selama `CADANGAN_AKTIF` mati, satu-satunya cadangan (OPERASIONAL bagian g) |
| Kode dan data publik | git | repo publik |
| R2 `jaringan-meti` (unggahan: KTA, bukti, foto, dokumen) | tidak ada cadangan di repo | lihat Belum diputus |
| Indeks Vectorize | dibangun ulang dari data | bukan cadangan |
| Rahasia | dipegang pemilik di luar repo | `TOTP_RAHASIA` hilang = rahasia dua langkah tak terbaca |

Memasang cadangan: buat bucket privat, pasang lifecycle 30 hari, isi dua secret, setel `CADANGAN_AKTIF=true` (perintah di OPERASIONAL bagian b).

Latihan pulih bulanan:

1. Pilih satu kunci di R2.
2. Kosongkan atau buat ulang D1 pratinjau (ekspor memuat `CREATE TABLE` tanpa `DROP`).
3. `node scripts/mesin/pulih_d1.mjs --kunci=d1/<nama>.sql.gz`.
4. Cocokkan jumlah baris tabel inti (`akun`, `kta`, `pendaftaran`, `jejak`) dengan produksi.
5. Catat tanggal dan hasil. Cadangan tanpa latihan pulih belum dihitung cadangan.

Akun tidak pernah dihapus, hanya dinonaktifkan; menghapus akun yang pernah memutus sesuatu gagal karena CHECK pada kolom pemutus (OPERASIONAL bagian f).

## 11. Pemantauan

| Sumber | Isi | Dibaca di |
| --- | --- | --- |
| `GET /api/status` | versi, `db` ok atau galat (503), Google aktif | siapa saja, `pantau.yml`, `dorong` |
| `pantau.yml` | tiga GET harian | surel GitHub saat gagal |
| Galat dan kecepatan peramban | tabel `pantau_galat` (30 hari, maks 200 sidik per hari), `pantau_cepat` (90 hari) | `GET /api/admin/pantau` |
| Tugas cron | tabel `tugas_jalan` (30 hari) | `GET /api/admin/pantau` |
| Lalu lintas orang, AI, bot | tabel `lalin*` | `GET /api/admin/lalin` |
| Kunjungan per sesi | tabel `trafik_sesi`, tanpa IP atau identitas (E-27) | `GET /api/admin/trafik` |
| Pemakaian AI | tabel `ai_log` (90 hari), tanpa isi pertanyaan | D1 |
| Keamanan | sesi aktif, gagal masuk, matriks | `/admin`, rute `/api/admin/keamanan/*` |
| Jejak perubahan | tabel `jejak` | `GET /api/admin/jejak` |
| Log Worker | `observability` hidup; tiap respons membawa `x-permintaan` | dasbor Cloudflare atau `npx wrangler tail` |

Belum ada pemantau dari luar GitHub, dan `pantau.yml` hanya sekali sehari.

## 12. Kuota dan batas

Angka platform Cloudflare di bawah dari `docs/perencanaan/INFRASTRUKTUR.md` bagian 1 dan 7.7, yang menandainya belum diverifikasi. Periksa dokumentasi resmi dan paket akun yang sebenarnya sebelum memutuskan.

| Metrik (paket gratis) | Batas tertulis | Tindakan bila mendekati 60 persen |
| --- | --- | --- |
| Permintaan Worker per hari | 100.000 | cari bot, perketat laju, naik paket |
| Baris dibaca D1 per hari | 5 juta | cari kueri tak berindeks, cache |
| Baris ditulis D1 per hari | 100.000 | periksa jejak massal dan sapu |
| R2 operasi Class B per bulan | 10 juta | cache |
| Penyimpanan R2 | 10 GB | bersihkan unggahan basi |
| Cron Trigger per akun | 5 (terpakai 1) | |

Batas di kode (angka dari kode):

| Batas | Nilai | Berkas |
| --- | --- | --- |
| Panggilan Workers AI per hari, semua fitur | 1.000 (`PLAFON_AI`) | `src/ai_pintu.js` |
| Percobaan masuk per 15 menit | 10 per IP, 50 per surel | `src/sesi.js` |
| Aktivasi dan ganti sandi per jam | 10 | `src/sesi.js` |
| Umur sesi | 14 hari | `src/sesi.js` |
| Badan JSON bawaan | 64 KB (rute bisa lebih kecil atau besar) | `src/util.js` |
| Bot WhatsApp | 30 pesan per jam per nomor, 300 semua nomor | `docs/perencanaan/BOT-WA.md`, `src/wa.js` |

## 13. Tanggap gangguan

Selalu: catat jam mulai dan gejala, jangan hapus log, ubah satu hal satu kali.

| Gejala | Periksa | Tindakan |
| --- | --- | --- |
| Semua halaman 5xx | `/api/status`, status Cloudflare, log `galat-tak-terduga`, waktu rilis terakhir | baru rilis: rollback; bukan rilis: cek kuota dan D1 |
| `/api/status` 503 `db: galat` | dasbor D1, kuota baca tulis | tunggu atau naik paket; jangan migrasi saat D1 bermasalah |
| Satu fitur menjawab 503 `fitur_belum_aktif` | `wrangler d1 migrations list jaringan-meti --remote` | cadangan lalu terapkan migrasi |
| Situs tidak berubah sesudah push | check `Workers Builds` di commit, dasbor Builds | `npm run dorong -- terbit` |
| Deploy gagal soal Vectorize | indeks `meti-tanya` | buat indeks (perintah di komentar `wrangler.jsonc`), ulangi |
| Semua orang gagal masuk | `/api/status`, `IP_SALT` terpasang, rilis yang menyentuh `sesi.js` atau `sandi.js` | rollback; pasang rahasia yang hilang |
| Satu akun terkunci (429) | laju per surel atau per IP | tunggu 15 menit; admin bisa sandi sementara (72 jam) |
| Kode dua langkah ditolak semua akun | `TOTP_RAHASIA` berubah? jam perangkat | kembalikan rahasia lama; pakai kode pemulihan atau matikan per akun |
| Tombol Google hilang | `googleAktif` di `/api/status` | isi ulang dua variabel Google |
| Tanya hanya menjawab potongan | plafon AI, `ai_log`, binding `AI` | tunggu hari berikutnya; naikkan plafon bila kuota cukup |
| Data basi | run workflow panen, `BOT_AKTIF`, PR `data-bot` yang menumpuk, `data/bot/status.json` | jalankan manual dengan `sumber` atau `paksa`; tinjau dan gabungkan PR |
| Push ditolak gerbang | baris `uji-pilih` dan uji gagal | perbaiki; `UJI_PENUH=1 git push` bila curiga pemilihan |
| Push ditolak karena tertinggal | `git fetch` | `npm run dorong` menggabung sendiri |
| Unggah gagal | binding `BERKAS`, ukuran dan jenis berkas | periksa batas rute; cek R2 |
| Cadangan tidak ada | `CADANGAN_AKTIF`, run `cadangan-d1`, secret | Run workflow manual; perbaiki token |
| Workflow `pantau` merah padahal situs sehat | baris log `/ 200 (harap 302)` | harapan lama sebelum beranda publik (E-02); betulkan di `pantau.yml`, baca dua baris lainnya untuk kesehatan |
| Peta kosong | `tiles.openfreemap.org`, konsol CSP | tunggu penyedia; jangan longgarkan CSP tanpa tinjauan |
| Feed sosmed beku | `META_TOKEN` kedaluwarsa, tugas `sosmed` di pantau | ganti token |
| Banjir bot | `/api/admin/lalin`, `/api/admin/trafik` | perketat laju; aturan WAF di zona domain |
| Rahasia atau token bocor | riwayat push, log audit akun | cabut dan ganti dulu, baru selidiki; cabut sesi yang terdampak |
| Data pribadi terdampak | jejak, sesi, unggahan | ikuti `docs/perencanaan/KEAMANAN-PRIVASI.md`; catat waktu diketahui; beri tahu pemilik |

### Yang tetap jalan saat ada yang mati

Tabel lengkap dan risikonya: `docs/perencanaan/OPERASIONAL.md` bagian (g). Kode: `src/tahan.js`; uji: `tests/tahan-gangguan.test.mjs`.

- D1 mati: orang yang baru saja membuka situs tetap membaca halaman dan data statis (kuki `jaga`, 2 jam, baca saja). Layar kelola, data orang, dan isian dijawab 503. Orang lain melihat `/gangguan`, tidak dilempar ke `/masuk`, dan sesinya tidak hilang.
- D1 lambat: query sesi dibatasi 4 detik; dua gagal beruntun menghentikan percobaan selama 10 detik.
- Baca dari peramban yang gagal diulang sekali; isian tidak pernah diulang sendiri.
- Rilis rusak: versi sebelumnya dipasang kembali oleh `npm run dorong` atau `rilis.yml`.
- Tidak tertolong: seluruh Cloudflare mati. Tidak ada penyedia kedua.

Sesudah insiden: tulis kronologi singkat (gejala, sebab akar, perbaikan) dan tambahkan satu uji yang menangkap kasus serupa.

## 14. Kalender kerja

| Irama | Pekerjaan | Bukti |
| --- | --- | --- |
| Harian | buka kotak masuk admin (`/api/admin/kotak`) dan selesaikan antrean; lihat surel gagal dari GitHub; tinjau PR `data-bot` bila ada | antrean kosong |
| Mingguan (Senin) | galat dan kecepatan (`/api/admin/pantau`), tugas cron gagal, gagal masuk tidak wajar; tinjau PR panen mingguan; baca laporan tautan; periksa draf buletin | catatan singkat |
| Bulanan | latihan pulih (bagian 10); tinjau PR panen bulanan; `npm audit`; pastikan jadwal workflow masih aktif; cek kuota dan biaya di dasbor; `npm run uji:browser` | tanggal dan hasil |
| Kuartalan | tinjau PR panen kuartalan; tinjau daftar akun admin dan super serta sesi aktif; putar token Cloudflare; periksa masa domain; perbarui BP-10, BP-05, dan `docs/serah-terima/LISENSI-DATA.md` | revisi naik |
| Tiap rilis | migrasi, dorong, `uji:live`, `/api/status`, `CHANGELOG.md` | situs sehat |

## Belum diputus

- Jalur rilis: Workers Builds (berjalan) atau `rilis.yml` bergerbang.
- Cadangan R2 unggahan pengguna, dan salinan cadangan di luar akun Cloudflare.
- Kepemilikan akun Cloudflare dan repo untuk serah terima ke METI (`docs/serah-terima/AUDIT-SERAH-TERIMA.md` butir K1).
- Retensi jejak dan log (C-26) dan `RETENSI_DAFTAR`.
- Pemantau luar, kanal peringatan, dan siapa jaga.
- Pengiriman surel: belum ada layanan (K19).
- Bot WhatsApp: belum dipasang (`docs/perencanaan/BOT-WA.md`).

## Perlu dicek

- `pantau.yml` mengharapkan `/` menjawab 302 untuk tamu, padahal sejak beranda publik (E-02) `src/worker.js` menjawab 200 (diuji dengan memanggil Worker tanpa sesi, 25 Des 2026). Selama belum dibetulkan, workflow itu gagal tiap jalan dan peringatannya tidak berarti.
- Apakah variabel `RILIS_AKTIF`, `CADANGAN_AKTIF`, `BOT_AKTIF` sudah dipasang di GitHub, apakah lifecycle R2 sudah ada, dan apakah cadangan pernah berhasil dipulihkan. Tidak bisa dibuktikan dari repo.
- D23 menyebut secret `BOT_RAHASIA` untuk rute bot; tidak ada rujukan `env.BOT_RAHASIA` di `src/`.
- Komentar `src/foto_berita.js`, `src/kelayakan.js`, dan logo di `src/direktori.js` menyebut rute publik, tetapi router menagih sesi untuk ketiganya.
- `CHANGELOG.md` memberi tanggal 26 Desember 2026 untuk 1.0.0, sehari sesudah tanggal buku ini.
