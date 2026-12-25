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
