# Admin METI Wilayah

Permintaan pemilik 25 Des 2026: "meti wilayah mereka biar bisa ada admin mereka sendiri. Apa yang METI bisa buat di pusat admin daerah bisa lakukan dengan scope mereka". Melanjutkan K23.

## 1. Keputusan

| Kode | Keputusan |
| --- | --- |
| AW-1 | Admin wilayah = akun yang ditautkan ke satu provinsi (`wilayah_akun`) atau akun berperan `wilayah` (`cakupan_prov`). Admin pertama ditunjuk pusat di tab METI Wilayah; sesudah itu ia bisa menambah rekan. |
| AW-2 | Provinsi selalu dibaca server dari akun. Provinsi dari alamat, badan, atau query tidak pernah dipakai untuk memberi hak. |
| AW-3 | Data wilayah (sekretariat, pengurus, bidang, keanggotaan, kegiatan, proyek potensi) dan halaman provinsi terbit langsung tanpa menunggu pusat. Bisa ditarik oleh wilayah maupun pusat, dengan alasan. Halaman yang dicabut pusat baru bisa tayang lagi setelah pusat menyetujuinya. |
| AW-4 | Pendaftar anggota dari provinsinya: admin wilayah boleh menolak, dan boleh menyetujui yang iurannya sudah dinyatakan lunas oleh pusat. Membuka data pendaftar tercatat di jejak. Tautan aktivasi akun dikirim pusat, tidak ditampilkan ke admin wilayah. |
| AW-5 | Acara, dokumen, dan lowongan di provinsinya diputus admin wilayah. Kiriman miliknya sendiri diputus rekan atau pusat. |
| AW-6 | Pengumuman provinsi hanya tampil bagi akun berprofil provinsi itu, admin wilayahnya, dan admin pusat. Tidak masuk WhatsApp. |
| AW-7 | Daftar anggota provinsi memuat nama, jabatan, instansi, dan kota. Surel dan telepon tidak ditampilkan, dan pilihan privasi di profil dihormati. Anggota yang menyembunyikan lokasi tidak muncul di daftar (provinsinya ikut terbuka); angka ringkasan tetap menghitungnya. |
| AW-8 | Tim paling banyak 10 orang; hanya akun aktif yang profilnya di provinsi itu. Rekan dilepas oleh yang menambahkannya atau oleh pusat. |

## 2. Yang tetap di pusat

Uang (bukti iuran, kas, KTA), SK dan status berdiri, akun dan peran, keamanan, data nasional (proyek, organisasi, regulasi, koreksi, isian), WhatsApp, sponsor, berita dan tulisan nasional. Entri tanpa provinsi, misalnya acara daring, juga diputus pusat.

## 3. Rute dan data

Rute `/api/wilayah/admin/*` di `src/wilayah_admin.js`; hak di `src/hak/wilayah_admin.js`; lingkup di `lingkupWilayah` dan `gerbangLingkup` (`src/hak/inti.js`). Tabel baru hanya `pengumuman_prov` (`migrations/0079_wilayah_admin.sql`). Sebelum migrasi jalan, pengumuman nasional tetap tampil seperti biasa.

Layar: `/meti-wilayah/<kode>/kelola`.

Sebelum rollback Worker: versi lama tidak menyaring `pengumuman_prov`, jadi pengumuman provinsi akan tampil ke semua orang. Cabut dulu yang masih aktif:

```sql
UPDATE pengumuman SET dicabut_pada = unixepoch() WHERE id IN (SELECT pengumuman_id FROM pengumuman_prov) AND dicabut_pada IS NULL;
```

## 4. Menunggu pemilik

- Bolehkah admin wilayah melihat surel dan telepon anggota aktif di provinsinya? Bawaan: tidak.
- Bolehkah wilayah punya rekening dan memeriksa bukti iuran sendiri? Bawaan: tidak.
