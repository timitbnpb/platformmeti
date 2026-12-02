# LAPORAN-BACKEND: gelombang 4 (seri worker)

Laporan pengerja `worker` untuk tiket backend gelombang 4. Dua isi: (1) lembar penilaian dampak PDP per seri (65, 68, 70) dan (2) kontrak JSON ringkas tiap rute baru untuk agent `layar`. Semua rute di balik login (D19); semua respons berautentikasi `private, no-store`. Galat memakai katalog 10 kode (`{galat, kode}`); `kuota_penuh` membawa `sebab` atau `batas`.

## Seri 65: akun perusahaan multi-pengguna (migrasi 0045)

### Penilaian dampak PDP

| Butir | Isi |
| --- | --- |
| Tujuan | Beberapa orang bertindak atas nama satu organisasi (ajukan profil, foto, dana, lencana) tanpa berbagi satu akun. |
| Data baru | Relasi akun ke organisasi dan perannya (`org_anggota`); `surel_hash` dan `token_hash` undangan (SHA-256); kategori keanggotaan organisasi (`org_atur`). |
| Dasar | Pelaksanaan keanggotaan; menerima undangan = tindakan sadar penerima (persetujuan). Surel penerima tidak disimpan, hanya hash untuk mencocokkan akun yang menerima. |
| Tidak dikumpulkan | Surel mentah yang diundang, telepon, NIK. Respons tidak pernah memuat surel; anggota ditunjuk lewat id keanggotaan (`id`), bukan `akun_id`. |
| Akses | Pemilik dan pengelola melihat tim lengkap; anggota hanya nama; orang di luar organisasi 403 (seragam, bukan 404). Admin dan super melihat semua (tercatat). |
| Jejak | Tiap ubah masuk `jejak` (tambah, gabung, ubah, cabut) tanpa token dan tanpa hash (`RAHASIA_JEJAK` menambah `token_hash`, `surel_hash`; ringkasan teks bebas). |
| Retensi | Undangan kedaluwarsa dihapus 7 hari sesudah masanya (sapuan cron); anggota sampai keluar, jejak 12 bulan (C-26). |
| Risiko sisa | Pemilik yang salah mengirim tautan: tautan sekali pakai, 72 jam, hanya cocok dengan akun berstempel surel yang sama; dapat dibatalkan. Risiko ditinjau `security-reviewer` sebelum rilis. |
| Keputusan bawaan | Q-01 tidak ada pewarisan tier (hanya hak organisasi). Kursi = kapasitas perwakilan kategori (pelajar 1, individu 1, ngo 2, usaha kecil 5, usaha besar 5, utama 20) bila admin mengisi kategori dan salah satu pemilik punya KTA aktif; selain itu 1. |

### Kontrak

- `GET /api/org/saya` -> `{ organisasi: [{ organisasi_id, peran_org, status: "aktif"|"tertahan", kursi: { efektif, terpakai } }] }`
- `GET /api/org/:oid/pengguna` -> `{ organisasi_id, peran_saya: "pemilik"|"pengelola"|"anggota"|null, lengkap: bool, kursi: { efektif, terpakai, kategori }, pengguna: [{ id, nama, peran_org, status, dibuat, saya }] (anggota: hanya `{ nama, saya }`), undangan: [{ id, peran_org, dibuat, kedaluwarsa }] }`. `id` = id keanggotaan, dipakai pada PATCH dan DELETE.
- `POST /api/org/:oid/undangan` `{ surel, peran: "pengelola"|"anggota" }` -> 201 `{ id, peran, token, tautan, berlaku_jam: 72 }`. `tautan` = `<asal>/portal#undangan=<token>` (token di fragmen, tidak ikut ke server atau `Referer`); hanya tampil sekali. Kursi penuh: 409 `{ kode: "kuota_penuh", batas }`. Laju 20 per jam per organisasi (429 `laju_terlampaui`).
- `DELETE /api/org/:oid/undangan/:id` -> `{ ok }` (404 bila tidak terbuka).
- `POST /api/org/undangan/terima` `{ token }` (64 hex, di BADAN) -> `{ ok, organisasi_id, peran_org }`; semua kegagalan 404 seragam (token salah, kedaluwarsa, surel beda, sudah dipakai); kursi penuh 409 `kuota_penuh`. Laju 10 per jam per akun.
- `PATCH /api/org/:oid/pengguna/:akun` `{ peran: "pengelola"|"anggota" }` (pemilik saja; `:akun` = id keanggotaan). Pemilik terakhir: 409.
- `DELETE /api/org/:oid/pengguna/:akun` -> `{ ok, keluar: bool }` (cabut anggota, atau keluar sendiri bila `:akun` = keanggotaan sendiri; pengelola hanya mencabut anggota; pemilik terakhir 409).
- `POST /api/org/:oid/pemilik` `{ id }` (id keanggotaan calon; pemilik lama menjadi pengelola).
- `GET /api/admin/org` -> `{ organisasi: [{ organisasi_id, kategori, kursi, aktif }] }`; `PUT /api/admin/org/:oid/atur` `{ kategori: kode|null }` -> `{ ok, kategori, kursi }`. Kode: `pelajar, individu, ngo, usaha_kecil, usaha_besar, utama`. Kursi turun menahan anggota terbaru (`status: "tertahan"`, hak organisasi mati); kursi naik mengaktifkan lagi.
- Hak lama otomatis ikut: `hak.orgKlaimSetuju` dan `hak.orgTerhubung` kini = klaim setuju UNION anggota aktif berperan pemilik atau pengelola (foto, dana, lencana, ajuan, lowongan tanpa perubahan rute). Peran `anggota` organisasi tidak mendapat hak itu.

