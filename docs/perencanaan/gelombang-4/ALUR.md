# ALUR: fitur gelombang 4 dan 5

Di bawah `PRD.md`. Notasi: `->` langkah, `[x]` keadaan, `{peran}` pelaku. Semua layar: keadaan kosong, memuat, galat (`role="alert"` dengan tombol Coba lagi, D21), dan akses ditolak (403 dengan penjelasan satu kalimat) ditulis di tiket layar, bukan di sini. Klik tidak boleh membekukan layar: chrome kontrol urgent, isi berat ditunda (`nanti()`, INP.md).

## 1. Akun perusahaan multi-pengguna (65)

Peran organisasi: `pemilik` (minimal satu), `pengelola`, `anggota`.

| Hak | pemilik | pengelola | anggota |
| --- | --- | --- | --- |
| Mengajukan profil, proyek, foto, dana, lencana atas nama organisasi | ya | ya | tidak |
| Melihat daftar tim | ya | ya | nama saja |
| Mengundang dan mencabut | ya | undang `anggota` saja | tidak |
| Mengubah peran, memindahkan kepemilikan | ya | tidak | tidak |
| Gabung klub (80) | ya | ya | tidak |
| Keluar sendiri | ya (bila ada pemilik lain) | ya | ya |

Alur undang:

1. {pemilik} Tim -> Undang -> isi surel dan peran -> sistem membuat tautan sekali pakai (72 jam, hanya hash disimpan) -> tampil sekali untuk disalin.
2. {pemilik} mengirim tautan lewat kanal sendiri (Q-07).
3. {penerima} membuka tautan; belum masuk -> `/masuk?ke=...` (D19) -> setelah masuk kembali ke tautan. Belum punya akun: akun dibuat admin atau lewat `/daftar` (K19, D20); undangan tidak membuat akun.
4. Sistem mencocokkan surel akun dengan surel undangan (huruf kecil). Cocok -> konfirmasi "Gabung ke <organisasi> sebagai <peran>?" -> Terima -> `[aktif]`. Tidak cocok -> ditolak dengan pesan netral.
5. Kursi penuh -> undangan gagal dengan pesan "kursi penuh (batas <n>)". Pemilik dapat mencabut yang lain atau meminta KTA lebih besar.

Keadaan anggota organisasi: `[diundang]` -> `[aktif]` -> `[dicabut]` | `[keluar]`; `[diundang]` -> `[kedaluwarsa]` (72 jam) | `[dibatalkan]`.

Pemilik pertama: setiap `org_klaim` berstatus `setuju` otomatis menjadi `pemilik` (isian awal migrasi). Pemilik terakhir tidak boleh keluar atau diturunkan (trigger); pindahkan dulu. KTA organisasi lewat masa: kursi turun menjadi 1 pada hari berikutnya; pengguna lebih dari batas diberi tanda `tertahan` (hak organisasi mati, akun utuh), bukan dihapus.

Pencabutan: seketika pada permintaan berikutnya; sesi akun tidak diputus (itu akun orangnya); `jejak` mencatat siapa mencabut siapa.

## 2. Permintaan perkenalan (68)

Status: `baru` -> `ditinjau` -> `menunggu_target` -> `disetujui_target` -> `diteruskan` -> `selesai`; cabang: `ditolak` (sekretariat), `ditolak_target`, `ditarik` (pemohon), `kedaluwarsa` (30 hari tanpa gerak).

1. {pemohon} profil target -> Minta perkenalan -> pilih tujuan (kerja sama, pendanaan, pasokan, riset, lain) -> pesan 20 sampai 500 karakter -> kirim. Tidak boleh bila target ada di daftar tolak, target menolak perkenalan (opt-out), pemohon melebihi kuota (tiga aktif, lima per bulan), atau pemohon menunjuk dirinya sendiri atau organisasinya sendiri.
2. {sekretariat} antrean `/admin` tab Perkenalan -> baca -> `ditinjau` (atau tolak dengan alasan wajib).
3. Target punya akun: sistem menaruh butir di tab "Perkenalan masuk" milik target (lonceng). Target menjawab ya atau tidak (`disetujui_target` atau `ditolak_target`). Target tanpa akun: sekretariat menghubungi di luar platform lalu mencatat jawabannya dengan satu kolom `jawab_via` (telepon, surel, tatap muka; tanpa isi percakapan).
4. {sekretariat} setelah `disetujui_target` menyambungkan keduanya di luar platform -> `diteruskan` -> setelah ada kabar `selesai`.
5. {pemohon} melihat status dan alasan tolak (bila ada). Alasan tolak target tidak dibuka; pemohon hanya melihat "tidak dapat diteruskan".

Dari 74: tombol "Minta perkenalan" mengisi tujuan `pendanaan` dan merujuk id proyek dan id pendana di kolom rujukan.

