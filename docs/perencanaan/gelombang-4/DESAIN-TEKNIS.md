# DESAIN-TEKNIS: gelombang 4 dan 5

Di bawah `DESIGN-SYSTEM.md` dan melengkapi `docs/perencanaan/DESAIN-TEKNIS.md` (DT-induk §1 arsitektur, §2 berkas, §3 model data, §5 `hak.js`). Tidak menyalin isinya. Tanpa kode: tabel di bawah menjelaskan bentuk; DDL ditulis oleh agent `migrasi` mengikuti §1.

## 1. Aturan bersama

- Prinsip DT-induk §1 tetap: layar membaca potret JSON, D1 hanya untuk tulisan manusia dan hak, satu pintu D1 `src/hak.js`, tanpa build step, tanpa framework.
- Migrasi bernomor mulai **0045** (0044 dipakai gelombang 2). Idempoten (`IF NOT EXISTS`), tidak menyunting migrasi lama, CHECK dan trigger untuk aturan yang bisa dijaga SQL, `ON DELETE CASCADE` ke `akun` untuk data milik akun, tanpa `ALTER ADD COLUMN` (tidak idempoten; pakai tabel pendamping, pola `sesi_info` di `0019`).
- Rute baru berupa objek `rute` pada berkas `src/*.js` baru, didaftarkan di `src/worker.js` (pola `import { rute as ruteIkuti } from "./ikuti.js"`, `worker.js:21`). Tiap handler: `perlu(p)` (sesi), `bacaBody(req, maks)`, `hak.<fungsi>` untuk SEMUA akses D1, `gagal(kode)` untuk galat, `json(..., PRIVAT)` untuk respons berisi data akun. Batas laju lewat `hak.catatLaju` dengan awalan kunci sendiri (CHECK `laju` `0006` tidak diubah; pola `ikuti.js:86`).
- Semua rute di balik login (D19). Tidak ada pengecualian D24 baru (lihat §7 untuk PWA).
- Matriks: tiap tabel baru mendapat satu baris `MATRIKS` di `src/hak.js:45` memakai kode sel yang sudah ada (`B`, `T`, `T daftar`, `B sah`, `T putus`, `B prov`); sel yang butuh pemeriksaan keanggotaan organisasi dijaga fungsi, seperti `proyek_foto` (`hak.js:76`).
- Potret baru: `lapis: "publik"` (artinya tampil bagi semua yang login; D19), `dibangun_pada`, `tanggal_ambil`, `tingkat_bukti`, ditulis ke `public/data/`, dicatat di `scripts/pipa/` dan di `public/data/sumber_katalog.json`. Gerbang potret yang ada (`tests/gerbang-konsistensi-data`, `gerbang-d1`) berlaku.
- Kolom waktu `INTEGER unixepoch()` untuk peristiwa, `TEXT YYYY-MM-DD` untuk tanggal bisnis (GLOB seperti `0019`).

## 2. Tabel dan migrasi

| Migrasi | Fitur | Tabel | Ringkasan |
| --- | --- | --- | --- |
| `0045_org_pengguna.sql` | 65 | `org_anggota`, `org_undangan`, `org_atur` | di bawah |
| `0046_perkenalan.sql` | 68 | `perkenalan`, `perkenalan_pilihan` | di bawah |
| `0047_sikap_meti.sql` | 85 | `sikap_meti` | di bawah |
| `0048_klub_pembeli.sql` | 80 | `klub_anggota` | di bawah |
| `0049_rilis_tur.sql` | 94, 100 | `rilis_catatan`, `baru_lihat`, `tur_selesai` | di bawah |
| `0050_macet_tinjau.sql` | 71 | `macet_tinjau` | di bawah |
| `0051_dompet_pass.sql` | 66 tahap B | `dompet_pass` | HANYA bila Q-05 dijawab; tidak ada tiketnya sebelum itu |

### 2.1 `0045_org_pengguna.sql`

