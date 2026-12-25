# Lembar lengkap: SROI, per energi, per proyek, per sektor, potensi belum digarap

Permintaan pemilik 25 Des 2026 (13 butir) ditambah 12 usulan yang disetujui. Keputusan E di KEPUTUSAN-METI.md tetap menang.

## 1. Prinsip
- Tidak membuat halaman induk baru bila yang ada bisa memuatnya: energi di `/topik/<id>`, proyek di `/p/<id>`, sektor di `/sektor`, alat hitung di `/hitung/sroi`. Maksimum enam tab (E-41).
- Lembar merangkai data yang sudah ada dan menautkan ke halaman rinciannya. Teks tidak disalin ulang.
- Tiap angka bertanda resmi, turunan, atau hipotesis, dengan sumber dan tahun. Isian perkiraan tidak pernah tampil seperti data.
- Bagian tanpa data ditulis "belum ada data" satu baris, bukan kerangka kosong dan bukan nol.
- Urutan bagian sama di semua lembar, gambar dulu lalu keterangan.

## 2. SROI (`/hitung/sroi`)
Rumus: `SROI = NK(manfaat bersih) / NK(investasi dan biaya operasi yang ditanggung pemberi masukan)`.
Manfaat bersih tahun t = jumlah x nilai satuan x (1 - tetap terjadi) x (1 - pindah tempat) x andil proyek x (1 - luntur)^(t-1).
- Biaya operasi masuk satu sisi saja (penyebut). Dilaporkan juga nilai kini bersih dan masa balik sosial.
- Tiga kacamata berdampingan dan tidak pernah dijumlah: finansial (IRR investor), ekonomi (EIRR, tanpa pajak dan subsidi), sosial (SROI).
- Dampak: hemat bahan bakar, kesehatan, emisi, pekerjaan, pendidikan, waktu, padam yang terhindar, pendapatan usaha, kerugian yang ditanggung pihak lain (lahan, mata pencaharian). Dampak buruk masuk sebagai angka negatif.
- Jangan hitung ganda: hemat solar yang sudah menjadi pendapatan proyek tidak dihitung lagi sebagai manfaat warga; harga karbon dan biaya sosial karbon dipilih satu.
- Pekerjaan: hanya selisih terhadap pendapatan pembanding. Waktu: sebagian dari upah setempat.
- Tiap nilai rupiah punya rendah, tengah, tinggi, sumber, tahun, cara penyesuaian ke rupiah tahun berjalan (inflasi, bukan hanya kurs). Tanpa sumber yang terbuka: tidak diberi nilai, pengguna mengisi sendiri.
- Hasil selalu rentang, ditambah grafik asumsi mana yang paling menggeser hasil.
- Panduan pembaca: cara menghitung langkah demi langkah, tabel "dampak menjadi rupiah", contoh yang jelas ditandai karangan.
- Data nilai: `public/data/nilai_dampak.json`, `{id, dampak, satuan, rendah, tengah, tinggi, tahun, cara, sumber[], bukti}`.
- Uji: contoh dihitung tangan, anuitas, luntur, dampak negatif, tidak ada hitung ganda, pembagi nol ditolak.

## 3. Bagian lembar (urutan tetap)
1. Kenapa perlu: masalah yang dijawab, dan biaya bila tidak dibangun.
2. Teknologi yang bisa dipakai, terbaik dunia lawan Indonesia (sota_teknologi.json).
3. Riset: sudah siap dipakai, sedang diuji, masih di laboratorium (riset.json, inovasi).
4. Keadaan sekarang dan integrasinya: jaringan, penyimpanan, lahan, permintaan.
5. Peta pemain dan jejaring (peta_pemain.json, jejaring).
6. Biaya dan kelayakan: alat hitung terisi awal dari data proyek.
7. Dampak ekonomi dan SROI, siapa untung dan siapa menanggung.
8. Risiko, penyebab gagal, tahap dan hambatannya.
9. Rantai pasok, TKDN, tenaga kerja, akhir masa pakai.
10. Potensi, skenario, dan yang belum digarap.
11. Peluang kerja sama dan pembeli listriknya.
12. Sumber.
Ringkasan satu halaman siap cetak memakai menu cetak yang ada.

## 4. Proyek dan sektor
- Proyek: isi otomatis dari proyek_terpadu lewat `inti/agregat_proyek.js`. Capex dan produksi hasil patokan diberi tanda perkiraan beserta rumusnya.
- Skor kesiapan: hanya dari medan yang benar-benar tercatat (izin, lahan, PPA, dana, teknologi). Tampilkan berapa medan yang diketahui; di bawah tiga medan tidak ada skor. Bukan penilaian mutu pengembang.
- Tidak menuduh: hambatan dan kegagalan hanya bila ada sumbernya.
- Sektor: rekap proyek dan pemain, dengan bagian yang sama.

