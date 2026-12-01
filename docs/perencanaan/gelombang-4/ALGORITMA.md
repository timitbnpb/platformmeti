# ALGORITMA: rumus gelombang 4 dan 5

Di bawah `ALUR.md`. Semua rumus berupa fungsi murni di berkas `public/inti/*.js` (tanpa DOM, tanpa fetch) yang dimuat Worker, Node (pipa dan uji), dan layar, seperti `public/inti/cocok_rumus.js`. Semua bobot dan ambang adalah konstanta tunggal di kepala berkas dan berstatus **Hipotesis** (C-16) sampai pemilik atau peninjau menetapkan. Aturan bersama yang sudah dipakai di `cocok_rumus.js:1-6`: komponen yang datanya tidak ada dikeluarkan dan rata-rata dihitung dari yang ada; tanpa data cukup = "tak dinilai", bukan nol. Angka contoh di bawah adalah fixture uji (fiktif, hanya untuk uji, K15), bukan data.

## 1. Rekonsiliasi angka beda sumber (57)

Berkas: `public/inti/rekon_rumus.js`; pipa `scripts/pipa/rekonsiliasi.mjs`; registri `data/rekonsiliasi/besaran.json`; putusan `data/rekonsiliasi/putusan.json`.

**Masukan** per besaran `b`: `id`, `nama {id,en}`, `satuan`, `basis` (`titik` atau `periode`), `sumber[]` dengan `id`, `nilai`, `satuan`, `tahun_data`, `tanggal_data`, `tanggal_periksa`, `url`, `tingkat_bukti` (`resmi`, `kajian`, `cuplikan`, `turunan`), `definisi {cakupan, sistem, metode}`; `dipakai_di[]` = `{berkas, jalur}` penunjuk ke nilai di potret layar.

**Langkah**

1. Normalisasi satuan lewat tabel tetap: MW dan GW (x1000), kWh, MWh, GWh, TWh (x1000), USD dan IDR hanya dengan kurs bersumber dari `pendanaan.json` (`kurs`, bertanggal); tanpa kurs, tidak dibandingkan. MWp dan MWac adalah satuan berbeda: tidak dikonversi, ditandai "tak sebanding".
2. Kelompokkan sumber menurut `tahun_data`: yang selisih tahunnya paling banyak 1 dibandingkan; yang lain ke kelompok terpisah bertanda "beda tahun".
3. Untuk kelompok dengan n minimal 2: `med = median(nilai)`, `selisih_rel = (maks - min) / med`.
4. Kelas: `selaras` bila `selisih_rel <= 0,02`; `kecil` bila `<= 0,10`; `besar` bila lebih. Konstanta: `AMBANG_SELARAS = 0.02`, `AMBANG_KECIL = 0.10`.
5. Penjelas: bandingkan `definisi.cakupan`, `definisi.sistem`, `tanggal_data`, `metode` antara sumber maksimum dan minimum; tiap bidang yang beda menjadi satu sebab dari daftar tertutup: `cakupan`, `sistem`, `tanggal`, `metode`, `pembulatan` (selisih mutlak kurang dari 1 satuan terkecil), `revisi`. Bila selisih besar dan tidak ada bidang yang beda: `belum_dijelaskan` dan masuk antrean kurator.
6. Angka rujukan: urut `tingkat_bukti` (resmi 3, kajian 2, cuplikan 1, turunan 0), lalu `tanggal_data` terbaru, lalu `putusan.json` bila ada (alasan wajib). Tidak pernah rata-rata. Hasil tampil beserta sumber yang kalah.
7. Cakupan registri: persen besaran dengan minimal dua sumber. Besaran satu sumber tampil "satu sumber".
8. Jenis `cakupan` (terlacak vs nasional, dari `proyek_rekon.json`): pelanggaran bila `terlacak > nasional` (`melebihi: true`); masuk antrean.

**Fixture** (nilai dalam satuan sama, tahun sama): `[100, 101,5]` -> median 100,75; selisih 0,0149 -> selaras. `[100, 108]` -> median 104; 0,0769 -> kecil. `[100, 104, 130]` -> median 104; 30/104 = 0,2885 -> besar. `[100, 130]` dengan `definisi.cakupan` beda -> besar dengan sebab `cakupan`.

