# Ranjau deploy: kenapa push, CI, atau tayang gagal

Satu berkas untuk jalur dari komputer sampai situs tayang. Dibuat 29 Des 2026 dari riwayat CI dan kejadian nyata. Pola: `700-ranjau-deploy.md` di pangantara, diringankan sesuai saran riset R11.

**Cara pakai.** Cocokkan gejalanya di §3, lalu ikuti kolom Tindakan. Gejala baru ditambahkan sesudah beres. Prosedur: `.claude/skills/beresin-gagal-deploy/SKILL.md`. Penjaga berkas ini: `tests/gerbang-ranjau.test.mjs`.

## 1. Gerbang, dari hulu ke hilir

| No | Gerbang | Kapan jalan | Memeriksa | Gagalnya terlihat di |
| --- | --- | --- | --- | --- |
| 1 | `.githooks/pre-push` | tiap `git push`, bila hook terpasang | rahasia, lalu uji yang membaca berkas yang berubah | terminal: `Push dibatalkan` |
| 2 | `npm run dorong` | dorong ke `main` | hook terpasang, `main` tertinggal, migrasi belum diterapkan | terminal |
| 3 | `.github/workflows/uji.yml` | tiap push, semua cabang | semua uji Node (4 bagian) dan uji peramban | tab Actions |
| 4 | Workers Builds | tiap push ke `main` | `scripts/mesin/bangun.mjs` dan `wrangler deploy` saja, **tanpa uji** | check-run commit, dasbor Cloudflare |
| 5 | `npm run uji:live` | sesudah tayang | halaman, alih, aset, dan peramban di situs asli | terminal |

Arti kombinasinya:

| Kombinasi | Artinya | Lihat |
| --- | --- | --- |
| CI merah, Workers Builds sukses | Uji gagal, tetapi kodenya **sudah tayang** | §3.2 |
| CI hijau, Workers Builds gagal | Lingkungan Cloudflare: header, binding, atau batas platform | §3.3 |
| Push ditolak, CI tidak jalan | Urusan git atau gerbang 1 dan 2 | §3.1 |
| Semua hijau, situs tetap salah | Tampilan atau data; uji belum mencakupnya | §3.4 |

## 2. Di mana kegagalan menumpuk

Dari 267 putaran CI, 7 Nov sampai 29 Des 2026: 73 lulus, 179 gagal, 14 dibatalkan. Isi 44 putaran gagal terbaru yang masih bisa dibaca (satu putaran bisa punya lebih dari satu sebab):

| Sebab | Putaran |
| --- | --- |
| Data turunan belum dibangun ulang | 29 |
| Gerbang gaya, teks, dan kelengkapan | 19 |
| Uji peramban | 16 |
| Uji lain | 8 |

Sebagian besar bisa tertangkap gerbang 1. Gerbang itu ternyata tidak terpasang di komputer yang dipakai mendorong (R-02).

## 3. Katalog

### 3.1 Sebelum dan saat push

