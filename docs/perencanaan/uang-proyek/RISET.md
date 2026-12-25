# RISET: keadaan data uang, 25 Des 2026

Diukur dari `public/data` setelah hasil riset proyek dipasang.

| Hal | Jumlah |
| --- | --- |
| Proyek dengan nilai investasi | 97 dari 548 |
| Di antaranya yang kapasitasnya tertulis dalam MW di `proyek.json` | 30 |
| Bertambah menjadi, bila `proyek_terpadu.json` ikut dibaca | 34 |
| Bukan pembangkit energi terbarukan: pinjaman kebijakan, jaringan, dan program Bank Dunia | 41 |
| Proyek dengan harga jual listrik | 23 |
| Punya investasi dan harga jual sekaligus | 12 |
| Tautan pendanaan ke proyek yang dikenal | 42 proyek, 34 di antaranya punya nilai investasi |
| Punya investasi, harga jual, dan pendana sekaligus | 0 |
| Profil pendana | 29, dengan kisaran nilai pendanaan pada 17 |
| BPP per sistem yang sudah tampil | 31 sistem, 2016 sampai 2020 |
| BPP 2020 per subsistem hasil riset baru | 82 baris, sumber sekunder |

## Temuan yang membentuk rancangan

- **Kapasitas penghambat utama.** 63 dari 97 nilai investasi belum bisa dibagi kapasitas. 41 di antaranya pinjaman kebijakan, jaringan, dan program, bukan pembangkit; tidak ikut biaya per MW. Jadi pembangkit bernilai investasi sebenarnya 56, dan yang perlu dicari kapasitasnya 22 proyek: panas bumi 12, hidro 5, surya 3, sampah 2.
- **Lingkup sering tidak sama.** Karaha Bodas terhitung 11 juta USD per MW karena investasinya untuk unit 30 MW, sedangkan kapasitas tercatat 18 MW.
- **Sampah menjadi listrik sering memakai ton per hari.** Lima dari delapan proyeknya tertulis begitu di `proyek.json` dan tidak boleh dibagi seolah MW.
- **Contoh masih sedikit.** Yang punya investasi dan MW, sebelum lingkupnya diperiksa: surya 12, panas bumi 10, sampah 6, hidro 4, bayu 2.
- **BPP resmi terakhir yang ditemukan untuk tahun 2020.** Keputusan untuk tahun sesudahnya tidak ditemukan.

## Yang sudah ada dan dipakai ulang

| Kebutuhan | Rumah sekarang |
| --- | --- |
| Biaya bangun acuan | `biaya_bangun.json` |
| Biaya listrik dunia dan BPP | `/investasi` tab Biaya, `biaya_listrik.js` |
| Model kelayakan dan skor | `/investasi`, `inti/investasi_rumus.js` |
| Batas harga Perpres 112/2022 | `keuangan.json`, `lelang_harga.js` |
| Pendana | `pendana_profil.json`, `pendanaan.json` |
