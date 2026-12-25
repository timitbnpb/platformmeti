# Sistem Isian: semua informasi bisa diisi lewat layar

Permintaan pemilik 25 Des 2026: "Oke buatkan semua sistem untuk input informasi ya", dan halaman sponsor yang bisa dibuka tanpa login. Peta jalur yang sudah ada tidak diganti: berita METI, Pustaka, usulan acara, lowongan, tulisan, konsultasi, kiriman proyek, halaman lembaga, dan METI Wilayah tetap di modulnya.

## 1. Keputusan

| Kode | Keputusan |
| --- | --- |
| I-1 | Satu mesin isian berskema untuk semua dataset yang berisi daftar entri. Jenis baru cukup menambah satu spek; tidak ada tabel, rute, atau layar baru per dataset. |
| I-2 | Dua cara isi: entri baru, dan pembetulan entri yang sudah ada. Pembetulan yang terbit benar-benar mengubah nilai di layar, bukan hanya menambah catatan. |
| I-3 | Akun yang sudah masuk boleh mengusulkan; usulannya menunggu admin. Admin dan super boleh langsung menerbitkan isiannya sendiri; jejaknya tercatat. |
| I-4 | Sumber wajib: satu tautan https per entri. Isian tampil sebagai data bersumber dengan tingkat bukti "klaim" kecuali admin menaikkannya. |
| I-5 | Berkas `public/data` tidak ditulis. Worker menggabungkan entri terbit ke JSON saat menyajikannya. Berkas turunan (indeks cari, ringkasan, angka kunci) menyusul saat data dibangun ulang, dan layar isian menuliskannya. |
| I-6 | Angka hitungan dan statistik resmi tidak punya formulir. Salahnya dilaporkan lewat koreksi. |
| I-7 | Isian orang tidak menerima telepon, surel, alamat rumah, NIK, atau tanggal lahir. |
| I-8 | Isian banyak sekaligus lewat CSV: unduh templat, unggah, periksa per baris, baru dikirim. |
| I-9 | `/sponsor` terbuka tanpa login. Paket, harga, manfaat, proposal, dan logo hanya tampil bila admin menerbitkannya; tanpa itu tertulis sedang disusun. Paket lama di `data/event_mitra.json` yang belum disetujui tidak ditampilkan. |
| I-10 | Impor chat WhatsApp dibaca di peramban admin. Isi chat, nama pengirim, dan nomor telepon tidak dikirim ke server; hanya butir yang dipilih admin yang menjadi usulan isian. |

## 2. Data

`migrations/0092_isian.sql`
- `isian(id, jenis, cara 'baru'|'ubah', sasaran, isi JSON, sumber_url, catatan, bukti, status 'menunggu'|'terbit'|'ditolak'|'ditarik', alasan, oleh, pemutus, dibuat, diubah, diputus, revisi)`. `sasaran` wajib untuk ubah dan kosong untuk baru. Alasan wajib untuk ditolak dan ditarik (paling sedikit 5 huruf). Isi beku sesudah diputus. Tanpa DELETE. Transisi sah: menunggu ke terbit, ditolak, atau ditarik; terbit ke ditarik. Paling banyak 30 menunggu per akun bukan admin.
- `isian_berkas(id, isian_id, kunci R2, tipe, ukuran, lebar, tinggi, dibuat)`: foto atau logo; paling banyak 4 per isian.

`migrations/0078_sponsor.sql`
- `sponsor_acara(id, nama, tanggal, tempat, ringkas, proposal_kunci, proposal_nama, urutan, status 'draf'|'terbit'|'arsip', diubah, oleh)`
- `sponsor_paket(id, acara_id, nama, harga_idr, catatan_harga, manfaat JSON daftar teks, kuota, urutan, status 'draf'|'terbit'|'arsip', diubah, oleh)`
- `sponsor_logo(id, nama, situs, logo_kunci, acara_id, tahun, izin_catatan wajib, urutan, status)`
- `sponsor_minat(id, lembaga, nama, jabatan, surel, telepon, acara_id, paket_id, bentuk, pesan, setuju, status 'baru'|'dihubungi'|'sepakat'|'tidak', catatan, ip_hash, dibuat, diubah, oleh)`

## 3. Spek jenis: `public/inti/isian/`

Dipakai layar dan Worker, jadi murni: tanpa DOM, tanpa impor jalur mutlak (`/inti/...`), impor relatif saja.

`spek.js` mengekspor `SPEK` (Map kode ke spek), `KELOMPOK`, `BERKAS_ISIAN` (Map nama berkas ke daftar kode), `periksaIsian(kode, isi, cara)` mengembalikan `{ isi, galat: [{medan, kode}] }`, dan `gabungIsian(nama, data, daftar)`.