**Gerbang konsistensi**: untuk tiap `dipakai_di`, nilai di potret layar harus sama dengan angka rujukan setelah pembulatan layar; gagal bila beda (perluasan `tests/gerbang-konsistensi-data.test.mjs`).

## 2. Skor proyek macet (71)

Berkas: `public/inti/macet_rumus.js`; pipa `scripts/pipa/proyek_macet.mjs`; keluaran `public/data/proyek_macet.json`.

**Cakupan**: proyek dengan status terbaru `rencana` atau `konstruksi`. `beroperasi` dan yang dinyatakan batal: tidak dinilai. `T` = tanggal bangun potret. `bulan(a, b) = floor(hari(a, b) / 30,4375)`.

**Komponen** (masing-masing 0 sampai 1 atau kosong):

| Kode | Arti | Rumus | Kosong bila |
| --- | --- | --- | --- |
| `cod` | terlambat dari target COD | `c = tahun terkecil di cod_target`; `k = min(1, max(0, bulan(31 Des c, T)) / 24)` | tidak ada `cod_target` |
| `kabar` | lama tanpa kabar | `u = bulan(tanggal bukti terakhir, T)`; `batas = 6` bila konstruksi, `12` bila rencana; `k = clamp((u - batas) / 12, 0, 1)` | tidak ada tanggal bukti |
| `geser` | target bergeser antar sumber | `g = maks - min` dari tahun `cod_target` berbeda sumber; `k = min(1, g / 3)` | kurang dari dua nilai dari sumber berbeda |
| `tahap` | tahap tertinggal dari target | hanya `rencana`: `s = c - tahun(T)`; `k = 1` bila `s <= 0`, `0,5` bila `s = 1`, selain itu `0` | status `konstruksi` atau tanpa `cod_target` |
| `tapak` | risiko tapak | `skor_risiko / 100` dari `risiko_proyek.json` | proyek tidak dinilai di sana |

Tanggal bukti terakhir = terbaru dari: `sumber[].tanggal`, `proyek_peristiwa.tanggal`, dan tanggal persetujuan ajuan status proyek (`org_ajuan` jenis `proyek_status` disetujui, dibaca lewat `kurasi_baca.mjs`, hanya baca).

**Gabungan**: bobot `W = {cod: 0,35, kabar: 0,25, geser: 0,15, tahap: 0,15, tapak: 0,10}`. `skor = sum(W_i * k_i) / sum(W_i)` atas komponen yang ada. Dinilai hanya bila minimal dua komponen ada dan salah satunya `cod` atau `kabar`; selain itu `tak_dinilai`.

**Kelas**: `< 0,25` normal; `< 0,50` waspada; `< 0,75` tinggi; selebihnya kritis. `naik` bila kelas lebih tinggi daripada di potret sebelumnya (dibaca dari berkas potret di cabang). Lonceng paling banyak sekali per proyek per 30 hari.

**Tinjauan kurator** (tabel `macet_tinjau`): `abaikan` menyembunyikan dari daftar peringatan sampai `sampai`; `pantau` menambah pil "dipantau"; `selesai` mengakhiri. Skor tetap dihitung dan tampil di profil proyek.

**Fixture** (`T = 2026-12-01`):

| Kasus | Masukan | Hitung | Kelas |
| --- | --- | --- | --- |
| A | konstruksi, `cod_target [2025]`, bukti terakhir 2025-09-30, risiko 50 | `cod = 11/24 = 0,4583`; `u = 14`, `kabar = (14-6)/12 = 0,6667`; `tapak = 0,5`; `(0,35*0,4583 + 0,25*0,6667 + 0,10*0,5) / 0,70 = 0,3771 / 0,70` | 0,5387, tinggi |
| B | rencana, `cod_target [2026, 2028]` dari dua sumber, bukti terakhir 2026-09-01 | `cod = 0` (31 Des 2026 belum lewat); `kabar = 0`; `geser = 2/3`; `tahap = 1` (s = 0); `(0,15*0,6667 + 0,15*1) / 0,90 = 0,25 / 0,90` | 0,2778, waspada |
| C | beroperasi | tidak dinilai | tak dinilai |
| D | rencana, hanya `status`, tanpa `cod_target` dan tanpa tanggal | komponen kosong semua | tak dinilai |