## Seri 68: permintaan perkenalan (migrasi 0046)

### Penilaian dampak PDP

| Butir | Isi |
| --- | --- |
| Tujuan | Menghubungkan dua pihak lewat sekretariat tanpa membagikan kontak lewat platform. |
| Data baru | Pesan pemohon (20 sampai 500 karakter), tujuan, rujukan, status, kanal jawaban (`jawab_via`), snapshot nama sasaran. Pilihan menerima perkenalan (`perkenalan_pilihan`). |
| Dasar | Persetujuan pemohon saat mengirim; persetujuan sasaran sebelum diteruskan (dua arah, Q-06). Opt-out berlaku seketika. |
| Tidak dikumpulkan | Kontak pemohon dan sasaran (tidak ada kolom, respons, atau jejak yang memuatnya); isi percakapan di luar platform; alasan penolakan sasaran. Pesan yang memuat surel atau deret angka panjang ditolak (`teks()` portal dan pemeriksa di `hak.js`). |
| Akses | Pemohon: miliknya. Sasaran: hanya sesudah sekretariat bertanya, dengan NAMA pemohon, tujuan, pesan. Sekretariat (pengurus, admin, super): antrean tanpa akun lain. Opt-out dan "sasaran tidak ada di potret" menghasilkan respons yang sama (tidak membocorkan pilihan sasaran). |
| Jejak | Hanya status dan id (`pesan` tidak pernah masuk jejak; `RINGKAS_JEJAK.perkenalan = ["pesan"]`). |
| Retensi (Q-08) | Kedaluwarsa 30 hari tanpa gerak; dihapus keras 12 bulan sesudah status akhir (sapuan cron). |
| Penyalahgunaan | Kuota 3 aktif dan 5 per 30 hari, laju 5 per jam, satu permintaan hidup per pasangan pemohon-sasaran, opt-out, sekretariat menolak dengan alasan. |
| Catatan keputusan | Daftar tolak D14 bersifat privat (R2), tidak terbaca Worker. Diterapkan lewat potret publik: sasaran hanya id yang ada di `orang.json` atau `organisasi.json` (pipa menyaring daftar tolak dari potret). Pembeda "tamu" (Q-06) belum dapat ditegakkan: `akun_tier` tidak ada (T-1); semua akun yang masuk boleh meminta. Sel matriks `perkenalan_pilihan` AD dan SA = B menurut KPV gelombang 4; admin tetap boleh mengatur opt-out sendiri (jalur gerbang masuk), disarankan induk mengubah sel itu menjadi `T daftar`. |

### Kontrak

- `POST /api/perkenalan` `{ jenis: "orang"|"organisasi", ref, tujuan: "kerja_sama"|"pendanaan"|"pasokan"|"riset"|"lain", pesan, rujukan? }` -> 201 `{ id, status: "baru" }`. Galat: 422 (pesan memuat kontak, terlalu pendek), 409 `{ kode: "konflik", sebab: "tidak_tersedia" }` (sasaran tak ada, diri sendiri, opt-out, ganda; sengaja seragam), 409 `{ kode: "kuota_penuh", sebab: "kuota_aktif"|"kuota_bulan" }`, 429.
- `GET /api/perkenalan` -> `{ baris: [{ id, ke_jenis, ke_ref, ke_nama, tujuan, rujukan, pesan, status, alasan (hanya bila status "ditolak"), dibuat, diubah }], kuota: { aktif, maks_aktif: 3, bulan, maks_bulan: 5 } }`. Status: `baru, ditinjau, menunggu_target, disetujui_target, diteruskan, selesai, ditolak, ditolak_target, ditarik, kedaluwarsa`.
- `GET /api/perkenalan/masuk` -> `{ baris: [{ id, dari_nama, ke_nama, tujuan, rujukan, pesan, status, dibuat, diubah }] }` (hanya status `menunggu_target` dan sesudahnya).
- `POST /api/perkenalan/:id/jawab` `{ ya: boolean }`; `DELETE /api/perkenalan/:id` (tarik); `GET /api/perkenalan/pilihan` -> `{ terima }`; `PUT /api/perkenalan/pilihan` `{ terima: boolean }`.
- `GET /api/admin/perkenalan` (pengurus, admin, super) -> `{ baris: [{ id, dari_nama, ke_jenis, ke_ref, ke_nama, tujuan, rujukan, pesan, status, target_ada_akun, jawab_via, dibuat, diubah }] }` (status belum selesai, terlama dulu).
- `POST /api/admin/perkenalan/:id/:aksi`: `tinjau` (baru -> ditinjau), `tanya` (ditinjau -> menunggu_target bila sasaran punya akun; bila TIDAK punya akun badan `{ ya: boolean, jawab_via: "telepon"|"surel"|"tatap_muka" }` mencatat jawaban), `tolak` `{ alasan }` (3 sampai 500 karakter, tanpa kontak), `teruskan` (disetujui_target -> diteruskan), `selesai`. Status tak cocok: 409.
- Penghitung badge: `GET /api/admin/ringkas` -> `antrean.perkenalan` = jumlah berstatus `baru, ditinjau, disetujui_target, diteruskan` (menunggu_target menunggu sasaran, tidak dihitung).