`org_anggota`: `id` PK; `organisasi_id` TEXT (pola 2 sampai 60 karakter `[A-Za-z0-9_-]`, sama dengan `org_klaim`); `akun_id` FK `akun` CASCADE; `peran_org` CHECK `pemilik, pengelola, anggota`; `status` CHECK `aktif, tertahan, dicabut, keluar`; `diundang_oleh` FK `akun` SET NULL; `dibuat`; `diubah`; `selesai_pada` (wajib bila status `dicabut` atau `keluar`). Unik parsial `(organisasi_id, akun_id)` untuk status `aktif` atau `tertahan`. Trigger: pemilik `aktif` terakhir tidak boleh diubah perannya, dicabut, atau keluar (pesan galat tegas); jumlah baris `aktif` per organisasi tidak boleh melebihi `kursi` (dibaca dari `org_atur`, bawaan 1).

`org_undangan`: `id`; `organisasi_id`; `surel_hash` (SHA-256 huruf kecil; surel mentah tidak disimpan); `peran_org` CHECK `pengelola, anggota` (pemilik hanya lewat pemindahan); `token_hash` unik 64 karakter; `dibuat_oleh`; `kedaluwarsa` (dibuat + 72 jam); `status` CHECK `terbuka, diterima, dibatalkan, kedaluwarsa`; `diterima_oleh` FK. Hanya hash tersimpan (pola `aktivasi_hash`).

`org_atur`: `organisasi_id` PK; `kategori` CHECK dalam enam kode `keanggotaan.json` atau NULL; `diatur_oleh`; `diubah`. Kursi tidak disimpan; dihitung `perwakilan(kategori)` di `hak.js` dari konstanta yang diselaraskan dengan `keanggotaan.json` oleh uji (§6).

Isian awal: `INSERT OR IGNORE` satu baris `pemilik aktif` untuk tiap `org_klaim` berstatus `setuju` (pemilik = akun yang diklaim).

Titik masuk tunggal hak organisasi: **`hak.orgKlaimSetuju`** (`src/hak.js` sekitar baris 2040, dipakai `src/kiriman.js:123`, `src/portal.js`, rute lencana dan lowongan) diubah menjadi gabungan `org_klaim.setuju` UNION `org_anggota.aktif` dengan peran `pemilik` atau `pengelola`. Dengan begitu foto, dana, lencana, ajuan, dan klub otomatis mengikuti tanpa mengubah tiap rute (G-8). Fungsi tambahan `orgPeran(env, akun, oid)` mengembalikan peran organisasi atau null.

### 2.2 `0046_perkenalan.sql`

`perkenalan`: `id`; `dari_akun` FK CASCADE; `ke_jenis` CHECK `orang, organisasi`; `ke_ref` (id publik, pola `RE_REF`); `ke_nama` snapshot (maks 120) agar daftar tetap terbaca bila data publik berubah; `tujuan` CHECK `kerja_sama, pendanaan, pasokan, riset, lain`; `rujukan` opsional (id proyek atau pendana, pola `RE_REF`); `pesan` 20 sampai 500 karakter; `status` CHECK `baru, ditinjau, menunggu_target, disetujui_target, diteruskan, selesai, ditolak, ditolak_target, ditarik, kedaluwarsa`; `alasan` (wajib bila `ditolak`, maks 500); `jawab_via` CHECK `telepon, surel, tatap_muka, platform` atau NULL; `target_akun` FK SET NULL (dari `orang_klaim` bila ada); `dibuat`, `diubah`, `diputus_oleh` FK SET NULL, `diputus_pada`. CHECK: `status IN ('baru','ditarik') OR diputus_oleh IS NOT NULL OR status = 'menunggu_target'`; `status <> 'ditolak' OR alasan IS NOT NULL`. Trigger: transisi status hanya yang sah (peta di ALUR §2); `pesan`, `dari_akun`, `ke_ref` beku sesudah `baru`; kuota aktif per `dari_akun` maksimal 3 (status bukan akhir).

`perkenalan_pilihan`: `akun_id` PK FK CASCADE; `terima` INTEGER 0 atau 1 (bawaan 1); `diubah`.

### 2.3 `0047_sikap_meti.sql`