| Kode | Gejala | Sebenarnya | Tindakan | Dijaga oleh |
| --- | --- | --- | --- | --- |
| R-01 | `berkas terbit sama dengan keluaran skrip`, `potret segar`, `sinkron dengan skrip`, atau `basi` | Berkas sumber berubah, turunannya belum dibangun ulang. `pendanaan.json` dan `proyek_terpadu.json` dibaca belasan pembangun | `npm run turunan`, periksa selisihnya, commit bersama sumbernya. Berkas yang masih merah: jalankan skrip yang disebut ujinya | uji kesegaran tiap turunan, dipilih `scripts/agents/uji-pilih.mjs`; urutan: `scripts/mesin/turunan.sh` |
| R-02 | Push selalu lolos tanpa satu baris pun dari `uji-pilih`, lalu CI merah | Dua sebab yang bertumpuk. `core.hooksPath` kosong, karena skrip `prepare` hanya jalan saat `npm install`. Lalu berkas hook tersimpan di git tanpa izin jalan, sehingga Mac dan Linux mengabaikannya (`hook was ignored because it's not set as executable`). Pemindai rahasia ikut tidak jalan | `npm run prepare`, lalu `git config core.hooksPath` harus menjawab `.githooks` dan push berikutnya mencetak baris `uji-pilih` | `scripts/agents/dorong.sh` memasangnya sendiri, `tests/gerbang-ranjau.test.mjs` menagih izin jalannya; `git push` langsung: L-1 |
| R-03 | `[rejected] main -> main (fetch first)` | Sesi lain sudah mendorong lebih dulu | `npm run dorong`: commit GitHub digabung dulu | `scripts/agents/dorong.sh`, `tests/dorong.test.mjs` |
| R-04 | `Push dibatalkan: ada yang mirip rahasia` | Kunci atau token ikut ter-commit. Repo ini publik | Hapus dari commit, simpan sebagai secret, **cabut kuncinya** | `.githooks/pindai-rahasia` |
| R-05 | Layar baru menjawab 500 sesudah tayang, `no such column` | Kode tayang satu menit sesudah push, migrasi tidak ikut | Terapkan migrasi dulu: `docs/perencanaan/OPERASIONAL.md` bagian (d) | `scripts/agents/dorong.sh` menahan push |

### 3.2 CI merah

| Kode | Gejala | Sebenarnya | Tindakan | Dijaga oleh |
| --- | --- | --- | --- | --- |
| R-06 | `SR-002`, `SR-004`, `SR-005`, atau `SR-008 ... tidak lebih dari N` | Tombol, pil, warna, atau breakpoint baru dibuat di luar komponen inti | Pakai komponen di `public/inti/`. **Jangan naikkan N** | `tests/seragam.test.mjs` |
| R-07 | `kamus dan teks halaman bebas nama berkas`, `gaya tulis di luar SISA` | Teks layar menyebut berkas internal atau melanggar GAYA-TULIS | Tulis ulang teksnya dalam tiga bahasa | `tests/gerbang-tulisan.test.mjs`, `tests/gerbang-teks-internal.test.mjs` |
| R-08 | `S04: ... tidak ada rujukan Antara` | Data baru mengutip sumber yang dilarang | Cari sumber primer; kosongkan nilainya bila tidak ada | `tests/gerbang-sumber.test.mjs` |
| R-09 | `[geser] isi halaman tidak meloncat saat dimuat` | Kartu baru disisipkan di atas isi yang sudah tampil | Sisipkan sesudah isi, atau pesan tingginya lebih dulu | `tests/e2e-browser/geser.spec.mjs` |
| R-10 | `[ukuran]` atau `[anggaran]` melewati batas | Kamus penuh atau data besar ikut terunduh saat halaman dibuka | Impor saat dipakai, atau pecah datanya. **Jangan naikkan batas** | `tests/e2e-browser/ukuran.spec.mjs`, `tests/e2e-browser/anggaran.spec.mjs` |
| R-11 | `[totp]` gagal acak, lulus saat diulang | Uji berat lain berjalan bersamaan sehingga kode 30 detik kedaluwarsa | Beri ketergantungan antarproyek; jangan menambah pengulangan | `tests/e2e-browser/playwright.config.mjs` |
| R-12 | Putaran CI cabang menunggu lama tanpa mulai | Satu cabang satu putaran; putaran usang masih jalan | `gh run cancel <id>` untuk putaran usang milik sendiri | belum ada penjaga (L-2) |

### 3.3 Workers Builds dan Cloudflare

| Kode | Gejala | Sebenarnya | Tindakan | Dijaga oleh |
| --- | --- | --- | --- | --- |
| R-13 | Deploy ditolak sesudah `public/_headers` diubah | Satu baris `_headers` dibatasi 2.000 karakter; daftar CSP terlalu panjang (7 Nov 2026, `86e7eb1d`) | Pendekkan daftar sumber | `tests/gerbang-ranjau.test.mjs` |
| R-14 | Check-run Workers Builds menunjukkan satu `failure` dan satu `success` untuk commit yang sama | Yang gagal adalah build saat commit itu didorong ke cabang; yang sukses build `main`. Build cabang selalu gagal dalam 30 detik dan tidak menyentuh situs | Baca yang waktunya sesudah push ke `main`, lalu pastikan id versi di `/api/status` berubah | belum ada penjaga (L-3) |
| R-15 | `wrangler deploy` gagal menyebut index atau bucket | Binding di `wrangler.jsonc` menunjuk sumber daya yang belum dibuat | Pemilik membuat sumber dayanya dulu, baru kode didorong | belum ada penjaga (L-4) |

