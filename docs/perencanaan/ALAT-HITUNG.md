# Alat hitung EBT (`/hitung`)

Permintaan pemilik 25 Des 2026: 20 alat hitung dan analisis yang bisa dipakai dari awal sampai akhir. Contoh: orang yang mau memasang panel surya memilih daerah, ukuran atap, dan tagihan, lalu mendapat rancangan, jumlah alat, capex, opex, ROI, dan langkah berikutnya. Pengguna dituntun tahap demi tahap.

## Yang sudah ada dan dipakai lagi

`public/inti/model_keuangan_rumus.js` (arus kas, IRR, NPV, LCOE, DSCR, tornado), `plts_atap_rumus.js`, `kelayakan_rumus.js` (PLTS, PLTB, PLTMH, harga patokan), `baterai_rumus.js`, `diesel_rumus.js`, `interkoneksi_rumus.js`, `simulasi_tkdn_rumus.js`, data `biaya_bangun.json`, `plts_atap_hitung.json`, `potensi_atlas.json`, `keuangan.json`, `tarif_harga.json`, `perizinan_provinsi.json`, `organisasi.json`. Rumus yang sudah ada diimpor, tidak ditulis ulang. Layar lama (`/investasi#model`, `/peluang#plts-atap`, `/cek-lokasi`) tetap ada dan saling bertaut dengan `/hitung`.

## Alur pandu

Halaman depan `/hitung` bertanya dua hal: siapa Anda (rumah, usaha, pabrik, desa atau koperasi, pengembang, pemda, investor) dan apa tujuannya (tagihan turun, listrik di tempat tanpa PLN, jual listrik, olah limbah, emisi turun, rencana daerah). Jawabannya mengurutkan 20 alat dan menjelaskan alasannya dalam satu kalimat. Semua alat tetap bisa dibuka langsung.

Tiap alat berisi tujuh tahap dengan nama yang sama:

1. Lokasi: provinsi, sumber daya (surya, angin, debit) terisi dari data, bisa diganti hasil ukur sendiri.
2. Kebutuhan: tagihan, beban, jam pakai, bahan baku, atau target.
3. Rancangan: ukuran sistem, jumlah alat, luas, daftar alat (nama, jumlah, spesifikasi).
4. Biaya: capex per komponen, opex per tahun, penggantian alat.
5. Uang: beli tunai, pinjaman, sewa, hibah, jual listrik; tarif dan pajak.
6. Hasil: angka utama, arus kas, ROI, IRR, NPV, balik modal, LCOE, emisi yang dihindari, uji kepekaan, tiga skenario, batas layak ("masih untung bila tarif di atas Rp X").
7. Langkah berikutnya: izin yang perlu diurus beserta urutannya, pemasok dan pendana di direktori, aturan terkait, dokumen yang disiapkan, dan alat hitung berikutnya. Masukan yang sama (provinsi, daya, capex, produksi) ikut terbawa.

Aturan layar: ringkasan hasil selalu terlihat di samping (di ponsel: di bawah layar) dan berubah saat isian berubah. Tiap isian punya nilai awal bersumber, rentang wajar, dan penjelasan satu kalimat. Isian di luar rentang ditolak dengan alasan, tidak diam-diam dibulatkan. Mode Ringkas menampilkan 3 sampai 6 isian terpenting; mode Rinci membuka semuanya.

## Dua puluh alat