## 5. Potensi belum digarap (`public/data/potensi_belum.json`)
Tiap butir: potensi di Indonesia (angka, sumber), yang sudah dipakai, contoh negara lain yang kondisinya mirip (apa yang mirip, apa yang beda), hasil terukur di sana, syarat supaya bisa di sini, langkah pertama. Contoh gagal juga dimuat bila bersumber.

## 6. Selesai bila
Uji baru dan gerbang lulus, angka diperiksa agen lain ke sumber asli, layar dilihat pada 1440 dan 375, waktu muat diukur, teks id dan en lolos GAYA-TULIS.md.

## 7. Peta startup dan perusahaan energi terbarukan Indonesia (permintaan pemilik 25 Des 2026)
Satu bagian di `/sektor` dengan dua tampilan atas data dan saringan yang sama:
- **Rantai pasok**: baris = sektor (surya, angin, hidro, panas bumi, bioenergi, sampah, penyimpanan, kendaraan listrik, efisiensi, hidrogen, karbon, data dan perangkat lunak); kolom = tahap (bahan dan komponen, pembuat alat, pengembang, rancang bangun dan pemasangan, operasi dan layanan, pembiayaan, penjualan ke pengguna, akhir masa pakai). Sel berisi logo; tanpa logo pakai inisial. Sel kosong tampil sebagai celah peluang, bertulis "belum tercatat", bukan "tidak ada".
- **Peta**: provinsi diwarnai menurut jumlah, titik per kota; klik daerah menampilkan logo di sana. Kantor pusat dan wilayah kerja dibedakan (kebanyakan berkantor di Jakarta, jadi peta kantor saja menyesatkan).
- Arahkan kursor atau fokus: nama, sektor, peran, kota, tahun berdiri. Klik atau Enter: panel (yang dikerjakan, peran di rantai, wilayah kerja, pendanaan yang diumumkan, situs, sumber, tautan `/o/<id>`). Di HP: ketuk.
- Saringan: startup saja (bawaan) atau semua perusahaan; sektor; tahap; provinsi. Ekspor memakai menu yang ada.
- Ukuran startup: berbasis di Indonesia, berdiri 2010 atau sesudahnya, usaha inti energi terbarukan atau pendukung langsungnya, bukan anak usaha BUMN atau konglomerasi (yang diakuisisi tetap dimuat, ditandai). Status aktif diperiksa dari situs resmi; yang tutup ditandai, tidak dihapus.
- Data: tambah ke organisasi lewat jalur pelengkap yang ada (`startup`, `sektor_startup[]`, `tahap_rantai[]`, `kota`, `prov_kode`, `wilayah_kerja[]`, `sumber[]`, `diperiksa`), satu id per perusahaan, tanpa kembar (contoh: Xurya tercatat dua kali).
- Sumber: situs resmi perusahaan, siaran pendanaan, portofolio pemodal dan akselerator, lembaga pemerintah. 1001startup.id tidak dipanen (ADR-06). LinkedIn hanya ditautkan. Logo dari situs resmi lewat pipa logo yang ada.

## 8. Teknologi dan inovasi yang akan memengaruhi energi terbarukan (permintaan pemilik 25 Des 2026)
Bagian "Inovasi ke depan" di `/teknologi` (dalam batas enam tab), data `public/data/inovasi_depan.json`.
- Tiap teknologi menjawab: apa itu, pengaruhnya pada energi terbarukan (menambah permintaan, memudahkan penyerapan, menurunkan biaya, atau menghambat), seberapa siap (tahap dan bukti terpasang), angka kini dan arah biayanya, kapan mulai terasa di Indonesia (rentang, hipotesis), posisi Indonesia, siapa yang mengerjakan, yang perlu disiapkan, risikonya.
- Gambar utama: gelembung dampak lawan kesiapan, ukuran = besaran listrik atau kapasitas yang tersangkut bila ada datanya; dampak dinilai dengan rubrik tertulis, bukan kesan.
- Dua arah ditulis jujur: contoh AI menaikkan kebutuhan listrik pusat data sekaligus membantu prakiraan dan operasi.
- Perkiraan masa depan selalu menyebut lembaga, tahun terbit, dan skenarionya. Klaim pabrikan ditandai klaim.