### 3.4 Semua hijau, situs tetap salah

| Kode | Gejala | Sebenarnya | Tindakan | Dijaga oleh |
| --- | --- | --- | --- | --- |
| R-16 | Peta organisasi selebar 2 piksel di ponsel, tanpa galat (29 Des 2026) | Gaya yang dipindah dari `direktori.css` ditempel di akhir berkas modul, sehingga menimpa aturan modul | Gaya pindahan ditaruh di atas | `tests/gerbang-ranjau.test.mjs`, `tests/e2e-browser/alur.spec.mjs` |
| R-17 | Centang atau isian hilang sesaat sesudah halaman terbuka | Skrip selesai dimuat lalu menggambar ulang isian | Baca keadaan yang sudah ada sebelum menggambar | `tests/centang.test.mjs`, `tests/formulir-sandi.test.mjs` |
| R-18 | `uji:live` melaporkan galat keamanan `static.cloudflareinsights.com` | Beacon Cloudflare ditolak CSP. Situs tidak terganggu | Abaikan bila hanya itu yang gagal | belum ada penjaga (L-5) |
| R-19 | Situs menjawab 5xx sesudah tayang | Rilis rusak | `npx wrangler rollback`; `npm run dorong` melakukannya sendiri sesudah tiga kali 5xx | `scripts/agents/dorong.sh` |

## 4. Aturan terkunci

1. Kodenya yang dibetulkan. Ambang, batas, dan daftar SISA hanya boleh turun.
2. `--no-verify` tidak dipakai. Masalahnya hanya pindah ke situs yang sudah tayang.
3. Migrasi produksi mendahului kode, dan dijalankan pemilik.
4. CI cabang hijau dulu, baru `main`. Workers Builds tidak menunggu uji.
5. Baca galat **pertama**, bukan yang terakhir.
6. Tayang berarti `/api/status` berganti versi dan `npm run uji:live` lulus, bukan sekadar push berhasil.

## 5. Diagnosa 60 detik

```bash
git config core.hooksPath; git fetch -q; git status -sb | head -1
gh run list --limit 3
gh run view <id> --log-failed | grep -E "✖|not ok|› tests/" | sort -u | head -20
curl -s https://direktori.metiires.or.id/api/status
```

Baris pertama harus `.githooks`. Kosong berarti R-02.

## 6. Lubang yang masih terbuka

| Kode | Lubang | Kenapa belum ditutup |
| --- | --- | --- |
| L-1 | `git push` langsung di klon yang belum pernah `npm install` tidak menjalankan hook | Git tidak menjalankan apa pun dari repo sebelum hook dipasang. Penahan sebenarnya: proteksi cabang `main` di GitHub, dan itu keputusan pemilik |
| L-2 | Putaran usang di cabang tidak dibatalkan sendiri | Membatalkan otomatis juga akan memotong putaran `main` yang dipakai sebagai bukti rilis |
| L-3 | Build cabang di Workers Builds selalu gagal | Lognya hanya ada di dasbor Cloudflare. Pemilik bisa membaca sebabnya, atau mematikan build untuk cabang selain `main` di Settings, Builds |
| L-4 | Keberadaan binding tidak diperiksa sebelum push | Butuh kunci Cloudflare di CI (`docs/perencanaan/OPERASIONAL.md` bagian a) |
| L-5 | Beacon Cloudflare selalu dihitung gagal di `uji:live` | Pilihannya mematikan beacon di dasbor atau mengizinkannya di CSP; keputusan pemilik |

## 7. Riwayat

- 29 Des 2026: berkas dibuat. R-02 ditemukan saat menelusuri kenapa R-01 selalu lolos sampai CI.
