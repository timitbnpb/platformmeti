# Ruang acara dan METI Wilayah

Permintaan pemilik 25 Des 2026: halaman Rakernas (agenda, panitia, lokasi, hitung mundur, pengumpulan program kerja, pendaftaran, daftar hadir QR, kursi, bahan sidang, risalah yang disahkan daring) yang bisa dipakai untuk acara lain dan punya admin; arsip ConEx 2026; persiapan ConEx 2027 dan 8 seri Road to ConEx; dasbor sponsor dan booth untuk setiap acara; kalender dengan RSVP, Google Calendar, dan pengingat otomatis; alur pembentukan wilayah, peta status, halaman wilayah lengkap, dan laporan kegiatan wilayah lewat formulir. Melanjutkan `SURAT-ANGGOTA-UNIT.md` dan `ADMIN-WILAYAH.md`.

## 1. Keputusan

| Kode | Keputusan |
| --- | --- |
| R-1 | Satu mesin ruang acara. Acara baru dibuat admin dari templat (rakernas, munas, konferensi, seminar, pelantikan, rapat) dan bagian yang tidak dipakai bisa dimatikan. Tidak ada halaman khusus per acara. |
| R-2 | Setiap ruang punya akses: panitia, pengurus, anggota, atau semua yang masuk. Bagian anggaran, sponsor, booth, dan nilai uang hanya untuk admin dan panitia yang diberi hak keuangan. |
| R-3 | Pendaftaran, tiket QR, daftar hadir, sertifikat, dan survei memakai modul acara yang sudah ada dengan id `ruang-<kode>`. Yang baru hanya kursi dan kelompok undangan. |
| R-4 | Tanggal dan tempat yang belum pasti disimpan sebagai pilihan. Hitung mundur baru tampil sesudah tanggal dikonfirmasi. |
| R-5 | Program kerja yang disetor untuk sidang adalah baris `proker` yang sama, dengan tanda setoran per unit: belum, disetor, diminta perbaikan, siap sidang. |
| R-6 | Risalah dibekukan saat diajukan. Peserta sidang yang ditunjuk mengesahkan satu per satu; keberatan wajib beralasan dan membuka revisi baru. Risalah sah masuk arsip surat. |
| R-7 | Sponsor: prospek, dihubungi, berminat, pasti, lunas, batal. Tiap kesepakatan punya daftar kewajiban ke sponsor dengan tenggat dan bukti. Minat dari `/sponsor` bisa dijadikan prospek. |
| R-8 | MoU acara dilacak pihak, status tanda tangan, dan tindak lanjut 30 serta 90 hari. Yang belum terbukti ditandatangani ditulis "belum dipastikan". |
| R-9 | Pengingat otomatis: 7 hari, 1 hari, dan 2 jam sebelum acara untuk yang menjawab hadir, dan 3 hari sebelum batas untuk yang belum menjawab. Dikirim ke kotak pemberitahuan di situs, surel bila penyedia surel aktif, dan WhatsApp bila bot aktif dan orangnya setuju. Tiap pengingat terkirim paling banyak sekali. Orang bisa mematikannya. |
| R-10 | Tombol "Ingatkan saya" menyediakan tautan tambah ke Google Calendar, berkas ICS dengan alarm, dan langganan kalender pribadi lewat tautan rahasia yang bisa diganti. Tidak meminta akses ke akun Google. |
| R-11 | Pembentukan wilayah: pengajuan, syarat lengkap, ditinjau, SK terbit, pelantikan, berdiri; masa jabatan 3 tahun dengan pengingat 6 bulan sebelum berakhir. Syarat minimal menurut naskah AD/ART: pengaju anggota METI, cakupan provinsi, ketua, sekretaris, bendahara. |
| R-12 | Halaman wilayah memakai satu susunan untuk semua provinsi: ringkas, status dan SK, pengurus, program kerja, kegiatan, dokumen, angka daerah, regulasi daerah, proyek. Bagian yang belum ada datanya menjelaskan cara mengisinya. |
| R-13 | Laporan kegiatan wilayah: tanggal, tempat, ringkasan, hasil, jumlah hadir, foto berizin tayang, dokumen, tindak lanjut. Yang disetujui muncul di halaman wilayah dan kalender. |
| R-14 | Nama pembicara dan pejabat dari agenda acara publik boleh tampil. Nomor kontak, daftar tamu, honor, dan anggaran tidak. |
| R-15 | Tahap 6 (`RANCANGAN-INDUK-100.md` bagian 2). Ruang rapat dicatat per acara; server menolak dua acara di ruang yang sama pada waktu beririsan, dan kalender bisa disaring per ruang rapat (12). Jam tampil dalam WIB, WITA, dan WIT dihitung dari zona acara; acara tanpa jam atau tanpa zona tidak diberi jam (50). Undangan bersyarat ditahan server sampai bukti syaratnya diisi; yang ditahan belum bisa dijawab atau diberi kursi (60). Buku rekomendasi dirakit dari rekomendasi yang disahkan, per sesi (66). Laporan pascaacara diisi lewat satu formulir: ringkasan, tindak lanjut, foto, materi (74). Templat turnamen dipakai untuk arsip turnamen (75). Penilaian dan temu proyek dengan pemodal mengikuti E-69 (69, 76); keduanya ada di tab Kerja sama dan isinya tidak pernah ikut data ruang. |