## Seri 70: statistik keanggotaan (tanpa migrasi)

### Penilaian dampak PDP

| Butir | Isi |
| --- | --- |
| Tujuan | Pengurus, admin, dan METI Wilayah melihat angka keanggotaan (aktif, baru, lepas, kohort, sebaran provinsi) untuk keputusan organisasi. |
| Data baru | Tidak ada. Hanya agregat SQL (COUNT, GROUP BY) dari `kta`, `profil` (kode provinsi), `pendaftaran`, `iuran_bayar` yang sudah ada; tujuan sama dengan tujuan pengumpulan. |
| Risiko utama | Pengungkapan ulang individu dari sel kecil atau selisih total. Kendali: sel dengan 0 < n < 5 tidak diberi angka (`null`, `tekan: true`); bila tepat satu sel dalam satu deret tertekan, sel tampil terkecil berikutnya ikut ditekan (`komplementer: true`); deret satu sel menyembunyikan total. Rasio dan median hanya bila bahan penyebutnya lolos ambang. Supresi di server (`src/anon.js`), bukan di klien. |
| Tidak keluar | Nama, surel, telepon, id akun, nama cetak: tidak ada di SELECT mana pun (uji memindai kunci dan nilai teks). Daftar jatuh tempo hanya hitungan. |
| Wilayah | `wilayah` selalu dikunci ke `akun.cakupan_prov` dari sesi; parameter `prov` dari klien diabaikan. Tanpa cakupan = nol baris. |
| Batas | Rentang maksimal 60 bulan (422 bila lebih); tanpa ekspor (Q-20). Cache Cache API 10 menit per (peran, provinsi, rentang); respons ke klien `private, no-store`. |
| Retensi | Tidak menyimpan apa pun (cache 10 menit). |
| Catatan | Ambang 5 adalah konstanta tunggal `K_ANON_STAT` (Q-19). `src/anon.js` menyelaraskan semantik dengan `public/inti/anon.js` (G45-301, pemilik layar, belum ada di cabang ini): setelah berkas itu masuk, `src/anon.js` cukup mengekspor ulang darinya. Sel bernilai 0 ditampilkan 0 (bukan tertekan). |

### Kontrak

`GET /api/admin/keanggotaan/statistik?dari=YYYY-MM&sampai=YYYY-MM&prov=NN` (pengurus, admin, super, wilayah; bawaan 12 bulan terakhir; `prov` hanya berlaku untuk bukan-wilayah):

```
{ prov: "31"|null, terkunci: bool (true = wilayah), k: 5, dibuat: epoch, rentang: { dari, sampai }, bulan: ["2026-01", ...],
  kartu: { aktif, kedaluwarsa, jatuh_tempo: { "30", "60", "90" }  // angka atau null (tertekan)
           konversi_30h: { lunas, dari, persen } | null, lama_keputusan_hari: angka | null },
  bulanan: [{ bulan, baru, tidak_diperpanjang, aktif_awal, tingkat_lepas (0..1), tekan }],
  totals: { baru, tidak_diperpanjang }, kohort: [{ tahun, n, aktif, tekan }], kohort_total,
  provinsi: [{ prov, n, tekan }], provinsi_total }
```
`n: null` + `tekan: true` ditampilkan sebagai "<5". Wilayah tanpa cakupan: `{ kosong: true, kartu: null, ... }`. `aktif_awal` adalah pendekatan (dibuat sebelum bulan itu dikurangi masa berlaku yang berakhir sebelum bulan itu).

## Seri 71: peringatan proyek macet (migrasi 0050)

D1 hanya memegang putusan kurator; skor dan kelas ada di potret `public/data/proyek_macet.json` (pipa G45-502). Wording di layar tetap "diduga", label Hipotesis, "Cara menghitung", tombol Beri kabar (KPV gelombang 4 s3).

- `GET /api/macet/tinjauan` (semua yang masuk; cache 5 menit) -> `{ baris: [{ proyek_id, putusan: "abaikan"|"pantau"|"selesai", sampai: "YYYY-MM-DD"|null }] }`. Hanya putusan yang masih berlaku (abaikan sampai tanggalnya, termasuk hari itu); tanpa alasan dan tanpa pemutus.
- `GET /api/admin/macet` (kurator, pengurus, admin, super) -> `{ baris: [{ proyek_id, putusan, alasan, sampai, diubah, oleh_nama, lewat }] }` (semua baris, `lewat` = abaikan yang sudah lewat tanggal).
- `PUT /api/admin/macet/:proyek` `{ putusan, alasan?, sampai? }`: `abaikan` wajib `alasan` (5 sampai 300) dan `sampai` (tanggal nyata, tidak di masa lalu); `pantau` dan `selesai` tanpa `sampai`. 404 bila proyek tidak ada di potret peringatan (dilewati bila potret tak terbaca). Menghapus cache tinjauan.
- Lonceng (G45-507): `ringkasanMingguan` bertambah butir `{ tipe: "macet", jenis: "proyek", ref, judul, kelas, waktu }` hanya bagi pengikut proyek, bila potret dibangun dalam 7 hari dan baris `naik: true`, dan kurator tidak menetapkan `abaikan` (berlaku) atau `selesai` (`pantau` tetap tampil). Pembatas "sekali per 30 hari" tidak punya penyimpan status di D1: ia dijaga `naik` dari pipa (menyala hanya saat kelas naik) dan jendela 7 hari; bila pipa dibangun ulang pada hari yang sama hasilnya sama.

