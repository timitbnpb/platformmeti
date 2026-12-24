# Cara berkontribusi

Siapkan lingkungan seperti di [README.md](README.md), dan baca [ARCHITECTURE.md](ARCHITECTURE.md) untuk letak tiap bagian dan cara menambah halaman, modul, atau data.

## Syarat perubahan

- `npm run uji` hijau. Perubahan perilaku disertai uji; hak akses, migrasi, dan SQL diuji terhadap D1 lokal, bukan tiruan.
- Uji, ambang, dan daftar sisa di `tests/` tidak dilonggarkan agar perubahan lolos. Uji yang memuat angka boleh diperbarui bila angkanya berubah karena sumber atau keputusan.
- Sunting sumbernya, bukan keluarannya: `public/`, `data/`, dan `scripts/pipa/`, bukan `dist/` atau berkas `public/data/` yang punya pembuat.
- Teks layar dalam bahasa Indonesia baku dan bahasa Inggris, tanpa singkatan yang belum dijelaskan. Tulis "energi terbarukan", bukan singkatannya. Tanpa emoji, huruf kapital semua, dan catatan kerja internal.
- Angka selalu bersumber. Data yang tidak ada ditulis tidak ada, tidak ditulis nol.
- Tidak ada rahasia, data pribadi, atau ID akun di repositori.
- Dependensi baru hanya bila fitur bawaan peramban atau Node tidak cukup.

## Commit

Pesan commit dalam bahasa Indonesia, menjelaskan apa yang berubah bagi pengguna atau pengelola, satu perubahan utuh per commit.

## Keputusan produk

Perubahan yang bertentangan dengan [KEPUTUSAN-METI.md](docs/perencanaan/KEPUTUSAN-METI.md) ditanyakan dulu kepada METI, lalu keputusannya dicatat di berkas itu.