`sikap_meti`: `id`; `ref` unik `sk-<angka>`; `isu` TEXT (id dari `isu.json` atau `lainnya`); `judul` 5 sampai 200; `pernyataan` 20 sampai 600; `naskah_id` FK `naskah` (wajib); `regulasi_ref` dan `konsultasi_id` opsional; `berlaku_dari` tanggal; `tinjau_ulang` tanggal opsional; `status` CHECK `draf, berlaku, diganti, dicabut`; `menggantikan` FK ke `sikap_meti` opsional; `alasan_cabut` (wajib bila `dicabut`); `oleh`, `disetujui_oleh`, `disetujui_pada`, `dibuat`, `diubah`. Trigger: `naskah_id` harus merujuk `naskah.status = 'disahkan'` dan `jenis IN ('keputusan','kajian')` saat INSERT dan saat status menjadi `berlaku`; `disetujui_oleh <> oleh` dan berperan `pengurus` atau `super` (pola trigger `0036`); isi beku di luar `draf`; `diganti` hanya diisi sistem saat entri baru dengan `menggantikan` menjadi `berlaku`.

### 2.4 `0048_klub_pembeli.sql`

`klub_anggota`: `id`; `organisasi_id`; `akun_id` (yang mendaftar) FK CASCADE; `status` CHECK `menunggu, aktif, ditolak, keluar`; `tampil_nama` 0 atau 1 (bawaan 0); `syarat_versi` INTEGER (versi teks syarat yang disetujui; versi 0 = draf, Q-04); `alasan` (wajib bila `ditolak`); `dibuat`, `diputus_oleh`, `diputus_pada`. Unik parsial `(organisasi_id)` untuk status `menunggu` atau `aktif`. Pendaftar harus punya hak organisasi (§2.1) dicek oleh fungsi, bukan SQL.

### 2.5 `0049_rilis_tur.sql`

`rilis_catatan`: `id`; `jenis` CHECK `fitur, data, dokumen`; `judul` 3 sampai 120; `isi` maksimal 600; `tautan` opsional (jalur dalam situs, pola `^/[a-z0-9/_#?=&.-]*$`); `status` CHECK `draf, terbit`; `bahasa_en` pasangan `judul_en`, `isi_en` opsional; `oleh`; `terbit_pada`; `dibuat`.

`baru_lihat`: `akun_id` PK CASCADE; `waktu` INTEGER (pola `ikuti_lihat` `0019`).

`tur_selesai`: PK `(akun_id, tur)`; `versi` INTEGER; `hasil` CHECK `selesai, lewati`; `waktu`.

### 2.6 `0050_macet_tinjau.sql`

`macet_tinjau`: `proyek_id` PK (pola `RE_REF`); `putusan` CHECK `abaikan, pantau, selesai`; `alasan` 5 sampai 300 (wajib untuk `abaikan`); `sampai` tanggal (wajib untuk `abaikan`); `oleh`; `diubah`. Satu baris per proyek (ganti saat putusan baru; riwayat ada di `jejak`).

## 3. Fungsi `src/hak.js` baru (semua D1 lewat sini)

| Fungsi | Fitur | Hak (peran) | Catatan |
| --- | --- | --- | --- |
| `orgKlaimSetuju` (diubah), `orgPeran`, `orgDaftar`, `orgUndang`, `orgTerima`, `orgUbahPeran`, `orgCabut`, `orgKeluar`, `orgPindahPemilik`, `orgAturKategori` | 65 | anggota dan seterusnya, dicek peran organisasi | tulis `jejak` untuk tiap perubahan |
| `perkenalanBuat`, `perkenalanSaya`, `perkenalanMasuk`, `perkenalanJawab`, `perkenalanTarik`, `perkenalanAntrean`, `perkenalanPutus`, `perkenalanPilihan` | 68 | pemohon, target, `pengurus`, `admin`, `super` | cek daftar tolak, opt-out, kuota |
| `statistikKeanggotaan` | 70 | `pengurus`, `admin`, `super`; `wilayah` dengan klausa `prov` | agregat saja; tanpa kolom nama atau kontak |
| `macetTinjauDaftar`, `macetTinjauSet` | 71 | baca semua login; tulis `kurator`, `pengurus`, `admin`, `super` | cache respons baca 5 menit |
| `sikapDaftar`, `sikapBaca`, `sikapSimpan`, `sikapSetujui`, `sikapCabut` | 85 | baca `B sah`; tulis `admin`, `super`; setujui dan cabut `pengurus`, `super` | |
| `klubGabung`, `klubKeluar`, `klubSaya`, `klubAgregat`, `klubAntrean`, `klubPutus` | 80 | pengelola organisasi, `admin`, `super` | `klubAgregat` menerapkan supresi (ALGORITMA §4) di server |
| `rilisDaftar`, `rilisSimpan`, `rilisHapus`, `baruLihat`, `baruJumlah` | 100 | baca semua login; tulis `admin`, `super` | |
| `turAmbil`, `turSelesai` | 94 | akun sendiri (`T daftar`) | |
| `berandaSaya` | 91 | menurut peran | memanggil hitung yang ada (`hak.js:1779`) hanya untuk peran yang berhak |

