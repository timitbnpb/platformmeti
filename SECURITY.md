# Keamanan

## Melaporkan celah

Kirim surel ke <meti.ires@gmail.com> dengan subjek "Laporan keamanan". Jangan membuka isu publik untuk celah yang belum diperbaiki. Sertakan alamat halaman atau rute, langkah mengulanginya, dampaknya, dan cara menghubungi Anda. Jangan sertakan data pribadi orang lain.

## Cakupan

- Situs <https://direktori.metiires.or.id> dan alamat `workers.dev` cadangannya.
- Kode di repositori ini: Worker, layar, skrip pipa, alur GitHub Actions, dan bot WhatsApp.

Di luar cakupan: layanan milik pihak lain (Cloudflare, GitHub, Google, Midtrans, Meta, WhatsApp), uji beban atau banjir permintaan, rekayasa sosial, dan akses fisik.

Saat menguji, pakai akun milik Anda sendiri, jangan membaca, mengubah, atau menghapus data orang lain, dan berhenti begitu celahnya terbukti.

## Kebijakan rahasia

- Rahasia tidak pernah masuk repositori, termasuk riwayatnya. Di lokal disimpan di `.dev.vars` (tidak dilacak git); di produksi lewat `npx wrangler secret put <NAMA>`; di CI lewat GitHub Actions secrets.
- `.dev.vars.example` hanya memuat nama dan kegunaan.
- Rahasia yang pernah ter-commit atau diduga bocor diganti, bukan sekadar dihapus.
- Cadangan D1 memuat data pribadi: disimpan di bucket R2 privat, tidak sebagai artefak GitHub.

Langkah saat insiden: [OPERASIONAL.md](docs/perencanaan/OPERASIONAL.md) bagian (e). Aturan data pribadi: [KEAMANAN-PRIVASI.md](docs/perencanaan/KEAMANAN-PRIVASI.md).
