# RENCANA-UJI: gelombang 4 dan 5

Di bawah `KEAMANAN-PRIVASI.md` modul ini; melengkapi `docs/perencanaan/RENCANA-UJI.md` (RU-induk §1 gerbang, §2.2 matriks hak, §3 uji D1) dan aturan pemilik di `~/.claude/TEST.md`: tiap perilaku yang tinggal di luar TypeScript (trigger, CHECK, RLS tiruan, rute, alur lintas tabel) wajib punya uji integrasi yang benar-benar menjalankannya; mock tidak dihitung sebagai bukti.

## 1. Prinsip

1. **D1 lokal nyata**: uji memakai `buatEnv()` di `tests/_bantu.mjs` (Miniflare/workerd lewat `getPlatformProxy`, semua `migrations/*.sql` diterapkan). Tidak ada mock `env.DB`.
2. **Tiga sisi tiap aturan**: terima (jalur sah), DITOLAK (jalur tidak sah), dan batas (nilai tepat di ambang).
3. **Peran**: tiap rute diuji dengan tujuh peran (publik tanpa sesi harus 401 atau 302, D19) dan, untuk 65, tiga peran organisasi.
4. **Fixture fiktif** di `tests/fixture/gelombang4.mjs` (G45-002): tanpa surel nyata, tanpa nama orang nyata (K15, repo publik).
5. **Rumus murni** punya uji acuan dengan angka tangan dari ALGORITMA; tidak ada uji yang menyalin rumus.
6. **Gerbang mekanis** punya fixture jahat yang harus merah (RU-induk §1.5).
7. **Waktu** diinjeksikan (`kini`) pada fungsi, tidak memanggil `Date.now()` di dalam logika yang diuji (pola `ringkasanMingguan(env, akun, kini)`).

## 2. Uji D1 per tabel

Tiap tabel baru: berkas `tests/skema-<nomor>.test.mjs` (G45-001 memaksa keberadaannya) berisi: migrasi jalan dua kali tanpa galat; tiap CHECK terima dan DITOLAK; tiap trigger terima dan DITOLAK; kunci asing `ON DELETE` (hapus akun menghapus atau menjadikan NULL sesuai rancangan); `EXPLAIN QUERY PLAN` kueri utama memakai indeks (pola `tests/eksplain.test.mjs`).

| Tabel | Terima | DITOLAK | Khusus |
| --- | --- | --- | --- |
| `org_anggota` | pemilik, pengelola, anggota aktif; keluar | peran di luar daftar; dua baris aktif untuk pasangan sama; pemilik aktif terakhir diturunkan, dicabut, atau keluar; baris aktif melebihi kursi | isian awal: tiap `org_klaim.setuju` punya tepat satu pemilik; `org_klaim` baru atau tolak tidak |
| `org_undangan` | undangan terbuka 72 jam | peran `pemilik`; token_hash bukan 64 karakter; token ganda | hanya hash di tabel (tidak ada kolom surel mentah) |
| `org_atur` | kategori dari enam kode | kategori lain | |
| `perkenalan` | semua transisi sah (peta ALUR §2) | transisi tidak sah; `ditolak` tanpa alasan; ubah `pesan` atau `ke_ref` sesudah `baru`; kuota aktif keempat; `pesan` di luar 20 sampai 500 | `kedaluwarsa` oleh sapuan cron |
| `perkenalan_pilihan` | 0 dan 1 | nilai lain | |
| `sikap_meti` | sikap pada naskah `disahkan` bertipe `keputusan` atau `kajian` | naskah `draf`, `menunggu`, `ditarik`; jenis `notulensi`; pengesah sama dengan pembuat; pengesah peran `admin`; ubah isi sesudah `berlaku`; `dicabut` tanpa alasan | naskah ditarik sesudah sikap berlaku: kueri baca menyembunyikannya |
| `klub_anggota` | menunggu, aktif, keluar | dua baris `menunggu` atau `aktif` untuk satu organisasi; `ditolak` tanpa alasan; `tampil_nama` di luar 0 atau 1 | |
| `rilis_catatan` | tautan jalur dalam situs | `https://` luar; judul 2 karakter; isi lebih dari 600 | |
| `baru_lihat`, `tur_selesai` | upsert | hasil di luar `selesai, lewati`; versi 0 | hapus akun menghapus baris |
| `macet_tinjau` | `abaikan` dengan alasan dan `sampai`; `pantau`; `selesai` | `abaikan` tanpa alasan atau tanpa `sampai`; putusan lain | |