## 3. Pencocok pendana dan proyek (74)

Berkas: `public/inti/cocok_pendana.js`; pipa `scripts/pipa/cocok_pendana_profil.mjs` menghasilkan `public/data/pendana_profil.json`.

**Profil pendana** `s`: `id`, `nama` (lewat `namaPendanaBaku`), `instrumen` (subset `ekuitas, utang, hibah, campuran`), `teknologi` (subset taksonomi `TEK`), `wilayah` (`nasional` atau daftar kode provinsi), `tiket_min_usd`, `tiket_maks_usd`, `tahap` (subset `rencana, konstruksi, beroperasi`), `tenggat` (opsional), `sumber`. Pemetaan skema `pendanaan.json` ke instrumen: hibah -> hibah; pinjaman lunak, obligasi hijau -> utang; blended, JETP -> campuran. **Kredit karbon, insentif fiskal, dana riset tidak dipasangkan** (bukan pendanaan proyek). Bidang yang tidak ada di sumber dibiarkan kosong, tidak diisi tebakan.

**Kebutuhan** `d` (`proyek_dana` berstatus `disetujui`): `proyek_id`, teknologi dan provinsi dan status dari `proyek.json`, `jumlah`, `mata_uang`, `jenis`.

**Gerbang keras**: `d.teknologi` harus ada di `s.teknologi`; `s.tenggat` belum lewat. Gagal = pasangan tidak ditampilkan.

**Komponen** (bobot sama, terbuka di layar):

| Kode | Skor | Kosong bila |
| --- | --- | --- |
| `teknologi` | 1 (lolos gerbang) | tidak pernah kosong |
| `instrumen` | 1 bila `d.jenis` ada di `s.instrumen`; 0,5 bila `s.instrumen` memuat `campuran` dan `d.jenis` bukan; selain itu 0 | `s.instrumen` kosong |
| `tiket` | `u = jumlah dalam USD` (IDR dibagi kurs bertanggal dari `pendanaan.json`); 1 bila `min <= u <= maks`; `u / min` bila di bawah; `maks / u` bila di atas | tiket min dan maks kosong |
| `wilayah` | 1 bila `s.wilayah = nasional` atau memuat provinsi `d`; selain itu 0 | `s.wilayah` kosong |
| `tahap` | 1 bila status `d` ada di `s.tahap`; selain itu 0 | `s.tahap` kosong |

**Skor** = rata-rata komponen yang ada; minimal tiga komponen (termasuk `teknologi`), kalau kurang pasangan "tak dinilai" dan tidak tampil. Urut skor menurun, lalu `tanggal_periksa` profil terbaru, lalu nama. Tampil 10 teratas. Label tetap: "Kecocokan data, bukan rekomendasi atau jaminan pendanaan" (Q-03).

**Fixture** (kurs uji 18.150): `d` = surya, provinsi 32, rencana, utang, Rp150.000.000.000 (= USD 8.264.463). Pendana X: surya dan bayu, instrumen `utang`, tiket USD 5 juta sampai 20 juta, nasional, tahap `rencana` dan `konstruksi` -> semua komponen 1 -> **1,0000**. Pendana Y: instrumen `campuran`, tiket USD 10 juta sampai 50 juta -> `instrumen 0,5`, `tiket 8,264463/10 = 0,8264`, lainnya 1 -> `(1 + 0,5 + 0,8264 + 1 + 1) / 5` = **0,8653**. Pendana Z: tanpa teknologi surya -> tidak tampil.

## 4. Agregat klub pembeli hijau dan supresi sel kecil (80, 70)

Berkas: `public/inti/anon.js` (fungsi `tekan(n, sel, k)`).

