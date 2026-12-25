# DESAIN TEKNIS

## Data

- `scripts/pipa/uang_proyek.mjs` membaca `proyek`, `proyek_terpadu`, `pendanaan`, `biaya_bangun`, `keuangan`, `biaya_listrik`, dan `lelang`, lalu menulis `public/data/uang_proyek.json`. Tanpa jaringan dan bisa diulang.
- Rumus murni di `public/inti/uang_rumus.js`, dipakai skrip dan uji.
- Kurs rata-rata tahunan di `data/energi/kurs_tahunan.json`, bersumber.
- `mw_lingkup` ditambahkan ke tiap `nilai_investasi` lewat `data/pelengkap/`.
- Proyek ganda digabung lebih dulu lewat jalur koreksi yang ada.

Bentuk baris: `{ id, tek, status, usd, usd_per_mw, mw, satuan_mw, tahun, keadaan, ppa: { sen, tahun, jenis }, pendana: [id], sumber: {...} }`.

## Layar

| Berkas | Perubahan |
| --- | --- |
| `public/proyek.js` | Kartu uang di profil |
| `public/biaya_halaman.js` | Subtab "Biaya per MW" dan "Tangga harga" |
| `public/investasi_lembar.js` | Proyek serupa dan bukti pendana |

Data dimuat malas saat subtab dibuka. Saringan menyala seketika; grafik menyusul lewat `nanti()`. Tidak ada tabel D1, migrasi, atau rute API baru.