## 3. Statistik keanggotaan (70)

1. {pengurus, admin, super, wilayah} `/admin` tab Keanggotaan -> pilih rentang (bawaan 12 bulan) dan provinsi (wilayah terkunci ke provinsinya).
2. Layar memuat satu respons agregat, menggambar kartu angka, deret bulanan, kohort, sebaran provinsi, daftar "jatuh tempo 30, 60, 90 hari" (hanya hitungan, tanpa nama).
3. Sel di bawah ambang tampil "<5". Tombol cetak memakai gaya cetak, bukan unduhan.

## 4. Rekonsiliasi angka (57)

1. {kurator} menambah besaran di registri (`data/rekonsiliasi/besaran.json`) lewat PR bot atau berkas data; tiap sumber wajib `url`, `tanggal_periksa`, `tingkat_bukti`.
2. Pipa harian membangun `rekonsiliasi.json`.
3. {pengguna} `/rekonsiliasi` -> daftar besaran urut selisih relatif -> buka satu -> melihat sumber berdampingan, selisih, sebab, angka rujukan, layar yang memakainya.
4. Selisih besar tanpa penjelas -> baris "perlu ditelaah" di antrean kurator (hanya tampil bagi kurator ke atas).
5. Kartu angka di layar lain menampilkan tanda kecil "ada angka lain" yang menaut ke besaran bersangkutan.

## 5. Peringatan proyek macet (71)

1. Pipa harian menghitung skor tiap proyek dan membandingkan kelas dengan potret sebelumnya (`naik`).
2. {pengguna} `/proyek` tab Peringatan -> daftar urut skor -> buka proyek -> melihat komponen, bukti terakhir, dan "Cara menghitung".
3. Butir lonceng bagi pengikut proyek bila kelas naik (paling banyak sekali per 30 hari per proyek).
4. {pengembang berklaim} Beri kabar -> ajuan status proyek dengan bukti (alur portal yang ada) -> admin menyetujui -> pipa membaca tanggal persetujuan sebagai kabar terbaru -> skor turun pada potret berikutnya.
5. {kurator} Tinjau -> putusan `abaikan` (sampai tanggal, alasan wajib), `pantau`, atau `selesai`. `abaikan` menyembunyikan peringatan, tidak skornya.

## 6. Kalender konsultasi (84)

1. {admin} memasukkan dokumen konsultasi (alur yang ada, `kons_dokumen`) dengan tenggat dan status `terbit`.
2. {pengguna} `/kalender` tab Konsultasi -> bulan atau daftar -> filter -> buka item -> tautan ke ruang masukan `/kebijakan`.
3. Kelas tenggat tampil sebagai pil dengan teks (bukan warna saja): lewat, kritis (0 sampai 3 hari), dekat (4 sampai 14), ada.
4. {pengikut} butir lonceng saat sisa hari melewati 14, 7, 3, 1.
5. `/kalender.ics?t=` memuat tenggat konsultasi terbit.

## 7. Sikap resmi (85)

1. {admin} Portal otorisasi -> memasukkan naskah (jenis `keputusan` atau `kajian`) seperti biasa.
2. {pengurus} mengesahkan (bukan pembuat, trigger `0036`).
3. {admin} Sikap -> Tambah -> pilih naskah berstatus `disahkan`, isu, pernyataan ringkas (maksimal 600 karakter), berlaku dari, tinjau ulang pada, regulasi atau konsultasi terkait -> simpan sebagai `draf`.
4. {pengurus} menyetujui terbit -> `berlaku`.
5. Sikap baru menggantikan lama: entri baru dengan `menggantikan` menaut ke yang lama; yang lama menjadi `diganti`.
6. {pengurus} Cabut dengan alasan -> `dicabut`; tetap tampil di riwayat.
7. {pengguna} `/sikap` -> pilih isu -> daftar berlaku -> buka -> pernyataan, naskah rujukan (bila berkas boleh dilihat tier-nya), versi lama.

## 8. Banding peraturan (81)

1. {pengguna} `/regulasi#hbanding` -> pilih dokumen A dan B (cari katalog) atau tombol "Bandingkan dengan yang diubahnya" pada dokumen yang punya relasi.
2. Layar memuat dua dokumen paralel (`/api/hukum/dok`), menjalankan `pasangPasal` lalu beda per pasal bergiliran (`nanti()`).
3. Ringkasan di atas: berapa pasal tambah, ubah, cabut, tetap. Tombol "pasal berikutnya yang berubah" dan penyaring "hanya yang berubah".
4. Tautan berbagi `#hbd=<idA>:<idB>`; tombol cetak.

## 9. Pencocok pendana (74)