- Sel klub = (provinsi, `tahun_mulai`) dari `permintaan_hijau` berstatus `disetujui` milik anggota klub `aktif`. Pembeli dihitung unik per organisasi (akun_id sebagai pengganti sampai 65 terpasang, lalu `organisasi_id`).
- `tampil` bila `jumlah_pembeli >= K_ANON_KLUB` (bawaan 3, Q-19). Sel di bawah ambang tidak diberi angka; total nasional (semua sel) selalu tampil.
- Total sel dengan satu sel tertekan dalam satu baris atau kolom: bila tepat satu sel di baris tertekan, sel terbesar berikutnya ikut ditekan (supresi komplementer), supaya selisih total tidak membuka angka.
- Nama organisasi hanya tampil bila `tampil_nama = 1` dan klub `aktif`.
- Statistik keanggotaan (70): `K_ANON_STAT = 5`, aturan komplementer sama.

**Fixture**: sel A (4 pembeli, 12.000 MWh), sel B (2 pembeli, 3.000 MWh), sel C (1 pembeli, 500 MWh) pada satu baris dengan total baris 15.500: B dan C ditekan; A tampil; total baris 15.500 tampil hanya bila tidak membuka B atau C satu-satu (dua sel tertekan, aman).

## 5. Statistik keanggotaan (70)

Berkas: fungsi agregat `statistikKeanggotaan` di `src/hak.js` (SQL), pembentuk tampilan di `public/admin_keanggotaan.js`. Tanggal WIB lewat `src/lalin.js:100-101`.

| Besaran | Definisi |
| --- | --- |
| aktif | `kta.status = 'aktif'` dan `berlaku_sampai` kosong atau >= hari ini (WIB); sama dengan `status_ef` di `src/kta.js:61` |
| kedaluwarsa | `berlaku_sampai < hari ini` |
| baru bulan m | `kta.dibuat` dalam bulan m, status bukan `tertunda` |
| tidak diperpanjang bulan m | `berlaku_sampai` dalam bulan m dan tidak ada `iuran_bayar` berstatus `lunas` sesudahnya |
| tingkat lepas bulan m | tidak diperpanjang bulan m dibagi aktif awal bulan m |
| jatuh tempo n hari | `berlaku_sampai` dalam n hari ke depan, dihitung saja |
| konversi 30 hari | pendaftaran `disetujui` dengan `iuran_bayar` `lunas` dalam 30 hari dibagi pendaftaran `disetujui` |
| lama keputusan | median `diputus_pada - dibuat` pendaftaran (hari) |
| kohort tahun | `kta.tahun_masuk` dan status sekarang |
| provinsi | `profil.kode_prov` akun terhubung ke KTA |

Hasil dengan penyebut nol: kosong, bukan 0. Sel di bawah `K_ANON_STAT` tertekan (§4).

## 6. Kelas tenggat konsultasi (84)

`sisa = ceil((tanggal tenggat 23:59 WIB - sekarang) / 1 hari)`. Kelas: `lewat` (sisa kurang dari 0), `kritis` (0 sampai 3), `dekat` (4 sampai 14), `ada` (di atas 14), `belum_diumumkan` (tanpa tenggat). Butir lonceng muncul saat `sisa` termasuk dalam {14, 7, 3, 1} dan pengguna mengikuti dokumen; tidak ada penyimpanan status karena dihitung saat dibaca (pola `ringkasanMingguan`, `src/ikuti.js:22`).

## 7. Kursi organisasi (65)

`kursi = perwakilan(kategori)` dari `keanggotaan.json` bila admin telah mengisi `org_atur.kategori` dan KTA organisasi aktif; selain itu 1. Hanya anggota dengan status `aktif` dan `diundang` yang menghitung. Anggota melebihi kursi saat kursi turun diberi `tertahan` mulai dari yang terbaru bergabung.

## 8. Urutan papan "apa yang baru" (100)

Gabungan butir diurut `waktu` menurun; pembagi hari dalam WIB; butir "baru bagi saya" bila `waktu > baru_lihat.waktu`; hitungan titik dipotong "99+". Butir data bot dikelompokkan satu butir per potret (bukan per baris) dengan jumlah baris berubah.