`ringkasanMingguan` (`src/ikuti.js:22`) bertambah tipe butir `tenggat` (84), `macet` (71), `sikap` (85); tiap tipe dibaca dari potret statis atau tabel baru dengan cara yang sama dengan butir lama.

Pencatatan `jejak`: `RAHASIA_JEJAK` (`hak.js:14`) menambah `token_hash`, `surel_hash`, `pesan` (perkenalan) agar isi pesan tidak masuk jejak; `RINGKAS_JEJAK` menambah `perkenalan: ["pesan"]`.

## 4. Rute `/api` baru

Semua perlu sesi; singkatan peran menurut `MATRIKS`. "Laju" = batas per jam per akun lewat `catatLaju`.

| Rute | Fitur | Peran | Berkas | Catatan |
| --- | --- | --- | --- | --- |
| `GET /api/org/saya` | 65 | login | `src/org_pengguna.js` | organisasi, peran, kursi |
| `GET /api/org/:oid/pengguna` | 65 | pemilik, pengelola (lengkap); anggota (nama) | idem | surel tidak pernah dikembalikan |
| `POST /api/org/:oid/undangan` | 65 | pemilik, pengelola | idem | mengembalikan tautan sekali; laju 20 |
| `DELETE /api/org/:oid/undangan/:id` | 65 | pemilik, pengelola | idem | |
| `POST /api/org/undangan/terima` | 65 | login | idem | token di badan permintaan, bukan URL |
| `PATCH /api/org/:oid/pengguna/:akun` | 65 | pemilik | idem | ubah peran |
| `DELETE /api/org/:oid/pengguna/:akun` | 65 | pemilik, pengelola (anggota saja), diri sendiri | idem | |
| `POST /api/org/:oid/pemilik` | 65 | pemilik | idem | pindah kepemilikan |
| `GET /api/admin/org`, `PUT /api/admin/org/:oid/atur` | 65 | admin, super | idem | atur kategori |
| `POST /api/perkenalan` | 68 | anggota ke atas (bukan tamu, Q-06) | `src/perkenalan.js` | laju 5 |
| `GET /api/perkenalan`, `GET /api/perkenalan/masuk` | 68 | login | idem | |
| `DELETE /api/perkenalan/:id` | 68 | pemohon | idem | tarik |
| `POST /api/perkenalan/:id/jawab` | 68 | target | idem | `{ya: boolean}` |
| `GET/PUT /api/perkenalan/pilihan` | 68 | login | idem | |
| `GET /api/admin/perkenalan`, `POST /api/admin/perkenalan/:id/:aksi` | 68 | pengurus, admin, super | idem | aksi `tinjau, tolak, tanya, teruskan, selesai` |
| `GET /api/admin/keanggotaan/statistik` | 70 | pengurus, admin, super, wilayah | `src/statistik_anggota.js` | cache 10 menit per (peran, provinsi) |
| `GET /api/macet/tinjauan` | 71 | login | `src/macet.js` | daftar putusan aktif, kecil |
| `GET /api/admin/macet`, `PUT /api/admin/macet/:proyek` | 71 | kurator, pengurus, admin, super | idem | |
| `GET /api/sikap`, `GET /api/sikap/:ref` | 85 | login | `src/sikap.js` | hanya `berlaku`, `diganti`; `?riwayat=1` memuat dicabut |
| `POST/PATCH /api/admin/sikap`, `POST /api/admin/sikap/:ref/:aksi` | 85 | admin, super; aksi `setujui`, `cabut` pengurus, super | idem | |
| `GET /api/klub/saya`, `POST /api/klub/gabung`, `POST /api/klub/keluar`, `GET /api/klub/agregat` | 80 | login; gabung pengelola organisasi | `src/klub.js` | agregat hanya anggota klub aktif |
| `GET /api/admin/klub`, `POST /api/admin/klub/:id/:aksi` | 80 | admin, super | idem | `setujui`, `tolak`, `cabut` |
| `GET /api/beranda/saya` | 91 | login | `src/beranda_saya.js` | JSON ringkas per peran, tanpa data peran lain |
| `GET /api/tur`, `POST /api/tur/:tur/selesai` | 94 | login | `src/rilis.js` | |
| `GET /api/baru`, `POST /api/baru/lihat` | 100 | login | idem | `?sejak=` |
| `GET/POST/PATCH/DELETE /api/admin/rilis` | 100 | admin, super | idem | |
| `GET /api/konsultasi?tenggat=1` (perluasan rute yang ada) | 84 | login | `src/konsultasi.js:31` | saring terbit dengan tenggat; verifikasi di G45-601 |

