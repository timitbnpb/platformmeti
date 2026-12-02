# KEAMANAN-PRIVASI: gelombang 4 dan 5

Di bawah `DESAIN-TEKNIS.md` modul ini; melengkapi `docs/perencanaan/KEAMANAN-PRIVASI.md` (KPV-induk §1 matriks, §3 UU PDP, §4 autentikasi, §5 masukan, §7 penyalahgunaan, §8 CSP) tanpa menyalin. Dasar hukum: UU 27/2022 tentang Pelindungan Data Pribadi; pasal dan batas waktu mengikuti KPV-induk §3.2 sampai §3.4 dan perlu konfirmasi penasihat hukum seperti di sana. Repo publik: tidak ada data pribadi, rahasia, atau `account_id` di berkas modul ini maupun fixture.

## 1. Matriks peran

Kode sel mengikuti `src/hak.js:96 KODE`. PB tidak muncul karena seluruh situs di balik login (D19); `tamu` adalah akun `anggota` tanpa KTA (D22 dan T-1), tampil sebagai AN. Sel yang diberi tanda `f` dijaga fungsi (bukan hanya klausa sel), seperti `proyek_foto` (`hak.js:76`).

| Jenis data (MATRIKS) | AN | PG | KR | WL | AD | SA | Catatan |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `org_anggota` | T daftar `f` | T daftar `f` | T daftar `f` | T daftar `f` | T | T | peran organisasi diperiksa `orgPeran`; AN hanya baris organisasinya sendiri |
| `org_undangan` | T daftar `f` | T daftar `f` | T daftar `f` | T daftar `f` | T | T | hanya pemilik atau pengelola organisasi; hash saja |
| `org_atur` | - | B | B | B | T | T | admin menetapkan kategori |
| `perkenalan` | T daftar | T | T daftar | T daftar | T | T | AN, KR, WL: hanya sebagai pemohon atau target; PG, AD, SA: antrean sekretariat |
| `perkenalan_pilihan` | T daftar | T daftar | T daftar | T daftar | T daftar | T daftar | milik sendiri (AD dan SA ikut, disamakan dengan fungsi) |
| `statistik_anggota` | - | B | - | B prov `f` | B | B | agregat, tanpa nama atau kontak |
| `macet_tinjau` | B | T | T | B | T | T | baca daftar putusan; tulis kurator ke atas |
| `sikap_meti` | B sah | T putus | B sah | B sah | T | T | AN, KR, WL hanya yang naskahnya `disahkan`; AD memasukkan; PG mengesahkan dan mencabut |
| `klub_anggota` | T daftar `f` | T daftar `f` | T daftar `f` | T daftar `f` | T | T | hanya pengelola organisasi |
| `klub_agregat` (hasil fungsi) | B `f` | B `f` | B `f` | B `f` | B | B | hanya anggota klub aktif, AD dan SA selalu |
| `rilis_catatan` | B | B | B | B | T | T | draf tidak terlihat selain AD, SA |
| `baru_lihat`, `tur_selesai` | T daftar | T daftar | T daftar | T daftar | T daftar | T daftar | milik sendiri (AD dan SA ikut, disamakan dengan fungsi; tanpa jejak, preferensi pribadi) |
| `dompet_pass` (bersyarat Q-05) | T daftar `f` | T daftar `f` | T daftar `f` | T daftar `f` | T | T | hanya KTA sendiri |

Aturan uji: tiap sel diuji izin dan DITOLAK (RU §2.2). Sel baru menaikkan hitungan sel matriks; gerbang matriks diperbarui oleh `gerbang`.

## 2. Data pribadi per fitur (UU PDP)