## Seri 84: kalender konsultasi (tanpa migrasi; `kons_dokumen.tenggat` ada sejak 0024)

- G45-601: `GET /api/konsultasi?tenggat=1&dari=YYYY-MM-DD&sampai=YYYY-MM-DD` -> `{ baris: [{ id, judul, jenis, instansi, tahap, tenggat, sumber_url, diikuti, sisa, kelas }] }`, urut tenggat; HANYA dokumen berstatus `terbit` bertenggat (draf dan arsip tidak keluar, juga bagi staf). `sisa` = `ceil((tenggat 23:59 WIB - sekarang) / hari)`; `kelas`: `lewat` (< 0), `kritis` (0 sampai 3), `dekat` (4 sampai 14), `ada` (di atas 14). Rentang salah atau terbalik: 422. Daftar tanpa `tenggat=1` tidak berubah.
- G45-603: `kalender.ics` (sesi atau token) kini = berkas statis + satu VEVENT hari penuh per dokumen terbit bertenggat (`UID kons-<id>@meti`, `SUMMARY Tenggat masukan: <judul>`, tautan sumber https atau `/kebijakan`). Token lama (versi 0) tetap sah; dicabut atau akun nonaktif = 401. Lonceng: `ringkasanMingguan` bertambah butir `{ tipe: "tenggat", jenis: "regulasi", ref: "kons:<id>", judul, tenggat, sisa, waktu }` bagi pengikut dokumen saat `sisa` tepat 14, 7, 3, atau 1 (dihitung saat dibaca).

## Seri 85: sikap resmi (migrasi 0047)

Tanpa data pribadi baru. Nama pembuat dan pengesah hanya di `jejak` dan kolom internal; respons tidak memuat identitas mereka.

- `GET /api/sikap?isu=<id>&riwayat=1&status=...` (semua yang masuk) -> `{ baris: [{ ref, isu, judul, pernyataan, berlaku_dari, tinjau_ulang, status, regulasi_ref, konsultasi_id, disetujui_pada, dibuat, alasan_cabut, naskah_ref, naskah_judul, naskah_jenis, naskah_sah, menggantikan_ref }] }`. Bukan staf: hanya `berlaku` dan `diganti` (dicabut bila `riwayat=1`) yang naskahnya masih disahkan. Staf (pengurus, admin, super): `status=draf|berlaku|diganti|dicabut|semua`, termasuk yang naskahnya tak lagi sah (`naskah_sah: false`).
- `GET /api/sikap/:ref` -> baris di atas + `versi: [{ ref, judul, status, berlaku_dari, ini? }]` (rantai yang digantikan dan penggantinya, urut tanggal); tidak terlihat (404) bagi bukan staf bila draf, naskah tak sah, atau dicabut tanpa `riwayat=1`.
- `POST /api/admin/sikap` (admin, super) `{ isu, judul, pernyataan, naskah_ref, berlaku_dari, tinjau_ulang?, regulasi_ref?, konsultasi_id?, menggantikan_ref? }` -> 201 `{ ref }` (draf). `isu` = id di `isu.json` atau `lainnya`. Naskah belum disahkan atau berjenis selain keputusan dan kajian: 409. `PATCH /api/admin/sikap` badan sama + `ref` (hanya draf; selain itu 409).
- `POST /api/admin/sikap/:ref/setujui` dan `/cabut` `{ alasan }` (pengurus, super; admin 403; pengesah tidak boleh pembuat; cabut wajib alasan 5 sampai 500). Sikap baru yang berlaku menjadikan yang digantikan `diganti` (trigger).
- Naskah yang ditarik menyembunyikan sikap lewat kueri baca; barisnya tidak dihapus.

## Catatan lintas seri

- Matriks: baris baru `org_anggota`, `org_undangan`, `org_atur`, `perkenalan`, `perkenalan_pilihan`, `statistik_anggota`, `macet_tinjau`, `sikap_meti` (8 jenis x 7 peran = 56 sel, total 112 sel lama + 56). Tabel KPV induk §1 dan salinan tangan `tests/hak.test.mjs` diperbarui bersama (uji `s-worker-matriks` menghakimi). Catatan untuk induk: sel `perkenalan_pilihan` AD dan SA = B pada KPV gelombang 4 membuat admin tidak dapat mengubah opt-out sendiri lewat matriks; fungsi mengizinkannya lewat gerbang masuk.
- `tests/migrasi.test.mjs`: gerbang "tanpa lompatan" kini menerima lompatan hanya pada nomor cadangan gelombang 5 (0048, 0049); selain itu tidak dilonggarkan.
- Cache Cache API pribadi (`cachePrivat` di `src/util.js`): hanya untuk respons yang sudah lolos gerbang sesi atau peran dan isinya sama bagi semua pemanggil dengan kunci itu (statistik per peran dan provinsi, tinjauan macet).
- `src/anon.js` ada karena `public/inti/anon.js` (G45-301) belum ada di cabang ini.


# LAPORAN-BACKEND: gelombang 5 (seri worker) dan perbaikan tinjauan keamanan

Lanjutan berkas ini untuk seri baru. Semua rute di balik login (D19), respons berautentikasi `private, no-store`, galat memakai katalog 10 kode.

## Perbaikan awal

