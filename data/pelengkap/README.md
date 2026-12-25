# Pelengkap

Isian dari sumber publik untuk kolom yang kosong di `public/data`. Tiap berkas `<bagian>-<n>.json` berisi:

```json
{ "berkas": "organisasi.json", "tanggal": "2026-12-25",
  "baris": [ { "id": "p_x", "isi": { "situs": "https://..." }, "sumber": { "situs": "https://..." } } ] }
```

`scripts/pipa/pelengkap.mjs` memasangnya ke data. Nilai yang sudah ada tidak ditimpa, kecuali kolom yang ditulis di `ganti`.

Berkas `koreksi-*.json` membetulkan data lama yang terbukti keliru. Selain `isi` dengan `ganti`, barisnya boleh memuat `hapus` (daftar kolom yang dikosongkan karena belum ada penggantinya) dan `buang` (alasan baris itu dikeluarkan dari data). Keduanya juga wajib bersumber: `sumber.<kolom>` dan `sumber.buang`.