Migrasi `0051_dompet_pass` tidak ada uji karena tidak dibuat (Q-05).

## 3. Uji D1 per rute

Satu berkas `tests/e2e/<fitur>.test.mjs` per fitur (nama di TIKET). Kerangka tiap berkas:

1. **Matriks peran**: tabel (rute x peran) hasil yang diharapkan 200, 201, 401, 403, 404, 422; tiap sel dijalankan; sel yang diharapkan DITOLAK menegaskan tidak ada baris yang berubah di D1 (bukan hanya status HTTP).
2. **Alur lintas tabel** (RU-induk §2.5), contoh:
   - 65: admin menyetujui klaim -> pemilik; pemilik mengundang; penerima menerima; penerima mengajukan foto proyek lewat `/api/kiriman/...` (jalur lama) -> sukses; pemilik mencabut -> pengajuan berikutnya 403; tabel `jejak` memuat tiga tindakan tanpa token.
   - 68: pemohon mengirim -> sekretariat meninjau -> target (akun) menjawab ya -> sekretariat meneruskan -> selesai; pada tiap langkah respons API dipindai dan tidak ada string yang cocok `@` atau `\d{8,}` dari data akun; `jejak` tidak memuat isi `pesan`.
   - 71: pipa membaca ajuan status yang disetujui lewat `kurasi_baca` (D1 lokal) dan skor turun pada potret berikutnya.
   - 85: naskah dibuat admin, disahkan pengurus, sikap dibuat dan disetujui, naskah ditarik, sikap hilang dari `GET /api/sikap`.
   - 80: tiga organisasi bergabung, dua `tampil_nama = 1`; agregat mengembalikan sel dengan tiga pembeli dan menekan sel dengan dua; menambah satu pembeli membuka sel itu; komplementer menekan sel kedua bila tepat satu sel tertekan.
3. **Laju dan CSRF**: laju terlampaui menghasilkan `laju_terlampaui`; metode tulis tanpa cap asal ditolak seperti rute lain (RU-induk §2.4).
4. **Sesi**: rute tanpa sesi 401; akun `nonaktif` 401; sesi dicabut 401.
5. **Bentuk respons**: pemindai kunci terlarang (`surel`, `telepon`, `sandi`, `token_hash`, `surel_hash`, `akun_id` milik orang lain) pada tiap respons rute baru.

Tiap rute baru juga masuk `tests/e2e/cakupan.json` (`rute.diuji` menunjuk berkas uji); `belum` tidak boleh bertambah (`gerbang-test-integrasi`).

## 4. Uji fungsi murni

| Berkas | Isi |
| --- | --- |
| `tests/rekon_rumus.test.mjs` | ALGORITMA §1: selaras, kecil, besar, sebab cakupan, beda tahun, satuan tak sebanding, rujukan menurut tingkat bukti lalu tanggal, putusan menimpa, pelanggaran terlacak melebihi nasional |
| `tests/macet_rumus.test.mjs` | kasus A sampai D; setiap komponen kosong; batas bulan (tepat 24, tepat batas kabar); tahap `s = 0, 1, 2`; kelas di tepi 0,25, 0,50, 0,75 |
| `tests/cocok_pendana.test.mjs` | 1,0000 dan 0,8653; gerbang keras; kurang tiga komponen; kurs hilang mengeluarkan komponen tiket; instrumen non-proyek |
| `tests/anon.test.mjs` | ambang tepat 2, 3, 4; komplementer; total tidak membuka sel |
| `tests/tenggat.test.mjs` | sisa 0, 3, 4, 14, 15; lewat; tanpa tenggat; pergantian hari WIB (23:59 dan 00:00) |
| `tests/beda_teks.test.mjs` (tambah) | `ringkasDokumen` dengan pasal disisip, dicabut, diubah, tetap, dan label pasal berhuruf |
| `tests/lembar.test.mjs` | teks salin sama dengan tampilan; tiap angka punya sumber dan tanggal |
| `tests/kta-dompet.test.mjs` | token QR sama dengan yang dibuat `src/kta.js` |

## 5. Uji pipa