- `src/sesi.js`: laju surel atomik. `masuk-surel` dinaikkan lewat `catatLaju` (UPSERT satu tulis) SEBELUM PBKDF2; melampaui 10 = 429; login benar memanggil `hak.kurangiLaju` (baru, tanpa jejak, baris berjumlah 1 dihapus karena CHECK `jumlah >= 1`). Uji: `tests/sesi-laju-surel.test.mjs` (20 percobaan paralel = tepat 10 sampai PBKDF2, login benar tidak menambah).
- `src/anon.js` kini adaptor tipis di atas `public/inti/anon.js` (satu sumber aturan); `wrangler deploy --dry-run` membundelnya. Komplementer memilih sel tampil TERBESAR (sesuai ALGORITMA §4), bukan terkecil.
- MATRIKS `perkenalan_pilihan` AD dan SA = `T daftar` (selaras fungsi: opt-out milik sendiri semua peran). KEAMANAN-PRIVASI induk §1 dan gelombang-4 §1 diperbarui. Catat: `perkenalan_pilihan` boleh ditulis pemiliknya sendiri, termasuk AD dan SA.

## Seri 74: G45-1003

Rute baca kebutuhan dana `disetujui` SUDAH ada: `GET /api/proyek-dana` (`src/kiriman.js`, `hak.proyekDanaDaftar`), hanya `disetujui`, tanpa `akun_id` (kunci tetap: `id, organisasi_id, proyek_id, jumlah, mata_uang, jenis, uraian, dibuat`), terdaftar di `cakupan.json`. Tidak ada rute baru; `GET /api/kiriman/dana` tidak dibuat. Uji yang sudah menjaga: `tests/kiriman.test.mjs` (daftar kunci) dan `rute-peran`.

## Seri 80: klub pembeli hijau (migrasi 0048)

### Penilaian dampak PDP (G45-1107)

| Butir | Isi |
| --- | --- |
| Tujuan | Organisasi pembeli listrik hijau bergabung dalam satu klub untuk melihat permintaan agregat per provinsi dan tahun. |
| Data baru | `klub_anggota`: organisasi, akun pendaftar, status, izin tampil nama (bawaan 0), versi syarat (0 = draf, Q-04), alasan penolakan. Tidak ada kolom transaksi, harga, atau kontrak. |
| Dasar | Persetujuan (centang syarat wajib, izin nama tidak bawaan); admin menyetujui sebelum agregat terbuka. |
| Tidak dikumpulkan | Transaksi, harga, kontrak, kontak. Respons tidak memuat `akun_id`, surel, nama perusahaan, atau nilai sel yang tertekan. |
| Akses | Mendaftar atau keluar: hanya pemilik atau pengelola organisasi itu (hak organisasi 0045, `orgBerhak`); anggota klub aktif, admin, super membaca agregat; yang lain 403. Putusan setujui, tolak (alasan wajib), cabut: admin dan super. |
| Agregat | Sel (provinsi, tahun mulai); pembeli = organisasi unik; sel dengan 0 < pembeli < 3 tidak diberi angka (server, `public/inti/anon.js`), komplementer; total (pembeli dan MWh) disembunyikan bila supresi tidak aman. Organisasi yang bukan anggota klub aktif tidak dihitung. Nama organisasi hanya bila `tampil_nama = 1` pada baris aktif; keluar dan gabung ulang tanpa izin = nama hilang. |
| Jejak | Gabung, keluar, tinjau, cabut masuk `jejak` (id dan status, tanpa isi). |
| Retensi | Selama keanggotaan klub; baris `keluar` dan `ditolak` tetap sebagai riwayat 12 bulan (penghapusan keras dilayani lewat permintaan privasi yang sudah ada). |
| Risiko sisa | Dua sel tertekan dapat dijumlahkan lewat total MWh (jumlah dua sel, bukan satu); diterima menurut ALGORITMA §4. Cache 5 menit tidak dibuat (kueri kecil); bila perlu, `cachePrivat` setelah gerbang. `security-reviewer` meninjau lembar ini sebelum rilis. |
| Bawaan | Q-04: syarat versi 0 berlabel draf. Q-19: ambang 3. |

### Kontrak

- `GET /api/klub/saya` -> `{ syarat_versi: 0, organisasi: [id], baris: [{ organisasi_id, status, tampil_nama, syarat_versi, alasan (hanya bila ditolak), dibuat }] }` (baris terakhir tiap organisasi yang dapat diurus akun).
- `POST /api/klub/gabung` `{ organisasi_id, tampil_nama: boolean, setuju: true }` -> 201 `{ id, status: "menunggu" }`; bukan pengelola 403; sudah menunggu atau aktif 409 `konflik`; laju 10 per jam.
- `POST /api/klub/keluar` `{ organisasi_id }` -> `{ ok }` (404 bila tak ada baris hidup).
- `GET /api/klub/agregat` -> `{ k: 3, anggota_klub: n|null, sel: [{ prov, tahun_mulai, pembeli, mwh_tahun, tekan }], total: { pembeli, mwh_tahun } | null, anggota: [organisasi_id yang tampil_nama] }`. Sel tertekan: `pembeli` dan `mwh_tahun` null, `tekan: true`.
- `GET /api/admin/klub?status=menunggu|aktif|ditolak|keluar` (admin, super) -> `{ baris: [{ id, organisasi_id, pendaftar (nama), status, tampil_nama, syarat_versi, alasan, dibuat, diputus_pada }] }`; `POST /api/admin/klub/:id/:aksi` aksi `setujui | tolak {alasan} | cabut {alasan?}`; status tak cocok 409.