Rute tidak berubah: `GET /api/kta/saya`, `GET /api/kta/verifikasi/:token` (tanpa sesi, D24), `GET /api/kalender/tautan`. Sumber `kalender.ics` menambah tenggat konsultasi terbit di jalur `src/worker.js:193`.

## 5. Potret, pipa, dan data

| Berkas | Dibuat oleh | Jadwal | Isi |
| --- | --- | --- | --- |
| `public/data/rekonsiliasi.json` | `scripts/pipa/rekonsiliasi.mjs` | harian | ALGORITMA §1 |
| `data/rekonsiliasi/besaran.json`, `putusan.json` | kurator lewat PR | manual | registri dan putusan sumber rujukan |
| `public/data/proyek_macet.json` | `scripts/pipa/proyek_macet.mjs` | harian setelah `proyek` | ALGORITMA §2 |
| `public/data/pendana_profil.json` | `scripts/pipa/cocok_pendana_profil.mjs` | mingguan | profil ternormalisasi |
| `public/data/lembar_fakta.json` | `scripts/pipa/lembar_fakta.mjs` | mingguan, dan saat potret sumber berubah | angka lembar, tanggal beku |
| `public/data/apa_baru_data.json` | `scripts/pipa/apa_baru.mjs` | harian | perubahan potret yang menggabung ke `main` |
| `public/data/teks_tur.json` | tangan | manual | langkah tur id dan en |

Tiap skrip pipa: UA dan jeda tidak relevan (tanpa panen baru), tanpa tulis D1, terdaftar di `tests/cakupan.json` (gerbang `gerbang-test-integrasi`), dan masuk workflow harian atau mingguan yang sudah ada (batas 5 jadwal tidak bertambah).

## 6. Berkas `public/` baru dan pemiliknya

| Berkas | Fitur | Pemilik |
| --- | --- | --- |
| `rekonsiliasi.html`, `rekonsiliasi.js`, `rekonsiliasi.css`, `inti/rekon_rumus.js` | 57 | layar |
| `portal_tim.js` (tab Tim di `portal.html`), `inti/org_peran.js` | 65 | layar |
| `perkenalan.js`, `admin_perkenalan.js`, `perkenalan.css` | 68 | layar |
| `admin_keanggotaan.js`, `inti/anon.js` | 70 | layar |
| `macet.js`, `inti/macet_rumus.js` (tab di `proyek.html`) | 71 | layar |
| `kalender_konsultasi.js` (tab di `kalender.html`) | 84 | layar |
| `sikap.html`, `sikap.js`, `admin_sikap.js` | 85 | layar |
| `banding_hukum.js` (memperluas `hukum_isi.js`) | 81 | layar |
| `inti/cocok_pendana.js`, `saya_pendana.js` | 74 | layar |
| `klub.js` (tab di `pasar-listrik-hijau.html`), `admin_klub.js` | 80 | layar |
| `lembar.html`, `lembar.js`, `lembar.css` | 90 | layar |
| `inti/beranda_peran.js`, `data/` peta modul di berkas yang sama | 91 | layar |
| `inti/tur.js`, `data/teks_tur.json` | 94 | layar |
| `baru.html`, `baru.js`, `admin_rilis.js` | 100 | layar |
| `manifest.webmanifest`, `sw.js`, `offline.html`, `inti/pwa.js` | 96 | layar |
| `kta_dompet.js` (simpan offline dan gambar) | 66 | layar |

