# Ilmu worker

> Kelas: pengerja · Model: sonnet · Definisi: `.claude/agents/worker.md`
> Dibaca SEBELUM kerja (`node scripts/agents/ilmu.mjs baca worker`). Kasus baru
> ditambah SESUDAH kerja lewat `node scripts/agents/ilmu.mjs kasus worker "..."`.

## Peta berkas & tabel

Wilayah: `src/**` (DT §2.3). Satu Worker, router objek, satu cron `0 18 * * *` (DT §1, §8.6).

| Berkas | Isi | Tiket |
| --- | --- | --- |
| `src/util.js` | `json`, `gagal`, `bacaBody`, `cacheTepi`, `ipHash`, `acak`, `sha`, `RE_EMAIL` | JM-A04 |
| `src/worker.js` | router objek `"METODE /path/:id"`, tabel halaman, pengalih `/masuk?ke=`, `perlu(req, env, himpunan)` | JM-A05 |
| `src/hak.js` | SATU-SATUNYA pintu yang diimpor modul lain: hanya mengekspor ulang nama publik dari `src/hak/*` (butir 41) | JM-B04 |
| `src/hak/inti.js` | inti RLS: `MATRIKS`, `KLAUSA`, `boleh`, daftar putih, `baca`, `tulis`, gerbang bersama (`gerbangAdm`, `gerbangMasuk`, `gDaftar`), `tanpaTabel`, `sistem.*`; tak mengimpor domain | butir 41 |
| `src/hak/<domain>.js` | fungsi D1 per domain (37 berkas), mengimpor `./inti.js`; fungsi baru masuk ke domainnya lalu namanya ditambah ke daftar ekspor `src/hak.js` | butir 41 |
| `src/sandi.js` | `hashSandi`, `cocokSandi` (PBKDF2-SHA256) | JM-B02 |
| `src/sesi.js` | `/api/masuk`, `/api/keluar`, `/api/saya`, cookie, CSRF | JM-B03 |
| `src/akun.js` | `/api/admin/akun*`, aktivasi, ganti sandi, jejak | JM-B05, JM-B07 |
| `src/kurasi.js` | entitas, fakta, ikatan, sumber, impor, gabung, hapus-permanen | JM-D01, JM-E06 |
| `src/koreksi.js`, `riwayat.js` | koreksi, riwayat | JM-E06, JM-F09 |
| `src/potret.js` | `bacaPotret(env, akun, lapis, nama)`, gabung profil per lapis | JM-D12 |
| `src/direktori.js` | `RUTE_DIREKTORI` (port akademisi): karya, riset, gambar, terdekat, ringkasan | JM-C04 |
| `src/status.js`, `sapu.js` | `/api/status`, handler `scheduled` | H04, B03 |

Tabel D1 (migrasi di luar wilayahmu, kamu hanya memakainya lewat `hak.js`): `akun` (peran CHECK 6 nilai, `cakupan_prov` wajib bila `wilayah`, kolom rahasia `garam`, `sandi`, `iterasi`, `aktivasi_hash`, `aktivasi_sampai`), `sesi` (hanya `id_hash`), `jejak` (append-only lewat trigger), `entitas` (`kunci`, `slug`, `lapis`, `tampil`, `sumber_id` NOT NULL), `fakta`, `ikatan`, `sumber`, `koreksi`, `riwayat`, `laju` (UPSERT). Trigger penting: `akun_super_terakhir_ubah/hapus`, `jejak_tanpa_ubah/hapus`, `riwayat_target_sah`.

## Aturan & invarian

