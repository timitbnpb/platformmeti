# Pustaka kebijakan, panduan, angka, tender, dan mitra

Permintaan pemilik 25 Des 2026: pustaka naskah kebijakan untuk semua wilayah dan bidang, panduan dan kalkulator untuk semua energi terbarukan, peta strategi per wilayah, tenaga kerja hijau, lembar angka resmi, tarif Kepmen ESDM 264/2026, papan tender, kliping media per kegiatan, register dan halaman mitra, serta kerja sama internasional. Yang sudah ada dikembangkan, tidak dibuat halaman kedua.

## 1. Keputusan

| Kode | Keputusan |
| --- | --- |
| K-1 | Naskah kebijakan punya asal (pusat, bidang, wilayah, komite, METI Institute, Energi Muda), nomor seri, penulis, dan kedudukan: pandangan penulis atau posisi resmi METI. Berkas dan ringkasannya baru tampil sesudah izin penulis tercatat. Sebelum itu hanya admin yang melihat. |
| K-2 | Kliping adalah daftar tautan: judul, media, tanggal, kegiatan. Isi berita tidak disalin. |
| K-3 | Panduan interaktif satu pola untuk surya, angin, air skala kecil, panas bumi, bioenergi dan biogas, energi laut, hibrida, dan penyimpanan: cek kelayakan awal, kebutuhan data, langkah, izin, biaya, risiko, pemeliharaan. Hitungan memakai mesin hitung yang sudah ada; rumus dan asumsi terlihat dan bersumber. |
| K-4 | Kalkulator surya diperiksa terhadap acuan luar. Tiap selisih dijelaskan atau dibetulkan, dan contoh hitungnya menjadi uji. |
| K-5 | Tarif Kepmen ESDM 264/2026 disalin sebagai data peraturan dari naskah resmi, diperiksa dua kali terhadap PDF, dan dihitung dengan faktor lokasi. Hasilnya harga patokan tertinggi menurut peraturan, bukan harga kontrak. |
| K-6 | Strategi per wilayah digabung ke halaman wilayah dan target yang sudah ada. Dokumen berhak cipta diringkas dengan kata sendiri beserta halaman rujukannya. |
| K-7 | Tenaga kerja hijau digabung ke `/kerja` dan `/sertifikasi`. Proyeksi selalu disebut proyeksi beserta tahun dokumennya. |
| K-8 | Lembar angka resmi: nilai, satuan, tahun, sumber, tanggal periksa, dan status (cocok dengan sumber, berbeda antarsumber, perlu diperiksa). Angka yang berbeda ditampilkan berdampingan, tidak dirata-ratakan. |
| K-9 | Papan tender memakai data tender dan lelang yang sudah ada, ditambah batas waktu, syarat pokok, dan tautan resmi. Tender lewat batas pindah ke arsip dengan sendirinya. |
| K-10 | Halaman mitra hanya memuat hubungan yang terbukti di sumber terbuka atau disahkan admin. Jenisnya dibedakan: nota kesepahaman, kerja sama acara, sponsor, dukungan, anggota lembaga. Pernah bertemu atau diundang bukan mitra. Logo hanya dengan izin tercatat. |
| K-11 | Permintaan kerja sama masuk punya penanggung jawab dan batas jawab: bawaan 7 hari, bisa diatur. Lewat batas naik ke daftar perlu tindakan admin. |
| K-12 | Kerja sama internasional menjelaskan bentuk kerja sama, tujuan, kegiatan, mulai, dan status (penjajakan, berjalan, selesai, berhenti). Penjajakan yang belum diumumkan hanya terlihat admin dan pengurus. |

## 2. Data

`migrations/0090_pengetahuan_mitra.sql`: `naskah_kebijakan`, `naskah_izin` (append-only), `kliping`, `mitra`, `mitra_hubungan`, `mitra_masuk`, `mitra_masuk_riwayat`. Dataset publik di `public/data`: `panduan_energi.json`, `tarif_kepmen264.json`, `strategi_wilayah.json`, tambahan pada `kerja_karier.json`, `tender.json`, dan `angka` yang sudah ada.

## 3. Layar

- `/pustaka` tab Naskah kebijakan; `/pustaka/kebijakan/<id>`.
- `/hitung` dan halaman tiap energi: panduan interaktif; `/hitung?alat=tarif` untuk faktor lokasi.
- `/target` dan `/wilayah/<kode>`: strategi per wilayah. `/kerja`: jabatan, kompetensi, kebutuhan.
- `/data` tab Lembar angka. `/lelang`: papan tender terbuka dan arsip.
- `/mitra`: mitra METI menurut jenis, kerja sama internasional, formulir ajakan kerja sama. Tab admin Mitra dan Kliping.

## 4. Menunggu pemilik

- Izin tertulis penulis naskah kebijakan.
- Daftar mitra yang boleh ditampilkan beserta logonya.

## 5. Rujukan berpasal (butir 79, 80, 81)

Isian di `data/rujukan_pasal/`, dibangun `scripts/pipa/rujukan_pasal.mjs` menjadi `public/data/kewajiban_regulasi.json`, `nuklir_ringkas.json`, `ruu_ebet.json`. Butir berpasal hanya lolos bila kutipannya ada di pasal itu pada teks `hukum/`. RUU EBET tanpa nomor pasal karena naskah resminya tidak bisa dibuka (25 Des 2026); usulan METI kosong karena tidak ada dokumen METI terbit.
