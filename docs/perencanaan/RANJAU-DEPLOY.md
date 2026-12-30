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
| Data turunan belum dibangun ulang | 28 |
| Gerbang gaya, teks, dan kelengkapan | 19 |
| Uji peramban | 16 |
| Uji lain | 8 |

Gerbang 1 menangkap semua sebab ini kecuali uji peramban, dalam hitungan menit di komputer sendiri. Sampai 29 Des 2026 gerbang itu tidak pernah jalan di Mac yang dipakai mendorong (R-02).

## 3. Katalog

Gejala bertanda *risiko* belum pernah terjadi di repo ini. Asalnya pelajaran pangantara atau batas platform.

### 3.1 Sebelum dan saat push

| Kode | Gejala | Sebenarnya | Tindakan | Dijaga oleh |
| --- | --- | --- | --- | --- |
| R-01 | `berkas terbit sama dengan keluaran skrip`, `potret segar`, `sinkron dengan skrip`, atau `basi` | Berkas sumber berubah, turunannya belum dibangun ulang. `pendanaan.json` dan `proyek_terpadu.json` disebut di lebih dari 25 pembangun | `npm run turunan`, periksa selisihnya, commit bersama sumbernya | uji kesegaran tiap turunan, dipilih `scripts/agents/uji-pilih.mjs`; daftar dan urutannya `data/rangkai.json`, dijalankan `scripts/mesin/turunan.mjs` |
| R-02 | Push selalu lolos tanpa satu baris pun dari `uji-pilih`, lalu CI merah | Dua sebab yang bertumpuk. `core.hooksPath` kosong, karena skrip `prepare` hanya jalan saat `npm install`. Lalu berkas hook tersimpan di git tanpa izin jalan, sehingga Mac dan Linux mengabaikannya (`hook was ignored because it's not set as executable`). Pemindai rahasia ikut tidak jalan | `npm run prepare`, lalu `git config core.hooksPath` harus menjawab `.githooks` dan push berikutnya mencetak baris `uji-pilih` | `scripts/agents/dorong.sh` memasangnya sendiri, `tests/gerbang-ranjau.test.mjs` menagih pemasangan dan izin jalannya; `git push` langsung: L-1 |
| R-03 | `Push dibatalkan: node tidak ditemukan` dari GitHub Desktop, padahal di terminal ada | `node` pasangan sendiri hanya dikenal shell interaktif, dan aplikasi yang dibuka dari Finder tidak membaca `.zshrc` | Hook menanyakannya ke shell pemakai. Bila tetap tidak ketemu, dorong dari terminal | `.githooks/pre-push`, `tests/dorong.test.mjs` |
| R-04 | `Uji push lain sedang jalan di repo ini, menunggu giliran`, padahal tidak ada push lain | Push sebelumnya dibunuh dan kuncinya tertinggal. Dulu ditunggu 30 menit | Tidak perlu apa-apa: kunci milik proses yang sudah mati langsung diambil alih | `.githooks/pre-push`, `tests/dorong.test.mjs` |
| R-05 | *Risiko.* `line N: ...: command not found` dari hook yang kemarin baik | Hook disunting atau di-merge selagi push jalan. `sh` membaca berkas sambil menjalankannya, jadi sisa skripnya bergeser | Ulangi push. Isi hook dibungkus kurung kurawal supaya dibaca utuh dulu; jangan dilepas | `tests/dorong.test.mjs` |
| R-06 | `[rejected] main -> main (fetch first)` | Sesi lain sudah mendorong lebih dulu | `npm run dorong`: commit GitHub digabung dulu | `scripts/agents/dorong.sh`, `tests/dorong.test.mjs` |
| R-07 | `Recv failure: Connection reset by peer` atau `RPC failed` | Jaringan memutus sambungan | `npm run dorong` mencoba sekali lagi lewat HTTP/1.1, tanpa menguji ulang. Push yang ditolak karena uji gagal tidak dicoba lagi | `scripts/agents/dorong.sh`, `tests/dorong.test.mjs` |
| R-08 | *Risiko.* `Push dibatalkan: ada yang mirip rahasia` | Kunci atau token ikut ter-commit. Repo ini publik | Hapus dari commit, simpan sebagai secret, **cabut kuncinya** | `.githooks/pindai-rahasia`, `tests/dorong.test.mjs` |
| R-09 | *Risiko.* Layar baru menjawab 500 sesudah tayang, `no such column` | Kode tayang satu menit sesudah push, migrasi tidak ikut | Terapkan migrasi dulu: `docs/perencanaan/OPERASIONAL.md` bagian (d) | `scripts/agents/dorong.sh`, `tests/dorong.test.mjs` |
| R-27 | Push tampak diam lama, terutama dari GitHub Desktop | Pengaman sedang menguji. Push pertama menguji semuanya karena catatan ujinya belum ada, begitu juga sesudah `package.json` atau pengamannya sendiri berubah | Tunggu. Kemajuannya ada di berkas log yang disebut di baris pertama. Push berikutnya hanya menguji yang terdampak | `.githooks/pre-push`, `tests/dorong.test.mjs` |
| R-29 | Uji yang sama gagal lalu lulus saat diulang: `fetch failed`, `ECONNRESET`, atau `503` di tempat yang seharusnya `403` | Laptop sedang padat. Dua sebab: sambungan ke D1 lokal dipakai ulang padahal workerd sudah menutupnya sesudah 5 detik, dan kode produksi menganggap D1 mati sesudah 4 detik | Tidak perlu diulang tangan. Uji membuka sambungan baru tiap permintaan, memakai batas 60 detik, dan menyalin basis yang sudah dimigrasi sehingga tidak lagi menjalankan semua migrasi per berkas | `tests/_bantu.mjs`, `tests/bantu-basis.test.mjs` |