1. **Satu pintu D1.** `env.DB`, `.prepare(`, `.batch(`, `.exec(` hanya di `src/hak.js` dan `src/hak/**` (KP D7, KPV §2.1, DT §5); modul di luar pintu mengimpor `./hak.js`, tidak pernah `./hak/*.js` (gerbang-d1). Login memakai `hak.sistem.*` dengan pernyataan tetap.
2. **Layar membaca potret R2; D1 hanya tulis dan hak** (KP D2, DT §1 prinsip 1). Pipeline tidak pernah menulis D1 (ADR-08).
3. **Gerbang peran di BARIS PERTAMA handler** sebelum baca body atau sentuh D1/R2. 401 untuk PB di rute terkunci, 403 peran lain (DT §4.1 butir 2, KPV §2.5). Sesi tak sah, akun nonaktif, peran tak dikenal = PB.
4. **Daftar putih.** Nama tabel/kolom dari objek tetap (`KOLOM_BACA`, `KOLOM_TULIS`), nilai selalu `.bind()`, tanpa sambung string (KPV §2.3). `id` `^\d{1,12}$`, nama potret `^[a-z0-9_-]{1,80}$`, badan maks 64 KB, hanya `application/json` (DT §4.1 butir 5).
5. **Tiap tulis D1 = `batch([tulis, jejak])`** satu transaksi. `dari`/`ke` jejak tanpa kolom rahasia; entitas `orang` hanya nama kolom (DT §3.2, §5.4).
6. **Fakta/ikatan tanpa `sumber` = `422 sumber-wajib` untuk semua peran, termasuk SA** (KP D5, KPV §1 butir 1). `kunci`/`slug` dihitung server, tidak diterima dari klien.
7. **Akun.** Admin tidak menetapkan/mengubah `super`, tidak mengubah perannya sendiri; SA terakhir dilindungi (rute dan trigger). Nonaktifkan = cabut semua sesi (KPV §4).
8. **Sesi.** Token 32 byte acak, D1 simpan SHA-256-nya, cookie `HttpOnly; Secure; SameSite=Lax; Path=/` 14 hari; CSRF: `Origin`/`Sec-Fetch-Site` pada POST/PATCH/DELETE; tanpa tulis lewat GET. Respons masuk seragam, PBKDF2 tetap dihitung untuk surel tak dikenal.
9. **Cache.** Respons berautentikasi `private, no-store` + `Vary: Cookie`; `cacheTepi` hanya lapis publik, kunci tanpa cookie. Sesi dicek SEBELUM cache (DT §4.3 karya).
10. **Potret** dialirkan (`new Response(obj.body)`), tidak di-`JSON.parse` (CPU 10 ms). Peran diperiksa sebelum R2 dibaca.
11. Rute baru wajib terdaftar di `tests/cakupan.json`; `kode` galat hanya dari katalog 10 kode DT §4.1 butir 4; tanpa jejak tumpukan ke klien.
12. Data terlarang (alamat rumah, NIK, tanggal lahir, agama, status kawin, biometrik) tidak punya kolom dan ditolak rute mana pun (KPV §1 butir 3).

## Ranjau yang pernah meledak

- **Sandi `sha256(garam+sandi)` dan `===`** (R10 §8 butir 1). Sebab: sandi pilihan manusia, bukan acak. Akibat: dibobol brute force offline. Tahu: `tests/sandi.test.mjs` S2 dan S6.
- **Peran kasar + atribut sempit = gerbang buta** (R11 §2.6, K-1). Sebab: cakupan tidak ikut keluar dari gerbang. Akibat: kursi provinsi bisa semua. Tahu: sel `B prov` WL tanpa cakupan harus 0 baris (RU §2.2).
- **"Punya peran" dianggap izin baca** (R11 §2.8, K-3). Akibat: ribuan akun anggota membaca tabel sensitif. Tahu: sel `-` ditolak dari 8 aksi.
- **Pembatas laju baca-lalu-tulis tidak atomik** (R10 §2.5). Sebab: dua langkah. Tahu: R5 di `sesi.test.mjs`, 20 `lajuHit` paralel harus tepat 20. Dan tabel laju pernah ada tanpa dipakai (R11 §2.10): rute tulis publik wajib memanggil `lajuHit`.
- **Fail-open Turnstile bila kunci kosong** (R10 §8 butir 12). Di METI fail-closed di produksi (F3).
- **Perbandingan secret `!==`** (R11 §8.8). Pakai `timingSafeEqual`.
- **Gerbang hanya `if (!user)`** (R11 §2.3). Sesi valid harus dipetakan ke baris `akun` aktif berperan.
- **Fail-open pada sesi `tak-terbaca`** (R11 §8.7): jangan; error baca sesi = PB.
- **Audit log membengkak** (R11 §2.16): jejak hanya tulisan manusia; impor massal satu entri `impor` per panggilan.
- **Handler tanpa pembungkus galat** (R11 §2.11): satu `try/catch` di router, balasan `{galat, kode}`.
- **Logo hotlink** (R10 §8 butir 13): `/api/gambar/logo/:id` dari R2, SVG ditolak.
- **Hal di pangantara/neraca**: RLS cuma prosa tanpa gerbang (R12 §8.10); formulir tiruan yang tidak menulis (R12 §8.11).

