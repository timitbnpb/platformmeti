# Program 24 Des 2026: kontrak kerja bersama

Rujukan keputusan: `KEPUTUSAN-METI.md` bagian E. Semua pengerja membaca berkas ini sebelum menulis kode.

## 1. Kontrak yang dipakai semua layar

| Kontrak | Berkas | Isi |
| --- | --- | --- |
| Peta situs | `public/inti/peta_situs.js` | Tiap halaman tepat satu rumah. Sumber menu, subnav, dan halaman saudara. |
| Angka kunci | `public/data/angka_kunci.json`, `public/inti/angka_kunci.js` | Satu angka utama per besaran dengan definisi, tahun, sumber, dan pembanding. Layar dilarang menanam angka nasional sendiri. |
| Kerangka modul | `public/inti/modul.js`, `public/inti/modul.css` | Kepala, tab, blok, dan kaki sumber untuk halaman energi. |
| Ruang analisis | `public/data/ruang_analisis.json`, `public/analisis/*.js`, `public/inti/analisis_kartu.js` | Satu analisis = satu entri katalog + satu fungsi hitung murni. Kartunya bisa ditanam di halaman mana pun. |
| Teks | `scripts/mesin/gabung_i18n.mjs` | Teks baru ditulis ke berkas JSON kecil lalu digabung. `id.json`, `en.json`, `zh.json` tidak disunting langsung. |

## 2. Aturan data

- Angka utama ESDM. Sumber lain tampil sebagai pembanding bernama dan bertahun, tidak dirata-rata.
- Energi primer, produksi listrik, dan kapasitas adalah tiga besaran berbeda. Label selalu menyebut yang mana.
- Kosong ditulis "belum ada data", tidak pernah 0.
- Skor dan proyeksi yang belum diuji balik memakai lencana hipotesis dan membuka cara hitungnya.
- Rumus hidup di modul murni tanpa DOM dan punya uji `node:test`.

## 3. Aturan layar

- Token dari `tema.css`. Tanpa warna literal, ukuran huruf literal, atau kelas kartu baru di CSS halaman bila komponen inti sudah ada.
- Tab, saring, dan urut: tanda aktif berubah seketika, isi berat menyusul lewat `nanti()`.
- Satu kartu tidak menyisakan ruang kosong. Kartu sebaris sama tinggi. Angka dan satuannya tidak terpisah baris.
- Daftar panjang memakai paginasi bernomor.
- Teks lugas, tanpa em dash, titik tengah, emoji, atau huruf kapital semua.