### 3.2 CI merah

| Kode | Gejala | Sebenarnya | Tindakan | Dijaga oleh |
| --- | --- | --- | --- | --- |
| R-10 | `SR-002`, `SR-004`, `SR-005`, atau `SR-008 ... tidak lebih dari N` | Tombol, pil, warna, atau breakpoint baru dibuat di luar komponen inti | Pakai komponen di `public/inti/`. **Jangan naikkan N** | `tests/seragam.test.mjs` |
| R-11 | `kamus dan teks halaman bebas nama berkas`, `gaya tulis di luar SISA` | Teks layar menyebut berkas internal atau melanggar GAYA-TULIS | Tulis ulang teksnya dalam tiga bahasa | `tests/gerbang-tulisan.test.mjs`, `tests/gerbang-teks-internal.test.mjs` |
| R-12 | Uji lulus di siang hari, merah antara tengah malam dan jam 9 pagi WIB | Uji menghitung "besok" dari jam sekarang, sedangkan aturannya menghitung mundur dari jam 09.00 WIB. Tanggal UTC dan WIB juga berbeda sampai jam 7 pagi | Turunkan tanggal uji dari batas aturannya, seperti `BESOK` di uji itu. Buktikan pada jam yang sama | `tests/acara-150.test.mjs`; uji lain: L-6 |
| R-13 | `S04: ... tidak ada rujukan Antara` | Data baru mengutip sumber yang dilarang | Cari sumber primer; kosongkan nilainya bila tidak ada | `tests/gerbang-sumber.test.mjs` |
| R-14 | `[geser] isi halaman tidak meloncat saat dimuat` | Kartu baru disisipkan di atas isi yang sudah tampil | Sisipkan sesudah isi, atau pesan tingginya lebih dulu | `tests/e2e-browser/geser.spec.mjs` |
| R-15 | `[ukuran]` atau `[anggaran]` melewati batas | Kamus penuh atau data besar ikut terunduh saat halaman dibuka | Impor saat dipakai, atau pecah datanya. **Jangan naikkan batas** | `tests/e2e-browser/ukuran.spec.mjs`, `tests/e2e-browser/anggaran.spec.mjs` |
| R-16 | `[totp]` gagal acak, lulus saat diulang | Uji berat lain berjalan bersamaan sehingga kode 30 detik kedaluwarsa | Beri ketergantungan antarproyek; jangan menambah pengulangan | `tests/e2e-browser/playwright.config.mjs` |
| R-17 | Putaran CI cabang menunggu lama tanpa mulai | Satu cabang satu putaran; putaran usang masih jalan | `gh run cancel <id>` untuk putaran usang milik sendiri | belum ada penjaga (L-2) |

### 3.3 Workers Builds dan Cloudflare

| Kode | Gejala | Sebenarnya | Tindakan | Dijaga oleh |
| --- | --- | --- | --- | --- |
| R-18 | Deploy ditolak sesudah `public/_headers` diubah | Satu baris `_headers` dibatasi 2.000 karakter; daftar CSP terlalu panjang (7 Nov 2026, `86e7eb1d`) | Pendekkan daftar sumber | `tests/gerbang-ranjau.test.mjs` |
| R-19 | Workers Builds `failure` padahal situsnya sehat, atau satu `failure` dan satu `success` untuk commit yang sama | Yang gagal adalah build saat commit itu didorong ke cabang; yang sukses build `main`. Semua build cabang yang diperiksa gagal dalam 30 detik, dan tidak menyentuh situs | Baca hanya build yang mulai sesudah push ke `main`; `npm run dorong` sudah begitu. Pastikan id versi di `/api/status` berubah | `scripts/agents/dorong.sh`, `tests/dorong.test.mjs`; sebab build cabang gagal: L-3 |
| R-20 | *Risiko.* `wrangler deploy` gagal menyebut index atau bucket | Binding di `wrangler.jsonc` menunjuk sumber daya yang belum dibuat | Pemilik membuat sumber dayanya dulu, baru kode didorong | belum ada penjaga (L-4) |

### 3.4 Semua hijau, situs tetap salah