## Gerbang yang menghakimi

- `tests/gerbang-d1.test.mjs` merah bila `env.DB`/`.prepare(`/`.batch(`/`.exec(` di luar `src/hak.js` dan `src/hak/**`, atau bila berkas di luar pintu mengimpor `src/hak/**` langsung.
- `tests/gerbang-r2.test.mjs`: `env.BERKAS` hanya di `potret.js`, `direktori.js`, `kurasi.js`.
- `tests/gerbang-rute.test.mjs`: rute `/api/*` tanpa pernyataan peran; rute DT §4.3 belum ada; tulis lewat GET.
- `tests/hak.test.mjs` (112 sel, D1 lokal nyata), `gerbang-matriks-sinkron`, `gerbang-matriks`.
- `tests/rute-peran.test.mjs`, `sesi.test.mjs`, `sandi.test.mjs` (di workerd), `akun.test.mjs`, `tests/rute/*.test.mjs`.
- `gerbang-test-integrasi` (cakupan.json), `gerbang-ilmu-agent` (satu pemilik per berkas).
- Pemeriksa yang dipanggil orkestrator sesudahmu: `guard-api`, `security-reviewer` (hak/sesi/sandi/rute), `hak-auditor` (hak.js/matriks), `perf-reviewer` (query/rute baru).

## Kasus