| No | id | Alat | Inti perhitungan |
| --- | --- | --- | --- |
| 1 | plts-rumah | PLTS atap rumah | tagihan, luas atap, arah dan kemiringan, bayangan, kWp, jumlah modul, inverter, hemat, balik modal; baterai opsional |
| 2 | plts-usaha | PLTS atap usaha dan pabrik | beban siang, kuota, beli atau sewa atau PPA, pajak, hemat 25 tahun |
| 3 | plts-darat | PLTS darat | lahan, rasio DC/AC, rugi, faktor kapasitas, harga patokan, DSCR |
| 4 | plts-terapung | PLTS terapung | luas waduk, porsi genangan, pelampung dan jangkar, tambahan produksi karena dingin |
| 5 | pompa-surya | Pompa air surya | kebutuhan air, head total, daya pompa, tandon, dibanding pompa solar |
| 6 | pltmh | PLTMH | debit andalan, head, pipa pesat dan rugi gesek, pilihan turbin, daya, produksi bulanan, biaya per komponen |
| 7 | pltb | PLTB | kecepatan angin dan tinggi hub, Weibull, jumlah turbin, rugi wake, jarak antarturbin |
| 8 | pltp | PLTP | potensi, sumur produksi dan injeksi, rasio sukses, laju turun, tahap eksplorasi sampai COD, risiko |
| 9 | biogas | Biogas ternak, POME, dan limbah cair | bahan, volume digester, metana, listrik atau pengganti LPG, pupuk |
| 10 | biomassa | PLTBm dan co-firing | pasokan, nilai kalor, kadar air, biaya angkut menurut jarak, faktor kapasitas |
| 11 | sampah | Sampah jadi energi | ton per hari, komposisi, nilai kalor, listrik atau RDF atau gas TPA, tipping fee |
| 12 | desa-mandiri | Listrik desa hibrida | beban 24 jam, PLTS + baterai + diesel, keandalan, BBM yang dihemat, iuran warga |
| 13 | baterai | Baterai (BESS) | geser beban, potong puncak, cadangan; umur siklus dan biaya per kWh tersimpan |
| 14 | bauran-daerah | Rencana energi daerah | beban provinsi sampai 2035, bauran, tambahan MW, investasi, tenaga kerja, emisi |
| 15 | kendaraan | Kendaraan listrik dan SPKLU | biaya per km, armada, pengisi daya, jumlah pelanggan supaya balik modal |
| 16 | panas-industri | Panas industri | kebutuhan uap atau air panas; pompa kalor, kolektor surya, atau boiler biomassa dibanding gas dan batu bara |
| 17 | hemat-energi | Hemat energi bangunan | AC, lampu, motor, intensitas energi, urutan tindakan dari yang paling murah per kWh dihemat |
| 18 | hidrogen | Hidrogen hijau | elektroliser, jam pakai, harga listrik, air, LCOH, dibanding hidrogen gas bumi |
| 19 | pendanaan | Banding skema pendanaan | tunai, pinjaman bank, pinjaman lunak, sewa, PPA, hibah, obligasi hijau untuk proyek yang sama |
| 20 | karbon | Karbon dan sertifikat energi | faktor emisi grid, ton CO2 dihindari, nilai kredit karbon dan REC, biaya verifikasi, batas layak |
| 21 | sroi | Nilai sosial proyek (SROI) | jumlah dampak, harga pengganti, potongan (tetap terjadi, pindah, andil pihak lain, memudar), nilai kini, rasio, siapa penerimanya |

## Kontrak kode

Berkas per alat, satu pemilik per berkas:

- `public/hitung/rumus/<id>.js`: fungsi murni tanpa DOM dan tanpa fetch. Mengekspor `hitung(m, D)` dan rumus pembantu. Satuan ditulis di komentar atas.
- `public/hitung/alat/<id>.js`: mengekspor `alat`, bentuknya di bawah. Tidak menyentuh DOM kecuali lewat `gambar` opsional.
- `public/data/hitung/<id>.json`: `{"id": {...}, "en": {...}}`, semua teks alat itu. Nol teks tampil di JS.
- `tests/hitung_<id>.test.mjs`: kasus acuan yang dihitung tangan atau dari sumber terbuka (sebut sumbernya), kasus batas, dan masukan yang harus ditolak.

```js
export const alat = {
  id: "pltmh", ikon: "tek-hidro", kelompok: "pembangkit",   // atap | pembangkit | bio | sistem | pakai | uang
  data: ["potensi_atlas", "biaya_bangun"],                   // berkas public/data yang dimuat mesin; asumsi selalu dimuat
  untuk: ["desa", "pengembang", "pemda"], tujuan: ["tanpa-pln", "jual-listrik"],
  isian: [
    { id: "debit", tahap: "lokasi", jenis: "angka", satuan: "m3/s", min: 0.01, maks: 20, langkah: 0.01, ringkas: true,
      asal: (D, m) => ({ nilai: 0.5, sumber: null, bukti: "contoh" }) },           // sumber: id di asumsi.json atau berkas data
    { id: "skema", tahap: "uang", jenis: "pilihan", pilihan: ["tunai", "pinjaman"], ringkas: true, asal: () => ({ nilai: "tunai" }) },
    { id: "bunga", tahap: "uang", jenis: "persen", min: 0, maks: 30, tampil: (m) => m.skema === "pinjaman", asal: (D) => D.asumsi("bunga_bank") },
  ],                                                          // jenis: angka | persen | rupiah | pilihan | provinsi | saklar | bulanan (12 angka)
  hitung: (m, D) => hasil,                                    // dari rumus/<id>.js
  lanjut: (m, hasil) => [{ alat: "pendanaan", alasan: "lanjut.pendanaan", bawa: { capex: hasil.capex.total } }],
};
```

