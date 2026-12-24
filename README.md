# Platform Jaringan METI

Platform informasi energi terbarukan Indonesia milik METI (Masyarakat Energi Terbarukan Indonesia), tayang di <https://direktori.metiires.or.id>. Isinya direktori organisasi dan orang, proyek, regulasi, teknologi, wilayah, investasi, kalender, akademi, keanggotaan, dan panel admin. Berjalan di Cloudflare: Worker, aset statis, D1, R2, Workers AI, dan Vectorize. Layar memakai HTML, CSS, dan JavaScript tanpa kerangka kerja.

Sebagian besar halaman hanya terbuka sesudah masuk. Halaman publik terbatas pada beranda ringkas, alur masuk dan pendaftaran, newsletter, verifikasi kartu dan sertifikat, serta kartu bagikan dan sematan berisi angka ringkas.

## Kebutuhan

- Node.js 22 atau lebih baru
- Python 3 untuk sebagian skrip di `scripts/`
- Akun Cloudflare hanya untuk deploy; pengembangan lokal tidak memerlukannya, kecuali fitur AI dan pencarian vektor

## Menjalankan di komputer sendiri

```
npm ci
cp .dev.vars.example .dev.vars    # isi nilai lokal; berkas ini tidak dilacak git
npx wrangler d1 migrations apply jaringan-meti --local
SEED_SANDI=<sandi lokal> node scripts/mesin/seed_lokal.mjs --lokal   # data contoh fiktif di D1 lokal
npx wrangler dev --port 8833 --local
```

## Uji

```
npm run uji           # node --test
npm run uji:browser   # Playwright; sekali sebelumnya: npx playwright install chromium
npm run uji:live      # uji asap terhadap situs yang sudah tayang
```

## Membangun dan menerbitkan

`public/` adalah sumber. Sebelum `wrangler dev` dan `wrangler deploy`, `scripts/mesin/bangun.mjs` mengubahnya menjadi `dist/`: modul digabung, nama berkas diberi sidik isi, kamus dipotong per halaman, dan komentar dibuang. `dist/` tidak dilacak git dan tidak disunting tangan.

Rilis, migrasi basis data, cadangan, pemulihan, dan penanganan insiden: [docs/perencanaan/OPERASIONAL.md](docs/perencanaan/OPERASIONAL.md). `wrangler.jsonc` tidak memuat `account_id`; masuk lewat `npx wrangler login`.

## Dokumen

| Berkas | Isi |
| --- | --- |
| [ARCHITECTURE.md](ARCHITECTURE.md) | peta folder, alur permintaan, lapis data, hak akses, invarian, cara menambah halaman, modul, dan data |
| [CONTRIBUTING.md](CONTRIBUTING.md) | cara mengubah kode dan syarat sebelum diterima |
| [SECURITY.md](SECURITY.md) | cara melaporkan celah keamanan dan aturan rahasia |
| [CHANGELOG.md](CHANGELOG.md) | riwayat rilis |
| [docs/perencanaan/KEPUTUSAN-METI.md](docs/perencanaan/KEPUTUSAN-METI.md) | keputusan produk; menang atas dokumen perencanaan lain |

Repositori ini publik: data pribadi, kontak, rahasia, dan ID akun Cloudflare tidak boleh masuk.

## Hak cipta dan lisensi

Hak cipta milik METI. Repositori ini tidak memberikan lisensi sumber terbuka. Data pihak ketiga mengikuti lisensi dan syarat pemilik masing-masing, dirinci di [docs/serah-terima/LISENSI-DATA.md](docs/serah-terima/LISENSI-DATA.md); sebagian memerlukan atribusi atau izin sebelum dipakai ulang. Pustaka di `public/vendor/` membawa lisensinya sendiri.