Belum ada kasus. Tambahkan lewat ilmu.mjs kasus.
- 2026-11-07 · workerd lokal (wrangler 4.158) menerima PBKDF2 210000 dan 600000; batas produksi diyakini 100000 dan tak bisa diuji lokal, jadi sandi.js turun otomatis ke 100000 saat NotSupportedError dan akun menyimpan iterasi sebenarnya. D1.exec memecah per baris: migrasi uji dipecah sendiri (tests/_bantu.mjs). hak.ubahSandi mereset wajib_ganti dan mencabut semua sesi, jadi tak cocok untuk rehash saat masuk.
- 2026-11-07 · jejak.aksi CHECK (0002) tidak memuat 'baca': rute baca data pribadi (anggota-meti) belum bisa dijejak sampai migrasi menambah aksi; jangan pakai jejakTulis 'baca' (CHECK gagal).
- 2026-11-07 · Anggota METI kini dasar R2 + log D1 anggota_ubah (migrasi 0009), digabung di GET; baris dasar tanpa id diberi b<indeks> (bergeser bila pipa membangun ulang). Tulis lewat hak.anggotaCatat (batch log+jejak). Uji: tests/anggota-ubah.test.mjs
- 2026-11-07 · Tabel koreksi sudah ada di 0004 (skema lain), jadi usulan publik 0010 bernama koreksi_usul. sendBeacon tak bisa pasang x-pb: /api/statistik dikecualikan dari csrfSah dan diperiksa asalSama di worker.js. jejak.aksi CHECK: putus koreksi = 'tinjau', konten = 'ubah'.
- 2026-11-07 · Seluruh situs login (D19): gerbang di worker.js fetch() sebelum aset; run_worker_first true; API tamu 401 kecuali API_PUBLIK; ICS bertoken HMAC. Jangan 'git stash' di worktree bersama: stash pop tanpa --index menghapus status staged agent lain.
- 2026-11-08 · 2026-11-08 · 0019: CHECK peran akun beku, jadi 'pengurus wilayah' = tabel wilayah_akun (bukan peran baru; MATRIKS 7 peran tetap); sesi_info dan profil_tambah = tabel pendamping karena ALTER ADD COLUMN tidak idempoten. /api/saya kini membawa wilayah_kode. Ikuti tanpa jejak (preferensi pribadi). Rute baru 'GET /api/pembaruan/:jenis/:id' menelan semua jenis: rute wilayah dinamai /api/wilayah/terbit/:kode.
- 2026-11-08 · laju.aksi dan jejak.aksi punya CHECK enum: aksi baru perlu migrasi tabel; Masuk Google memakai laju 'masuk-ip' kunci g<ip> dan jejak aksi 'masuk' tabel 'sesi_google'. Tahu: tests/google.test.mjs
- 2026-11-08 · Router first-match: rute statis (agenda/sumber-resmi) wajib didaftarkan sebelum /api/agenda/:ref. Tulis agenda kini admin+super saja (kurator B); hapus kegiatan = hak.tulis hapus bukti (cascade foto/dok) lalu kegiatan, R2 sesudahnya.
- 2026-11-08 · Kotak kurasi: butir D1 dibaca satu SELECT per tabel antrean (UNION seragam, tanpa surel/HP); tabel belum ada = jenis kosong lewat tanpaTabel; penugasan di kotak_tugas dengan ON CONFLICT ... WHERE akun sama agar ambil-alih orang lain = changes 0 = 409.
- 2026-11-11 · Penjaga 'bukan pemilik' harus di jalur bersama (orgPutus untuk semua tipe, hak.tulis sesi/cabut untuk admin vs super); satu pembaca badan terbatas di util (bacaBiner/formTerbatas) menggantikan salinan per rute; sapu dipasang di cron, laju berjendela harian dibedakan lewat jendela<1e5. Tahu: tests/perbaikan-bug.test.mjs.
- 2026-11-11 · Tabel KPV §1 menyimpang dari MATRIKS diam-diam (agenda KR masih T padahal B) karena uji hanya membandingkan salinan tangan di tests, bukan dokumennya; tests/s-worker-matriks.test.mjs kini mengurai dokumen. Tahu: ubah satu sel MATRIKS tanpa dokumen = merah.
- 2026-11-11 · Aksi tabel laju dibatasi CHECK di migrasi 0006: aksi baru di LEBAR hak.js membuat 500 sampai migrasi; pisahkan kunci lewat nilai (kurasi:rw<id>). Trigger naskah_catatan_kunci_putus membatasi evaluasi ke pengurus/super walau MATRIKS memberi admin T catat.
- 2026-12-01 · tanpaTabel kini galat keras (Galat fitur_belum_aktif 503 + console.error skema); pembaca opsional (kontenBaca, ikutiPerubahan, konsKabar, ktaAnggotaLog, wilayahTerbit) memakai lunak=true agar tetap null. Router worker.js memetakan kode itu ke 503 fitur_belum_aktif. Tahu: tests/worker-keamanan-lanjut.test.mjs + admin-0010 + ikuti.
- 2026-12-01 · 2026-12-01 · D1 meta.changes ikut menghitung baris yang disisipkan trigger AFTER: jangan isi tabel lain lewat trigger pada UPDATE yang kontrak rutenya membaca changes (orgPutus ubah:1); org_anggota diisi hak.orgPutus dalam batch yang sama. Tahu: tests/perbaikan-bug.test.mjs.
- 2026-12-01 · 2026-12-01 · Hak organisasi = ORG_HAK_SQL (hak.js): klaim setuju hanya bila belum punya baris org_anggota, lainnya anggota aktif pemilik atau pengelola. Tanpa klausa NOT EXISTS, pemilik yang keluar atau dicabut tetap berhak lewat klaim lama. Tahu: tests/e2e/org-pengguna.test.mjs (pemilik terakhir).
- 2026-12-01 · 2026-12-01 · gerbang-d1 memburu pola .exec( termasuk RegExp.exec di berkas src selain hak.js: pakai String.match. Bentuk antrean ringkasAdmin dikunci deepEqual di tests/admin-keamanan (kunci baru = ubah uji). laju.aksi CHECK enum: rute baru memakai aksi koreksi dengan awalan kunci sendiri (koreksi:ou, ot, pk).
- 2026-12-01 · 2026-12-01 · Daftar tolak D14 privat (R2) tidak terbaca Worker: perkenalan hanya ke id yang ada di potret orang.json atau organisasi.json (pipa menyaringnya). Nama sasaran diambil dari teks potret (id lalu nama berdampingan) tanpa JSON.parse penuh; opt-out, diri sendiri, dan di luar potret memberi respons seragam. Pembeda tamu (Q-06) tak dapat ditegakkan sebelum akun_tier ada (T-1).
- 2026-12-02 · 2026-12-02 · Perbaikan keamanan harus ditutup dari sisi tebakan: opt-out sasaran dicatat lalu ditolak otomatis (respons dan kuota sama) bukan dijawab beda; total statistik disembunyikan bila ada sel tertekan; dua kunci sikap perlu daftar penyunting (0051) bukan hanya pembuat; INSERT turunan dalam batch wajib 'WHERE changes() > 0' agar mengikuti UPDATE induknya. Tahu: tests/e2e/perbaikan-tinjauan.test.mjs. Matriks harus sama dengan fungsi (perkenalan_pilihan, baru_lihat, tur_selesai = T daftar semua peran).
- 2026-12-02 · Butir 41: hak.js dipecah ke src/hak/inti.js + src/hak/<domain>.js; hak.js hanya export { ... } from eksplisit (bukan export *) agar namespace hak tidak bertambah nama internal. Fungsi D1 baru: tulis di domainnya, tambah namanya ke daftar ekspor hak.js, impor pembantu dari ./inti.js. inti tak boleh mengimpor domain: sapu memanggil perkenalanSapu/orgUndanganSapu sehingga keduanya (dan konstanta KUOTA_/MASA_/SIMPAN_PERKENALAN, PK_HIDUP) tinggal di inti. Object.assign(sistem, ...) di surel_keluar dan iuran bergantung urutan impor di hak.js. Tahu: tests/gerbang-d1 (pintuD1 + larangan impor src/hak/** dari luar), uji kunci Object.keys(hak) dan hak.sistem sebelum/sesudah.
- 2026-12-02 · Bangun ulang tabel untuk melonggarkan CHECK (0053 ikuti, 0056 koreksi_usul) hanya idempoten bila kolom yang disalin tetap sama; kolom baru masuk tabel pendamping TANPA FK, karena DROP TABLE induk meng-cascade isi pendamping saat migrasi dijalankan ulang (tests/migrasi.test.mjs menjalankan semua migrasi tiga kali). Tahu: tests/skema-0056.test.mjs.
- 2026-12-02 · Langkah kedua masuk (TOTP 0052) memakai tiket hash di D1 dan laju per akun lewat aksi laju lama (masuk-surel:totp<id>) karena laju.aksi ber-CHECK; Google meneruskan tiket di fragmen URL. Kunci TOTP_RAHASIA kosong = fail-closed (kode pemulihan tetap jalan). Tahu: tests/e2e/totp.test.mjs.
- 2026-12-25 · Pengingat WhatsApp: antrean yang diklaim harus disaring kirim_pada <= kini, dan gerbang-d1 menolak regex .exec di luar src/hak (pakai .match).
- 2026-12-29 · D1 membatasi satu SELECT gabungan (UNION ALL) sampai 5 suku: gabungan ke-6 harus disarangkan (SELECT * FROM (...)). Bayar mandiri menutup tagihan terbuka paling awal mulai tahun berjalan (bayar_id), dan kas menghitungnya hanya di iuran_bayar. Tahu: tests/uang-150.test.mjs.
- 2026-12-29 · Apakah dua catatan bayar itu uang yang sama harus dinilai SAAT tagihan dilunasi dan disimpan (iuran_tagihan.bayar_id: id bayar, atau 0 = dilunasi admin), bukan ditebak ulang dari masa berlaku saat kas dibaca: pembayaran sesudahnya membuat uang lama hilang dari kas. Tahu: tests/uang-150 cacat 1-3.
- 2026-12-29 · Lonceng = SATU SELECT gabungan di src/hak/kabar.js (tiap suku jenis,n,w,x,tautan,alasan; bersarang per 5 untuk batas compound D1; tabel hilang = ulang per suku). Sumber kabar baru = tambah suku, bukan kueri. CHECK pengingat.jenis menutup antrean WA batal acara tanpa migrasi.
- 2026-12-29 · Penutupan acara oleh pembuat event anggota tidak boleh menerbitkan sertifikat: sah dihitung dari event_tutup.oleh (admin menutup ulang = mengesahkan), tanpa kolom baru. Pengingat acara non-ruang memakai pengingat.sumber_id = -event_daftar.id karena CHECK sumber hanya 'ruang'. Tahu: tests/acara-150.
- 2026-12-29 · Test timeout locator.click pada tombol /masuk di CI = skrip halaman menimpa centang yang dipasang orang sebelum modul selesai dimuat (aria-disabled dibaca Playwright sebagai tidak aktif); tahu: tahan masuk.js lewat page.route lalu centang (totp.spec). D1 rows_written ikut menghitung baris indeks: target hemat tulis diukur, bukan dihitung dari jumlah pernyataan (tests/tulis-per-tampilan).
- 2026-12-29 · Teks kabar lonceng ada di kamus malas /inti/lonceng.js (malasHal di bangun.mjs): median kamus per halaman tipis, teks fitur yang jarang dibuka jangan masuk kamus halaman.