| Kode | Gejala | Sebenarnya | Tindakan | Dijaga oleh |
| --- | --- | --- | --- | --- |
| R-21 | Peta organisasi selebar 2 piksel di ponsel, tanpa galat (29 Des 2026) | Gaya yang dipindah dari `direktori.css` ditempel di akhir berkas modul, sehingga menimpa aturan modul | Gaya pindahan ditaruh di atas | `tests/gerbang-ranjau.test.mjs`, `tests/e2e-browser/alur.spec.mjs` |
| R-22 | Centang atau isian hilang sesaat sesudah halaman terbuka | Skrip selesai dimuat lalu menggambar ulang isian | Baca keadaan yang sudah ada sebelum menggambar | `tests/centang.test.mjs`, `tests/formulir-sandi.test.mjs` |
| R-23 | `uji:live` melaporkan galat keamanan `static.cloudflareinsights.com` | Beacon Cloudflare ditolak CSP. Situs tidak terganggu | Abaikan bila hanya itu yang gagal | belum ada penjaga (L-5) |
| R-24 | *Risiko.* Situs menjawab 5xx sesudah tayang | Rilis rusak | `npx wrangler rollback`; `npm run dorong` melakukannya sendiri sesudah tiga kali 5xx | `scripts/agents/dorong.sh`, `tests/dorong.test.mjs` |
| R-25 | *Risiko.* Alamat cadangan `workers.dev` tidak terbuka di sebagian ponsel, padahal deploy sukses | Ada operator seluler yang memblokir semua subdomain `workers.dev` | Bagikan alamat `metiires.or.id`, bukan `workers.dev` | belum ada penjaga (L-7) |
| R-26 | CI hijau, tetapi halaman menampilkan data lama (30 Des 2026: 35 peraturan belum masuk kalender, skor izin 10 provinsi memakai daftar WKP yang lama) | Pembangunnya tidak punya uji kesegaran, jadi R-01 tidak pernah menyala | `npm run turunan`. Tinjau baris yang **hilang**, bukan hanya yang baru | `tests/segar-turunan.test.mjs` (CI) |
| R-28 | *Risiko.* Notulen, foto, atau daftar hadir menempel ke acara lain sesudah kalender dibangun ulang | Nomor `ac_` dulu diberikan menurut urutan tanggal, padahal D1, tautan `/kalender#acara-`, dan langganan kalender menyimpannya | Nomor yang sudah terbit tidak pernah diganti; baris baru memakai nomor berikutnya | `tests/kalender-bangun.test.mjs` |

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
| L-1 | `git push` langsung di klon yang belum pernah `npm install` tidak menjalankan hook | Git tidak menjalankan apa pun dari repo sebelum hook dipasang; ujinya baru menegur saat dijalankan. Penahan sebenarnya proteksi cabang `main` di GitHub, dan itu keputusan pemilik |
| L-2 | Putaran usang di cabang tidak dibatalkan sendiri | Membatalkan otomatis juga akan memotong putaran `main` yang dipakai sebagai bukti rilis |
| L-3 | Build cabang di Workers Builds selalu gagal | Lognya hanya ada di dasbor Cloudflare. Pemilik bisa membaca sebabnya, atau mematikan build untuk cabang selain `main` di Settings, Builds |
| L-4 | Keberadaan binding tidak diperiksa sebelum push | Butuh kunci Cloudflare di CI (`docs/perencanaan/OPERASIONAL.md` bagian a) |
| L-5 | Beacon Cloudflare selalu dihitung gagal di `uji:live` | Pilihannya mematikan beacon di dasbor atau mengizinkannya di CSP; keputusan pemilik |
| L-6 | Uji yang bergantung jam baru ketahuan bila dijalankan pada jam itu | SQLite memakai jam komputer, jadi jam palsu Node tidak menjangkaunya. 30 Des 2026: 252 uji bertanggal lain sudah dijalankan antara jam 00.22 dan 00.32 WIB dan lulus |
| L-7 | Alamat cadangan memakai `workers.dev` | Penggantinya domain kedua; keputusan pemilik. Blokirnya belum dicek untuk alamat ini |

## 7. Riwayat

- 30 Des 2026: R-29 ditemukan saat laptop dipakai beberapa sesi sekaligus (beban di atas 300): uji hak akses dan uang gagal bergantian tanpa ada kode yang salah.
- 30 Des 2026: R-26 ditutup. 13 berkas data yang tertinggal dibangun ulang, dan `npm run turunan` memakai daftar resmi yang sama dengan bot.
- 30 Des 2026: `npm run dorong` tidak lagi membaca kegagalan build cabang sebagai hasil `main`, dan tidak mengulang uji yang gagal.
- 30 Des 2026: hook diberi izin jalan, mencari `node` untuk GitHub Desktop, mengambil alih kunci yang mati, dan tahan disunting selagi jalan. R-12 ditangkap hook itu pada putaran pertamanya.
- 29 Des 2026: berkas dibuat. R-02 ditemukan saat menelusuri kenapa R-01 selalu lolos sampai CI.