`hasil` (yang tidak berlaku diisi `null`, tidak pernah 0 karangan):

```js
{
  tolak: [{ isian: "debit", kunci: "tolak.debit" }],          // ada isinya = mesin menampilkan alasan dan tidak menampilkan angka
  utama: [{ id: "daya", nilai: 34.3, satuan: "kW" }],         // 3 sampai 5 angka, yang pertama paling besar di layar
  rancangan: [{ id: "turbin", jumlah: 1, satuan: "unit", nilai: "Crossflow", ket: "ket.turbin" }],
  produksi: { tahunan_kwh: 0, bulanan_kwh: [] },
  capex: { total: 0, baris: [{ id: "sipil", nilai: 0, asumsi: "pltmh_sipil" }] },      // Rp
  opex: { total: 0, baris: [] },                                                        // Rp per tahun, tahun ke-1
  arus: { proyek: [], ekuitas: [], kumulatif: [] },                                     // Rp, indeks 0 = tahun 0
  ukuran: { roi: 0, irr: 0, npv: 0, balik: 0, lcoe: 0, dscr: null },                    // pecahan, Rp, tahun, Rp/kWh
  emisi: { ton_per_tahun: 0, asumsi: "faktor_emisi_grid" },
  grafik: [{ id: "beban", bentuk: "garis", x: [], seri: [{ id: "beban", y: [] }], satuan: "kW" }], // garis | kolom | batang | tumpuk | donat | air-terjun
  peringatan: [{ kunci: "ingat.debit", nilai: {} }],
}
```

ROI = (jumlah arus kas bersih selama umur dikurangi modal) dibagi modal. Definisi ini tampil di layar.

Mesin bersama (satu pemilik): `public/hitung.html`, `public/hitung.js` (galeri dan pandu), `public/hitung/mesin.js` (tahap, isian, ringkasan samping, hasil), `public/hitung/grafik.js` (hanya bentuk yang belum ada di `public/grafik.js`), `public/hitung/uang.js` (jembatan ke `model_keuangan_rumus.js`: `arusKas({capex, opexTahun, manfaatTahun, umur, ganti, skema, pajak, diskonto})` mengembalikan `arus` dan `ukuran`), `public/hitung.css`, `public/data/hitung/_umum.json`. Mesin sendiri yang membuat uji kepekaan dan tiga skenario dengan memanggil `hitung` berulang memakai nilai rendah dan tinggi asumsi, jadi alat tidak menulisnya.

`D` di `hitung(m, D)`: `D.data.<nama>` isi berkas, `D.asumsi(kunci)` mengembalikan `{nilai, rendah, tinggi, satuan, sumber, bukti, tanggal}` dari `public/data/hitung_asumsi.json`, `D.uang` = modul `uang.js`. Kunci asumsi yang tidak ada melempar galat, supaya uji menangkapnya.

## Asumsi

`public/data/hitung_asumsi.json`: `{lapis, dibangun_pada, sumber: [{id, judul, penerbit, tahun, url, lisensi}], asumsi: {<kunci>: {nilai, rendah, tinggi, satuan, sumber_id, halaman, tanggal, tingkat_bukti, catatan}}}`. Dibangun oleh `scripts/pipa/hitung_asumsi.mjs` dari `data/hitung/asumsi.json` yang dikurasi. Angka yang tidak punya sumber Indonesia memakai sumber dunia dan ditandai. Angka yang tidak ketemu sumbernya bertanda `hipotesis` beserta alasannya, dan layar menuliskannya.

## Hasil bisa dibawa

Bagikan tautan (isian di alamat, tanpa data pribadi), cetak atau PDF lewat gaya cetak, CSV yang dibuka Excel (isian, capex, opex, arus kas), PNG grafik, dan simpan di peramban sendiri. Semua lewat `inti/aksi_ex.js` dan `inti/lembar_teks.js`. Tulisan tetap: hasil adalah perkiraan awal, bukan studi kelayakan.

## Selesai berarti

- 21 alat terbuka dan menghasilkan angka dari nilai awal tanpa isian pengguna.
- Tiap rumus punya kasus acuan; pemeriksa lain menghitung ulang tanpa melihat kodenya.
- Tidak ada `NaN`, `Infinity`, atau angka tanpa satuan untuk masukan acak di dalam rentang (uji 200 masukan per alat).
- 375 px, tema gelap, dan bahasa Inggris rapi. Klik dan ketik tidak membekukan layar: hitung ulang lewat `nanti()` dan debounce.
- Halaman depan hanya memuat daftar alat; kode dan data tiap alat dimuat saat alatnya dibuka.