## Seri 91: beranda per peran

`GET /api/beranda/saya` -> kunci menurut peran (`hak.BERANDA_KUNCI`): semua: `peran, kta, tenggat (3 terdekat dalam 14 hari), perkenalan_masuk (hitungan menunggu jawaban), org`; kurator tambah `antrean { koreksi }`; pengurus `antrean { pendaftar, perkenalan, naskah }`, `statistik { aktif }`; wilayah `antrean { ajuan_wilayah }` (hanya provinsinya) dan `statistik`; admin dan super `antrean { koreksi, pendaftar, perkenalan, naskah, klub, portal }` dan `statistik`. Anggota tidak pernah menerima `antrean` atau `statistik`. `statistik.aktif` tertekan (null) bila di bawah 5. Hanya COUNT dan baris kecil dari penghitung yang ada.

## Seri 94 dan 100 (migrasi 0049)

Tanpa data pribadi baru; `tur_selesai` dan `baru_lihat` = preferensi pribadi milik sendiri, tanpa jejak (pola `ikuti`); catatan rilis memakai jejak. Tautan catatan hanya jalur dalam situs (CHECK SQL, hak, rute). Matriks: `tur_selesai` dan `baru_lihat` = `T daftar` semua peran (AD dan SA disamakan dengan fungsi; KPV gelombang-4 §1 diperbarui), `rilis_catatan` = B, B, B, B, T, T (+ aksi `hapus` untuk T).

- `GET /api/tur` -> `{ tur: [{ tur, versi, tampil, hasil }] }` untuk jalur akun: `dasar` (semua), `organisasi` (pemilik atau pengelola organisasi), `pengurus` (pengurus), `admin` (admin, super). Versi terbaru dari `public/data/teks_tur.json` bentuk `{ "versi": { "dasar": 1 } }` (berkas belum ada = versi 1; kontrak ini untuk agent `layar`).
- `POST /api/tur/:tur/selesai` `{ versi, hasil: "selesai"|"lewati" }`; di luar jalur 403; versi di atas berkas teks 422; versi lebih rendah tidak menimpa.
- `GET /api/baru?sejak=<epoch>&status=` -> `{ baris: [{ id, jenis, judul, isi, tautan, judul_en, isi_en, status, terbit_pada, dibuat, baru }], jumlah_baru (maks 99) }`; `status=draf|semua` hanya admin dan super (selain itu 403); `POST /api/baru/lihat` menandai dilihat.
- `GET/POST/PATCH /api/admin/rilis` (PATCH badan memuat `id`), `DELETE /api/admin/rilis?id=` (admin, super). Badan POST/PATCH: `{ jenis, judul, isi, tautan?, judul_en?, isi_en?, terbit: boolean }`.

## Perbaikan tinjauan keamanan commit 6622c14

| # | Temuan | Perbaikan | Uji |
| --- | --- | --- | --- |
| 1 | Sedang: supresi statistik dapat dibongkar | `aktif_awal` tampil hanya bila baru dan lepas bulan sebelumnya tampil; `totals`, `kohort_total`, `provinsi_total` null bila ada sel tertekan; `jatuh_tempo` kumulatif tampil hanya bila semua jendela sampai batas itu tidak kecil; rentang sudah bulan kalender penuh | `tests/e2e/statistik-anggota.test.mjs` (tiga uji akhir) |
| 2 | orgPutus menghidupkan pemilik dicabut | INSERT pemilik memakai `WHERE changes() > 0` (UPDATE benar mengubah baris) | `perbaikan-tinjauan.test.mjs` "putus 'setuju' ulang" |
| 3 | Dua kunci sikap: penyunting | migrasi 0051 `sikap_penyunting` + trigger; `sikapSetujui` menolak penyunting dan menerima stempel `diubah` (wajib dalam badan, null bila belum disunting; berbeda = 409); stempel selalu naik | `perbaikan-tinjauan.test.mjs` (dua uji), `tests/skema-0051.test.mjs` |
| 4 | sikapBaca versi bocor | kueri rekursif menyaring draf, naskah tak sah, dicabut tanpa riwayat untuk non-staf | `perbaikan-tinjauan.test.mjs` "versi non-staf" |
| 5 | opt-out dapat ditebak | kuota dihitung dulu; sasaran opt-out dicatat lalu ditolak otomatis (respons 201 sama); pemohon melihat `baru`, penghitung aktif ikut, pasangan ganda 409 sama | `perkenalan.test.mjs` "opt-out berlaku seketika" |
| 6 | sekretariat memutus perkenalan sendiri | `perkenalanPutus` 403 bila pemutus = pemohon atau sasaran | `perkenalan.test.mjs` (tinjau milik sendiri 403) |
| 7 | undangan hidup sesudah pengundang dicabut | `orgTerima` menolak bila pengundang tak lagi berhak (404 seragam); `orgCabut` dan `orgUbahPeran` (turun ke anggota) membatalkan undangan terbukanya | `perbaikan-tinjauan.test.mjs` (tiga uji) |

Catatan 0051: nomor itu semula dicadangkan `dompet_pass` (Q-05, tahan); dompet kelak memakai nomor berikutnya. Tanpa menunggu: kuota kontrak `diubah` kini tampil di `GET /api/sikap` dan `GET /api/sikap/:ref` (stempel untuk pengesah).

## Penutup (G45-950, G45-951)

