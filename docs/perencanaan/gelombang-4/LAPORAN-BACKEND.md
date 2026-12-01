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