## 2. Data

`migrations/0084_ruang_acara.sql`: `acara_ruang(id, kode UNIQUE, nama, templat, induk_id, tema, ringkas, mulai, selesai, zona, tempat, pilihan JSON, status rancangan|dikonfirmasi|berlangsung|selesai|batal, akses, bagian JSON, dibuat, oleh)`, `acara_tim(ruang_id, akun_id, nama, tugas, hak kelola|keuangan|lihat)`, `acara_sesi`, `acara_pembicara(status diusulkan|diundang|pasti|hadir|batal)`, `acara_undangan(kelompok, akun_id atau nama, jawaban belum|hadir|tidak|wakil, wakil, kursi)`, `acara_kursi(blok, nomor, UNIQUE)`, `acara_tugas(judul, pj, tenggat, status)`, `acara_dokumen(jenis bahan|materi|laporan|foto, versi, akses, kunci R2)`, `acara_risalah(revisi, isi, status draf|diajukan|sah|direvisi, sidik)` dan `acara_risalah_sah(risalah_id, akun_id, putusan, alasan, waktu)`, `acara_setoran(ruang_id, unit, status, catatan)`, `acara_sponsor`, `acara_booth`, `acara_kewajiban`, `acara_mou`, `acara_rekomendasi`, `pengingat(id, akun_id, sumber, sumber_id, jenis, kirim_pada, saluran, status, UNIQUE)`, `pengingat_atur(akun_id, surel, wa, situs, ics_hash)`.

`migrations/0085_wilayah_lengkap.sql`: `wilayah_syarat(ajuan_id, kode, status, bukti)`, `wilayah_jabatan(kode_prov, nama, akun_id, jabatan, bidang, mulai, selesai, sk_id, tampil)`, `wilayah_laporan(...)` beserta fotonya, `wilayah_angka(kode_prov, nama, nilai, satuan, tahun, sumber_url, status)`, `wilayah_dokumen`.

## 3. Layar

- `/acara` daftar ruang; `/acara/<kode>` ruang dengan paling banyak enam tab: Ringkas, Agenda, Peserta, Bahan dan risalah, Kerja sama, Kelola. `/acara/<kode>/hadir` pemindai QR.
- Tab admin Ruang acara: buat dari templat, tim, akses, sponsor lintas acara.
- `/meti-wilayah`: peta status sudah, proses, belum; alur pembentukan; `/meti-wilayah/<kode>` susunan lengkap.
- Kalender gabungan memuat ruang acara dan pengingatnya.

## 4. Menunggu pemilik

- Tanggal dan tempat Rakernas 2027, serta nama dan tanggal ConEx 2027.
- Penyedia surel dan nomor bot WhatsApp, supaya pengingat di luar situs terkirim.
- Angka resmi ConEx 2026 dan jumlah MoU yang benar ditandatangani; dua dokumen berbeda.
- Status SK Kepri dan tanggal pelantikan Sulut.