Semua rute baru terdaftar di `tests/e2e/cakupan.json` (`rute-daftarkan.mjs`) dan diuji `rute-peran` ditambah uji per modul. Matriks: baris baru seri 80/94/100 = `klub_anggota`, `klub_agregat`, `rilis_catatan`, `baru_lihat`, `tur_selesai` (5 jenis x 7 peran = 35 sel), di atas 168 sel gelombang 4. `tests/migrasi.test.mjs` "tanpa lompatan" kembali ketat (0001..0051 berurutan, pengecualian cadangan dihapus); hash 0048, 0049, 0050 masuk `BEKU`. `tests/katalog_data.test.mjs` merah sejak sebelum pekerjaan ini (data panen 946 versus 949, di luar wilayah worker).

## Sisa audit (seri worker, migrasi 0052 sampai 0056)

Semua rute baru terdaftar di `tests/e2e/cakupan.json`; uji D1 nyata di `tests/e2e/totp.test.mjs`, `tests/e2e/sisa-audit.test.mjs`, `tests/google.test.mjs` (G7), dan `tests/skema-0052..0056.test.mjs`. Matriks: tiga jenis baru `akun_totp` (T daftar semua peran), `survei_tahunan` (T daftar semua peran), `survei_agregat` (B untuk PG, AD, SA); KPV §1 dan `tests/hak.test.mjs` diperbarui. Hash 0051 sampai 0055 dibekukan.

### 29: masuk dua langkah TOTP (opt-in, migrasi 0052)

RFC 6238 (HMAC-SHA-1, 30 detik, 6 digit, toleransi satu langkah), WebCrypto. Rahasia 20 byte disimpan `v1.` + base64(iv 12 byte + AES-GCM), kunci = HMAC-SHA-256(`TOTP_RAHASIA`, "totp-aes-gcm|v1"), AAD = id akun. `TOTP_RAHASIA` kosong: penyiapan 503, `tersedia: false`, peringatan sekali per isolat; akun yang sudah ber-TOTP tetap wajib langkah kedua (fail-closed), kode TOTP 503, kode pemulihan tetap jalan. Pakai ulang ditolak lewat `langkah_terakhir` (UPDATE atomik). 10 kode pemulihan `XXXXX-XXXXX` (Base32), hanya SHA-256 tersimpan, sekali pakai. Laju per akun 5 percobaan kode per 15 menit (masuk, aktifkan, matikan; kunci `masuk-surel:totp<id>`), per IP 20 per 15 menit di `/api/masuk/totp`. Jejak: aktifkan (`ubah akun_totp`), matikan (`cabut akun_totp`), pakai pemulihan (`masuk akun_totp_pulih`), kode salah (`masuk-gagal`, sekali per menit per IP). Cron menghapus tiket kedaluwarsa dan penyiapan yang tak diaktifkan lebih dari sehari.

- `GET /api/profil/saya/totp` -> `{ tersedia, aktif, sisa_pemulihan }`.
- `POST /api/profil/saya/totp/mulai` `{}` -> `{ otpauth_uri, rahasia_base32 }` (sekali tampil; mulai lagi menimpa penyiapan); TOTP aktif 409; kunci kosong 503.
- `POST /api/profil/saya/totp/aktifkan` `{ kode }` -> `{ ok, pemulihan: [10 kode] }` (sekali tampil); belum mulai atau penyiapan lebih dari 15 menit 404 (409 bila balapan); kode salah 422.
- `POST /api/profil/saya/totp/matikan` `{ kode }` atau `{ sandi }` (tepat satu) -> `{ ok }`; bukti salah 422; tidak aktif 404.
- `POST /api/masuk` untuk akun ber-TOTP: sandi benar -> 200 `{ perlu_totp: true, tiket }` TANPA cookie sesi (tiket 64 heksa, 5 menit, hanya hash di D1).
- Google: akun ber-TOTP dialihkan ke `/masuk?ke=<tujuan>#totp=<tiket>` (tiket di fragmen, tidak terkirim ke server atau log) tanpa sesi.
- `POST /api/masuk/totp` `{ tiket, kode }` atau `{ tiket, pemulihan }` (publik) -> 200 `{ peran, nama, bahasa, wajib_ganti, ke }` + cookie sesi (`ke` = tujuan alur Google, null untuk sandi); tiket/kode salah, kedaluwarsa, dipakai ulang, akun nonaktif = 401 `masuk_gagal` seragam; laju 429.

Kontrak untuk agent `layar`: form kode 6 digit di `/masuk` saat `perlu_totp` atau fragmen `#totp=`; pengaturan di profil (QR dari `otpauth_uri`, daftar kode pemulihan sekali tampil, matikan dengan kode atau sandi).

### 72: Ikuti per teknologi (migrasi 0053)

`ikuti.jenis` menerima `teknologi` (tabel dibangun ulang seperti 0027); `ref` = kode `NAMA_TEKNOLOGI` (dipindah dari `src/worker.js` ke `src/util.js`, satu daftar putih), kode lain 422. `POST /api/ikuti {jenis:"teknologi", ref:"surya"}`, `DELETE /api/ikuti/teknologi/surya`. Pengingat surel untuk teknologi belum ada (`PUT /api/ikuti/surel` 422; `ikuti_surel` tidak diubah). Butir `GET /api/ikuti/ringkasan` ber-`jenis: "teknologi"`, `ref: <kode>`: `tipe: "regulasi"` (regulasi terbit 7 hari dengan `topik` teknologi itu; peta `bayu`->`angin`, `panas-bumi`->`panas_bumi`, `biomassa-sampah`/`sampah`->`bioenergi`; + `regulasi_id, judul`), `tipe: "peristiwa"` (peristiwa berita proyek berteknologi itu dari `proyek_peristiwa.json`; + `proyek_id, judul, peristiwa, url`), `tipe: "macet"` (proyek berteknologi itu yang kelas macetnya naik; + `proyek_id, judul, kelas`).

