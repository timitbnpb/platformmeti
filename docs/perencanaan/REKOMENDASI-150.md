# 150 rekomendasi pengembangan situs

Disusun 29 Desember 2026 di atas main `587b2c6c`. Status: usulan, belum diputuskan pemilik. `KEPUTUSAN-METI.md` tetap menang.

Asal: 205 calon dari pemeriksaan kode, data, dan situs; 191 lolos pemeriksaan ulang; 14 tambahan dari pencarian celah (belum diperiksa agen kedua, ditandai *). Dipilih 150 menurut dampak dan besar kerja.

Dampak 1 sampai 5. Kerja: kecil, sedang, besar. Keduanya taksiran.

## Gelombang 1: yang salah, berisiko, atau besar manfaatnya

### Keanggotaan dan organisasi

**1. Tampilkan nomor rekening di bagian tagihan iuran** (dampak 5, kerja kecil)

- Sekarang: Layar meminta anggota membayar ke rekening METI dan mengunggah bukti, tetapi nomor rekeningnya tidak ditampilkan.
- Usulan: GET /api/iuran-tagihan ikut mengirim rekening dari pengaturan, lalu layar menampilkannya bersama nominal dan nomor tagihan yang bisa disalin.
- Koreksi pemeriksa: Masalah: rekening tidak tampil di bagian tagihan, dan anggota badan tidak melihatnya di mana pun di /kta.
- Halaman: /kta. Untuk: anggota yang ditagih.
- Selesai bila: Tagihan terbuka menampilkan bank, nomor, dan nama rekening; bila belum diisi, tampil petunjuk menghubungi sekretariat.
- Bukti: public/i18n/id.json kgu.tg.d berbunyi 'Bayar ke rekening METI, lalu unggah bukti'; grep -c rekening public/keanggotaan_umum.js = 0; tagihanSaya tidak mengembalikan rekening.
- Perlu pemilik: Pastikan rekening sudah diisi di pengaturan pendaftaran.

**2. Terbitkan paket sponsor agar halaman sponsor tidak kosong** (dampak 5, kerja kecil)

- Sekarang: Halaman sponsor yang terbuka untuk umum belum memuat satu pun acara, paket, atau logo.
- Usulan: Siapkan draf satu acara dan tiga paket di admin untuk disetujui pengurus, lalu terbitkan beserta proposal.
- Halaman: /sponsor. Untuk: calon sponsor dan kas METI.
- Selesai bila: Minimal satu paket berharga tampil dan formulir minat bisa memilihnya.
- Bukti: curl 29 Des 2026 ke https://direktori.metiires.or.id/api/sponsor mengembalikan {"acara":[],"paket":[],"logo":[]}.
- Perlu pemilik: Nama acara, harga, dan manfaat paket yang disetujui METI.

**3. Perpanjang KTA saat tagihan iuran ditandai lunas** (dampak 5, kerja sedang)

- Sekarang: Admin menandai tagihan lunas, tetapi masa berlaku KTA anggota tidak bertambah.
- Usulan: Aksi lunas pada tagihan juga memperpanjang KTA yang tertaut, dalam satu transaksi, memakai aturan yang sama dengan perpanjangan mandiri.
- Halaman: /admin tab iuran, /kta. Untuk: anggota dan sekretariat.
- Selesai bila: Uji integrasi: tagihan tahun berjalan ditandai lunas, KTA tertaut diperpanjang sekali; tagihan batal tidak mengubah KTA.
- Bukti: src/hak/anggota_layanan.js:68-80 (lunas hanya mengubah iuran_tagihan dan anggota_basis.iuran); bandingkan batchLunas di src/hak/iuran.js yang memperpanjang KTA.
- Perlu pemilik: Aturan untuk tagihan tahun lama: ikut memperpanjang atau tidak.

**4. Tutup tagihan otomatis saat anggota membayar iuran mandiri** (dampak 5, kerja sedang)

- Sekarang: Iuran yang lunas lewat perpanjangan mandiri tidak menutup tagihan dan tidak menandai tahun di basis, sehingga anggota bisa ditagih lagi dan kehilangan hak suara.
- Usulan: Saat iuran_bayar lunas (online atau bukti), tandai tagihan tahun terkait lunas dan isi anggota_basis.iuran.
- Halaman: /kta, /admin tab iuran, /pemungutan-suara. Untuk: anggota.
- Selesai bila: Uji: anggota bertegur membayar mandiri, tagihannya lunas dan hak suaranya kembali.
- Bukti: src/hak/iuran.js batchLunas hanya menulis iuran_bayar, kta, jejak; hilangSuara di src/hak/anggota_layanan.js:6-8 hanya melihat iuran_tagihan dan anggota_basis.iuran.

**5. Jangan tagih pelajar dengan tarif individu** (dampak 5, kerja sedang)

- Sekarang: Saat pendaftaran disetujui, jenis pelajar disimpan sebagai individu, sehingga tagihan dan perpanjangannya memakai tarif individu.
- Usulan: Simpan kategori iuran asli (pelajar, ngo, usaha kecil, usaha besar) di basis anggota dan pakai itu saat membuat tagihan dan menghitung tarif.
- Halaman: /admin tab iuran, /kta. Untuk: pelajar dan anggota badan.
- Selesai bila: Pendaftar pelajar yang disetujui ditagih tarif pelajar tanpa admin memilih ulang.
- Bukti: src/hak/pendaftaran.js:111 CASE p.jenis ... ELSE 'individu'; src/anggota_layanan.js KATEGORI_JENIS; public/data/keanggotaan.json iuran_tahunan pelajar 200000, individu 350000.
- Perlu pemilik: Daftar anggota lama yang sebenarnya pelajar, bila ada.

**6. Masukkan semua penerimaan iuran dan acara ke buku kas** (dampak 5, kerja sedang)

- Sekarang: Buku kas hanya membaca perpanjangan mandiri dan pembayaran online pendaftaran; tagihan lunas, bukti transfer pendaftaran, dan bayar acara tidak masuk.
- Usulan: Tambahkan tiga sumber itu ke gabungan baca kas dengan label sumber, tanpa menyalin baris.
- Koreksi pemeriksa: Tambahkan syarat: tagihan yang lunas karena iuran_bayar, dan penerimaan yang sudah dicatat manual, tidak dihitung ulang.
- Halaman: /admin tab kas. Untuk: bendahara.
- Selesai bila: Uji: lunas di lima jalur muncul tepat sekali di kas dan saldo bulanan cocok.
- Bukti: src/hak/kas.js konstanta SISTEM hanya iuran_bayar dan pembayaran_online; grep 'INSERT INTO kas' hanya kasCatat dan kasBalik.
- Perlu pemilik: Apakah ada penerimaan yang sudah dicatat manual dan perlu dibalik agar tidak ganda.

**7. Pilih dan pasang pengirim surel untuk anggota** (dampak 5, kerja sedang)

- Sekarang: Platform tidak mengirim surel sama sekali; pengingat dan draf buletin hanya menumpuk di antrean.
- Usulan: Pasang satu penyedia surel untuk tautan aktivasi, putusan pembayaran, pengingat yang sudah diantrekan, dan buletin mingguan.
- Halaman: seluruh alur anggota. Untuk: anggota dan sekretariat.
- Selesai bila: Satu surel uji terkirim dari antrean dan tautan berhenti berfungsi.
- Bukti: src/surel_keluar.js baris awal: 'PLATFORM INI TIDAK MENGIRIM SUREL'; cron di src/worker.js:483-485 hanya mengantrekan.
- Perlu pemilik: Pilihan penyedia, domain pengirim, dan kunci (C-08).
- Pernah diusulkan: KEPUTUSAN-METI.md C-08 dan K19

**8. Cegah masa berlaku massal menimpa iuran yang sudah dibayar** (dampak 4, kerja kecil)

- Sekarang: Tombol masa berlaku massal mengganti tanggal semua KTA, termasuk memendekkan yang sudah membayar lebih panjang dan menghidupkan yang sudah kedaluwarsa.
- Usulan: Bawaan hanya menaikkan tanggal, KTA kedaluwarsa hanya ikut bila dicentang, dan tampilkan jumlah kartu terdampak sebelum disimpan.
- Halaman: /admin tab KTA. Untuk: sekretariat dan anggota yang sudah membayar.
- Selesai bila: Uji: KTA bertanggal lebih jauh tidak berubah; layar konfirmasi menyebut jumlah kartu.
- Bukti: src/hak/kta.js:149 UPDATE kta SET berlaku_sampai = ?1 WHERE status IN ('aktif','kedaluwarsa') tanpa syarat tanggal.

**9. Masukkan provinsi pendaftar ke profil saat disetujui** (dampak 4, kerja kecil)

- Sekarang: Provinsi dan kota di formulir pendaftaran tidak disalin ke profil, sehingga anggota baru tidak muncul di daftar METI Wilayah.
- Usulan: Saat menyetujui, buat baris profil berisi kode provinsi dan kota dari pendaftaran, dan hitung daftar wilayah juga dari data keanggotaan, bukan hanya dari pilihan privasi.
- Halaman: /meti-wilayah-kelola. Untuk: pengurus METI Wilayah.
- Selesai bila: Uji: pendaftar Jawa Barat yang disetujui terlihat oleh admin wilayah Jawa Barat tanpa mengisi ulang profil.
- Bukti: src/hak/pendaftaran.js pendaftaranPutus tidak menulis profil (grep 'INSERT INTO profil' hanya di src/hak/profil.js); src/hak/wilayah_admin.js:44 menyaring p.kode_prov.
- Perlu pemilik: Apakah admin wilayah boleh melihat nama anggota yang menyembunyikan lokasinya.

**10. Tampilkan tagihan terbuka di beranda dan halaman Saya** (dampak 4, kerja kecil)

- Sekarang: Kartu iuran di halaman Saya hanya membaca perpanjangan mandiri, jadi bisa tampil lunas padahal masih ada tagihan.
- Usulan: Kartu iuran dan beranda ikut membaca tagihan: tampilkan tahun, nominal, dan jatuh tempo dengan tautan bayar.
- Halaman: /saya, beranda. Untuk: anggota.
- Selesai bila: Anggota dengan tagihan terbuka tidak pernah melihat status lunas.
- Bukti: public/saya.js memanggil /api/iuran, tidak /api/iuran-tagihan; public/saya_cocok.js:118-121; src/hak/beranda.js BERANDA_KUNCI tanpa tagihan.

**11. Kirim tautan aktivasi ke pendaftar lewat WhatsApp sekali ketuk** (dampak 4, kerja kecil)

- Sekarang: Sesudah menyetujui, admin harus menyalin tautan, membuka nomor, dan menulis pesan sendiri.
- Usulan: Tambah tombol WhatsApp di hasil persetujuan dengan nomor pendaftar dan pesan berisi tautan serta batas 72 jam.
- Halaman: /admin tab persetujuan. Untuk: sekretariat.
- Selesai bila: Sekali ketuk membuka WhatsApp dengan nomor dan pesan terisi.
- Bukti: public/admin_daftar.js:127-128 hanya kolom tautan dan tombol salin; nomor HP wajib di src/daftar.js periksaForm; BERLAKU 72 jam di src/daftar.js:11.

**12. Isi lonceng untuk admin METI Wilayah** (dampak 4, kerja kecil)

- Sekarang: Peran wilayah memutus pendaftaran, lowongan, dan acara, tetapi loncengnya tidak pernah memberi tahu.
- Usulan: Tambah antrean per provinsi untuk peran wilayah: pendaftaran, lowongan, usulan acara, dan dokumen.
- Halaman: lonceng, /meti-wilayah-kelola. Untuk: pengurus METI Wilayah.
- Selesai bila: Uji: pendaftar di provinsinya menambah angka lonceng, provinsi lain tidak.
- Bukti: src/hak/akun.js:266 TUGAS_PERAN hanya admin, super, pengurus, kurator.

**13. Umumkan otomatis saat pemungutan suara dibuka dan hampir ditutup** (dampak 4, kerja kecil)

- Sekarang: Pemilih terdaftar tidak diberi tahu bahwa pemungutan suara sedang berjalan.
- Usulan: Kabar lonceng untuk pemilih yang belum memilih saat dibuka dan 24 jam sebelum ditutup.
- Halaman: lonceng, /pemungutan-suara. Untuk: anggota pemilik hak suara.
- Selesai bila: Pemilih yang sudah memilih tidak lagi menerima kabar.
- Bukti: src/hak/akun.js tidak membaca suara_acara atau suara_pemilih; public/pemungutan-suara.js hanya daftar di halaman itu.

**14. Izinkan lowongan terbit ditutup atau diturunkan** * (dampak 4, kerja kecil)

- Sekarang: Lowongan yang sudah terbit tidak bisa ditutup pemasang maupun admin, dan yang tanpa batas tanggal tayang selamanya.
- Usulan: Tambah aksi tutup untuk pemasang dan turunkan untuk admin, serta batas bawaan (misalnya 60 hari) bila tanggal dikosongkan.
- Halaman: /kerja, /admin. Untuk: pencari kerja, organisasi pemasang.
- Selesai bila: Lowongan yang ditutup hilang dari daftar, dan uji menolak orang lain menutup lowongan bukan miliknya.
- Bukti: Satu-satunya UPDATE pada tabel lowongan ada di src/hak/kerja.js:57 dengan syarat status='menunggu'; src/kerja.js tidak punya PATCH atau DELETE lowongan (DELETE hanya untuk minat). src/hak/kerja.js:14 menampilkan batas IS NULL tanpa akhir.
- Perlu pemilik: Lama tayang bawaan

**15. Beri tahu saat ada perkenalan, peminat lowongan, atau permintaan mentor** * (dampak 4, kerja kecil)

- Sekarang: Orang yang dituju perkenalan, pemasang lowongan, dan mentor tidak mendapat tanda apa pun di lonceng.
- Usulan: Tambah tiga jenis kabar pribadi ke lonceng dengan tautan langsung ke layar jawabnya.
- Halaman: lonceng, /jejaring, /kerja. Untuk: anggota yang dihubungi.
- Selesai bila: Ketiga kejadian memunculkan kabar hanya pada akun yang dituju, dibuktikan uji.
- Bukti: src/hak/akun.js:268 (KABAR) hanya surel, ganti surel, ajuan organisasi, dan balasan pesan; perkenalan hanya ada di hitungan tugas admin/pengurus (akun.js:266). Rute /api/perkenalan/masuk, /api/kerja/:id/peminat, /api/mentor/permintaan ada tetapi harus dibuka sendiri.

**16. Tandai akun pengurus yang tidak punya jabatan aktif** * (dampak 4, kerja kecil)

- Sekarang: Peran 'pengurus' pada akun tidak berakhir bersama masa jabatan, sehingga bekas pengurus tetap punya akses dan hak pilih pengurus.
- Usulan: Tampilkan daftar akun berperan pengurus tanpa jabatan aktif di admin, dengan tombol turunkan peran (bukan otomatis).
- Halaman: /admin tab Akun atau Pengurus. Untuk: admin, keamanan organisasi.
- Selesai bila: Akun pengurus tanpa jabatan aktif muncul di daftar, dan sesudah diturunkan tidak masuk DPT pengurus.
- Bukti: src/hak/suara.js:132-134 memasukkan DPT pengurus dengan peran = 'pengurus' ATAU jabatan aktif; grep 'SET peran' di src/hak tidak menemukan penurunan peran akun saat jabatan selesai.
- Perlu pemilik: Aturan: apakah peran turun saat periode berakhir

### Alat hitung

**17. Pakai tarif sesuai daya di PLTS atap rumah /hitung** (dampak 5, kerja kecil)

- Sekarang: Daya 3.500 VA ke atas memakai tarif R-1 Rp1.444,7, bukan R-2/R-3 Rp1.699,53.
- Usulan: Pilih golongan tarif menurut daya tersambung, bukan baris rumah tangga pertama di data; tambah uji untuk 3.500 dan 6.600 VA.
- Halaman: /hitung#plts-rumah. Untuk: Pemilik rumah daya menengah dan besar.
- Selesai bila: Daya 3.500 VA menampilkan tarif 1.699,53 beserta golongannya, dan uji lulus.
- Bukti: public/hitung/alat/plts-rumah.js (isian tarif memakai tarif.find 'rumah tangga'); baris pertama plts_atap_hitung.json adalah R-1 1.300 VA. Dijalankan dengan node: daya 3500 dan 6600 memberi tarif 1444.7; hemat 3.500 VA tampil Rp375.692, dengan tarif R-2 sekitar Rp442.000.

**18. Betulkan tarif pabrik di kalkulator PLTS industri** (dampak 5, kerja kecil)

- Sekarang: Alat 'PLTS atap industri' memakai tarif P-2 (kantor pemerintah) Rp1.522,88 sehingga penghematan pabrik terlalu besar sekitar 37%.
- Usulan: Sediakan pilihan I-3 dan I-4 dari data tarif yang sudah ada di repo, dengan I-3 sebagai bawaan, dan hapus catatan bahwa tarif industri belum ada.
- Halaman: /alat?a=B02. Untuk: Pabrik.
- Selesai bila: Bawaan B02 memakai tarif I-3 bersumber dan balik modal berubah sesuai.
- Bukti: public/alat/surya.js B02; hitung_asumsi.json sudah punya tarif_i3 1114.74 dan tarif_i4 996.74. Node, isian bawaan: hemat/bulan Rp159,1 juta (balik 6,2 th) vs Rp116,5 juta (8,7 th) dengan tarif I-3.