Satu spek:
```js
{ kode: "proyek", kelompok: "proyek", ikon: "pabrik", berkas: "proyek", jalur: ["baris"], kunci: "id", halaman: "/proyek", rinci: "/p/",
  judul: (isi) => isi.nama,
  medan: [{ nama: "nama", jenis: "teks", wajib: true, maks: 160 }, { nama: "teknologi", jenis: "pilih", opsi: ["surya", ...], wajib: true }],
  susun: (isi, meta) => ({ id: meta.id, nama: isi.nama, ... }),   // bentuk baris yang dibaca halaman
  urai: (baris) => ({ nama: baris.nama, ... }),                    // baris lama menjadi isian, untuk pembetulan
  ubah: (baris, isi) => ({ ...baris, ... }) }                      // hanya medan yang diisi yang berubah
```
Jenis medan: teks, panjang, angka, tanggal, tautan, pilih, banyak (daftar nilai), daftar (teks per baris), org (id lembaga), prov (kode dua angka), cek, gambar. `meta = { id: "isian-<n>", sumber_url, tanggal, bukti, gambar: [url] }`. Label memakai kunci `is.m.<medan>` dan nama jenis `is.j.<kode>`; nilai pilihan memakai kunci `is.o.<medan>.<nilai>`.

## 4. Rute

| Rute | Hak |
| --- | --- |
| `GET /api/isian/saya` | masuk |
| `POST /api/isian` `{jenis, cara, sasaran, isi, sumber_url, catatan}` | masuk; admin boleh `terbit: true` |
| `POST /api/isian/massal` `{jenis, baris: [...]}` paling banyak 200 | admin, super |
| `POST /api/isian/:id/berkas` | pemilik isian, admin |
| `POST /api/isian/:id/tarik` | pemilik selagi menunggu |
| `GET /api/isian/berkas/:kunci` | masuk; hanya milik isian terbit, pemiliknya, atau admin |
| `GET /api/admin/isian?status=&jenis=` | admin, super |
| `POST /api/admin/isian/:id` `{aksi: terbit|tolak|tarik, alasan, isi?, bukti?}` | admin, super |
| `GET /api/sponsor` | tamu; hanya yang terbit |
| `GET /api/sponsor/proposal/:id`, `GET /api/sponsor/logo/:id` | tamu; hanya yang terbit |
| `POST /api/sponsor/minat` | tamu; honeypot, batas laju per IP, persetujuan data pribadi, balasan seragam |
| `GET /api/admin/sponsor` | admin, super |
| `PUT /api/admin/sponsor/:tabel/:id` (`:id` = `baru` untuk menambah; tabel acara, paket, logo) | admin, super |
| `POST /api/admin/sponsor/:tabel/:id/berkas` | admin, super |
| `POST /api/admin/sponsor/minat/:id` `{status, catatan}` | admin, super |

## 5. Penggabungan di Worker

`src/isian_saji.js`. Untuk `/data/<nama>.json` yang ada di `BERKAS_ISIAN`: baca penanda versi isian (satu kueri ringan, diingat 30 detik per isolat). Tanpa entri terbit untuk berkas itu, berkas asli diteruskan. Ada entri: hasil gabungan disimpan di Cache API dengan kunci versi, supaya penguraian JSON hanya sekali per perubahan. Berkas terdaftar tidak lagi disajikan `immutable`: `private, max-age=300, must-revalidate` beserta ETag. Gangguan D1 atau tabel belum ada: berkas asli, tanpa galat. Potret direktori dan judul halaman `/p/:id`, `/o/:id`, `/regulasi` memakai fungsi gabung yang sama; `/p/isian-<n>` harus terbuka, bukan 404.

## 6. Layar

- `/isi-data` (menu akun dan pintu Organisasi): pilih jenis menurut kelompok, cari entri yang sudah ada sebelum menambah (mencegah ganda), formulir, status usulan sendiri. Tautan "Betulkan data ini" di `/p`, `/o`, dan `/regulasi` membuka formulir pembetulan yang sudah terisi.
- Tab admin "Isian data": antrean dengan beda lama dan baru, isi langsung terbit, unggah CSV, riwayat. Koreksi yang disetujui punya tombol "Terapkan ke data" yang membuka pembetulan terisi.
- Tab admin "Sponsor": acara, paket, logo, dan minat masuk.
- Tab admin "Impor chat": pilih zip ekspor WhatsApp (dengan media), lihat ringkasan (jumlah pesan, jam ramai, pertanyaan yang belum dijawab, berkas), lalu butir usulan: acara, berita, regulasi, dokumen, foto, tender. Admin memeriksa satu per satu sebelum mengirim ke isian, usulan acara, atau setoran.
- `/sponsor`: alasan mendukung METI, acara dan paket, bentuk dukungan, proposal, sponsor terdahulu, formulir minat.