## 9. Tahapan, risiko, dan karakter tiap energi (permintaan pemilik 25 Des 2026)
- Tahapan tiap energi dari gagasan sampai operasi dan akhir masa pakai: yang dikerjakan, hasilnya (dokumen), titik putus lanjut atau berhenti, lama, uang yang sudah keluar, risiko yang masih tersisa, izin, pihak. Energi yang butuh eksplorasi (panas bumi) dibedakan dari yang butuh pengukuran (angin, air, surya). Bab 43 topik sudah punya sebelas tahap: diperdalam, bukan digandakan.
- Karakter: bisa diatur atau bergantung cuaca, faktor kapasitas, pola harian dan musiman, kecepatan naik turun, bantuan ke jaringan, umur, lahan, lokasi, ukuran.
- Kecocokan: beban dasar, pengikut beban, beban puncak, pulau kecil, industri panas, atap; dengan alasan dan batasnya. Panas bumi: keluarannya tidak bergantung musim, tapi sumurnya bisa menurun dan perlu sumur pengganti.
- Golongan tiap energi wajib tampil jelas: terus-menerus, bergantung musim, naik turun, naik turun tapi teramalkan, penyeimbang; dengan faktor kapasitas dan alasan (permintaan pemilik 25 Des 2026).
- Risiko per tahap per energi. Satu layar pembanding semua energi, lalu rincian di /topik.

## 10. Pelajaran negara berporsi terbarukan tinggi (permintaan pemilik 25 Des 2026)
- Uruguay, Islandia, Kosta Rika, Albania, ditambah negara lain yang relevan bagi Indonesia. Porsi listrik terbarukan per tahun, sumbernya apa, modal awalnya apa (mis. air dan panas bumi), langkah menurut tahun, aturan dan kelembagaan, pembiayaan, cara menyeimbangkan, biaya bagi warga, yang gagal atau masih lemah.
- Porsi listrik dibedakan dari porsi energi total. Yang tidak bisa ditiru ditulis terus terang (jumlah penduduk, sistem tunggal, sungai).
- Pelajaran untuk Indonesia: apa, siapa, syarat, aturan yang perlu berubah, sudah sampai mana. Bertanda analisis.

## 11. Neraca potensi (permintaan pemilik 25 Des 2026)
- Tiap energi: potensi, terpasang kini, selisih, target RUPTL 2034, yang masih kurang, provinsi mana yang belum digarap, uang yang dibutuhkan, tenaga kerja, jumlah pembangkit setara (PLTS sekian unit berukuran X, PLTP mana saja), dan urutan mana didahulukan beserta alasannya. Selisih terhadap potensi teknis dibedakan dari selisih terhadap target.

## 12. Energi terbarukan untuk pusat data (permintaan pemilik 25 Des 2026)
- Kebutuhan listrik pusat data sekarang dan proyeksi, letaknya, sumber yang bisa memasok 24 jam, jalur hukum untuk menyediakannya, biaya, contoh luar negeri dan Indonesia, batasnya.

## 13. Kesediaan membayar per kWh energi terbarukan (permintaan pemilik 25 Des 2026)
- Rumah tangga, bisnis, industri, pusat data: berapa rupiah per kWh tambahan, dari studi apa, tahun, jumlah responden, cara tanya. Dibandingkan dengan harga yang sudah dibayar (GEAS/REC PLN, tarif) dan biaya pasok. Pernyataan dalam survei dibedakan dari pembelian nyata.

## 14. Gabungkan grafik dan peta yang bisa disatukan (permintaan pemilik 25 Des 2026)
- Kaji semua grafik dan peta di situs: yang menunjukkan data sama, wilayah sama, atau pertanyaan sama disatukan jadi satu gambar berlapis atau berpilihan. Alamat lama tetap hidup (diarahkan), tidak ada angka yang hilang.

## 15. Reaktor mikro (permintaan pemilik 25 Des 2026)
- Mungkinkah di Indonesia: ukuran, status tiap rancangan (beroperasi, dibangun, berizin, masih kertas), biaya, bahan bakar HALEU dan pemasoknya, izin BAPETEN, limbah, cocok untuk pulau, tambang, pusat data atau tidak dibanding surya plus baterai dan diesel, rencana BRIN/PLN. Nuklir bukan energi terbarukan (E-37), ditulis terpisah. Jawaban tegas: bisa kapan, dengan syarat apa, dan apa yang belum terbukti.

## 16. Bursa karbon dan pajak karbon, hulu ke hilir (permintaan pemilik 25 Des 2026)
- Bursa karbon: aturan (POJK, Perpres 110/2025 dan turunannya yang masih berlaku), IDXCarbon: volume, nilai, harga, unit, pembeli dan penjual menurut tahun, perbandingan negara lain, yang menahan (batas emisi longgar, permintaan sukarela, MRV, pengakuan internasional). Rantai: proyek, metodologi, validasi, SRN PPI, penerbitan, jual beli, pemensiunan, klaim.
- Pajak karbon: dasar UU HPP dan statusnya, tarif, siapa kena, simulasi dampak pada biaya PLTU, tarif listrik, penerimaan negara, rumah tangga, dan industri kena CBAM; pilihan pemakaian penerimaan; urutan penerapan; pelajaran negara lain. Semua hitungan bertanda dan asumsinya tampak.
- Sambungkan ke /karbon yang sudah ada, tidak digandakan.