**19. Hapus batas kapasitas PLTS atap sebesar daya tersambung** (dampak 5, kerja sedang)

- Sekarang: Dua kalkulator memotong ukuran panel sebesar daya tersambung, padahal data situs sendiri menyatakan batas itu sudah dihapus Permen ESDM 2/2024.
- Usulan: Jadikan batas daya pilihan yang mati secara bawaan (atau sekadar peringatan), dan betulkan komentar serta pesan yang menyebut 100%.
- Halaman: /hitung#plts-rumah, /hitung#plts-usaha, /alat?a=B01, B02. Untuk: Calon pemasang PLTS atap.
- Selesai bila: Ukuran sistem mengikuti kebutuhan dan atap; aturan yang ditampilkan sama di semua kalkulator.
- Bukti: public/hitung/rumus/plts-rumah.js baris kepala: 'Permen ESDM 2/2024: paling tinggi 100%'; public/data/plts_atap_hitung.json aturan.butir: 'tidak lagi dibatasi sebesar daya tersambung'; public/inti/plts_atap_rumus.js tetap memotong kWp dengan dayaVA.
- Perlu pemilik: Cocokkan Pasal 12 ke naskah resmi (data masih berstatus belum dicocokkan).

**20. Samakan asumsi PLTS rumah antara /alat dan /hitung** (dampak 5, kerja sedang)

- Sekarang: Isian yang sama (tagihan Rp1 juta, 3.500 VA, Jawa Barat) memberi hasil yang jauh berbeda di dua kalkulator.
- Usulan: Satu berkas asumsi (hitung_asumsi.json) dipakai /alat, /hitung, dan /peluang; umur, diskonto, tarif, harga panel, dan porsi pakai sendiri diambil dari sana.
- Halaman: /alat, /hitung, /peluang. Untuk: Semua pemakai kalkulator.
- Selesai bila: Uji membandingkan keluaran kedua alat untuk isian sama dan selisihnya nol atau dijelaskan di layar.
- Bukti: Node: /alat B01 hemat Rp493.416 per bulan, balik 10,0 tahun; /hitung plts-rumah Rp375.692, balik 13,8 tahun. Umur PLTS 25 (alat_asumsi, plts_atap_hitung) vs 27 (hitung_asumsi); diskonto 8 vs 10.

**21. Daya tersambung B01 ikut berubah saat golongan diganti** (dampak 4, kerja kecil)

- Sekarang: Ganti golongan ke R-3 6.600 VA, isian daya tetap 1.300 VA sehingga panel dipotong jadi 1,3 kWp.
- Usulan: Tandai medan daya agar mengikuti pilihan golongan (ikut: 'gol') dan hitung bawaannya dari golongan terpilih.
- Halaman: /alat?a=B01. Untuk: Rumah daya besar.
- Selesai bila: Memilih golongan mengisi daya yang sesuai dan ada uji.
- Bukti: public/alat/surya.js B01: daya bawaan dayaVA(tarifRumah(D)[0]), tanpa 'ikut'. Node: gol R-3, tagihan 3 juta memberi daya 1300, kwp 1.3, catatan dibatasi_daya.

**22. Pakai nilai kalor batu bara Indonesia di hitungan emisi produk** (dampak 4, kerja kecil)

- Sekarang: Alat emisi per ton produk memakai 25,8 GJ/ton, sedangkan data situs memakai 21,1 GJ/ton, sehingga emisi batu bara terlalu tinggi sekitar 22%.
- Usulan: Ambil nilai kalor dan faktor emisi batu bara dari hitung_asumsi.json dan buka isian nilai kalor untuk batu bara mutu lain.
- Halaman: /alat?a=B23. Untuk: Eksportir yang menyiapkan CBAM.
- Selesai bila: B23 memakai angka yang sama dengan /hitung dan pemakai bisa mengisi nilai kalor sendiri.
- Bukti: public/inti/alat_rumus.js BAHAN_BAKAR.batubara gj 25.8, ef 94.6; hitung_asumsi.json nilai_kalor_batubara 21.1 GJ/ton, faktor_emisi_batubara 92.1.

**23. Jarak sambungan di cek lokasi diukur ke gardu** (dampak 4, kerja kecil)

- Sekarang: Jarak ke saluran transmisi dipakai untuk skor dan taksiran biaya, padahal saluran tegangan tinggi tidak bisa disambung tanpa gardu.
- Usulan: Pakai jarak gardu sebagai bawaan taksiran biaya dan skor; saluran ditampilkan sebagai info tambahan dengan catatan perlu gardu baru.
- Halaman: /cek-lokasi. Untuk: Pengembang.
- Selesai bila: Titik dekat saluran tetapi jauh dari gardu tidak lagi mendapat skor jaringan penuh.
- Bukti: public/cek-lokasi.js jaringanDi: km = Math.min(gardu.km, saluran.km), lalu dipakai skorLokasi dan isian clIkKm.

**24. Teruskan hasil cek lokasi ke alat hitung** (dampak 4, kerja kecil)

- Sekarang: Sesudah memeriksa titik, pemakai harus mengetik ulang provinsi, hasil surya, dan jarak di kalkulator.
- Usulan: Tambah tombol 'Hitung proyek di titik ini' ke /hitung#plts-darat, pltb, dan lainnya dengan provinsi, PVOUT, dan jarak jaringan terisi di alamat.
- Koreksi pemeriksa: Bawa provinsi ke semua alat; jarak jaringan hanya ke plts-darat; angin/elevasi ke pltb; jangan isikan PVOUT ke gti tanpa konversi.
- Halaman: /cek-lokasi. Untuk: Pengembang dan pemda.
- Selesai bila: Klik dari hasil titik membuka kalkulator dengan angka titik itu.
- Bukti: public/cek-lokasi.js tidak punya satu pun tautan /hitung atau /alat (grep); /hitung sudah membaca isian dari alamat (hitung/nalar.js keAlamat).

**25. Tampilkan sisa kuota PLTS atap di kalkulator** (dampak 4, kerja kecil)

- Sekarang: Kalkulator hanya menulis 'tunduk pada kuota' tanpa angka wilayah pemakai, padahal datanya sudah ada.
- Usulan: Ambil data/plts_atap.json dan tampilkan kuota tahun berjalan untuk wilayah provinsi terpilih di hasil PLTS atap, plus langkah bila habis.
- Koreksi pemeriksa: Data kuota sudah tampil di /peluang dan pelacak; yang belum ada hanya angkanya di hasil kalkulator.
- Halaman: /hitung#plts-rumah, plts-usaha, /alat?a=B01. Untuk: Calon pemasang.
- Selesai bila: Hasil menyebut wilayah, tahun, MW kuota, dan sumber.
- Bukti: public/data/plts_atap.json baris: Jamali 2025 225 MW, 2026 160 MW; hanya dipakai peluang.js; hitung/rumus/plts-rumah.js hanya menambah 'ingat.kuota' tanpa angka.

### Data

**26. Jalankan ulang laporan kesegaran data tiap kali bot berjalan** (dampak 5, kerja kecil)

- Sekarang: Laporan kesegaran membeku di 8 November sehingga berita yang dipanen 24 Desember pun akan tampil basi.
- Usulan: Jadwalkan pembangun kesegaran.json (riwayat.mjs) di data/rangkai.json dan ambil tanggal dari berkas data terbaru.
- Halaman: /data, /admin. Untuk: semua pembaca dan admin.
- Selesai bila: Tanggal panen di /data sama dengan dibangun_pada berkasnya dan dijaga uji
- Bukti: public/data/kesegaran.json: semua dataset dibangun 11-07/11-08; berita.json dibangun 2026-12-24; cakupan_panen.json:157 'skrip ada tetapi tidak terjadwal'; inti/kesegaran.js menghitung umur saat tampil (51 hari)

**27. Nyalakan bot panen dan pasang kunci sumber** (dampak 5, kerja kecil)

- Sekarang: Jadwal panen sudah ditulis tetapi belum pernah berjalan di GitHub, jadi data tidak diperbarui sendiri.
- Usulan: Ikuti lima langkah Menyalakan bot, pasang EMBER_KUNCI dan COMTRADE_KUNCI, lalu tinjau PR harian pertama.
- Halaman: semua halaman data. Untuk: semua pengguna.
- Selesai bila: Workflow panen harian sukses sekali dan PR data ditinjau
- Bukti: docs/perencanaan/PANEN-BERKALA.md bagian 'Menyalakan bot': 'Workflow belum pernah diuji di GitHub'
- Perlu pemilik: Variabel BOT_AKTIF, secrets, dan izin Actions membuat PR
- Pernah diusulkan: PANEN-BERKALA.md, Menyalakan bot

**28. Sertakan status dan sumber di unduhan CSV** (dampak 5, kerja kecil)

- Sekarang: Pembuat CSV membuang kolom bersarang, sehingga realisasi RUED, penyelenggara dan lokasi lelang, serta sumber pendanaan hilang.
- Usulan: Ratakan kolom objek di keCsv (nilai, teks id, nama sumber dan URL) alih-alih membuangnya, dengan uji per dataset utama.
- Halaman: /data. Untuk: peneliti, wartawan, pemda.
- Selesai bila: Kolom itu ada di CSV dan uji menolak kolom penting yang hilang
- Bukti: node memanggil keCsv (public/data_unduh.js): header rued tanpa 'realisasi', lelang tanpa 'penyelenggara' dan 'lokasi', pendanaan tanpa 'sumber', proyek_terpadu tanpa 'status_sumber'

**29. Buat proyek, lembaga, dan regulasi bisa diperbarui otomatis** (dampak 5, kerja besar)

- Sekarang: Tiga data inti hanya bisa dibangun dari folder data-panen lokal, sehingga bot selalu melewatinya dan datanya menua.
- Usulan: Simpan masukan potret yang aman di penyimpanan yang bisa dibaca runner (R2 tertutup) atau ubah potret agar memperbarui dari panen tambahan.
- Halaman: /proyek, /direktori, /regulasi. Untuk: semua pengguna data.
- Selesai bila: Satu putaran bot bulanan menghasilkan PR berisi perubahan proyek atau regulasi
- Bukti: data/cakupan_panen.json:185,225,237 (organisasi, proyek, regulasi: 'mensyaratkan data-panen, selalu dilewati di runner'); proyek.json dibangun 2026-11-08
- Perlu pemilik: Izin menaruh masukan panen di R2 dan kredensial di GitHub

**30. Lengkapi tarif listrik triwulan IV 2026 dan siapkan 2027** (dampak 4, kerja kecil)

- Sekarang: Data tarif berhenti di 30 September 2026, padahal hari ini 29 Desember dan triwulan baru mulai 1 Januari.
- Usulan: Tambah baris triwulan IV 2026 dan I 2027 dari pengumuman ESDM di dataset tarif, dan beri uji yang gagal bila triwulan berjalan belum ada.
- Koreksi pemeriksa: Hanya tarif_harga.json yang tertinggal. Samakan dengan data Q4 yang sudah ada di repo, tambah uji triwulan berjalan, dan isi 2027 sesudah diumumkan.
- Halaman: /investasi#biaya. Untuk: warga, pelaku usaha, pengembang PLTS atap.
- Selesai bila: Tarif triwulan berjalan ada beserta tautan keputusan dan uji kedaluwarsa hijau
- Bukti: public/data/tarif_harga.json: berlaku_sampai terbaru 2026-09-30 (tl_2026q3_*); data/cakupan_panen.json: jadwal mingguan, basi_hari 45

**31. Tampilkan tabel tarif listrik terbaru di halaman biaya** (dampak 4, kerja kecil)