| Fitur | Data diproses | Dasar | Tidak dikumpulkan | Retensi (bawaan, Q-08) |
| --- | --- | --- | --- | --- |
| 65 akun perusahaan | `surel_hash` undangan, daftar pengguna organisasi (nama dan surel dari akun yang ada), peran, riwayat jejak | pelaksanaan keanggotaan; undangan memerlukan tindakan penerima (menerima = persetujuan) | surel mentah penerima yang belum menerima; NIK; telepon | undangan 7 hari sesudah kedaluwarsa; anggota sampai keluar ditambah 12 bulan di jejak |
| 68 perkenalan | pesan pemohon, tujuan, rujukan, jawaban target (ya atau tidak), kanal `jawab_via` | persetujuan pemohon saat mengirim; persetujuan target sebelum diteruskan | kontak pemohon dan target; isi percakapan di luar platform; alasan penolakan target | 12 bulan sesudah status akhir, lalu dihapus keras (`pesan` dikosongkan dulu) |
| 70 statistik | agregat dari data keanggotaan yang sudah ada | kepentingan sah pengurus; tujuan yang sama dengan pengumpulan | nama dan kontak di tampilan; sel di bawah ambang | tidak menyimpan; cache 10 menit |
| 80 klub | status klub, izin tampil nama, versi syarat yang disetujui | persetujuan (centang tidak bawaan) | transaksi, harga, kontrak | selama keanggotaan klub ditambah 12 bulan |
| 85 sikap | tidak ada data pribadi baru; nama pembuat dan pengesah di `jejak` | tugas jabatan | | mengikuti `naskah` |
| 94 tur, 100 baru | `tur_selesai`, `baru_lihat` (waktu) | pelaksanaan layanan | | selama akun |
| 96 PWA, 66 KTA | KTA tersimpan di IndexedDB perangkat sendiri atas persetujuan; tidak ada salinan baru di server | persetujuan eksplisit di perangkat | foto KTA di cache SW (foto hanya di IndexedDB bila pengguna memilih) | sampai pengguna menghapus atau keluar akun |
| 57, 71, 74, 81, 84, 90, 91 | data bersumber publik atau agregat | informasi publik, kepentingan sah | | mengikuti potret |

Hak subjek (KPV-induk §3.3): akses dan hapus data perkenalan, undangan, dan keanggotaan klub dilayani lewat tombol di `/saya` dan permintaan privasi yang sudah ada; penghapusan keras mencakup baris D1 dan cache tepi. Target perkenalan dapat memilih tidak menerima perkenalan kapan saja (`perkenalan_pilihan`), berlaku seketika. Tarik persetujuan tampil nama klub: baris klub menjadi tidak bernama pada permintaan berikutnya.

Penilaian dampak: tiga fitur memproses data baru tentang relasi antar orang (65, 68, 80). Sebelum rilis, `security-reviewer` dan pemilik meninjau lembar singkat (tujuan, dasar, retensi, risiko) di tiket G45-104, G45-204, dan G45-1107; hasilnya tidak mengubah paket ini tetapi menjadi lampiran tiket.

## 3. Aturan keamanan per fitur

**65**
- Undangan: token 32 byte acak, hanya hash disimpan, 72 jam, sekali pakai, token di badan permintaan (bukan URL, bukan `Referer`). Tampil sekali ke pembuat. Penerima harus masuk dengan akun yang `surel_hash`-nya sama; selain itu galat netral (tidak membocorkan keberadaan akun).
- Pencegahan eskalasi: pengelola tidak dapat membuat pemilik, tidak dapat mencabut pemilik atau pengelola lain; pemilik terakhir dilindungi trigger; admin dapat mencabut siapa pun (tercatat).
- Tidak ada akun bersama; satu orang satu akun. Pencabutan tidak mematikan akun orangnya.
- Enumerasi: `GET /api/org/:oid/pengguna` hanya untuk anggota organisasi itu; organisasi lain 403 (bukan 404, supaya pemeriksaan hak seragam).
- Laju: undangan 20 per jam per organisasi; terima 10 per jam per akun; galat berulang menaikkan penghitung laju.

**68**
- Daftar tolak (D14) diterapkan di `perkenalanBuat`; target yang ada di daftar tolak tidak pernah diterima sebagai tujuan.
- Isi `pesan` ditampilkan lewat `textContent`; tidak ada HTML; tautan tidak otomatis aktif. Pesan tidak boleh memuat nomor telepon atau surel (pola dari `portal.js:16 adaDataPribadi`); formulir menolak dengan pesan ramah.
- Tidak ada API yang mengembalikan kontak pemohon atau target. Respons untuk target memuat nama pemohon (dari akun), tujuan, pesan; bukan surel.
- Pencegahan penyalahgunaan (pelecehan, spam): kuota tiga aktif dan lima per bulan, tombol Laporkan pada butir masuk (membuat `jejak` dan menandai kepada sekretariat), pemohon yang ditolak berulang kali dikenai jeda.
- `perkenalanAntrean` untuk sekretariat tidak menyertakan akun lain selain pemohon dan target.