1. {pemilik proyek} `/saya` tab Pendana -> pilih proyek yang punya kebutuhan dana `disetujui` -> daftar 10 pendana urut skor dengan batang komponen.
2. Buka satu pendana -> lihat alasan per komponen, sumber profil, tanggal periksa, label Hipotesis.
3. "Minta perkenalan" membuka alur 2.
4. {pendana atau peneliti} `/saya` tab Pendana mode "Pilih pendana" -> proyek yang cocok dengan profil itu (hanya proyek yang pemiliknya mengizinkan tampil: kebutuhan dana `disetujui` berarti boleh tampil di daftar peminat).

## 10. Klub pembeli hijau (80)

1. {pemilik atau pengelola organisasi} tab Klub -> baca syarat (draf, Q-04) -> centang setuju -> pilih izin nama tampil -> Gabung -> `menunggu`.
2. {admin} menyetujui atau menolak (alasan wajib) -> `aktif`.
3. {anggota klub} melihat agregat permintaan per provinsi dan tahun, bandingan proyek terlacak, dan pertemuan klub.
4. {anggota klub} Keluar kapan saja -> `keluar`; permintaan hijau miliknya tetap milik akunnya.

## 11. Lembar fakta (90)

1. {pengguna} Tombol "Lembar fakta" di profil provinsi, halaman teknologi, atau beranda -> `/lembar?j=...`.
2. Layar memuat `lembar_fakta.json`, menampilkan angka bersumber, "Data per <tanggal>", label EST, dan blok "Kutip sebagai".
3. Tombol Salin teks (Indonesia atau Inggris) dan Cetak.

## 12. Beranda per peran (91)

Modul per peran (urutan atas ke bawah). Modul yang tidak punya data disembunyikan, bukan kosong.

| Peran | Modul |
| --- | --- |
| tamu | ringkasan data dasar, kartu "Cara menjadi anggota" (Q-18), apa yang baru |
| anggota | status KTA dan masa berlaku, ringkasan yang diikuti, tenggat konsultasi dekat, agenda terdekat, apa yang baru |
| pengelola organisasi | semua modul anggota, ajuan organisasi dan statusnya, tim, klub |
| pengurus | antrean persetujuan pendaftaran, perkenalan baru, statistik ringkas, naskah menunggu |
| kurator | antrean koreksi, selisih rekonsiliasi, peringatan macet perlu tinjau |
| wilayah | kegiatan provinsi, antrean ajuan provinsi, statistik provinsi |
| admin, super | hari ini (`admin_hariini`), antrean, kesehatan data |

## 13. Tur pertama masuk (94)

1. Sesudah masuk, `GET /api/tur` menjawab jalur dan versi bila akun belum menyelesaikan atau melewati versi itu.
2. Dialog muncul setelah halaman dapat dipakai (bukan menutup pemuatan). Langkah 1 sampai n; Lanjut, Kembali, Lewati; Escape melewati.
3. Selesai atau lewati -> `POST /api/tur/:tur/selesai` -> tidak tampil lagi di versi itu.
4. Menu akun -> "Ulangi tur" membuka lagi tanpa mengubah catatan.

Jalur: `dasar` (semua), `organisasi` (pengelola), `pengurus`, `admin`. Isi langkah di `public/data/teks_tur.json` (id dan en).

## 14. Apa yang baru (100)

1. {admin} tab "Apa yang baru" -> tulis catatan (judul, isi singkat, jenis fitur atau data atau dokumen, tautan opsional) -> terbit atau simpan draf.
2. Bot data menambah butir otomatis dari perubahan potret yang menggabung PR (`apa_baru_data.json`).
3. {pengguna} titik di menu bila ada butir lebih baru dari `baru_lihat`; `/baru` -> daftar bergrup per hari -> membuka halaman terkait; membuka `/baru` menandai sudah dilihat.

## 15. PWA (96) dan KTA di ponsel (66)

1. {pengguna} masuk di peramban -> `pwa.js` mendaftarkan service worker sesudah halaman idle -> pasang cache kerangka.
2. Peramban menawarkan Pasang; tombol "Pasang di layar utama" di menu akun memakai peristiwa pemasangan bila ada.
3. Offline: navigasi gagal -> `offline.html` dari cache dengan kartu KTA tersimpan (bila diizinkan) dan tautan Coba lagi.
4. Pembaruan: SW baru menunggu; layar menampilkan "Versi baru tersedia" dengan tombol Muat ulang.
5. Keluar akun: halaman memerintahkan SW membersihkan cache data dan KTA, lalu `/api/keluar`.
6. KTA: `/kta` -> "Simpan untuk offline" (persetujuan eksplisit, tercatat di perangkat) -> kartu dan QR disimpan di IndexedDB -> tampil di `offline.html`. "Simpan sebagai gambar" membuat PNG dari kartu. Tahap B (Q-05) menambah tombol Wallet.

## 16. Tertahan

Tidak ada alur. Bawaan di `KEPUTUSAN.md` D (Q-20 sampai Q-24).