- Sekarang: Dataset tarif per golongan tidak dibaca skrip layar mana pun, sedangkan grafik tarif di halaman biaya hanya memakai seri lama.
- Usulan: Tambah tabel tarif berlaku per golongan (dengan masa berlaku dan dasar hukum) di bagian pasar listrik dari tarif_harga.json.
- Koreksi pemeriksa: Ganti atau tambah kolom tarif berlaku (periode dan dasar hukum) di tabel golongan; grafik triwulanan sudah mutakhir.
- Halaman: /investasi#biaya. Untuk: warga, pelaku usaha, wartawan.
- Selesai bila: Pembaca melihat tarif Rp per kWh golongannya beserta periode berlaku
- Bukti: grep 'tarif_harga' di public/*.js, public/inti, public/analisis: kosong; public/pasar_listrik.js:34-35 memakai pasar_listrik.json; grafik memakai indeks tahun 2024

**32. Isi kolom dicabut dan diubah di unduhan regulasi** (dampak 4, kerja kecil)

- Sekarang: Kolom dicabut_oleh, diubah_oleh, mencabut, dan mengubah kosong di semua 492 aturan, sedangkan hubungannya tersimpan di kolom lain yang dibuang CSV.
- Usulan: Saat potret, turunkan empat kolom itu dari ikatan dan diikat_oleh sehingga JSON dan CSV sama-sama terisi.
- Halaman: /regulasi, /data. Untuk: pengembang, peneliti, hukum.
- Selesai bila: Aturan berstatus dicabut yang punya pasangan menampilkan pencabutnya di CSV
- Bukti: public/data/regulasi.json: isian 0 untuk empat kolom; ikatan 145 baris, diikat_oleh 151; CSV header memuat kolom kosong itu

**33. Perbaiki tanggal pada teks kutipan yang dibuat otomatis** (dampak 4, kerja kecil)

- Sekarang: Untuk 616 berkas tanpa tanggal bangun, kutipan memakai tanggal akses seolah itu tanggal dan tahun terbit data.
- Usulan: Isi tanggal bangun di katalog, dan bila tetap tidak ada tulis 'tanggal data tidak diketahui' dalam kutipan.
- Halaman: /data. Untuk: peneliti, wartawan.
- Selesai bila: Kutipan tidak pernah memakai tanggal akses sebagai tanggal terbit, dijaga uji
- Bukti: public/data_unduh.js bahanSitasi: tgl = b.dibangun // akses; katalog_data.json: 616 berkas tanpa 'dibangun'

**34. Gabungkan proyek yang tercatat dua kali** (dampak 4, kerja kecil)

- Sekarang: Pemeriksa konsistensi menemukan 8 pasang proyek ganda, sehingga jumlah dan kapasitas bisa terhitung dua kali.
- Usulan: Putuskan tiap pasang di berkas koreksi proyek (gabung atau bedakan) dan jadikan duplikat baru sebagai kegagalan uji.
- Koreksi pemeriksa: Putuskan dua pasang (pj_0002/0003, pj_0276/0277) dan jalankan pemeriksaan duplikat pada proyek_terpadu, bukan proyek.json.
- Halaman: /proyek. Untuk: investor, peneliti.
- Selesai bila: Daftar duplikat kosong dan angka kunci dihitung ulang
- Bukti: public/data/konsistensi.json 'duplikat': PLTB Banten pj_0002/0003, PLTA Musi pj_0067/gem, Saguling, Balambano, Larona, Lau Renun, BESS, PLTS Bali Timur
- Pernah diusulkan: RANCANGAN-LENGKAP tahap 2 (gabung proyek ganda)

**35. Jelaskan satu angka resmi untuk jumlah proyek** (dampak 4, kerja kecil)

- Sekarang: Jumlah proyek tampil berbeda: 515 di angka kunci, 548 di daftar proyek, dan 572 di ringkasan terpadu.
- Usulan: Tetapkan satu definisi untuk angka utama dan tulis di sampingnya apa yang dihitung dan dikeluarkan oleh tiap angka lain.
- Koreksi pemeriksa: Tampilkan definisi 515 dan 572 di samping angkanya (atau satukan); rincian 572 terhadap 548 sudah ada di proyek_rekon.
- Halaman: /, /proyek, /data. Untuk: wartawan, investor.
- Selesai bila: Tiap angka jumlah proyek menyebut definisinya atau sama, dijaga uji konsistensi
- Bukti: angka_kunci.json proyek_terlacak 515; proyek.json jumlah 548; proyek_terpadu.json ringkasan jumlah 572, baris 590

### Mesin, keamanan, dan jangkauan

**36. Perbaiki pemantau harian yang selalu merah karena harapan usang** (dampak 5, kerja kecil)

- Sekarang: pantau.yml masih mengharapkan alamat / menjawab 302, padahal beranda kini publik (200), sehingga gagal tiap hari dan gangguan asli akan diabaikan.
- Usulan: Ganti harapan / menjadi 200 dan tambahkan satu halaman terkunci (misalnya /direktori 302) untuk memeriksa gerbang. Tambah uji yang mencocokkan daftar ini dengan uji asap live.
- Halaman: .github/workflows/pantau.yml. Untuk: Pemilik dan pengelola situs.
- Selesai bila: Jalan pantau berikutnya hijau dan uji gagal bila harapan status tidak cocok dengan perilaku Worker.
- Bukti: gh run view 52423288730: '/ 200 (harap 302)'; 4 jalan pantau terakhir yang saya lihat semuanya failure; .github/workflows/pantau.yml

**37. Nyalakan cadangan harian basis data yang masih mati** (dampak 5, kerja kecil)

- Sekarang: Semua jalan cadangan-d1 dilewati karena variabel CADANGAN_AKTIF dan rahasia belum dipasang, jadi belum ada salinan data anggota di luar D1.
- Usulan: Buat bucket cadangan, pasang rahasia dan CADANGAN_AKTIF=true, jalankan sekali, lalu latih pulih ke pratinjau.
- Halaman: .github/workflows/cadangan-d1.yml. Untuk: Semua anggota dan pengurus.
- Selesai bila: Ada objek cadangan di R2 dan satu latihan pulih tercatat dengan jumlah baris cocok.
- Bukti: gh run list cadangan-d1: 6 dari 6 skipped; gh variable list dan gh secret list kosong; OPERASIONAL.md bagian (g) butir 1
- Perlu pemilik: Token Cloudflare, id akun, bucket R2 cadangan
- Pernah diusulkan: RANCANGAN-BERIKUTNYA.md nomor 1

**38. Tayangkan hanya sesudah uji lulus** (dampak 5, kerja kecil)

- Sekarang: Tiap dorongan ke main langsung tayang lewat Workers Builds tanpa menunggu uji, sementara uji di main lebih sering merah.
- Usulan: Aktifkan rilis.yml (RILIS_AKTIF) dan putus Workers Builds, sesuai langkah yang sudah tertulis.
- Koreksi pemeriksa: Sudah ada gerbang lokal pre-push untuk uji node; yang tidak ada adalah gerbang CI sebelum tayang, termasuk uji peramban. Hitungan 40 jalan terakhir di main sekarang 24 gagal, 15 lulus.
- Halaman: .github/workflows/rilis.yml. Untuk: Semua pengguna.
- Selesai bila: Commit dengan uji merah tidak pernah sampai ke produksi.
- Bukti: OPERASIONAL.md bagian (a); rilis.yml selalu skipped; 40 jalan uji terakhir di main: 23 gagal, 15 lulus
- Perlu pemilik: Rahasia Cloudflare dan memutus koneksi git di dasbor

**39. Pasang pemantau dari luar tiap beberapa menit** (dampak 4, kerja kecil)

- Sekarang: Pemeriksaan situs hanya sekali sehari, menumpang panen-harian, jadi gangguan siang hari baru diketahui dari laporan orang.
- Usulan: Pakai Health Check Cloudflare atau layanan pemantau gratis ke /api/status setiap 5 menit dengan pemberitahuan surel.
- Halaman: /api/status. Untuk: Semua pengguna.
- Selesai bila: Gangguan buatan di pratinjau memicu pemberitahuan kurang dari 10 menit.
- Bukti: pantau.yml hanya workflow_run dari panen-harian; OPERASIONAL.md bagian (g) butir 2 menyebutnya belum dinyalakan
- Perlu pemilik: Pilih layanan pemantau dan alamat penerima
- Pernah diusulkan: INFRASTRUKTUR.md bagian 4 (pemantau.yml)

**40. Buka beranda, daftar, sponsor, dan langganan untuk mesin pencari** (dampak 4, kerja kecil)

- Sekarang: robots.txt melarang seluruh situs, termasuk halaman yang memang publik untuk menarik anggota.
- Usulan: Izinkan hanya /, /daftar, /sponsor, /langganan, sisanya tetap dilarang, dan tambah canonical serta hreflang di halaman itu.
- Halaman: /, /daftar, /sponsor, /langganan. Untuk: Calon anggota dan sponsor.
- Selesai bila: robots.txt mengizinkan empat halaman itu dan uji memastikan halaman terkunci tetap dilarang.
- Bukti: curl live robots.txt: User-agent * Disallow /; keempat jalur ada di PUBLIK src/worker.js
- Perlu pemilik: Keputusan bahwa halaman publik boleh terindeks

### Pengalaman pemakai

**41. Perbaiki pencarian agar huruf Mandarin tidak terbuang** (dampak 5, kerja kecil)

- Sekarang: Fungsi penyeragam teks pencarian membuang semua huruf Mandarin, sehingga pencarian berbahasa Mandarin selalu kosong.
- Usulan: Ubah norm di inti/cari_rumus.js agar mempertahankan semua huruf dan angka (\p{L}\p{N}) dan cocokkan teks Mandarin sebagai potongan kata. Samakan fungsi serupa di direktori.js dan inti/tautan.js, lalu tambah uji.
- Halaman: /cari dan palet cari di semua halaman. Untuk: Pemakai berbahasa Mandarin.
- Selesai bila: Uji membuktikan kueri Mandarin menghasilkan hasil dan kueri yang tidak ada tetap kosong.
- Bukti: public/inti/cari_rumus.js:2; dijalankan dengan node: norm("地热")="", norm("光伏")="", norm("Cirata 光伏电站")="cirata"

**42. Buka jalur keberatan dan hapus data untuk orang tanpa akun** * (dampak 5, kerja sedang)

- Sekarang: Orang yang namanya dimuat di direktori tetapi bukan anggota tidak punya cara meminta koreksi atau penghapusan, karena semua halaman di balik login.
- Usulan: Buat formulir publik (bisa menumpang halaman privasi) untuk koreksi atau hapus data, yang masuk antrean admin dan berujung pada daftar tolak D14.
- Halaman: /masuk atau halaman privasi publik, antrean /admin. Untuk: tokoh dan pakar yang tercantum, sekretariat METI.
- Selesai bila: Tamu bisa mengirim permintaan, admin memprosesnya, dan nama yang disetujui keluar hilang pada terbit berikutnya, dengan uji yang menolak spam berlebih.
- Bukti: public/data/orang.json berisi 468 orang dan pakar_riset.json 250 (dihitung dengan python). KEPUTUSAN-METI.md:60 (D14) menyebut 'nama yang diminta keluar', tetapi daftar itu hanya dibaca pipa dari berkas lokal data-panen/orang/daftar-tolak-calon.jsonl (scripts/pipa/katalog_data.mjs:71). Grep 'keberatan/hapus data saya/takedown' di HTML publik tidak menemukan formulir.
- Perlu pemilik: Alamat atau penanggung jawab privasi dan batas waktu jawab (KEAMANAN-PRIVASI KP-1)
- Pernah diusulkan: docs/perencanaan/KEAMANAN-PRIVASI.md §3.3 (hak subjek: 'surel privasi atau tombol')

**43. Tampilkan tur pengenalan di halaman pertama sesudah masuk** (dampak 4, kerja kecil)

- Sekarang: Anggota baru diarahkan ke /saya, padahal tur pertama hanya dipasang di beranda sehingga sering tidak pernah terlihat.
- Usulan: Panggil pasangTur juga di /saya (atau dari kepala halaman untuk akun yang belum pernah tur).
- Halaman: /saya. Untuk: Anggota baru.
- Selesai bila: Akun baru yang masuk pertama kali melihat tur sekali, di halaman mana pun ia mendarat.
- Bukti: public/masuk.js:26 (tujuan bawaan /saya); grep pasangTur: hanya dipanggil di public/beranda.js:236

**44. Beritahu pendaftar bila unggah foto gagal dan sediakan unggah ulang** (dampak 4, kerja kecil)

- Sekarang: Kegagalan unggah foto atau logo saat daftar ditelan diam-diam dan halaman lacak tidak menyediakan unggah ulang.
- Usulan: Periksa status jawaban unggah, tampilkan pesan bila gagal, dan tambah tombol unggah foto di halaman lacak selama status masih menunggu.
- Halaman: /daftar, /daftar/lacak. Untuk: Pendaftar anggota dan sekretariat.
- Selesai bila: Unggah yang ditolak server memunculkan pesan dan bisa diulang dari halaman lacak.
- Bukti: public/daftar.js:136 (.catch(() => {}) dan jawaban tidak diperiksa); fungsi lacak di daftar.js:145 hanya menyediakan unggah bukti bayar

**45. Simpan isian formulir daftar sebagai draf** (dampak 4, kerja kecil)

- Sekarang: Formulir empat langkah hilang seluruhnya bila halaman dimuat ulang atau ponsel menutup tab.
- Usulan: Simpan isian teks ke sessionStorage tiap ganti langkah, pulihkan saat dibuka lagi, dan hapus sesudah terkirim.
- Halaman: /daftar. Untuk: Calon anggota, terutama di ponsel.
- Selesai bila: Muat ulang di langkah 3 mengembalikan isian dan langkah yang sama.
- Bukti: public/daftar.js tidak memakai penyimpanan atau beforeunload; grep beforeunload hanya kelola-halaman.js, media_tulis.js, persuratan.js, sekretariat_laporan.js

**46. Taruh saran untuk diikuti di atas bagi anggota baru** (dampak 4, kerja kecil)

- Sekarang: Anggota yang belum mengikuti apa pun melihat deretan bagian kosong dahulu, sedangkan saran ada paling bawah.
- Usulan: Bila jumlah diikuti nol, susun profil, saran ikuti, lalu kabar; sesudah itu urutan seperti sekarang.
- Halaman: /saya. Untuk: Anggota baru.
- Selesai bila: Akun baru melihat saran ikuti di layar pertama sampai kedua di ponsel.
- Bukti: public/saya.js:240 urutan render, seksiSaran() terakhir

## Gelombang 2: penyempurnaan yang langsung terasa

### Keanggotaan dan organisasi

**47. Terbitkan KTA sekaligus saat pendaftaran lunas disetujui** (dampak 4, kerja sedang)

- Sekarang: Sesudah disetujui, anggota baru belum punya KTA dan harus mencari namanya sendiri lalu menunggu persetujuan kedua.
- Usulan: Bila pendaftaran lunas, terbitkan KTA aktif setahun untuk akun itu; bila belum lunas, buat klaim tertunda otomatis.
- Halaman: /admin tab persetujuan, /kta. Untuk: anggota baru dan sekretariat.
- Selesai bila: Anggota yang baru mengaktifkan akun langsung melihat kartunya di /kta.
- Bukti: grep 'INSERT INTO kta' tidak ada di src/hak/pendaftaran.js; anggota memakai POST /api/kta/klaim (src/kta.js).
- Perlu pemilik: Masa berlaku awal dan jenis KTA untuk tiap kategori pendaftaran.

**48. Buka perpanjangan mandiri untuk anggota badan usaha dan organisasi** (dampak 4, kerja sedang)

- Sekarang: Hanya KTA individu dan utama yang bisa membayar sendiri; anggota perusahaan, koperasi, dan NGO tidak bisa.
- Usulan: Ambil tarif dari kategori iuran yang tersimpan per anggota, sehingga KTA jenis biasa punya tarif pasti.
- Halaman: /kta. Untuk: anggota badan.
- Selesai bila: Anggota usaha kecil melihat tarifnya dan bisa mengunggah bukti atau bayar online.
- Bukti: src/hak/iuran.js:6-8 JENIS_IURAN hanya individu dan utama, komentar menyebut 'biasa' tidak bisa memperpanjang sendiri.
- Perlu pemilik: Pemetaan anggota badan lama ke NGO, usaha kecil, atau usaha besar.

**49. Buat surat tagihan dan kuitansi cetak untuk tagihan iuran** (dampak 4, kerja sedang)

- Sekarang: Anggota badan yang ditagih tidak bisa mengunduh surat tagihan atau kuitansi untuk bagian keuangannya.
- Usulan: Tambahkan tampilan cetak surat tagihan bernomor dan kuitansi lunas dengan terbilang, memakai ulang kuitansi yang sudah ada di perpanjangan mandiri.
- Halaman: /kta, /admin tab iuran. Untuk: anggota badan dan bendahara.
- Selesai bila: Tagihan terbuka bisa dicetak, tagihan lunas punya kuitansi bernomor.
- Bukti: public/iuran_layar.js punya bukaBukti (kuitansi) hanya untuk iuran_bayar; grep kuitansi/bukti-bayar di public/keanggotaan_umum.js kosong.
- Perlu pemilik: Nama, alamat, dan penanda tangan yang tercetak.

**50. Lengkapi antrean kerja di lonceng admin** (dampak 4, kerja sedang)

- Sekarang: Bukti iuran, tagihan, klaim KTA, lowongan, usulan acara, minat sponsor, ajakan mitra, laporan diskusi, dan permintaan arsip tidak diberi tahu.
- Usulan: Tambahkan hitungan tiap antrean itu dengan tautan ke tabnya.
- Halaman: lonceng, /admin. Untuk: sekretariat.
- Selesai bila: Tiap antrean baru menaikkan angka lonceng admin.
- Bukti: src/hak/akun.js:250-260 TUGAS hanya 9 jenis; 'bukti' hanya pendaftaran_bukti.

**51. Beri tahu anggota saat pembayaran atau pengajuannya diputus** (dampak 4, kerja sedang)

- Sekarang: Putusan bukti bayar, klaim KTA, lowongan, dan bayar acara tidak muncul sebagai kabar ke pengaju.
- Usulan: Tambah butir kabar pribadi untuk putusan tersebut beserta alasan bila ditolak.
- Halaman: lonceng, /kta. Untuk: anggota.
- Selesai bila: Bukti ditolak muncul di lonceng pemiliknya dalam satu muat halaman.
- Bukti: src/hak/akun.js:268-273 KABAR hanya surel, ganti surel, ajuan lembaga, balasan pesan.

**52. Beri tahu penerima disposisi, tugas, dan penunjukan perwakilan** (dampak 4, kerja sedang)

- Sekarang: Orang yang diberi disposisi surat, tugas ruang kerja, atau ditunjuk mewakili hanya tahu bila membuka halamannya sendiri.
- Usulan: Tambah kabar lonceng untuk ketiganya, termasuk yang tenggatnya tinggal dua hari.
- Halaman: lonceng, /persuratan, /ruang-kerja, /sekretariat. Untuk: pengurus dan sekretariat.
- Selesai bila: Disposisi baru muncul di lonceng penerima; surat rahasia tidak membocorkan perihal.
- Bukti: src/hak/akun.js TUGAS dan KABAR tidak menyebut disposisi, tugas, atau perwakilan; rute ada di src/persuratan.js:305-324 dan src/sekretariat.js perwakilan.

**53. Tambahkan kartu 'Yang menunggu Anda' di beranda** (dampak 4, kerja sedang)

- Sekarang: Beranda anggota hanya memuat KTA, tenggat konsultasi, perkenalan, dan lembaga, sehingga sedikit alasan kembali tiap minggu.
- Usulan: Satu kartu berisi acara terdaftar minggu ini, undangan belum dijawab, pemungutan suara terbuka, tugas, dan tagihan.
- Halaman: beranda. Untuk: anggota.
- Selesai bila: Tiap butir menaut ke tindakannya; tanpa butir kartu tidak tampil.
- Bukti: src/hak/beranda.js:13 kunci anggota = peran, kta, tenggat, perkenalan_masuk, org.

**54. Kirim pengingat juga untuk pendaftar acara biasa** (dampak 4, kerja sedang)

- Sekarang: Pengingat H-7 dan H-1 hanya untuk ruang acara; pendaftar acara di kalender dan usulan anggota tidak diingatkan.
- Usulan: Perluas pengingat ke event_daftar dan sediakan berkas kalender untuk tiap acara yang didaftari.
- Koreksi pemeriksa: Hapus bagian 'sediakan berkas kalender'; cukup perluas pengingat ke pendaftar event_daftar di luar ruang acara.
- Halaman: /event, /kalender. Untuk: peserta acara.
- Selesai bila: Uji: pendaftar acara besok mendapat satu pengingat di situs.
- Bukti: src/hak/pengingat.js SIAPA seluruhnya membaca acara_ruang dan acara_undangan; tidak membaca event_daftar.

**55. Izinkan pembuat acara mencatat kehadiran dan menutup acaranya** (dampak 4, kerja sedang)

- Sekarang: Anggota yang membuat acara tidak bisa mencatat hadir, sehingga pesertanya tidak mendapat sertifikat tanpa bantuan admin.
- Usulan: Beri pembuat acara yang sudah tayang hak pindai tiket dan tutup acara untuk acaranya sendiri.
- Halaman: /buat-event, /event. Untuk: penyelenggara dan peserta.
- Selesai bila: Uji: pembuat bisa mencatat hadir acaranya, ditolak untuk acara orang lain.
- Bukti: src/event.js rute hadir: selain admin ditolak bila id tidak diawali 'ruang-'; rute tutup hanya ADM.
- Perlu pemilik: Apakah sertifikat acara anggota boleh terbit tanpa tinjauan METI.

**56. Buat siaran pers bisa dibaca wartawan tanpa login** (dampak 4, kerja sedang)

- Sekarang: Siaran pers dibuat untuk publik, tetapi halamannya hanya terbuka bagi pemilik akun.
- Usulan: Buka daftar dan isi siaran pers terbit (bukan komentar) untuk tamu, dengan judul dan gambar pratinjau untuk dibagikan.
- Halaman: /siaran-pers. Untuk: wartawan, publik, bidang komunikasi.
- Selesai bila: Tautan siaran terbuka di jendela penyamaran; halaman lain tetap meminta masuk.
- Bukti: src/worker.js:171 pola PUBLIK tidak memuat siaran-pers; public/siaran-pers.html ada.
- Perlu pemilik: Izin membuka halaman tanpa login (D19).

**57. Beri tahu peserta saat acara dibatalkan atau jadwal berubah** * (dampak 4, kerja sedang)

- Sekarang: Peserta yang sudah mendaftar atau menyatakan hadir tidak dikabari saat acara dibatalkan, pindah jam, atau pindah tempat.
- Usulan: Saat status menjadi batal atau waktu/tempat berubah, buat kabar di lonceng (dan antrean WA bagi yang setuju), serta kirim STATUS:CANCELLED di kalender langganan.
- Halaman: /acara, /kalender, lonceng. Untuk: peserta acara, panitia.
- Selesai bila: Uji integrasi: membatalkan atau menggeser acara membuat satu kabar per peserta, tanpa dobel.
- Bukti: src/hak/pengingat.js:7 hanya memilih acara 'dikonfirmasi' atau 'berlangsung'; src/hak/ruang_acara.js:90-104 hanya mengulang pengingat; KABAR di src/hak/akun.js:268 tidak memuat acara; grep 'STATUS:CANCEL' di src kosong.

**58. Tambah tombol minta foto diturunkan di galeri** * (dampak 3, kerja kecil)

- Sekarang: Orang yang wajahnya ada di album tidak punya tombol untuk meminta foto itu diturunkan; hanya admin yang bisa menghapus.
- Usulan: Di tampilan foto besar, sediakan 'Minta diturunkan' dengan alasan singkat; foto masuk antrean admin dan bisa disembunyikan sementara.
- Halaman: /galeri. Untuk: peserta acara yang terfoto.
- Selesai bila: Anggota bisa mengajukan, admin melihatnya di antrean, dan foto yang disembunyikan tidak dikirim server.
- Bukti: src/galeri_album.js:110 hanya punya DELETE /api/admin/galeri/foto/:id; grep 'turunkan/keberatan/takedown/koreksi/lapor' di public/galeri*.js dan src/galeri_album.js kosong.

**59. Sediakan berita acara hasil pemungutan suara yang bisa dicetak** * (dampak 3, kerja kecil)

- Sekarang: Hasil pemilihan hanya tampil di layar, tanpa dokumen untuk arsip atau tanda tangan.
- Usulan: Tambah tampilan cetak berisi DPT, partisipasi, kuorum, perolehan, waktu, dan kolom tanda tangan penyusun serta pengesah.
- Halaman: /pemungutan-suara. Untuk: panitia pemilihan, sekretariat, anggota.
- Selesai bila: Sesudah acara selesai, tombol cetak menghasilkan satu dokumen tanpa data kertas suara per orang.
- Bukti: grep 'cetak/print/csv/unduh' di public/admin_suara.js, pemungutan-suara.js, dan pemungutan-suara.html kosong; hasil dirender hanya oleh hasilHtml (public/pemungutan-suara.js:33).
- Perlu pemilik: Susunan penanda tangan berita acara

### Alat hitung

**60. Jangan hitung rugi sistem surya dua kali** (dampak 4, kerja sedang)

- Sekarang: PVOUT sudah memuat rugi inverter, kabel, dan debu, tetapi masih dibagi efisiensi 80% lagi sehingga panel kebesaran.
- Usulan: Pakai efisiensi tambahan hanya untuk rugi baterai dan pengendali (seperti D04), tidak untuk rugi yang sudah ada di PVOUT; terapkan sama di B03, B09, C11, dan dedieselisasi.
- Koreksi pemeriksa: Ganti 0,8 dengan rugi khusus baterai dan pengendali saja (sekitar 0,85-0,9, berlabel hipotesis); untuk pompa tanpa baterai hanya rugi pengendali.
- Halaman: /alat?a=B03, B09, C11 dan /radar#dedieselisasi. Untuk: Desa di luar jaringan, pemerintah daerah.
- Selesai bila: Empat hitungan memakai satu fungsi ukuran panel dengan uji hitungan tangan.
- Bukti: public/inti/alat_rumus.js offGrid: kwp = kwhHari/((pvout/365)*effSistem); public/radar_rumus.js hemat: mwp = kwh/(pvout*0.8); alat/lanjutan2.js C11: PSH = PVOUT/365 lalu dibagi effs. Node: 100 kWh/hari, PVOUT 1500 memberi 30,4 kWp; tanpa faktor 0,8 menjadi 24,3 kWp.

**61. Masukkan rekening minimum PLN ke hitungan hemat PLTS** (dampak 4, kerja sedang)

- Sekarang: Hemat bisa tampil hampir sebesar tagihan, padahal pelanggan pascabayar tetap membayar rekening minimum.
- Usulan: Tambah batas bawah tagihan 40 jam nyala x daya tersambung (dapat dimatikan untuk prabayar) dan baris pajak penerangan jalan sebagai isian.
- Halaman: /alat?a=B01, B02 dan /hitung#plts-rumah. Untuk: Rumah dan usaha kecil.
- Selesai bila: Tagihan sesudah PLTS tidak pernah di bawah rekening minimum dan angkanya terlihat.
- Bukti: grep 'rekening minimum' dan 'PPJ' di public/*.js, alat, hitung, inti: hanya komentar di alat_rumus_buku.js 'tanpa pajak daerah dan rekening minimum'; hitungPltsAtap tidak memuatnya.

**62. Nilai lokasi menurut teknologi, bukan hanya surya** (dampak 4, kerja sedang)

- Sekarang: Skor titik disebut proyek energi terbarukan, tetapi sumber daya yang dinilai hanya surya.
- Usulan: Tambah pilihan surya, angin, air, bioenergi, panas bumi memakai data angin kabupaten, potensi, dan WKP yang sudah ada; komponen tanpa data ditandai.
- Halaman: /cek-lokasi. Untuk: Pengembang angin, hidro, bioenergi.
- Selesai bila: Memilih angin mengubah komponen sumber dan skor.
- Bukti: public/cek_lokasi_hitung.js skorSumber hanya PVOUT; kartuSumber menulis angin 'tanpa data', sedangkan radar_kabupaten/radar_titik.json sudah memuat angin per kabupaten.
- Pernah diusulkan: ULASAN-ISI.md, /cek-lokasi sempurnakan 3/1

**63. Sediakan laporan pra-studi lokasi yang bisa diunduh** (dampak 4, kerja sedang)

- Sekarang: Hasil cek lokasi (skor, jarak, lahan, bahaya, proyek terdekat) tidak bisa dibawa pulang.
- Usulan: Tombol cetak/PDF dan CSV berisi koordinat, semua kartu, rumus, sumber, tanggal data, dan batasan.
- Koreksi pemeriksa: Unduhan CSV dan laporan lengkap mengikuti tier anggota (C-23).
- Halaman: /cek-lokasi. Untuk: Pengembang, konsultan, pemda.
- Selesai bila: Satu klik menghasilkan dokumen 2 halaman lengkap dengan sumber.
- Bukti: public/cek-lokasi.js (343 baris) tidak memuat unduh, CSV, atau print; hanya alamat ?lat&lng.

**64. Hitung PLTS dari tagihan 12 bulan dan pola jam** (dampak 4, kerja sedang)

- Sekarang: Ukuran sistem ditebak dari satu angka tagihan dan persen pakai sendiri tetap.
- Usulan: Izinkan tempel atau unggah CSV pemakaian bulanan atau per jam (diproses di peramban) untuk menghitung porsi pakai sendiri dan ukuran terbaik.
- Koreksi pemeriksa: Porsi pakai sendiri sudah bisa diubah tangan; yang belum ada adalah menghitungnya dari data 12 bulan atau per jam.
- Halaman: /hitung#plts-rumah, plts-usaha. Untuk: Pabrik, gedung, rumah.
- Selesai bila: CSV per jam mengubah porsi terpakai dan kWp yang disarankan.
- Bukti: plts-rumah.js memakai tagihan tunggal dan porsi 70%; plts-usaha.js memakai pola buatan jam 07-16; tidak ada isian unggah profil beban di public/hitung.

**65. Buat 'Proyek saya' yang membawa isian antaralat** (dampak 4, kerja besar)

- Sekarang: Provinsi, daya, harga, dan produksi diisi ulang di tiap alat, dan tiap alat hanya menyimpan satu isian.
- Usulan: Satu profil proyek bernama di perangkat (lokasi, kapasitas, produksi, modal) yang mengisi /alat, /hitung, dan cek lokasi.
- Koreksi pemeriksa: Perluas /berkas-proyek menjadi pembawa isian antaralat; lama: RANCANGAN-BERIKUTNYA.md no. 16.
- Halaman: /alat, /hitung, /cek-lokasi. Untuk: Pengembang dan pelaku usaha.
- Selesai bila: Membuat satu proyek lalu membuka tiga alat menampilkan angka yang sama terisi.
- Bukti: public/hitung/mesin.js menyimpan per alat 'jm-hitung-<id>'; public/alat.js hanya menyimpan isian di alamat; bawa antaralat hanya capex dan produksi.
- Perlu pemilik: Simpan di perangkat saja atau di akun anggota.

**66. Pakai faktor emisi sesuai provinsi di PLTS atap rumah** (dampak 3, kerja kecil)

- Sekarang: Emisi yang dihindari selalu memakai faktor Jawa-Bali 1,01, meski rumahnya di Sumatera (0,79) atau Timor (1,36).
- Usulan: Pakai kunciEmisi(m.prov) seperti alat surya usaha, darat, dan terapung.
- Halaman: /hitung#plts-rumah. Untuk: Rumah tangga di luar Jawa.
- Selesai bila: Emisi rumah di Sumatera dan Jawa berbeda dan diuji.
- Bukti: public/hitung/rumus/plts-rumah.js baris 77 A("faktor_emisi_grid"); plts-usaha.js dan lainnya memakai kunciEmisi(m.prov).

**67. Masukkan biaya daftar dan verifikasi ke hitungan kredit karbon** (dampak 3, kerja kecil)

- Sekarang: Alat cepat karbon menampilkan nilai kotor tanpa biaya pendaftaran, verifikasi, dan penerbitan.
- Usulan: Ambil asumsi biaya karbon yang sudah ada di /hitung#karbon dan tampilkan nilai bersih serta ukuran proyek minimum agar tidak rugi.
- Halaman: /alat?a=B07. Untuk: Pengembang proyek kecil.
- Selesai bila: B07 menampilkan nilai bersih dan batas MW impas.
- Bukti: public/alat/investor.js B07: hitungHindar = tCO2 x harga; hitung_asumsi.json punya karbon_biaya_akun, registrasi, kinerja, terbit, verifikator yang tidak dipakai B07.

**68. Tautkan radar kabupaten ke cek lokasi dan alat hitung** (dampak 3, kerja kecil)

- Sekarang: Sesudah menemukan kabupaten berskor tinggi, tidak ada jalan untuk menghitungnya.
- Usulan: Di panel kabupaten tambah 'periksa titik' (koordinat pusat kabupaten) dan 'hitung PLTS/angin' dengan provinsi terisi.
- Halaman: /radar. Untuk: Pengembang dan pemda.
- Selesai bila: Panel kabupaten punya dua tombol yang mengisi alat tujuan.
- Bukti: grep '/cek-lokasi//hitung//alat' di radar_kab.js dan radar_ded.js: 0; radar_titik.json sudah memuat koordinat.

**69. Sambungkan dedieselisasi ke rancangan desa mandiri** (dampak 3, kerja kecil)

- Sekarang: Daftar wilayah berdiesel tidak bisa diteruskan menjadi rancangan panel, baterai, dan biaya.
- Usulan: Tombol per baris ke /hitung#desa-mandiri dengan provinsi dan kebutuhan harian dari produksi PLTD terisi.
- Koreksi pemeriksa: Tombol hanya membawa provinsi (atau data per sistem terisolasi bila cocok), bukan produksi PLTD provinsi.
- Halaman: /radar#dedieselisasi. Untuk: PLN wilayah, pemda, donor.
- Selesai bila: Satu klik membuka rancangan dengan angka wilayah tersebut.
- Bukti: public/radar_ded.js tanpa tautan /hitung (grep 0); alat desa-mandiri sudah ada.

**70. Taruh tombol hitung di tiap panduan proyek** (dampak 3, kerja kecil)

- Sekarang: Panduan menjelaskan tahap sampai konsorsium, tetapi tidak mengantar ke hitungan untuk energi yang dipilih.
- Usulan: Di kartu energi tampilkan tautan ke alat /hitung dan berkas proyek yang cocok; pakai peta yang sudah ada di hitung_tautan.js.
- Halaman: /panduan-proyek. Untuk: Pemula pengembang proyek.
- Selesai bila: Tiap energi punya minimal satu tombol hitung yang benar.
- Bukti: public/panduan-proyek.js dan .html tidak memuat tautan /hitung (grep 0); hitung_tautan.js PETA tidak memuat /panduan-proyek.

**71. Jadikan daftar periksa panduan bisa diunduh sebagai rencana kerja** (dampak 3, kerja kecil)

- Sekarang: Centang studi kelayakan dan konsorsium hanya tersimpan di perangkat dan tidak bisa dibawa ke rapat.
- Usulan: Tombol unduh CSV berisi butir, data, dokumen, pelaksana, status centang, dan lama tahap untuk energi terpilih.
- Halaman: /panduan-proyek. Untuk: Tim proyek.
- Selesai bila: Berkas unduhan memuat semua butir dan status.
- Bukti: public/panduan-proyek.js: simpanCentang ke perangkat; tidak ada unduh atau cetak di berkas itu.

**72. Tautkan jaringan dan potensi ke cek lokasi dan taksiran sambungan** (dampak 3, kerja kecil)

- Sekarang: /jaringan dan /potensi menunjukkan celah, tetapi tidak mengantar ke pemeriksaan titik atau hitungan.
- Usulan: Di popup gardu pada peta jaringan dan kartu provinsi potensi, tambah tombol ke /cek-lokasi dengan koordinat atau provinsi.
- Halaman: /jaringan, /potensi. Untuk: Pengembang.
- Selesai bila: Klik gardu atau provinsi membuka cek lokasi di tempat itu.
- Bukti: grep '/cek-lokasi//hitung//alat' di semua jr_*.js, jaringan.js, potensi_*.js: 0.

**73. Unduh daftar proyek investasi sesuai saringan** (dampak 3, kerja kecil)

- Sekarang: Pendana tidak bisa membawa daftar 189 proyek tersaring beserta skor dan model ke lembar kerjanya.
- Usulan: Tombol CSV di tab Proyek berisi proyek tersaring, komponen skor, IRR, LCOE, kebutuhan dana, presisi lokasi, dan label hipotesis.
- Koreksi pemeriksa: CSV hanya untuk anggota menurut tier (C-23).
- Halaman: /investasi. Untuk: Pendana dan investor.
- Selesai bila: CSV mengikuti saringan aktif.
- Bukti: public/investasi.js tidak memuat unduh atau CSV (grep); investasi.json berisi 189 baris.

### Data

**74. Sediakan unduhan CSV untuk daftar proyek dan profil provinsi** (dampak 4, kerja sedang)

- Sekarang: Dua berkas yang paling dicari, proyek.json dan wilayah.json, tidak punya tombol CSV.
- Usulan: Buat tampilan datar (satu nilai terpilih plus sumbernya per baris) untuk keduanya dan daftarkan di katalog.
- Koreksi pemeriksa: Yang kurang hanya CSV profil provinsi (wilayah.json) dan kolom sumber di CSV proyek_terpadu (lihat data-6).
- Halaman: /data. Untuk: pemda, peneliti, investor.
- Selesai bila: Kedua berkas bisa diunduh CSV berisi status, kapasitas, dan sumber
- Bukti: public/data/katalog_data.json: csv=null untuk proyek.json dan wilayah.json

**75. Isi lisensi pada setiap kumpulan data di katalog** (dampak 4, kerja sedang)

- Sekarang: 991 dari 1.016 berkas katalog tidak mencantumkan lisensi, padahal inventaris lisensi sudah ada.
- Usulan: Petakan sumber ke lisensi dari LISENSI-DATA.md di katalog_data.mjs, dan tandai 'perlu izin' untuk GEM, IRENA, dan Comtrade.
- Halaman: /data. Untuk: peneliti, wartawan, METI sebagai penerbit.
- Selesai bila: Tidak ada berkas utama tanpa lisensi atau tanda 'syarat belum dicek'
- Bukti: hitungan python atas katalog_data.json: lisensi kosong 991; docs/serah-terima/LISENSI-DATA.md tabel sumber
- Perlu pemilik: Keputusan untuk sumber berstatus perlu izin

**76. Samakan lisensi GEM di semua berkas dengan hasil verifikasi** (dampak 4, kerja sedang)

- Sekarang: Ringkasan proyek dan katalog menyebut GEM bebas CC BY 4.0, padahal sebagian rekaman berlisensi nonkomersial menurut dokumen lisensi sendiri.
- Usulan: Pasang satu teks lisensi GEM yang benar di pipa, dan tandai baris turunan TransitionZero agar bisa dipisah saat diunduh.
- Halaman: /data, /proyek. Untuk: METI dan pemakai ulang data.
- Selesai bila: Katalog, meta berkas, dan sumber_katalog memakai pernyataan yang sama
- Bukti: proyek_terpadu.json meta.sumber 'Global Energy Monitor trackers (CC BY 4.0)'; LISENSI-DATA.md baris GEM: TZ ID CC BY-NC 4.0, 'jangan jual sebagai bebas lisensi'
- Perlu pemilik: Minta izin tertulis GEM atau putuskan pemisahan
- Pernah diusulkan: docs/serah-terima/LISENSI-DATA.md bagian 2 nomor 1

**77. Buat tautan kutipan bisa diperiksa orang tanpa akun** (dampak 4, kerja sedang)

- Sekarang: URL dalam kutipan menuju berkas di balik login, sehingga redaktur atau penguji skripsi hanya melihat halaman masuk.
- Usulan: Arahkan kutipan ke halaman keterangan publik per kumpulan data (judul, sumber, tanggal, lisensi, jumlah baris) tanpa isi datanya.
- Halaman: /data. Untuk: wartawan, peneliti.
- Selesai bila: Tautan kutipan terbuka 200 tanpa masuk dan tidak memuat data pribadi
- Bukti: curl https://direktori.metiires.or.id/data/proyek.json menjawab 302; data_unduh.js url = origin/data/<berkas>; src/worker.js:171 daftar PUBLIK
- Perlu pemilik: Izin membuka halaman keterangan untuk publik

**78. Tambah kamus kolom untuk tiap unduhan utama** (dampak 4, kerja sedang)

- Sekarang: 925 deskripsi berkas dibuat otomatis berupa daftar nama kolom mesin tanpa arti, satuan, atau nilai yang mungkin.
- Usulan: Tulis kamus kolom (arti, satuan, nilai) untuk sekitar 10 kumpulan utama, tampilkan di dialog isi, dan sertakan saat unduh.
- Halaman: /data. Untuk: peneliti, pemda, pengembang.
- Selesai bila: Tiap kolom kumpulan utama punya arti dan satuan, dijaga uji
- Bukti: katalog_data.json: deskripsi_asli=false pada 925 berkas, contoh 'Berkas data 161 baris, kolom id, nama, jenis, mw'
- Pernah diusulkan: FITUR-BARU-200 butir E03 (kamus kolom)

**79. Catat perubahan nilai, bukan hanya penambahan baris** (dampak 4, kerja sedang)

- Sekarang: Riwayat perubahan publik berisi 500 baris jenis tambah dari 7 sampai 8 November saja, tanpa satu pun perubahan nilai.
- Usulan: Jalankan pembanding potret setiap putaran bot, simpan potret sebelumnya di PR, dan tampilkan jenis ubah serta hapus.
- Koreksi pemeriksa: Jadwalkan beda_potret.mjs dan tambahkan nilai lama, baru, serta sumber pada entri berubah.
- Halaman: /data. Untuk: investor, wartawan, pemda.
- Selesai bila: Status proyek yang berubah muncul dengan nilai lama, baru, dan sumber
- Bukti: public/data/riwayat_publik.json: awal 2026-11-07, 500 baris semuanya 'tambah'; PANEN-BERKALA.md: riwayat tidak dijadwalkan karena potretnya tidak ikut tersimpan
- Pernah diusulkan: RANCANGAN-LENGKAP modul E4

**80. Cek 34 proyek yang lewat jadwal operasi** (dampak 4, kerja sedang)

- Sekarang: 34 proyek berjadwal sebelum 2026 masih berstatus konstruksi, rencana, atau ditunda tanpa kabar terbaru.
- Usulan: Cari bukti resmi per proyek, catat status dan jadwal baru beserta tanggal cek, mulai dari yang kapasitasnya besar.
- Halaman: /proyek#henti. Untuk: investor, wartawan, pemda.
- Selesai bila: Tiap proyek lewat jadwal punya tanggal cek dan sumber atau tanda 'tanpa kabar'
- Bukti: hitungan atas proyek_terpadu.json: cod_terbaru<2026 belum beroperasi = 34 (22 konstruksi, 11 rencana, 1 ditunda), mis. PLTS Terapung Batam, PLTA Peusangan

**81. Lengkapi harga hasil lelang energi terbarukan** (dampak 4, kerja sedang)

- Sekarang: Dari 30 putaran lelang, hanya satu yang punya harga, padahal itu pertanyaan utama investor dan pengembang.
- Usulan: Isi harga dan status 'tidak diumumkan' per putaran dari pengumuman resmi, dan tautkan ke register PPA yang sudah ada.
- Halaman: /lelang. Untuk: investor, pengembang, wartawan.
- Selesai bila: Tiap putaran menulis harga bersumber atau 'belum diumumkan'
- Bukti: lelang.json: harga terisi 1 dari 30, pemenang 11; data/rekomendasi/15.json hanya 5 baris PPA

**82. Isi realisasi kuota PLTS atap per wilayah** (dampak 4, kerja sedang)

- Sekarang: Warga dan pemasang tidak bisa melihat sisa kuota karena realisasi dan jumlah pelanggan kosong.
- Usulan: Ambil realisasi dari publikasi resmi bila ada; bila tidak, siapkan surat permintaan data ke ESDM atau PLN dan tampilkan tanggal permintaannya.
- Halaman: /surya. Untuk: warga, UMKM, pemasang.
- Selesai bila: Sisa kuota tampil bersumber atau status permintaan data tercatat
- Bukti: plts_atap.json meta.celah: realisasi dan pelanggan per regional belum tersedia; baris realisasi_mw null
- Perlu pemilik: Kirim surat permintaan data atas nama METI

**83. Sediakan unduhan paket data per provinsi** (dampak 4, kerja sedang)

- Sekarang: Pemda harus mengumpulkan sendiri proyek, target RUED, kelistrikan, emisi, dan akses desa dari berkas terpisah.
- Usulan: Di profil provinsi, tambah satu tombol unduh CSV gabungan berisi angka utama, sumber, dan tanggal.
- Halaman: /wilayah. Untuk: pemda, peneliti.
- Selesai bila: Satu unduhan per provinsi memuat angka dan sumbernya
- Bukti: data tersebar di wilayah.json, rued_capaian.json, kelistrikan.json, emisi_provinsi.json, desa_listrik.json; wilayah.json csv=null di katalog

**84. Gagalkan uji bila data penting melewati batas umur** (dampak 4, kerja sedang)

- Sekarang: Data kedaluwarsa seperti tarif dan kesegaran tidak ketahuan karena tanggal di banyak pembangun ditulis tetap.
- Usulan: Buat pemeriksaan harian yang membandingkan basi_hari di cakupan_panen dengan tanggal data dan mengirim daftar lewat workflow pantau.
- Koreksi pemeriksa: Pakai ulang data_basi: tampilkan di admin atau gagalkan workflow pantau; jangan membuat pemeriksa baru.
- Halaman: /admin. Untuk: admin, semua pembaca.
- Selesai bila: Berkas lewat batas muncul di laporan harian
- Bukti: grep: 67 berkas scripts/pipa memuat '2026-11-08' atau tanggal tetap sejenis; _panen_umum.mjs:9 bawaan 2026-11-07; cakupan_panen.json punya basi_hari per berkas
- Pernah diusulkan: RANCANGAN-LENGKAP modul E3

**85. Perbarui status putaran lelang yang macet sejak 2023** (dampak 3, kerja kecil)

- Sekarang: Beberapa putaran 2023 sampai 2025 masih tertulis pengumuman atau penawaran tanpa tanggal cek terbaru.
- Usulan: Periksa ulang tiap putaran lama, ubah tahapnya atau tulis 'tidak ada kabar sejak tanggal'.
- Halaman: /lelang#putaran. Untuk: pengembang, investor.
- Selesai bila: Tidak ada putaran lebih dari setahun tanpa tanggal cek
- Bukti: lelang.json: lel_singkarak_2023 dan lel_saguling_2023 'pengumuman' 2023-11-09; lel_hijaunesia_500 'penawaran' 2024-04-06

**86. Cantumkan atribusi OpenStreetMap dan Ember di unduhan** (dampak 3, kerja kecil)

- Sekarang: Turunan data berlisensi wajib atribusi bisa diunduh tanpa teks atribusi ikut di berkasnya.
- Usulan: Sisipkan baris keterangan sumber dan lisensi pada CSV dari /data, sama seperti CSV grafik.
- Halaman: /data. Untuk: pemakai ulang data, METI.
- Selesai bila: Tiap unduhan membawa sumber, lisensi, dan tanggal
- Bukti: public/data_unduh.js keCsv hanya menulis kolom dan baris; inti/aksi_menu.js:95 menambah keterangan untuk CSV grafik; LISENSI-DATA.md: OSM dan Ember wajib atribusi
- Pernah diusulkan: docs/serah-terima/LISENSI-DATA.md baris OSM

### Mesin, keamanan, dan jangkauan

**87. Hijaukan uji peramban yang terus gagal di main** (dampak 4, kerja sedang)

- Sekarang: Enam kegagalan uji terakhir di main semuanya ada di tugas browser, dan gerbang sebelum dorong tidak menjalankan uji peramban.
- Usulan: Perbaiki asersi yang gagal satu per satu, lalu jalankan uji peramban untuk halaman yang berubah di gerbang dorong.
- Halaman: tests/e2e-browser. Untuk: Pengembang dan pengguna.
- Selesai bila: Lima dorongan berturut-turut ke main hijau di kedua tugas.
- Bukti: gh run view 6 jalan gagal terakhir: semuanya job browser; .githooks/pre-push hanya menjalankan uji-pilih atau npm run uji

**88. Cadangkan juga berkas unggahan di R2** (dampak 4, kerja sedang)

- Sekarang: Cadangan hanya mengekspor D1; foto anggota, bukti iuran, dan dokumen di R2 tidak punya salinan.
- Usulan: Tambah langkah mingguan yang menyalin objek baru ke bucket cadangan, dengan daftar kunci dan uji pulih sampel.
- Halaman: Operasi cadangan. Untuk: Anggota dan sekretariat.
- Selesai bila: Satu berkas yang sengaja dihapus di pratinjau bisa dipulihkan dari cadangan.
- Bukti: cadangan-d1.yml hanya menjalankan cadangkan_d1.mjs; BERKAS.put dipakai di lebih dari 15 modul src/
- Perlu pemilik: Izin bucket cadangan

**89. Kurangi tulisan D1 per tampilan halaman** (dampak 4, kerja sedang)

- Sekarang: Satu tampilan halaman orang memicu sekitar 12 pernyataan tulis ditambah beacon trafik, padahal kuota tulis pernah habis sampai semua orang gagal masuk.
- Usulan: Gabungkan lalin, trafik, dan statistik jadi satu catatan per tampilan, dan hitung dimensi turunan saat dibaca atau sekali sehari.
- Koreksi pemeriksa: Sekitar 12 pernyataan per tampilan; baris yang benar-benar tertulis lebih sedikit, ukur rows_written sebelum menetapkan target 4.
- Halaman: Semua halaman. Untuk: Semua pengguna saat ramai.
- Selesai bila: Uji integrasi menunjukkan paling banyak 4 baris ditulis per tampilan.
- Bukti: src/hak/lalin.js lalinTulis (tamu 2, penghitung 4, kini 2, 5 dimensi); catatan di scripts/mesin/uji_asap_live.mjs: 9 Nov 2026 kuota tulis D1 habis; INFRASTRUKTUR.md:82 batas 100.000 tulis per hari
- Perlu pemilik: Konfirmasi paket Workers saat ini (gratis atau berbayar)

**90. Beri sidik versi per berkas data, bukan satu untuk semua** (dampak 4, kerja sedang)

- Sekarang: Satu sidik dihitung dari seluruh data dan geo, jadi satu berkas berubah membuat peramban mengunduh ulang semua data.
- Usulan: Hitung sidik per berkas saat bangun dan pakai peta kecil untuk memasang ?v=.
- Halaman: Semua halaman berdata. Untuk: Anggota yang sering kembali.
- Selesai bila: Uji bangun: mengubah satu berkas hanya mengubah sidik berkas itu.
- Bukti: scripts/mesin/bangun.mjs: satu hash hV atas seluruh public/data dan public/geo (data-v di <html>); src/worker.js menyimpan ?v= selama 30 hari

**91. Sediakan tombol unduh data saya** (dampak 4, kerja sedang)

- Sekarang: Anggota tidak bisa mengambil salinan data pribadinya sendiri, padahal dokumen keamanan menjanjikan ekspor JSON.
- Usulan: Tambah rute unduh di Profil Saya yang mengumpulkan profil, pendaftaran, iuran, event, dan ikuti milik akun itu, dengan batas laju dan uji bahwa data orang lain tidak ikut.
- Halaman: /profil-saya. Untuk: Semua anggota.
- Selesai bila: Uji integrasi: akun A hanya menerima barisnya sendiri.
- Bukti: grep src untuk rute ekspor atau unduh data saya: tidak ada; KEAMANAN-PRIVASI.md 3.3 baris Portabilitas (F3)

**92. Buat alur permintaan hapus yang menganonimkan akun** (dampak 4, kerja sedang)

- Sekarang: Akun tidak pernah bisa dihapus dan tidak ada jalur anonimkan, sehingga hak hapus UU PDP tidak bisa dipenuhi lewat sistem.
- Usulan: Tombol ajukan hapus, lalu tindakan admin yang mengosongkan data pribadi dan berkas R2 tetapi menjaga id untuk catatan keputusan.
- Halaman: /profil-saya, /admin. Untuk: Anggota dan sekretariat.
- Selesai bila: Sesudah dianonimkan, nama, surel, telepon, dan foto tidak ditemukan di D1 maupun R2.
- Bukti: OPERASIONAL.md bagian (f): tidak ada rute hapus akun, hanya nonaktif; KEAMANAN-PRIVASI.md 3.3 hak Hapus 14 hari
- Perlu pemilik: Persetujuan aturan anonimisasi

**93. Tulis halaman privasi khusus situs ini** (dampak 4, kerja sedang)

- Sekarang: Situs hanya menaut ke kebijakan umum organisasi; tidak ada halaman yang menjelaskan statistik kunjungan, catatan AI, KTA, dan masa simpan di platform ini.
- Usulan: Halaman publik tiga bahasa berisi daftar data, tujuan, masa simpan, dan cara meminta hak, ditaut dari masuk dan daftar.
- Halaman: /privasi (baru, atau bagian di /tentang yang dibuat publik). Untuk: Anggota dan pendaftar.
- Selesai bila: Halaman terbuka tanpa masuk dan setiap formulir publik menautnya.
- Bukti: tidak ada public/*priva*; masuk.html dan daftar.js menaut ke metiires.or.id/policy; KEAMANAN-PRIVASI.md 3.3 meminta Halaman Kebijakan Privasi
- Perlu pemilik: Tinjauan naskah oleh pengurus atau penasihat hukum

**94. Tampilkan id versi tayang di /api/status** (dampak 3, kerja kecil)

- Sekarang: /api/status selalu menjawab versi "dev", padahal panduan operasi mengandalkannya untuk tahu versi aktif dan rollback.
- Usulan: Pakai env.CF_VERSION_METADATA.id (sudah terpasang di wrangler.jsonc) dan betulkan catatan /api/sehat di .dev.vars.example.
- Halaman: /api/status. Untuk: Pengelola situs.
- Selesai bila: /api/status menjawab id yang sama dengan wrangler versions list.
- Bukti: curl live: {"versi":"dev","db":"ok"}; src/worker.js:120 memakai env.VERSI; CF_VERSION_METADATA hanya dipakai src/tanya.js:90; OPERASIONAL.md (c)

**95. Beri tahu pengelola saat tugas terjadwal gagal** (dampak 3, kerja kecil)

- Sekarang: Kegagalan cron (sapu data, pengingat, rentang IP) hanya dicatat di tabel dan baru terlihat bila admin membuka layar pantau.
- Usulan: Tambahkan ke /api/status tanda waktu tugas harian terakhir yang sukses, lalu pantau.yml gagal bila lebih tua dari 36 jam.
- Halaman: /api/status dan /admin. Untuk: Pengelola situs.
- Selesai bila: Uji membuktikan status turun saat tugas sapu gagal dua hari.
- Bukti: src/kesehatan.js catatTugas menelan galat dan hanya menulis tugas_jalan; src/worker.js scheduled()

**96. Lindungi cabang main di repo publik** (dampak 3, kerja kecil)

- Sekarang: Cabang main tidak punya perlindungan sama sekali, sementara tiap dorongan ke sana langsung tayang dan bot diizinkan menggabung otomatis.
- Usulan: Aktifkan aturan cabang: larang paksa dorong dan hapus, wajibkan uji untuk PR, batasi siapa yang boleh mendorong.
- Koreksi pemeriksa: Cukup larang dorong paksa dan hapus cabang; jangan wajibkan PR untuk dorongan pemilik.
- Halaman: Pengaturan repo GitHub. Untuk: Pemilik.
- Selesai bila: Dorong paksa ke main ditolak GitHub.
- Bukti: gh api branches/main/protection menjawab 404
- Perlu pemilik: Izin mengubah pengaturan repo

**97. Ringankan halaman masuk yang memuat lima foto sekaligus** (dampak 3, kerja kecil)

- Sekarang: Halaman pertama tiap pengguna memuat lima foto panel dengan loading eager, sehingga muatan awal sekitar 906 KB walau kodenya di bawah 100 KB.
- Usulan: Muat satu foto pertama saja, sisanya lazy, dan di ponsel pakai ukuran 480.
- Koreksi pemeriksa: Ukuran kecil ponsel sudah diatur lewat sizes; kerjakan bagian muat lazy atau satu foto saja.
- Halaman: /masuk. Untuk: Semua anggota, terutama di ponsel.
- Selesai bila: Muatan awal /masuk di bawah 350 KB dan ambang uji diturunkan.
- Bukti: public/masuk.js pitaHtml loading="eager" untuk 5 PITA; tests/e2e-browser/anggaran.spec.mjs: /masuk terukur 906.186 B; curl live kode, gaya, font = 88.786 B

**98. Putuskan dan nyalakan penghapusan pendaftar yang ditolak** (dampak 3, kerja kecil)

- Sekarang: Foto dan bukti bayar pendaftar yang ditolak disimpan selamanya karena sakelar retensi bawaan mati.
- Usulan: Pasang RETENSI_DAFTAR=1 dan sebutkan masa 90 hari di formulir daftar.
- Halaman: /daftar. Untuk: Pendaftar.
- Selesai bila: Pendaftaran ditolak berumur 91 hari beserta objek R2 hilang sesudah cron.
- Bukti: src/hak/inti.js pendaftaranSapu: hanya jalan bila env.RETENSI_DAFTAR === "1", komentar 'belum diputuskan pemilik'
- Perlu pemilik: Keputusan masa simpan 90 hari

**99. Percepat uji di CI dengan membagi beban** (dampak 3, kerja kecil)

- Sekarang: Satu jalan uji memakan 13 sampai 22 menit sebelum uji peramban mulai, sehingga dorongan menumpuk antre.
- Usulan: Bagi node --test ke 3 atau 4 tugas paralel (--test-shard) dan jalankan tugas peramban tanpa menunggu.
- Halaman: .github/workflows/uji.yml. Untuk: Pengembang.
- Selesai bila: Seluruh uji selesai di bawah 12 menit.
- Bukti: gh run view: job uji 13 sampai 14 menit; uji.yml browser needs uji; tests/ sekitar 600 berkas

**100. Tampilkan nilai jawaban Tanya dan sisa kuota AI ke admin** * (dampak 3, kerja kecil)

- Sekarang: Jempol turun dari pemakai disimpan tetapi tidak pernah dibaca, dan habisnya plafon AI harian tidak terlihat.
- Usulan: Tambah panel kecil di tab statistik admin: nilai per alasan dan halaman, galat model, dan pemakaian terhadap plafon 1000 per hari.
- Halaman: /admin tab Statistik. Untuk: pengelola.
- Selesai bila: Admin melihat jumlah nilai turun per alasan 30 hari terakhir dan pemakaian hari ini.
- Bukti: src/hak/ai.js:11-13 hanya INSERT dan DELETE ai_nilai; grep 'FROM ai_nilai/FROM ai_log' di src dan scripts hanya menemukan DELETE. src/ai_pintu.js:7 PLAFON_AI = 1000, lewat dari itu diam-diam turun ke jawaban kata kunci.

### Pengalaman pemakai

**101. Cocokkan istilah Mandarin dan contoh cari dengan data** (dampak 4, kerja sedang)

- Sekarang: Contoh cari Mandarin seperti 地热 tidak bisa menghasilkan apa pun karena sinonim hanya Indonesia dan Inggris, dan riwayat cari Mandarin tidak pernah tersimpan.
- Usulan: Tambah padanan Mandarin teknologi dan provinsi ke daftar sinonim dari nama_zh.json, lalu pakai batas panjang riwayat satu huruf untuk Mandarin.
- Halaman: /cari dan palet cari. Untuk: Pemakai berbahasa Mandarin.
- Selesai bila: Setiap contoh cari Mandarin membuka minimal satu hasil dan muncul di riwayat.
- Bukti: public/i18n/zh.json cari.c2 "地热"; public/inti/cari_rumus.js:2; riwayat mensyaratkan norm(q).length>=2; daftar ALIAS di kode cari hanya id/en

**102. Sediakan permintaan atur ulang sandi yang masuk antrean admin** (dampak 4, kerja sedang)

- Sekarang: Lupa sandi hanya menyuruh menghubungi admin, tanpa formulir, dan nomor WhatsApp admin masih kosong.
- Usulan: Tambah formulir surel di panel Lupa sandi yang masuk antrean admin (jawaban selalu sama agar akun tidak bisa ditebak), dan isi ADMIN_WA.
- Koreksi pemeriksa: Tambahkan syarat: keputusan pemilik untuk rute tanpa sesi baru (D24) dan pembaruan ALUR 1.2. Formulir tidak mengirim apa pun ke luar.
- Halaman: /masuk, /admin. Untuk: Anggota yang lupa sandi dan admin.
- Selesai bila: Permintaan muncul di antrean admin, terbatas laju, dan surel yang tidak terdaftar mendapat jawaban yang sama.
- Bukti: id.json:187 masuk.lupa_isi; public/inti/hubungi_admin.js ADMIN_WA = "" (jatuh ke surel)
- Perlu pemilik: Nomor WhatsApp admin; atau penyedia surel bila ingin tautan otomatis

**103. Jawab Tanya dalam bahasa yang dipakai pemakai** (dampak 4, kerja sedang)

- Sekarang: Perintah ke model memaksa jawaban berbahasa Indonesia walau antarmuka Inggris atau Mandarin.
- Usulan: Kirim bahasa antarmuka ke /api/tanya dan minta klaim dalam bahasa itu, dengan kutipan tetap disalin persis dari sumber.
- Halaman: /tanya, panel Tanya. Untuk: Pemakai Inggris dan Mandarin.
- Selesai bila: Uji memastikan bahasa sampai ke perintah model dan pemeriksaan kutipan tetap menolak kutipan palsu.
- Bukti: src/tanya.js:21 ("klaim pendek berbahasa Indonesia")

**104. Tambah tiga langkah awal yang tercentang sendiri di Ruang saya** (dampak 4, kerja sedang)

- Sekarang: Sesudah aktivasi hanya ada daftar kelengkapan profil, tanpa arahan menuju manfaat pertama seperti kartu anggota, mengikuti topik, dan acara.
- Usulan: Kartu kecil berisi tiga langkah (ambil kartu anggota, ikuti satu topik atau provinsi, daftar satu acara) yang hilang bila selesai.
- Halaman: /saya. Untuk: Anggota baru.
- Selesai bila: Status centang berasal dari data akun dan kartu hilang setelah tiga langkah selesai.
- Bukti: public/saya.js:206 hanya C.kelengkapan(p) untuk profil; grep langkah awal di saya.js tidak ditemukan

**105. Simpan tiket acara untuk dibuka tanpa sinyal** (dampak 4, kerja sedang)

- Sekarang: Kode QR tiket selalu diambil dari server, sedangkan halaman luring hanya menyimpan kartu anggota, sehingga peserta di lokasi tanpa sinyal tidak bisa menunjukkan tiket.
- Usulan: Simpan tiket di perangkat seperti kta_dompet.js, tampilkan di halaman luring, dan hapus saat keluar akun.
- Halaman: /event, /offline. Untuk: Peserta acara.
- Selesai bila: Dengan mode pesawat, tiket yang pernah dibuka tampil, dan hilang sesudah keluar.
- Bukti: public/event_detail.js:106,123 (tiket dari /api/event/:slug/tiket); public/offline.js hanya menampilkan KTA

**106. Pertahankan tujuan bagian halaman sesudah orang masuk** (dampak 3, kerja kecil)

- Sekarang: Tautan ke bagian tertentu seperti /kta#kta-iuran atau /regulasi#konsultasi kehilangan bagian itu setelah melewati halaman masuk.
- Usulan: Di masuk.js sambungkan location.hash milik halaman masuk ke alamat tujuan untuk ketiga jalur (sandi, TOTP, Google).
- Halaman: /masuk. Untuk: Semua anggota yang membuka tautan bagikan.
- Selesai bila: Tamu yang membuka /regulasi#konsultasi mendarat di bagian konsultasi sesudah masuk.
- Bukti: public/masuk.js:26,184,232 (ke dipakai tanpa location.hash); tautan /kta#kta-iuran, /regulasi#konsultasi, /regulasi#hukum ada di public/*.js

**107. Buat tombol Kembali ponsel mundur satu langkah daftar** (dampak 3, kerja kecil)

- Sekarang: Langkah formulir daftar tidak masuk riwayat peramban, sehingga tombol Kembali meninggalkan formulir.
- Usulan: Catat tiap langkah dengan history.pushState dan tangani popstate.
- Halaman: /daftar. Untuk: Calon anggota di ponsel.
- Selesai bila: Kembali di langkah 3 membuka langkah 2 dengan isian utuh.
- Bukti: public/daftar.js: tidak ada history.pushState maupun popstate pada fungsi ganti langkah

**108. Tandai isian daftar yang salah dan pindahkan fokus ke sana** (dampak 3, kerja kecil)

- Sekarang: Kesalahan isian hanya muncul sebagai satu pesan di atas tanpa menunjuk kolomnya, tidak memenuhi WCAG 3.3.1.
- Usulan: Pasang aria-invalid dan aria-describedby pada kolom salah, tulis pesan di bawah kolom, dan fokuskan kolom pertama yang salah.
- Koreksi pemeriksa: Ubah masalah menjadi: pesan galat tidak terikat ke kolomnya (tanpa aria-invalid, aria-describedby, atau fokus).
- Halaman: /daftar. Untuk: Semua calon anggota, termasuk pemakai pembaca layar.
- Selesai bila: Kirim dengan surel salah memindahkan fokus ke kolom surel yang bertanda salah.
- Bukti: public/daftar.js:110 (valid); grep aria-invalid dan focus() di daftar.js: 0

**109. Jangan hilangkan tautan aktivasi saat halaman dimuat ulang** (dampak 3, kerja kecil)

- Sekarang: Token dihapus dari alamat begitu halaman terbuka, sehingga muat ulang membuat aktivasi menyatakan tautan tidak lengkap.
- Usulan: Simpan token di sessionStorage sampai aktivasi berhasil, lalu hapus.
- Halaman: /aktivasi. Untuk: Anggota baru.
- Selesai bila: Muat ulang sebelum mengirim tetap bisa mengaktifkan akun.
- Bukti: public/masuk.js:251-252 (searchParams.delete("token") lalu pesan aktivasi.tanpa_token)

**110. Pasang gerbang uji kelengkapan kamus tiga bahasa** (dampak 3, kerja kecil)

- Sekarang: Uji Mandarin hanya memeriksa bahwa kuncinya ada di Indonesia, bukan bahwa semua kunci sudah diterjemahkan.
- Usulan: Tambah uji yang gagal bila ada kunci id yang tidak ada di en atau zh.
- Koreksi pemeriksa: Batasi usulan pada gerbang zh: gagal bila ada kunci id yang tidak ada di zh. Pasang setelah atau bersama pengalaman-18.
- Halaman: Semua. Untuk: Pengembang dan pemakai non-Indonesia.
- Selesai bila: Menghapus satu kunci zh membuat uji gagal.
- Bukti: tests/i18n-zh.test.mjs hanya menguji zh bagian dari id; akibatnya 517 kunci hilang lolos

**111. Bedakan gagal memuat dari data kosong di Ruang saya** (dampak 3, kerja kecil)

- Sekarang: Bila API gagal, Ruang saya menampilkan seolah anggota tidak mengikuti apa pun.
- Usulan: Tandai hasil gagal secara terpisah dan tampilkan galat dengan tombol Coba lagi pada bagian itu.
- Halaman: /saya. Untuk: Semua anggota.
- Selesai bila: API yang dimatikan memunculkan galat, bukan keadaan kosong.
- Bukti: public/saya.js:260 S.ikut = ik?.baris // [] (ik null saat gagal), sama untuk rg, kj, ks

**112. Beri tautan masuk lagi saat sesi berakhir** (dampak 3, kerja kecil)

- Sekarang: Galat karena belum masuk hanya menawarkan Coba lagi yang akan gagal terus.
- Usulan: Di galatHtml, untuk kode belum-masuk tampilkan tombol Masuk dengan ke=halaman sekarang.
- Halaman: Semua halaman. Untuk: Semua anggota.
- Selesai bila: Jawaban 401 memunculkan tombol Masuk yang mengembalikan ke halaman asal.
- Bukti: public/inti/umum.js:96 galatHtml selalu hanya data-aksi=ulang; src/sesi.js:8 sesi 14 hari

**113. Pasang tindakan tombol Coba lagi di halaman yang masih diam** (dampak 3, kerja kecil)

- Sekarang: Sejumlah berkas menampilkan tombol Coba lagi tanpa pendengar klik di berkas itu, sehingga tombolnya berisiko tidak berbuat apa-apa.
- Usulan: Pasang satu pendengar bersama untuk data-aksi=ulang (bawaan muat ulang halaman, bisa diambil alih) di umum.js, lalu periksa yang punya pendengar sendiri agar tidak dobel.
- Halaman: /kebutuhan, /event, /karbon, /penerapan dan lainnya. Untuk: Pemakai berkoneksi lemah.
- Selesai bila: Di setiap halaman, klik Coba lagi memuat ulang data, dibuktikan satu uji.
- Bukti: Pemindaian python: 33 berkas public memakai galatHtml( tanpa kata ulang (sebagian, seperti p.js dan o.js, memakai galatHtml dari profil.js); contoh public/kebutuhan.js:50, public/event_detail.js:241; pendengar hanya ada di kepala.js, lonceng.js, tab_halaman.js, kelayakan.js

**114. Perjelas penanda fokus kolom halaman masuk dan aktivasi** (dampak 3, kerja kecil)

- Sekarang: Garis fokus dimatikan dan diganti warna tepi tipis yang sulit terlihat bagi pemakai papan ketik.
- Usulan: Kembalikan garis 2px var(--fokus) pada :focus-visible kolom itu.
- Halaman: /masuk, /aktivasi, /ganti-sandi. Untuk: Pemakai papan ketik dan penglihatan lemah.
- Selesai bila: Fokus berkontras minimal 3:1 pada setiap kolom, dijaga uji kontras.
- Bukti: public/inti/akun.css:42 outline:0 dengan border-color campuran ink 45%

**115. Buka halaman Tentang untuk tamu sesuai peta situs** (dampak 3, kerja kecil)

- Sekarang: Peta situs menandai /tentang publik, tetapi tamu dialihkan ke halaman masuk.
- Usulan: Putuskan satu: masukkan /tentang dan asetnya ke daftar publik Worker, atau cabut tanda publik dan sembunyikan tautannya bagi tamu.
- Halaman: /tentang. Untuk: Tamu yang ingin mengenal METI sebelum daftar.
- Selesai bila: Perilaku tamu cocok dengan peta situs dan keputusan tercatat.
- Bukti: public/inti/peta_situs.js:48 publik:1; src/worker.js:171 tidak memuat tentang; curl /tentang menghasilkan 302 ke /masuk
- Perlu pemilik: Keputusan membuka /tentang (mengubah D19)

**116. Tandai kata cari yang tidak menghasilkan apa pun** * (dampak 3, kerja kecil)

- Sekarang: Admin melihat kata yang dicari tetapi tidak tahu mana yang gagal, sehingga celah isi tidak ketahuan.
- Usulan: Kirim penanda hasil kosong bersama catatan cari, lalu tampilkan kolom 'tanpa hasil' di tabel statistik.
- Halaman: /cari, /admin tab Statistik. Untuk: pengelola isi, pencari.
- Selesai bila: Tabel statistik bisa disaring ke kata tanpa hasil, tetap tanpa data pribadi.
- Bukti: public/inti/statistik.js (catatCari) hanya mengirim {jenis, kunci}; src/admin.js:155-163 menyimpan kata tanpa jumlah hasil; public/admin_statistik.js:185 menampilkan kata saja.

## Gelombang 3: kelengkapan dan kemampuan tambahan

### Keanggotaan dan organisasi

**117. Satukan antrean bukti pembayaran untuk bendahara** (dampak 3, kerja sedang)

- Sekarang: Bukti bayar tersebar di empat tempat: pendaftaran, perpanjangan mandiri, tagihan, dan acara.
- Usulan: Satu daftar 'Bukti menunggu' dengan jenis, nama, nominal, dan tombol setuju atau tolak yang memanggil rute yang sudah ada.
- Halaman: /admin tab iuran. Untuk: bendahara.
- Selesai bila: Keempat jenis bukti bisa diputus dari satu layar.
- Bukti: Rute terpisah: /api/admin/pendaftaran/bukti/:bid, /api/admin/iuran/:id, /api/iuran-tagihan/:id, /api/admin/acara-bayar/:id.

**118. Kirim pengingat iuran lewat WhatsApp bagi yang setuju** (dampak 3, kerja sedang)

- Sekarang: KTA yang akan habis hanya bisa dicetak surat tagihannya satu per satu oleh admin.
- Usulan: Antrekan pengingat 60, 30, dan 7 hari ke bot WhatsApp untuk anggota yang sudah menyalakan WhatsApp, dan beri admin tombol salin pesan.
- Halaman: /admin tab iuran, /kalender. Untuk: sekretariat dan anggota.
- Selesai bila: Anggota yang setuju menerima satu pesan per tahap, tidak ganda.
- Bukti: public/admin_iuran.js hanya cetak; src/iuran_ingat.js menyatakan surel tidak dikirim; src/pengingat.js sudah punya persetujuan wa dan nomor_wa, tetapi hanya untuk acara.
- Perlu pemilik: Nomor bot WhatsApp aktif (WA_RAHASIA).

**119. Buat teguran iuran sekaligus untuk semua penunggak** (dampak 3, kerja sedang)

- Sekarang: Teguran dicatat satu per satu per baris tagihan, padahal hak suara bergantung padanya.
- Usulan: Tombol 'Tegur semua yang memenuhi syarat' (sesudah 30 Juni tahun berikutnya) dengan daftar pratinjau dan surat yang bisa dicetak.
- Halaman: /admin tab iuran. Untuk: sekretariat.
- Selesai bila: Satu tindakan mencatat teguran untuk semua yang memenuhi syarat tanpa melampaui dua teguran.
- Bukti: public/admin_iuran_tagihan.js:27 dan 86: aksi tegur hanya per baris; aturan tanggal di src/anggota_layanan.js rute teguran.

**120. Munculkan balasan diskusi, putusan usulan, dan pesan di lonceng** (dampak 3, kerja sedang)

- Sekarang: Anggota yang berkomentar, mengusulkan di konsultasi, atau menerima pesan tidak diberi kabar di lonceng.
- Usulan: Tambah tiga jenis kabar itu dengan tautan langsung ke utasnya.
- Koreksi pemeriksa: Kecualikan balasan pesan admin yang sudah ada di lonceng; sisakan diskusi, putusan usulan konsultasi, dan pesan kotak masuk.
- Halaman: lonceng. Untuk: anggota.
- Selesai bila: Balasan atas komentar saya muncul sekali dan hilang sesudah dibaca.
- Bukti: src/hak/akun.js:268-273 KABAR tidak memuat diskusi, konsultasi, atau surat_percakapan; pesan hanya lencana di menu akun (public/inti/akun_menu.js:94).

**121. Buat daftar tunggu saat kuota acara penuh** (dampak 3, kerja sedang)

- Sekarang: Saat kuota penuh pendaftar hanya ditolak, dan kursi yang dibatalkan tidak ditawarkan ke siapa pun.
- Usulan: Simpan status tunggu dan naikkan otomatis urutan pertama saat ada pembatalan, dengan kabar lonceng.
- Halaman: /event. Untuk: peserta dan panitia.
- Selesai bila: Pembatalan satu kursi menaikkan satu pendaftar tunggu tanpa melewati kuota.
- Bukti: src/event.js mengembalikan kuota_penuh; grep 'tunggu' di src/event.js dan src/hak/event.js tidak menemukan daftar tunggu.

**122. Lanjutkan minat sponsor yang sepakat sampai tagihan dan sisa kuota** (dampak 3, kerja sedang)

- Sekarang: Sesudah status 'sepakat' tidak ada tagihan, pencatatan kas, atau pengurangan kuota paket.
- Usulan: Dari minat sepakat, buat tagihan bernomor, tandai lunas ke kas, dan tampilkan sisa kuota di halaman publik.
- Koreksi pemeriksa: Sambungkan acara_sponsor yang berstatus lunas ke kas dan hitung sisa kuota sponsor_paket; jangan membuat pipa minat baru.
- Halaman: /sponsor, /admin tab sponsor. Untuk: bendahara dan sponsor.
- Selesai bila: Sisa kuota turun saat sepakat dan penerimaan tampil di kas sekali.
- Bukti: src/hak/sponsor.js SPONSOR_MINAT_STATUS berhenti di sepakat; public/sponsor.js:20 menampilkan kuota tetap; kas tidak membaca sponsor.
- Perlu pemilik: Format tagihan sponsor dan rekening penerima.

**123. Buka formulir ajakan kerja sama untuk lembaga tanpa akun** (dampak 3, kerja sedang)

- Sekarang: Lembaga luar yang ingin bermitra tidak bisa mengirim ajakan karena formulirnya di balik login.
- Usulan: Buat formulir publik yang memakai rute ajakan yang sudah punya jebakan bot dan batas laju, tanpa membuka daftar mitra.
- Koreksi pemeriksa: Tautkan /mitra ke formulir /sponsor atau tambah bentuk 'kerja sama' di sana; rute publik baru hanya bila antrean mitra dengan batas jawab diperlukan.
- Halaman: /mitra, /sponsor. Untuk: calon mitra dan bidang kerja sama.
- Selesai bila: Tamu mengirim ajakan dan muncul di antrean admin dengan batas jawab.
- Bukti: src/mitra.js POST /api/mitra/ajakan memanggil perlu(p); src/worker.js:173-180 API_PUBLIK tidak memuatnya.
- Perlu pemilik: Izin rute tanpa sesi baru (D24).

**124. Konfirmasi surel pelanggan buletin sebelum dianggap aktif** * (dampak 3, kerja sedang)

- Sekarang: Siapa pun bisa mendaftarkan surel orang lain dan langsung berstatus aktif serta ikut terunduh di CSV.
- Usulan: Simpan pendaftar tamu sebagai 'menunggu' sampai tautan konfirmasi diklik, dan keluarkan yang belum terkonfirmasi dari daftar kirim.
- Halaman: /langganan. Untuk: pemilik surel, METI (persetujuan sah).
- Selesai bila: Uji: surel tamu baru berstatus menunggu, token salah ditolak, CSV kirim hanya berisi yang aktif.
- Bukti: src/langganan.js POST /api/langganan terbuka untuk tamu dan tidak ada langkah konfirmasi; src/hak/langganan.js:17-18 langsung status aktif; docs/perencanaan/NEWSLETTER.md:14 merancangnya tetapi belum ada.
- Perlu pemilik: Pengirim surel (K19)
- Pernah diusulkan: docs/perencanaan/NEWSLETTER.md butir 2

**125. Buka pendaftaran acara berbayar untuk peserta tanpa akun** (dampak 3, kerja besar)

- Sekarang: Ada tarif umum, tetapi orang luar tidak bisa mendaftar karena seluruh acara di balik login.
- Usulan: Satu halaman acara publik per acara yang diizinkan admin: daftar, unggah bukti, dan tiket lewat tautan bertoken.
- Halaman: /event. Untuk: peserta umum dan kas METI.
- Selesai bila: Tamu bisa mendaftar satu acara yang dibuka; acara lain tetap tertutup.
- Bukti: src/worker.js:171 pola PUBLIK tidak memuat acara; src/acara_materi.js tarif anggota dan umum.
- Perlu pemilik: Izin membuka halaman tanpa login (D19, D24).

### Alat hitung

**126. Hitung target daerah dengan energi, bukan kapasitas** (dampak 3, kerja sedang)

- Sekarang: Target RUED berupa porsi energi primer diperlakukan sebagai porsi MW pembangkit, sehingga tambahan MW menyesatkan.
- Usulan: Tambah faktor kapasitas per teknologi: ubah target porsi menjadi porsi listrik (MWh), lalu pilih bauran untuk mendapat MW; sebut bila hanya sektor listrik.
- Koreksi pemeriksa: Hanya B24: arahkan ke /hitung#bauran-daerah atau pakai ulang rumusnya.
- Halaman: /alat?a=B24, /hitung#bauran-daerah. Untuk: Pemerintah daerah.
- Selesai bila: Hasil menyebut MWh dan MW per teknologi dengan faktor kapasitas yang bisa diubah.
- Bukti: public/inti/alat_rumus.js targetDaerah komentar 'porsi target diperlakukan sebagai porsi kapasitas (ukuran berbeda, hipotesis)'; kamus alat.c.target_ukuran.

**127. Satukan hitungan kelayakan jual listrik dengan model keuangan** (dampak 3, kerja sedang)

- Sekarang: Alat kelayakan PJBL memberi IRR dan DSCR tanpa pajak dan penurunan produksi, berbeda dari model keuangan lengkap yang sudah ada.
- Usulan: D03 meneruskan ke hitungModel dengan harga dua tahap, lalu tautkan ke /investasi#model dengan isian terbawa.
- Halaman: /alat?a=D03. Untuk: Pengembang dan pendana.
- Selesai bila: Angka D03 sama dengan model keuangan untuk isian yang sama.
- Bukti: public/inti/alat_rumus_buku.js pjbl (sebelum pajak, tanpa degradasi); public/inti/model_keuangan_rumus.js hitungModel memuat tarifTahun2, degr, pajak.

**128. Perbarui BPP 2020 yang jadi tarif bawaan proyek** (dampak 3, kerja sedang)

- Sekarang: Tarif jual bawaan dan skor lokasi masih memakai BPP tahun 2020.
- Usulan: Cari BPP terbaru yang resmi; bila tidak ada, minta pemakai mengisi tarif sendiri dan tampilkan tahun 2020 jelas di hasil.
- Koreksi pemeriksa: Tampilkan tahun BPP di hasil /hitung (pltmh, pltb, pltp), dan perbarui angka bila dokumen baru tersedia.
- Halaman: /hitung, /cek-lokasi. Untuk: Pengembang.
- Selesai bila: Tahun BPP tampil di hasil atau angka sudah diperbarui dengan sumber.
- Bukti: hitung_asumsi.json bpp_nasional 1027.7, catatan 'BPP 2020; belum ada angka resmi lebih baru'; dipakai cadangan tarif di pltmh.js, pltb.js, pltp.js.
- Perlu pemilik: Akses dokumen BPP terbaru bila tidak terbit umum.
- Pernah diusulkan: ULASAN-ISI.md, /cek-lokasi perbaiki 2/2

**129. Banding dua sampai empat lokasi berdampingan** (dampak 3, kerja sedang)

- Sekarang: /banding hanya membandingkan provinsi, organisasi, dan proyek; kandidat lokasi tidak bisa dibandingkan.
- Usulan: Simpan titik dari cek lokasi ke daftar (maksimal empat) dan tampilkan tabel komponen skor serta jarak berdampingan.
- Halaman: /cek-lokasi. Untuk: Pengembang yang memilih lahan.
- Selesai bila: Tiga titik tampil dalam satu tabel dan bisa diunduh.
- Bukti: public/banding_hitung.js MODE = prov, org, pro; cek-lokasi.js hanya menyimpan satu titik di alamat.
- Pernah diusulkan: RANCANGAN-BERIKUTNYA.md no. 17

**130. Tambah kemiringan dan ketinggian ke cek lokasi** (dampak 3, kerja sedang)

- Sekarang: Lahan curam lolos tanpa peringatan karena lereng tidak dinilai.
- Usulan: Siapkan peta lereng ringkas dari data elevasi terbuka (seperti lapisan bahaya berupa gambar) dan jadikan pengurang skor serta kartu sendiri.
- Halaman: /cek-lokasi. Untuk: PLTS darat dan angin.
- Selesai bila: Titik di lereng curam menampilkan derajat dan peringatan.
- Bukti: grep 'kemiringan/lereng/slope/elevasi' di cek-lokasi.js dan cek_lokasi_hitung.js: nihil; BOBOT hanya sumber, jaringan, lahan, bahaya, bpp.
- Perlu pemilik: Setujui sumber elevasi dan lisensinya.

**131. Simpan dan bandingkan beberapa skenario hitungan** (dampak 3, kerja sedang)

- Sekarang: Tidak bisa menaruh dua rancangan (tunai lawan pinjaman, dengan atau tanpa baterai) berdampingan.
- Usulan: Tombol 'simpan sebagai skenario' hingga tiga, lalu tabel selisih hasil utama dan CSV.
- Halaman: /hitung. Untuk: Investor dan pemda.
- Selesai bila: Dua skenario tampil berdampingan dengan selisih.
- Bukti: public/hitung/mesin.js aksi simpan menimpa satu kunci localStorage; tidak ada tampilan banding skenario di public/hitung.

**132. Kalkulator insentif pajak dan bea per proyek** (dampak 3, kerja sedang)

- Sekarang: Belum ada alat yang menghitung insentif apa berlaku dan berapa pengaruhnya ke balik modal.
- Usulan: Alat di /investasi#pembiayaan: pilih teknologi dan nilai modal, hitung tax allowance, pembebasan bea masuk, dan PPN dari insentif.json, lalu masukkan ke model keuangan.
- Koreksi pemeriksa: Tambahkan dulu medan tarif/nilai bersumber pada insentif yang berlaku sebelum menghitung IRR.
- Halaman: /investasi#pembiayaan, /alat?a=D06. Untuk: Investor.
- Selesai bila: Hasil menampilkan IRR dengan dan tanpa insentif beserta dasar hukum.
- Bukti: grep 'tax holiday/tax allowance/BPHTB' di public/*.js, alat, hitung, inti: nihil; D06 meminta tarif bea, PPN, PPh diisi kosong.
- Pernah diusulkan: FITUR-200.md A17

**133. Isikan tarif impor resmi di hitungan modul sampai lokasi** (dampak 3, kerja sedang)

- Sekarang: Tiga tarif (bea masuk, PPN, PPh impor) kosong sehingga hasil berhenti di nilai CIF.
- Usulan: Panen tarif per kode HS untuk modul, inverter, dan baterai dari INSW atau BTKI, simpan bertanggal, dan jadikan bawaan yang bisa diubah.
- Halaman: /alat?a=D06. Untuk: Pemasok dan EPC.
- Selesai bila: Memilih barang mengisi tarif dengan tautan sumber dan tanggal.
- Bukti: public/alat/lanjutan3.js D06: bm, ppn, pph bernilai null; hasil hanya CIF sampai diisi.

**134. Beri pemakai jalan memilih pasokan listrik hijau** (dampak 3, kerja sedang)

- Sekarang: /pasar-listrik-hijau menandai REC dan tarif hijau belum tersedia serta tidak mengantar ke hitungan yang sudah ada.
- Usulan: Tambah bagian 'Mau listrik hijau?' yang membandingkan REC, PLTS atap, dan PPA dengan tautan B22, C02, C03 dan isian terbawa.
- Halaman: /pasar-listrik-hijau. Untuk: Pembeli korporat.
- Selesai bila: Halaman menampilkan tiga jalur dengan biaya per tahun untuk kebutuhan yang diisi.
- Bukti: public/pasar_hijau.js tanpa tautan /alat (grep 0); pasar_hijau.json celah: tarif_hijau; alat B22, C02, C03 sudah ada.

### Data

**135. Saring portal data agar kumpulan utama mudah ditemukan** (dampak 3, kerja sedang)

- Sekarang: Portal memuat 1.016 berkas, banyak di antaranya potongan teknis untuk layar, sehingga kumpulan yang berguna tenggelam.
- Usulan: Keluarkan berkas turunan layar (teks, potongan ruang analisis) dari daftar dan kelompokkan berkas per provinsi menjadi satu entri.
- Koreksi pemeriksa: Kelompokkan laporan/ (438) dan rapor/ menjadi entri gabungan di daftar; bagian kumpulan utama sudah ada.
- Halaman: /data. Untuk: peneliti, wartawan.
- Selesai bila: Daftar awal berisi puluhan kumpulan bermakna, sisanya lewat pencarian
- Bukti: katalog_data.json jumlah 1016, tema 'data' 569; public/data.js menyembunyikan tema pelaku dari daftar awal

**136. Kerjakan antrean 136 proyek yang belum dicocokkan** (dampak 3, kerja sedang)

- Sekarang: Data proyek terpadu menyimpan 136 kecocokan yang menunggu tinjauan dan 26 proyek berstatus tidak diketahui.
- Usulan: Buat layar tinjau sederhana di admin (terima, tolak, beri sumber) yang menulis ke berkas koreksi.
- Halaman: /admin, /proyek. Untuk: admin, investor, pengembang.
- Selesai bila: Putusan admin tersimpan dan antrean menyusut pada bangun berikutnya
- Bukti: proyek_terpadu.json: antrean_tinjau 136 butir; status tidak-diketahui 26 dari 590

**137. Tingkatkan ketepatan lokasi proyek di peta** (dampak 3, kerja sedang)

- Sekarang: Hanya 159 dari 590 proyek punya titik tepat, sisanya ditaruh di pusat kabupaten atau provinsi.
- Usulan: Cocokkan ke data OSM pembangkit dan GEM yang sudah ada di repo, lalu beri tanda jelas pada titik perkiraan di peta dan unduhan.
- Koreksi pemeriksa: Fokus pada menaikkan jumlah titik tepat lewat pencocokan OSM/GEM; penanda perkiraan sudah ada.
- Halaman: /peta, /cek-lokasi. Untuk: pemda, warga, pengembang.
- Selesai bila: Jumlah titik tepat naik dan titik perkiraan terbedakan
- Bukti: proyek_terpadu.json presisi: kabupaten 221, provinsi 210, titik_persis 159; public/data/pembangkit_osm.json ada

**138. Isi emisi nasional per subsektor** (dampak 3, kerja sedang)

- Sekarang: Data emisi provinsi hanya perkiraan pihak luar dan emisi nasional per subsektor masih kosong.
- Usulan: Isi dari laporan inventarisasi resmi yang terbuka (BUR/BTR ke UNFCCC) dengan halaman rujukan.
- Halaman: /wilayah, /target. Untuk: peneliti, wartawan, pemda.
- Selesai bila: Angka nasional per subsektor tampil bersumber resmi
- Bukti: emisi_provinsi.json meta: 'Emisi nasional per subsektor masih kosong'; celah SIGN SMART tidak dapat diakses

**139. Buat API baca berkunci untuk mitra dan peneliti** (dampak 3, kerja sedang)

- Sekarang: Semua data butuh sesi peramban, jadi peneliti atau pemda tidak bisa mengambil data dari skrip mereka.
- Usulan: Sediakan beberapa alamat baca saja berkunci dengan batas laju untuk kumpulan yang lisensinya jelas, memakai pembatas yang sudah ada.
- Koreksi pemeriksa: Hanya kunci per mitra terdaftar, dicatat di D24, menunggu keputusan pemilik; jangan jadi API terbuka.
- Halaman: /data. Untuk: peneliti, mitra, media.
- Selesai bila: Kunci sah mendapat data, tanpa kunci ditolak, diuji integrasi
- Bukti: src/worker.js API_PUBLIK dan PUBLIK tidak memuat data; grep 'API publik/kunci API' di src: tidak ada rute
- Perlu pemilik: Keputusan siapa yang boleh dan lisensi apa yang dibagikan
- Pernah diusulkan: RENCANA/BRAINSTORM: API publik terbatas untuk mitra

**140. Sediakan tabel data di balik setiap grafik** * (dampak 3, kerja sedang)

- Sekarang: Pembaca layar hanya mendengar nama grafik, sedangkan angkanya tersimpan di tooltip yang tersembunyi.
- Usulan: Di grafik.js, sertakan tombol 'Lihat angka' yang membuka tabel dari data yang sama, sekali untuk semua grafik.
- Halaman: semua halaman bergrafik. Untuk: pengguna pembaca layar, peneliti yang ingin menyalin angka.
- Selesai bila: Setiap grafik punya tabel yang bisa dibuka dengan papan ketik, dijaga uji.
- Bukti: public/grafik.js:13 membungkus SVG dengan role="img" dan aria-label saja; 28 berkas mengimpor grafik.js (grep -l); tidak ada padanan tabel di modul itu.

### Mesin, keamanan, dan jangkauan

**141. Simpan satu cadangan terenkripsi di luar akun Cloudflare** (dampak 3, kerja sedang)

- Sekarang: Basis data, time travel, dan cadangan R2 berada di satu akun; akun terkunci berarti semuanya hilang bersamaan.
- Usulan: Sekali seminggu enkripsi ekspor dengan kunci publik pemilik dan kirim ke penyimpanan kedua yang privat.
- Halaman: Operasi cadangan. Untuk: Organisasi METI.
- Selesai bila: Salinan luar bisa didekripsi dan dipulihkan ke SQLite lokal.
- Bukti: cadangan-d1.yml mengunggah hanya ke jaringan-meti-cadangan; OPERASIONAL.md (g): tidak ada penyedia kedua
- Perlu pemilik: Tempat penyimpanan kedua dan kunci enkripsi

**142. Pecah katalog hukum yang diunduh utuh** (dampak 3, kerja sedang)

- Sekarang: Layar hukum mengunduh katalog 3,1 MB (sekitar 206 KB terkompresi) sekaligus.
- Usulan: Pipa membuat indeks ringkas plus potongan per jenis, seperti pola kamus istilah.
- Halaman: /regulasi. Untuk: Pembaca regulasi.
- Selesai bila: Berkas itu keluar dari daftar pengecualian anggaran.
- Bukti: tests/anggaran-kinerja.test.mjs DIMUAT_LAYAR data/hukum/katalog.json 3.110.159; ukur brotli lokal 206.426 B
- Pernah diusulkan: tests/anggaran-kinerja.test.mjs butir 17 (tiket pustaka hukum)

**143. Jalankan masa simpan catatan jejak** (dampak 3, kerja sedang)

- Sekarang: Jejak memuat hash IP dan surel tersamar tetapi pemicu basis data melarang hapus, jadi masa simpan yang ditulis tidak pernah berlaku.
- Usulan: Migrasi yang mengizinkan hapus hanya untuk baris lebih tua dari batas, atau mengosongkan kolom IP, dipanggil dari sapu harian.
- Halaman: Cron harian. Untuk: Semua pemilik data.
- Selesai bila: Uji: baris lewat batas bersih, baris muda tetap tidak bisa diubah atau dihapus.
- Bukti: migrations/0002_jejak.sql trigger jejak_tanpa_hapus; tidak ada DELETE FROM jejak di src; KEPUTUSAN-METI.md C-26 (bawaan 12 bulan)
- Perlu pemilik: Pastikan lama simpan 12 bulan atau 2 tahun

**144. Bereskan foto tanpa lisensi dan data bersyarat nonkomersial** (dampak 3, kerja sedang)

- Sekarang: Sekitar 129 foto tokoh tanpa lisensi dan data bersyarat masih terpakai, sementara situs sudah punya fitur iklan dan sponsor.
- Usulan: Ganti foto tanpa lisensi dengan inisial, dan tandai data nonkomersial agar tidak masuk unduhan atau produk bersponsor.
- Halaman: /direktori, /data, /kredit-foto. Untuk: Organisasi METI.
- Selesai bila: Uji memastikan tiap foto tokoh punya catatan lisensi.
- Bukti: KEPUTUSAN-METI.md C-24 masih terbuka; src/iklan.js dan /sponsor aktif
- Perlu pemilik: Keputusan atas C-24
- Pernah diusulkan: KEPUTUSAN-METI.md C-24

**145. Pantau pemakaian kuota Workers, D1, dan R2** (dampak 3, kerja sedang)

- Sekarang: Tidak ada peringatan sebelum kuota habis, padahal kuota tulis D1 pernah habis dan membuat login gagal.
- Usulan: Layar kesehatan menampilkan perkiraan baris tulis harian dan ukuran basis data, dan pasang pemberitahuan pemakaian di dasbor.
- Halaman: /admin (kesehatan). Untuk: Pengelola situs.
- Selesai bila: Peringatan muncul saat pemakaian melewati 60 persen batas.
- Bukti: kuota.yml direncanakan di INFRASTRUKTUR.md:349 tetapi tidak ada di .github/workflows; catatan 9 Nov 2026 di uji_asap_live.mjs
- Perlu pemilik: Token baca analitik Cloudflare
- Pernah diusulkan: INFRASTRUKTUR.md 4 (kuota.yml)

**146. Pecah direktori.js dan direktori.css per tab** (dampak 3, kerja besar)

- Sekarang: Dua berkas direktori (315 KB dan 272 KB mentah) masih satu gumpal, sehingga halaman terberat mengunduh semua tab sekaligus.
- Usulan: Pindahkan tiap tab ke modul yang diimpor saat dibuka, beserta gayanya, dan turunkan angka SISA tiap langkah.
- Halaman: /direktori. Untuk: Semua anggota.
- Selesai bila: Kedua berkas di bawah ambang umum dan muatan /direktori turun minimal 25 persen.
- Bukti: tests/anggaran-kinerja.test.mjs SISA direktori.js 315.216 dan direktori.css 272.120; anggaran.spec /direktori 100 permintaan 1,09 MB

**147. Tetapkan lisensi kode dan data di repo publik** (dampak 2, kerja kecil)

- Sekarang: Repo publik tidak punya berkas lisensi, sehingga status pemakaian ulang kode dan data tidak jelas.
- Usulan: Tambah LICENSE untuk kode dan catatan terpisah untuk data serta foto yang mengikuti lisensi sumbernya.
- Halaman: Repo dan /data. Untuk: Pemakai data dan pemilik.
- Selesai bila: LICENSE ada dan /data menautnya.
- Bukti: gh api repo: license null; tidak ada LICENSE* di akar repo
- Perlu pemilik: Pilihan lisensi

### Pengalaman pemakai

**148. Terjemahkan contoh pertanyaan Tanya dan pahami pertanyaan berbahasa Inggris** (dampak 3, kerja sedang)

- Sekarang: Contoh pertanyaan sama-sama berbahasa Indonesia di tiga bahasa karena pencari data hanya mengenali kata Indonesia.
- Usulan: Tambah padanan Inggris dan Mandarin pada aturan pemilih data, lalu terjemahkan contoh dan saran.
- Halaman: /tanya. Untuk: Pemakai Inggris dan Mandarin.
- Selesai bila: Setiap contoh dalam tiga bahasa menghasilkan jawaban berdata pada uji.
- Bukti: public/tanya.js:12 CONTOH; zh.json thal.q.* dan tny.q.* bernilai Indonesia; aturan ISI dan ATURAN di src/tanya_alat.js hanya Indonesia

**149. Lengkapi 517 teks Mandarin yang masih jatuh ke Inggris** (dampak 3, kerja sedang)

- Sekarang: Mode Mandarin menampilkan teks Inggris di Panduan Proyek dan beberapa modul lain.
- Usulan: Terjemahkan kunci pp.*, rs.*, le.*, tl.*, pb.* dan sisanya, mulai dari /panduan-proyek.
- Halaman: /panduan-proyek dan modul terkait. Untuk: Pemakai berbahasa Mandarin.
- Selesai bila: Selisih kunci id dan zh nol.
- Bukti: Hitung python atas public/i18n: id 33030 kunci, zh 32513; 517 hilang (pp.* 167, le.* 89, tl.* 85, pb.* 28)

**150. Hapus catatan perlu ditinjau yang terlihat pemakai Inggris** (dampak 3, kerja sedang)

- Sekarang: Teks Inggris masih memuat catatan internal "needs review" di layar pemakai.
- Usulan: Minta penutur Inggris dan Mandarin meninjau halaman utama, perbaiki, lalu buang penanda dari kamus.
- Halaman: Beranda, cakupan data, metode. Untuk: Tamu dan mitra internasional.
- Selesai bila: Tidak ada catatan tinjauan internal di teks penjelas en.json, kecuali label status data yang memang disengaja.
- Bukti: Hitung python: 39 nilai en.json memuat "needs review", misalnya beranda.sensus.sumber, cak.ey, lg.pv.catatan
- Perlu pemilik: Penunjukan peninjau Inggris dan Mandarin
- Pernah diusulkan: RANCANGAN-BAHASA-DAN-KECEPATAN.md, Rancangan bahasa no. 4

## Yang menunggu pemilik

| No | Rekomendasi | Yang diperlukan |
| --- | --- | --- |
| 1 | Tampilkan nomor rekening di bagian tagihan iuran | Pastikan rekening sudah diisi di pengaturan pendaftaran. |
| 2 | Terbitkan paket sponsor agar halaman sponsor tidak kosong | Nama acara, harga, dan manfaat paket yang disetujui METI. |
| 3 | Perpanjang KTA saat tagihan iuran ditandai lunas | Aturan untuk tagihan tahun lama: ikut memperpanjang atau tidak. |
| 5 | Jangan tagih pelajar dengan tarif individu | Daftar anggota lama yang sebenarnya pelajar, bila ada. |
| 6 | Masukkan semua penerimaan iuran dan acara ke buku kas | Apakah ada penerimaan yang sudah dicatat manual dan perlu dibalik agar tidak ganda. |
| 7 | Pilih dan pasang pengirim surel untuk anggota | Pilihan penyedia, domain pengirim, dan kunci (C-08). |
| 9 | Masukkan provinsi pendaftar ke profil saat disetujui | Apakah admin wilayah boleh melihat nama anggota yang menyembunyikan lokasinya. |
| 14 | Izinkan lowongan terbit ditutup atau diturunkan | Lama tayang bawaan |
| 16 | Tandai akun pengurus yang tidak punya jabatan aktif | Aturan: apakah peran turun saat periode berakhir |
| 19 | Hapus batas kapasitas PLTS atap sebesar daya tersambung | Cocokkan Pasal 12 ke naskah resmi (data masih berstatus belum dicocokkan). |
| 27 | Nyalakan bot panen dan pasang kunci sumber | Variabel BOT_AKTIF, secrets, dan izin Actions membuat PR |
| 29 | Buat proyek, lembaga, dan regulasi bisa diperbarui otomatis | Izin menaruh masukan panen di R2 dan kredensial di GitHub |
| 37 | Nyalakan cadangan harian basis data yang masih mati | Token Cloudflare, id akun, bucket R2 cadangan |
| 38 | Tayangkan hanya sesudah uji lulus | Rahasia Cloudflare dan memutus koneksi git di dasbor |
| 39 | Pasang pemantau dari luar tiap beberapa menit | Pilih layanan pemantau dan alamat penerima |
| 40 | Buka beranda, daftar, sponsor, dan langganan untuk mesin pencari | Keputusan bahwa halaman publik boleh terindeks |
| 42 | Buka jalur keberatan dan hapus data untuk orang tanpa akun | Alamat atau penanggung jawab privasi dan batas waktu jawab (KEAMANAN-PRIVASI KP-1) |
| 47 | Terbitkan KTA sekaligus saat pendaftaran lunas disetujui | Masa berlaku awal dan jenis KTA untuk tiap kategori pendaftaran. |
| 48 | Buka perpanjangan mandiri untuk anggota badan usaha dan organisasi | Pemetaan anggota badan lama ke NGO, usaha kecil, atau usaha besar. |
| 49 | Buat surat tagihan dan kuitansi cetak untuk tagihan iuran | Nama, alamat, dan penanda tangan yang tercetak. |
| 55 | Izinkan pembuat acara mencatat kehadiran dan menutup acaranya | Apakah sertifikat acara anggota boleh terbit tanpa tinjauan METI. |
| 56 | Buat siaran pers bisa dibaca wartawan tanpa login | Izin membuka halaman tanpa login (D19). |
| 59 | Sediakan berita acara hasil pemungutan suara yang bisa dicetak | Susunan penanda tangan berita acara |
| 65 | Buat 'Proyek saya' yang membawa isian antaralat | Simpan di perangkat saja atau di akun anggota. |
| 75 | Isi lisensi pada setiap kumpulan data di katalog | Keputusan untuk sumber berstatus perlu izin |
| 76 | Samakan lisensi GEM di semua berkas dengan hasil verifikasi | Minta izin tertulis GEM atau putuskan pemisahan |
| 77 | Buat tautan kutipan bisa diperiksa orang tanpa akun | Izin membuka halaman keterangan untuk publik |
| 82 | Isi realisasi kuota PLTS atap per wilayah | Kirim surat permintaan data atas nama METI |
| 88 | Cadangkan juga berkas unggahan di R2 | Izin bucket cadangan |
| 89 | Kurangi tulisan D1 per tampilan halaman | Konfirmasi paket Workers saat ini (gratis atau berbayar) |
| 92 | Buat alur permintaan hapus yang menganonimkan akun | Persetujuan aturan anonimisasi |
| 93 | Tulis halaman privasi khusus situs ini | Tinjauan naskah oleh pengurus atau penasihat hukum |
| 96 | Lindungi cabang main di repo publik | Izin mengubah pengaturan repo |
| 98 | Putuskan dan nyalakan penghapusan pendaftar yang ditolak | Keputusan masa simpan 90 hari |
| 102 | Sediakan permintaan atur ulang sandi yang masuk antrean admin | Nomor WhatsApp admin; atau penyedia surel bila ingin tautan otomatis |
| 115 | Buka halaman Tentang untuk tamu sesuai peta situs | Keputusan membuka /tentang (mengubah D19) |
| 118 | Kirim pengingat iuran lewat WhatsApp bagi yang setuju | Nomor bot WhatsApp aktif (WA_RAHASIA). |
| 122 | Lanjutkan minat sponsor yang sepakat sampai tagihan dan sisa kuota | Format tagihan sponsor dan rekening penerima. |
| 123 | Buka formulir ajakan kerja sama untuk lembaga tanpa akun | Izin rute tanpa sesi baru (D24). |
| 124 | Konfirmasi surel pelanggan buletin sebelum dianggap aktif | Pengirim surel (K19) |
| 125 | Buka pendaftaran acara berbayar untuk peserta tanpa akun | Izin membuka halaman tanpa login (D19, D24). |
| 128 | Perbarui BPP 2020 yang jadi tarif bawaan proyek | Akses dokumen BPP terbaru bila tidak terbit umum. |
| 130 | Tambah kemiringan dan ketinggian ke cek lokasi | Setujui sumber elevasi dan lisensinya. |
| 139 | Buat API baca berkunci untuk mitra dan peneliti | Keputusan siapa yang boleh dan lisensi apa yang dibagikan |
| 141 | Simpan satu cadangan terenkripsi di luar akun Cloudflare | Tempat penyimpanan kedua dan kunci enkripsi |
| 143 | Jalankan masa simpan catatan jejak | Pastikan lama simpan 12 bulan atau 2 tahun |
| 144 | Bereskan foto tanpa lisensi dan data bersyarat nonkomersial | Keputusan atas C-24 |
| 145 | Pantau pemakaian kuota Workers, D1, dan R2 | Token baca analitik Cloudflare |
| 147 | Tetapkan lisensi kode dan data di repo publik | Pilihan lisensi |
| 150 | Hapus catatan perlu ditinjau yang terlihat pemakai Inggris | Penunjukan peninjau Inggris dan Mandarin |