**70**
- Fungsi agregat tidak memuat kolom identitas pada SELECT; uji memeriksa bentuk hasil. Supresi sel kecil dan komplementer (ALGORITMA §4). Wilayah hanya `cakupan_prov` dari akun, dari server, bukan dari parameter klien.
- Rute tidak menerima rentang di luar 60 bulan; tidak ada ekspor (Q-20).
- Total (bulanan, kohort, provinsi) disembunyikan bila ada sel tertekan di dimensinya; `aktif_awal` tampil hanya bila baru dan lepas bulan sebelumnya tampil; jatuh tempo kumulatif tampil hanya bila semua jendela sampai batas itu tidak kecil (tinjauan 6622c14).
- `perkenalan_pilihan`, `baru_lihat`, `tur_selesai` boleh ditulis pemiliknya sendiri, termasuk AD dan SA (sel `T daftar`).

**71**
- Wording netral ("diduga", "peringatan, bukan penilaian"), tanggal data, dan tautan "beri kabar" di setiap tampilan; peringatan yang menyebut organisasi tidak tampil di profil organisasi tanpa jawaban Q-02.
- Hak jawab: ajuan status proyek tidak dibatasi laju lebih ketat dari ajuan lain; admin menyetujui dengan SLA internal yang dicatat (Q-02).
- Tinjauan `abaikan` memerlukan alasan dan tanggal; riwayat di `jejak`.

**85**
- Dua kunci (pembuat tidak sama dengan pengesah) ditegakkan trigger, bukan JS. Pernyataan dan judul lewat `esc`. Berkas naskah tetap lewat rute berkas yang ada dengan hak tier-nya; sikap hanya memuat ringkasan.
- Naskah dicabut atau ditarik (`naskah.status = 'ditarik'`) otomatis menyembunyikan sikap yang merujuk (kueri menggabung status naskah).

**80**
- Persetujuan admin sebelum agregat terlihat; anggota klub tidak melihat nama anggota lain kecuali `tampil_nama = 1`. Supresi di server, bukan di klien.
- Tanpa transaksi dan tanpa uang; tidak ada rute pembayaran.

**96, 66**
- SW tidak menyimpan `/api/*`. Daftar putih eksplisit di kode SW; gerbang statis memeriksa tidak ada `fetch` cache untuk `/api/` selain yang terdaftar.
- Bersihkan saat keluar akun; pada perangkat bersama, tombol "Hapus data di perangkat ini" di `/kta`.
- KTA offline hanya memuat yang sudah tampil di `/kta` bagi pemiliknya (nama cetak, nomor, jenis, masa berlaku, QR). Token QR adalah token verifikasi yang sama (`src/kta.js:15`); tidak ada rahasia baru. KTA dicabut: verifikasi daring menunjukkan dicabut; salinan offline menampilkan tanggal simpan agar tidak disalahpahami sebagai keadaan terkini.
- Wallet (bersyarat Q-05): kunci penandatangan hanya sebagai secret Worker (KPV-induk §9), tidak pernah di repo; isi pass tanpa foto dan tanpa surel.

**100, 94**
- `rilis_catatan.tautan` dibatasi jalur dalam situs (tidak ada URL luar, mencegah tautan phishing). Isi lewat `esc`.
- Tur tidak memuat skrip pihak ketiga.

## 4. CSP dan header

Tambahan hanya: `worker-src 'self'`, `manifest-src 'self'`, dan `Cache-Control: no-cache` pada `/sw.js`. Tidak ada sumber skrip, gambar, atau koneksi baru. `security-reviewer` memeriksa `public/_headers` pada tiket 96.

## 5. Penyalahgunaan yang diantisipasi

| Risiko | Kendali |
| --- | --- |
| Penyusup mengundang diri ke organisasi lain | undangan hanya dari pemilik atau pengelola; cocok surel; hash; kedaluwarsa |
| Pemilik terakhir hilang | trigger, pemindahan kepemilikan, admin dapat menunjuk |
| Spam perkenalan | kuota, opt-out, daftar tolak, laporan, jeda |
| Perkenalan dipakai mencari kontak | tidak ada kontak di API; penolakan pola telepon dan surel |
| Pengungkapan lewat statistik kecil | supresi sel dan komplementer, rentang terbatas |
| Pencemaran nama lewat peringatan macet | wording, hak jawab, tinjauan kurator, bobot terbuka |
| Pengungkapan lewat agregat klub (selisih total) | supresi komplementer, ambang 3 |
| Sikap palsu | dua kunci di trigger, naskah harus `disahkan` |
| Data tertinggal di perangkat bersama | bersihkan saat keluar, tombol hapus lokal |
| Tautan catatan rilis berbahaya | jalur dalam situs saja |