Entri `inti/cari_indeks.js:7 JENIS` bertambah: sikap, konsultasi, lembar. Kunci `id.json` dan `en.json` ditambah bersamaan dengan tiap tiket layar; gerbang `i18n-guard` memeriksanya.

## 7. PWA dan D19

- `wrangler.jsonc` `run_worker_first: ["/*", "!/fonts/*", "!/inti/*", "!/i18n/*"]` membuat `/sw.js`, `/manifest.webmanifest`, dan `/offline.html` melewati gerbang sesi. Permintaan skrip service worker membawa cookie (satu asal), jadi tanpa pengecualian: saat sesi habis, pemeriksaan pembaruan mendapat 302 dan SW lama tetap dipakai (aman). Manifest ditautkan dengan `crossorigin="use-credentials"` agar cookie ikut. Tiket G45-802 memverifikasi di peramban; bila pemasangan gagal tanpa sesi, **berhenti dan tanya** (butuh pengecualian D24, keputusan pemilik) alih-alih membukanya sendiri.
- Cakupan SW `/`. Cache kerangka: `/inti/*`, `/i18n/*`, `/fonts/*`, `/img/ikon*`, `/offline.html`. Navigasi: jaringan dulu, `offline.html` bila gagal. `/api/*`: tidak pernah disimpan, kecuali penyimpanan KTA sendiri yang dilakukan halaman (IndexedDB) bukan SW.
- `public/_headers`: `sw.js` `Cache-Control: no-cache`, `Service-Worker-Allowed` tidak diperlukan; CSP `worker-src 'self'` dan `manifest-src 'self'` ditambah (KPV §8; pemeriksa `security-reviewer`).
- Versi cache memakai satu konstanta `VERSI_SW`; pembaruan memicu pesan ke halaman.
- Keluar akun: halaman mengirim pesan `bersihkan` ke SW dan menghapus IndexedDB KTA sebelum memanggil `/api/keluar`.

## 8. Kinerja dan kuota

- Pipa membaca, Worker hanya menulis dan menyajikan agregat kecil. `statistikKeanggotaan` memakai agregat SQL (COUNT, GROUP BY) pada `kta`, `pendaftaran`, `iuran_bayar` (puluhan ribu baris paling banyak) dan di-cache 10 menit lewat Cache API; anggaran maksimal 2 persen kuota baca harian.
- `berandaSaya` memakai penghitung yang sudah ada; tidak ada pemindaian tabel besar; target CPU di bawah 50 ms (`perf-reviewer`).
- `klubAgregat` dan `macetTinjauDaftar` kecil (ratusan baris), cache 5 menit.
- Layar berat memakai `nanti()`; tab, paginasi, dan sort baru wajib lolos `inp-reviewer`.

## 9. Pemilik agent per berkas

`worker`: `src/**`. `layar`: `public/**` (kecuali `scripts`). `pipa`: `scripts/pipa/**`, `data/rekonsiliasi/**`, `public/data/*.json` yang dibangun pipa. `migrasi`: `migrations/**`. `gerbang`: `tests/**`, `tests/e2e/cakupan.json`. Pemeriksa wajib (bukan pemilik): `hak-auditor`, `guard-api`, `security-reviewer` untuk tiket yang menyentuh `src/**`; `i18n-guard`, `inp-reviewer`, `selera-angka` untuk tiket `public/**`; `migrasi-idempoten` untuk `migrations/**`; `perf-reviewer` untuk rute dan potret.