## 17. Jenis tiap energi (permintaan pemilik 25 Des 2026)
- PLTS on grid, off grid, hybrid (dan pembangkit gabungan), atap, darat, terapung; air: aliran sungai, waduk, pompa, piko sampai besar; panas bumi: uap kering, flash, biner; angin darat dan lepas pantai; bioenergi padat, biogas, cair, sampah. Tiap jenis: cara kerja, bagian utama, biaya, kelebihan, batas, cocok untuk siapa, contoh di Indonesia, aturan. Perluas /jenis-pembangkit (milik sesi Buku pegangan), jangan digandakan.

## 18. Cara membuat dari ujung ke ujung (permintaan pemilik 25 Des 2026)
- Untuk biogas dan semua energi lain: bahan atau sumber, alat, langkah menurut urutan, ukuran kecil (rumah tangga, desa) dan besar (industri, utilitas), kebutuhan (lahan, air, bahan, orang, uang), hasil dan sisa, keselamatan, lalu syarat hukum per tahap: izin, lembaga, dasar aturan yang masih berlaku, lama, biaya. Pisahkan skala yang cukup NIB dari yang wajib izin penuh.

## 19. Siapa mengerjakan apa: FEPCOM (permintaan pemilik 25 Des 2026)
- Financing, Engineering, Procurement, Construction, Operation, Maintenance untuk tiap energi: isi pekerjaan, hasil, pihak dan contoh perusahaan di Indonesia, porsi biaya, bentuk kontrak (EPC, EPC+F, FEPCOM, O&M, BOT, BOO, KPBU, sewa), siapa menanggung risiko apa, jaminan, urutan proses dari gagasan sampai operasi.

## 20. Konsorsium dengan perusahaan luar negeri (permintaan pemilik 25 Des 2026)
- Proses tahap demi tahap: cari mitra, NDA, MoU, uji kelayakan mitra, perjanjian konsorsium, tender, SPV PT PMA, perjanjian pemegang saham, alih teknologi, TKDN, pembiayaan, pajak, tenaga kerja asing, sengketa, keluar. Contoh nyata: PSEL (konsorsium Indonesia dan Tiongkok, Danantara, Perpres 109/2025), bersumber, tanpa menuduh. Batas kepemilikan asing menurut aturan yang berlaku. Templat daftar periksa. Bukan nasihat hukum.

## 21. Glosarium istilah teknis proyek (permintaan pemilik 25 Des 2026)
- Tambah ke istilah.json (sudah ±1.689 butir), jangan digandakan: cek yang sudah ada, isi yang kurang untuk proyek (P50/P90, COD, FC, DSCR, LCOE, take or pay, deemed dispatch, BoP, SLO, PR, availability, LD, performance bond, step-in rights, dst.), dikelompokkan menurut tahap proyek, ditautkan otomatis dari halaman tahapan.

## 22. Isi studi kelayakan (permintaan pemilik 25 Des 2026)
- Komponen wajib studi kelayakan proyek energi terbarukan: ringkasan, sumber energi (P50/P90), lokasi, teknis, jaringan, pasar dan pembeli, legal dan izin, lingkungan dan sosial, biaya, keuangan, pelaksanaan, risiko. Tiap komponen: pertanyaan yang dijawab, data yang dibutuhkan, dokumen, siapa mengerjakan, tolok ukur layak atau tidak, kesalahan umum. Yang khas per energi. Beda pra-studi dan studi kelayakan. Daftar periksa yang bisa diunduh.

## 23. Garis waktu mengembangkan proyek (permintaan pemilik 25 Des 2026)
- Satu garis waktu dari awal sampai pensiun: apa dulu, apa sesudahnya, apa yang bisa berjalan bersamaan, titik keputusan, uang yang keluar per tahap; bisa dipilih per energi dan ukuran. Gabungkan dengan bagian 9, 18, 19, 22 menjadi satu halaman panduan proyek, bukan lima halaman terpisah.

## 24. Siapa saja di dalam proyek (permintaan pemilik 25 Des 2026)
- Per bidang (elektro, mesin, sipil, kebumian, kimia/proses, data sumber energi, lingkungan-sosial, keuangan, hukum, pengadaan, pelaksanaan, operasi): peran, jabatan, tahap terlibat, hasil kerja, jurusan, sertifikat, jumlah orang per ukuran proyek (bersumber atau null), per energi. Sambungkan ke /kerja dan uruguay/dana-kerja.json (keahlian), jangan digandakan.

## 25. Kaji semua modul dan halaman (permintaan pemilik 25 Des 2026)
"cek semua ... potensi dari modul dan halaman yang sudah ada untuk: 1. diintegrasikan 2. disempurnakan dengan data tambahan". Satukan dengan bagian 14 (grafik dan peta serupa). Hasil: daftar berperingkat, lalu dikerjakan.