Skrip pipa baru diuji dengan fixture berkas masukan kecil (tanpa jaringan): deterministik (dua kali jalan, keluaran sama byte), menolak baris tanpa sumber (D5), tidak menulis ke luar `public/data/` dan `data/`, dan terdaftar di `cakupan.json`. Berkas: `tests/rekonsiliasi-pipa.test.mjs`, `proyek-macet-pipa.test.mjs`, `cocok-pendana-pipa.test.mjs`, `lembar-fakta-pipa.test.mjs`, `apa-baru-pipa.test.mjs`.

## 6. Gerbang mekanis

| Gerbang | Tujuan | Fixture jahat (harus merah) | Tiket |
| --- | --- | --- | --- |
| `gerbang-skema-gelombang4` (baru) | migrasi 0045+ wajib punya uji skema bernama sama | migrasi tanpa uji | G45-001 |
| `gerbang-konsistensi-data` (diperluas) | nilai di layar sama dengan angka rujukan rekonsiliasi | `dipakai_di` menunjuk nilai beda | G45-404 |
| `gerbang-pwa-cache` (baru) | `sw.js` tidak menyimpan `/api/` di luar daftar putih | `sw.js` dengan `cache.put` untuk `/api/` | G45-1603 |
| `gerbang-test-integrasi` (ada) | tiap rute dan skrip terdaftar | rute tanpa uji | tiap tiket |
| `gerbang-i18n` (ada) | kunci `id.json` dan `en.json` setara | kunci hanya di satu | tiap tiket layar |
| `gerbang-headers` (ada) | CSP dan `Cache-Control` | `_headers` tanpa `worker-src` | G45-1602 |
| `gerbang-innerhtml` (ada) | data luar tidak masuk `innerHTML` mentah | teks pesan perkenalan lewat `innerHTML` | layar 68, 85, 100 |
| `gerbang-paginasi`, `gerbang-pilih`, `gerbang-aksesibilitas-dasar`, `gerbang-kepala-halaman` (ada) | pola layar | | tiap tiket layar |
| matriks hak (ada, hitungan sel diperbarui) | tiap sel punya uji izin dan DITOLAK | sel baru tanpa uji | G45-103, 203, 302, 505, 703, 1103 |

## 7. Uji layar dan INP

- Layar diuji di 1440 dan 375, terang dan gelap; tangkapan dilampirkan di laporan tiket.
- `inp-reviewer` untuk: tab Tim, dialog undang, tombol Minta perkenalan, tab Peringatan dan sorting, kalender konsultasi (ganti bulan), pemilih dokumen banding, tur, beranda (modul), `/baru`. Kontrol berchrome harus urgent; isi berat memakai `nanti()`.
- Dokumen berpasal 300 lebih (G45-804) dan statistik dengan 60 bulan (G45-305) diukur: tidak ada tugas panjang di atas 200 ms.
- Aksesibilitas: dialog dengan `<dialog>`, fokus kembali ke pemicu, Escape, label bukan warna saja (pil kelas tenggat dan macet berteks).
- Uji tangan wajib (tidak dapat otomatis): pemasangan PWA dan SW dengan dan tanpa sesi (G45-1604), KTA mode pesawat (G45-1701).

## 8. Performa dan kuota

| Hal | Anggaran | Cara |
| --- | --- | --- |
| Baca D1 `statistikKeanggotaan` | di bawah 5.000 baris per panggilan, cache 10 menit | `EXPLAIN` dan hitung baris di uji |
| `berandaSaya` | CPU di bawah 50 ms, tanpa pemindaian tabel besar | ukur di uji dengan fixture 2.000 baris KTA |
| `klubAgregat`, `macetTinjauDaftar` | cache 5 menit | uji kunci cache |
| Potret baru | masing-masing di bawah 1,5 MB (sebelum gzip) | gerbang ukuran potret yang ada |
| Jadwal cron | tetap 1 (`0 18 * * *`); workflow tidak bertambah | `tests/gerbang-workflow.test.mjs` |

`perf-reviewer` memeriksa tiap tiket yang menambah rute atau potret.

## 9. Definisi selesai gelombang

`npm run uji` hijau; pemeriksa wajib per tiket tanpa temuan tinggi (`hak-auditor`, `guard-api`, `security-reviewer`, `migrasi-idempoten`, `i18n-guard`, `inp-reviewer`, `selera-angka`, `perf-reviewer`); `peninjau-bersih` memverifikasi tiap tiket dengan konteks bersih; `higiene-repo` bersih (tanpa rahasia, data pribadi, `account_id`, em dash); tautan lokal dan tangkapan di laporan; `cakupan.json` tanpa `belum` baru.
