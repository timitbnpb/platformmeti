# Lima analisis besar (E-19), halaman /analisis-lima

Pipa `node scripts/pipa/analisis_lima.mjs` membaca `public/data/*.json` dan menulis `public/data/analisis_{proyeksi,finansial,macet,siap,dampak}.json`.
Jalankan ulang tiap kali data sumbernya dibangun ulang; uji `tests/analisis-lima.test.mjs` merah bila potretnya basi.
Rumus di `public/inti/{proyeksi,finansial,macet,siap,dampak}_rumus.js`, sama dipakai pipa dan layar.

| Analisis | Mesin yang dipakai ulang | Uji balik | Status 24 Des 2026 |
| --- | --- | --- | --- |
| Proyeksi | ESDM (target.json, angka_kunci), laju = cara /target | latih sampai T-5, lawan "nilai tetap", 3 jendela tumpang | kapasitas lolos (galat 1.246 MW, naif 3.414); bauran ESDM tidak bisa diuji (satu angka), deret pembanding EI 2,5 lawan 3,23 poin |
| Kelayakan finansial | asumsi /investasi, model_keuangan_rumus | tidak ada data realisasi; LCOE disamakan dengan /investasi | hipotesis |
| Risiko macet | skor /proyek-macet (macet_rumus) | 10 proyek bermasalah, 3 bisa diberi skor, 0 tertangkap | data belum cukup, hipotesis |
| Kesiapan provinsi | komponen /indeks | tidak ada ukuran kenyataan | hipotesis |
| Dampak regulasi | kapasitas_tren, proyek, regulasi | pembanding tren dan kisaran melesetnya | deskriptif, hipotesis |

## Asumsi yang bukan data

- Pendanaan bawaan: utang 70%, bunga 10%, tenor 10 tahun (`PENDANAAN`), tampil dan bisa diubah. Perlu dikonfirmasi pemilik.
- PPh badan 22%.
- Aturan yang dinilai didaftar tangan di `ATURAN` (scripts/pipa/analisis_lima.mjs).

## Batas

- Bauran: titik awal ESDM (15,75%, 2025), satu angka saja. Laju bawaan dan pita meminjam deret Energy Institute (0,796 poin per tahun, sama dengan /target), jadi hipotesis.
- Tahun capaian KEN berbeda dari /target karena titik awalnya berbeda (ESDM lawan EI); sebabnya tertulis di layar.
- IRENA hanya pembanding kapasitas. Tab dampak masih memakai deret IRENA.
- Dampak: jendela latih yang memuat kapasitas susut memakai median tambahan; aturan tanpa proyek bertahun operasi masuk "belum cukup data".
- Jalur RUPTL hanya total; dokumen di korpus tidak memuat tambahan per teknologi yang lengkap.
- Jendela dampak memakai tahun kalender karena data kapasitas tahunan.