### 83: perubahan status regulasi (migrasi 0054)

Cron harian membaca `regulasi.json` dan, HANYA untuk regulasi yang diikuti seseorang, membandingkan `status` dengan `regulasi_status`: pertama kali = garis dasar (tanpa butir), beda = `status_lama`, `berubah_pada`. Butir lonceng (ikut dihitung `GET /api/ikuti` -> `baru`) dan ringkasan: `{ tipe: "regulasi_status", jenis: "regulasi", ref, dari, ke, waktu }`.

### 69: survei anggota tahunan (migrasi 0055)

Satu jawaban per akun per tahun (WIB, dari server), ubah = upsert; tanpa teks bebas; jejak tanpa nilai.

- `GET /api/survei-tahunan` -> `{ tahun, jawaban: null | { kepuasan, rekomendasi, tantangan, manfaat, prioritas, diubah }, pilihan: { manfaat[], prioritas[], tantangan[] } }`.
- `POST /api/survei-tahunan` `{ kepuasan 1-5, rekomendasi 0-10, tantangan (satu), manfaat [1-3 unik], prioritas [1-3 unik, kode bidang] }` -> `{ ok, tahun }`; kunci lain atau nilai di luar daftar 422; laju 30 per jam.
- `GET /api/survei-tahunan/agregat?tahun=YYYY` (pengurus, admin, super; lainnya 403) -> `{ tahun, k: 5, n, tersembunyi, kepuasan|rekomendasi|tantangan: { sel: [{ kunci, n, tekan, komplementer }], total }, manfaat|prioritas: { sel } }`. Penjawab < 5: `{ n: null, tersembunyi: true }` tanpa sebaran. Sel 0 < n < 5 ditekan (`src/anon.js`), komplementer; `rekomendasi` dikelompokkan promotor (9-10), pasif (7-8), kritikus (0-6).

### 98: halaman tak terpakai (tanpa migrasi)

`GET /api/admin/lalin/tak-terpakai?hari=30|90` (admin, super) -> `{ hari, dari, data_mulai, nol, baris: [{ berkas, halaman, kunjungan }] }`, urut naik (0 dulu). Kunjungan = jumlah `lalin` dimensi `halaman` (orang saja) atas kunci `/<nama>` dan `/<nama>/*`. Daftar halaman `HALAMAN_SITUS` di `src/lalin.js` (Worker tidak bisa mendaftar ASSETS) dijaga uji agar sama dengan `public/*.html` dikurangi alur masuk, 404, dan verifikasi bertoken. `jalurBersih` kini juga memetakan `/bidang/*`, `/sistem/*`, `/kawasan/*`. Batas: dimensi halaman menyimpan 80 kunci berbeda per hari dan 120 hari.

### 6: kontrak dari layar

- (a) `POST /api/koreksi` `{ entitas: "dataset", entitas_id: <berkas di katalog_data.json, mis. "air_energi.json" atau "cari/berita.json">, kolom, nilai_usulan, alasan, nilai_tampil (1-500, wajib), sumber_url? }` -> 201 `{ id }`; berkas di luar katalog 404; `nilai_tampil` pada entitas lain 422. Migrasi 0056 membangun ulang `koreksi_usul` (CHECK entitas) dan menambah `koreksi_dataset`; `GET /api/admin/koreksi` menyertakan `nilai_tampil` untuk baris dataset.
- (b) `GET /api/event` -> `saya[]` kini `{ ..., hadir_pada: epoch|null, sertifikat: URL "/sertifikat/v/<token>"|null }`; sertifikat hanya bila hadir dan acara ditutup (sama dengan `/api/event/:id/tiket`).
- (c) `POST /api/wilayah/kelola` jenis `kegiatan`: `isi` menerima `lokasi` (maks 120), `jumlah_peserta` (bulat 0-100000), `hasil` (maks 600, boleh baris baru), semua opsional, disimpan di `isi` JSON (tanpa migrasi) dan ikut tampil di `GET /api/wilayah/terbit/:kode`.
- (d) `GET /api/org/:oid/pengguna` untuk peran organisasi `anggota`: baris diri sendiri `{ id, nama, saya: true }`, baris lain `{ nama, saya: false }` (tanpa id).

### Pertanyaan terbuka untuk pemilik

1. Wajibkan TOTP untuk admin dan super? Bawaan: tidak (opt-in untuk semua).
2. Pemulihan akun yang kehilangan perangkat DAN semua kode pemulihan: bawaan tidak ada reset oleh admin (admin tidak menyentuh TOTP akun lain); usul: super mereset lewat rute khusus dengan jejak.
3. Butir survei tahunan (manfaat, prioritas, tantangan, skala kepuasan, rekomendasi 0-10) ditulis worker tanpa dokumen sumber; mohon disahkan atau diganti.
4. Pengingat surel untuk Ikuti teknologi: perlu migrasi `ikuti_surel` lagi bila diinginkan.
