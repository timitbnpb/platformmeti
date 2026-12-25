# Persuratan, keanggotaan, dan unit organisasi

Permintaan pemilik 25 Des 2026: register surat bernomor, templat, arsip surat, impor basis anggota, antrean pendaftar baru, akun seperti Sistem Pabrik, iuran dan hak suara menurut AD/ART, kartu anggota untuk diskon mitra, manfaat anggota, keahlian dan peran, calon pengurus dan SK, satu angka resmi anggota, AD/ART digital, halaman bidang, METI Institute, Energi Muda, Wilayah, SDU, Dewan Pakar, komite, papan program kerja, dan satu kalender gabungan.

## 1. Keputusan

| Kode | Keputusan |
| --- | --- |
| P-1 | Isi internal (anggota, surat, program kerja, AD/ART beserta catatannya, calon pengurus) hanya di D1 dan R2. Tidak ada di repo, `public/`, uji, atau contoh. Uji memakai data karangan yang jelas karangan. |
| P-2 | Isi awal dimuat admin lewat layar "Muat data" dari berkas di komputernya. Setiap muatan punya pratinjau, nomor muatan, dan bisa dibatalkan selama barisnya belum diubah. |
| P-3 | Nomor surat diberi server, satu deret per kode dan tahun. Tidak bisa dipilih, mundur, diubah, atau dipakai ulang. Nomor awal deret diisi super untuk melanjutkan nomor kertas, dan sesudahnya hanya boleh dinaikkan. Surat bertanggal tahun lalu baru bisa diberi nomor bila deret tahun itu sudah diisi super. Surat lama yang nomornya berpola sama dengan deret aktif ditolak bila urutnya di atas pencacah tahun itu (tahun berjalan tanpa pencacah dihitung nol). |
| P-4 | Surat lama dicatat dengan nomor aslinya dan bertanda "arsip lama"; tidak memakan deret. |
| P-5 | Surat dan disposisi hanya untuk admin dan super. Pengurus melihat disposisi yang ditujukan kepadanya dan dokumen yang aksesnya dibuka untuk pengurus. Surat bersifat Rahasia hanya terlihat admin, super, dan penerima disposisinya. |
| P-6 | Basis anggota pindah dari potret R2 ke tabel D1. Selama tabel kosong, potret R2 tetap dipakai. Id lama dipertahankan lewat pencocokan nomor anggota, lalu surel, lalu nama dan jenis, supaya KTA dan log tidak tertaut ke orang lain. Kecocokan yang meragukan ditanyakan, tidak ditebak. |
| P-7 | Calon pendaftar tanpa surel atau tanpa persetujuan data pribadi tidak masuk tabel `pendaftaran`. Mereka antre di `anggota_calon`; admin mengisi kontak, mengirim tautan, lalu orangnya melengkapi pendaftaran dan menyetujui sendiri. |
| P-8 | Akun dibuat admin dari baris anggota, satu atau banyak. Admin mendapat tautan sekali pakai untuk membuat sandi; tidak ada sandi yang dikirim. Peran akun massal selalu `anggota`. |
| P-9 | Hak suara dihitung dari iuran dan aturan yang disimpan di pengaturan. Bawaannya hanya memberi keterangan. Super yang mengaktifkan penegakan, karena naskah AD/ART yang dipegang belum bertanda tangan. |
| P-10 | Angka resmi anggota dihitung dari basis dengan definisi tertulis, lalu ditayangkan admin beserta tanggalnya. Halaman lain mengambil angka itu; sebelum ditayangkan, angkanya tidak tampil. |
| P-11 | Program kerja tampil tanpa anggaran. Status awal "usulan" sampai disahkan. Anggaran tidak dimuat ke modul ini. |
| P-12 | Satu kalender gabungan menghitung acara, program kerja, rapat, dan kewajiban organisasi dari sumbernya masing-masing. Bentrok ditandai, tidak menghalangi. |
| P-13 | Susunan pengurus di situs tidak diubah dari SK yang belum diteken. |

## 2. Data

`migrations/0080_persuratan.sql`
- `srt_deret(kode PK, nama, pola, lebar, aktif)` dan `srt_nomor(kode, tahun, terakhir, PK(kode, tahun))`. Bawaan: `KU` surat Ketua Umum `{urut}/METI-KU/{romawi}/{tahun}`, `EXE` `{urut}/METI-EXE/{romawi}/{tahun}`, `ACARA` `{urut}/METI-INDOEBTKE/{romawi}/{tahun}`, `SK` `{urut}/SK/METI/{romawi}/{tahun}`, `DISP` `{urut} DISP KU/{tahun}`, `NTL` `{urut}/NTL/METI/{romawi}/{tahun}`. Lebar 4 angka.
- `srt_keluar(id, deret, jenis, nomor UNIQUE, urut, tahun, tanggal, perihal, kepada JSON, tembusan, isi JSON medan, templat, penanda, sifat, akses 'admin'|'pengurus', acara, unit, status, perlu_jawab, batas_jawab, jawaban_id, asal 'sistem'|'lama', muatan_id, versi, alasan_batal, pembuat, pemeriksa, waktu tiap tahap)`. Status: draf, diperiksa, bernomor, terkirim, dijawab, batal. Pembuat tidak memeriksa suratnya sendiri kecuali hanya ada satu admin aktif. Bernomor membekukan nomor, tanggal, perihal, penerima, dan isi. Terkirim wajib tanggal kirim dan cara kirim. Batal wajib alasan; nomornya hangus.
- `srt_masuk(id, agenda, pengirim, nomor, tanggal, diterima, perihal, jenis, sifat, ringkas, perlu_jawab, batas_jawab, status diterima|didisposisi|selesai, balasan_id, hasil, akses, muatan_id, pembuat)`.
- `srt_disposisi(id, masuk_id, nomor dari deret DISP, kepada_akun atau kepada_nama, isi, batas, status baru|dikerjakan|selesai, hasil, waktu)`.
- `srt_berkas(id, induk 'keluar'|'masuk', induk_id, kunci R2 'surat/<acak>', nama, tipe, ukuran, sha256, label surat|lampiran|bukti, versi)`; pdf, docx, png, jpg, webp; 15 MB.
- `srt_templat(id, kode, jenis, judul, isi, medan JSON, versi, status)` untuk salinan yang disunting admin. Templat bawaan ada di `public/inti/surat_templat.js`: SK wilayah, SK kepengurusan, undangan rapat, undangan acara, permohonan audiensi, permohonan narasumber, surat tugas, disposisi, rundown, notulen.
- `muatan(id, jenis, nama_berkas, sha256, jumlah, status aktif|dibatalkan, oleh, dibuat, dibatalkan)` dipakai ketiga migrasi.

`migrations/0081_keanggotaan.sql`
- `anggota_basis(id TEXT PK, no_anggota, nama, gelar_depan, gelar_belakang, jenis, status aktif|pasif|nonaktif|tidak-ditemukan|wafat, instansi, jabatan, surel, telepon, provinsi, wilayah, tahun_masuk, iuran JSON tahun, kirim, catatan, akun_id, muatan_id, dibuat, diubah)`.
- `anggota_calon(id, nama, gelar_depan, gelar_belakang, jabatan, unit, prioritas, no_usulan, surel, telepon, status menunggu|dihubungi|mengisi|terdaftar|ditolak, alasan, tautan_hash, tautan_sampai, pendaftaran_id, muatan_id, waktu)`.
- `anggota_angka(id, tanggal, terdaftar, aktif, rinci JSON, definisi, oleh, dibuat)`; baris terakhir yang ditayangkan.
- `iuran_tagihan(id, nomor UNIQUE, anggota_id, akun_id, tahun, kategori, nominal, jatuh_tempo, status terbuka|menunggu|lunas|dibatalkan, bayar_id, bukti_kunci, dibayar_pada, catatan, UNIQUE(anggota_id, tahun))`, `iuran_teguran(id, anggota_id, tahun, ke 1|2, tanggal, cara, oleh)`.
- `manfaat_mitra(id, nama, situs, logo_kunci, jenis, judul, isi, potongan, syarat, cara_pakai, mulai, selesai, status draf|terbit|arsip)`.
- `anggota_peran(akun_id, peran, uraian, teknologi JSON, wilayah JSON, mencari, tampil, PK(akun_id, peran))`: penyedia teknologi, pengembang, pembeli listrik atau produk, pemberi dana, kontraktor, konsultan, periset, pelatih, pemerintah, komunitas.
- `calon_pengurus(id, akun_id, lingkup pusat|wilayah|muda|institute|komite, unit, kode_prov, jabatan, alasan, komitmen, status diajukan|ditinjau|diterima|masuk_sk|ditolak|ditarik, catatan, sk_id, waktu)`, `sk_orang(sk_id ke srt_keluar jenis SK, nama, akun_id, jabatan, unit, mulai, selesai, komitmen_pada)`.

`migrations/0082_unit.sql`
- `unit_profil(kode PK, ringkas, tugas JSON, fokus JSON, kontak_url, foto_kunci, status, diubah)` untuk isi yang disunting; kode unit di `public/inti/unit.js`.
- `proker(id, unit, judul, target, ukuran, mulai, selesai, status usulan|disahkan|berjalan|selesai|tertunda|batal, kemajuan 0..100, catatan, muatan_id, waktu)`, `proker_bukti(id, proker_id, jenis tautan|berkas, url, kunci, nama, tanggal, keterangan, oleh)`, riwayat status append-only `proker_riwayat`.
- `adart_versi(id, judul, tahun, status draf|berlaku|lama, keterangan)`, `adart_pasal(id, versi_id, bagian 'AD'|'ART', bab, pasal, judul, isi, urut)`, `adart_catatan(id, versi_id, judul, uraian, pasal JSON daftar id, status terbuka|selesai, putusan)`.
- `kewajiban(id, kode, judul, dasar, aturan JSON, tanggal, selesai, status, bukti)`: Munas, Rapat Pleno, Rapat Gabungan, Rakernas, tutup buku, laporan keuangan tahunan, laporan triwulan. Tanggal yang belum dijadwalkan tampil sebagai batas waktu, bukan acara.

## 3. Rute

`/api/persuratan/*`, `/api/admin/anggota-basis/*`, `/api/admin/anggota-calon/*`, `/api/admin/akun-massal`, `/api/anggota-angka`, `/api/iuran-tagihan/*`, `/api/manfaat/*`, `/api/anggota-peran/*`, `/api/calon-pengurus/*`, `/api/unit/*`, `/api/proker/*`, `/api/adart/*`, `/api/kalender-gabungan`, `/api/admin/muat/:jenis`. Tiap rute punya baris di matriks hak dan uji penolakan. Tabel belum ada: 503 `fitur_belum_aktif`.

## 4. Layar

- `/persuratan`: Surat keluar, Surat masuk, Disposisi saya, Templat, Arsip. Tab yang sama tampil di `/admin`.
- Tab admin Anggota METI: Daftar, Muat data, Calon anggota, Akun, Angka resmi. Pengurai Excel berjalan di peramban; berkas Excel tidak diunggah.
- `/daftar?undangan=<token>` terisi dari calon. Tautan sandi memakai `/aktivasi` yang sudah ada.
- `/kta`: kartu, mitra diskon, tagihan, status hak suara. `/manfaat`: manfaat per jenis anggota dan mitra diskon.
- Profil saya: peran dan keahlian. Direktori anggota: saringan peran.
- `/calon-pengurus`: formulir, status, SK yang memuat nama akun itu, komitmen.
- `/bidang/<slug>` menjadi halaman profil: ringkas, tugas, pengurus, program kerja, kegiatan, dokumen, alat, forum. Unit tambahan: `institute`, `energi-muda`, `wilayah`, `sdu`, `dewan-pakar`, `komite`.
- `/program-kerja`: papan semua unit, saring unit, status, waktu; bukti per program.
- `/ad-art`: daftar isi, cari pasal, tautan per pasal, catatan pasal yang bertentangan untuk pengurus dan admin.
- `/kalender`: satu kalender untuk semua sumber, saring unit dan jenis, tanda bentrok, unduhan ICS yang sudah ada.

## 5. Definisi

- Anggota terdaftar: baris basis berstatus selain wafat, tanpa baris ganda dan tanpa baris yang bukan orang atau lembaga. Pengurus wilayah yang belum bernomor tidak dihitung.
- Anggota aktif: terdaftar dan iuran tahun berjalan atau tahun sebelumnya tercatat lunas.
- Hak suara menurut naskah: tidak hilang selama belum ada teguran pertama; teguran pertama baru sah bila iuran belum lunas enam bulan sesudah tahun iuran berakhir.
- Bentrok: dua kegiatan berbeda unit di hari yang sama, atau dua kegiatan besar dalam rentang tujuh hari.

## 6. Menunggu pemilik

- Naskah AD/ART yang sah dan bertanda tangan, sebelum hak suara ditegakkan.
- SK kepengurusan yang sudah diteken, sebelum susunan di situs diubah.
- Tarif iuran untuk anggota perusahaan, organisasi, dan koperasi bila berbeda dari daftar di situs.

## 7. Tambahan tahap 6 (sekretariat dan pengurus)

Tabel 0086: `srt_serial`, `srt_serial_surat`, `srt_wewenang`, `srt_setuju`, `srt_kode`, `srt_wakil`, `sek_barang`, `sek_mutasi`, `sek_akun`, `sek_laporan`.
Tabel 0087: `pengurus_jabatan`, `usul_kursi`, `anggota_putusan`, `suara_lingkup`.

Rute: `/api/persuratan/{serial,tindakan,wewenang,persetujuan,urai,keluar/:id/kode}`, `/api/surat-verifikasi/:kode` (publik, halaman `/surat/v/<kode>`),
`/api/sekretariat/{perwakilan,barang,laporan,ringkasan,akun-resmi}`, `/api/pengurus/{bagan,jabatan,usul}`, `/api/admin/anggota-putusan`,
`/api/admin/anggota-basis/periksa`, `/api/keanggotaan/{keputusan-saya,berhenti,keputusan/:id/keberatan}`.

Aturan:

- Persetujuan: surat deret KU dan SK butuh persetujuan Ketua Umum atau pengganti begitu super menetapkan wewenang `utama`. Pengganti selalu berbatas tanggal. Pembuat dan penulis surat tidak bisa menyetujuinya, tanpa pengecualian admin tunggal. Surat yang disunting disetujui ulang.
- Verifikasi: kode acak 128 bit; balasan hanya nomor, tanggal, perihal, status; surat rahasia tanpa perihal. Bukan tanda tangan elektronik.
- Urai undangan: aturan tetap di `src/urai_undangan.js`, tanpa layanan luar, tidak menyimpan; hasilnya usulan.
- Akun resmi: tanpa kolom sandi, kode pemulihan, atau token; medan semacam itu ditolak.
- Ringkasan WhatsApp dan laporan triwulan: surat rahasia dan nama orang tidak ikut; ringkasan WhatsApp juga tanpa perihal surat.
- Keputusan nonaktif atau berhenti: alasan wajib, tenggat keberatan paling sedikit 7 hari, tidak dapat dihapus.
- Suara pengurus: disimpan sebagai `pemilih = 'akun'` dengan baris `suara_lingkup`; satu suara per orang dijaga kunci unik 0066.

## 8. Tahap 6: tindak lanjut, rapor, percontohan, draf berita, tanya pakar (0088)

Data: `proker_tl` (penanggung jawab dan asal tugas; tugasnya sendiri tetap baris `proker`, tenggat = `selesai`), `percontohan` dan `percontohan_riwayat` (hanya tambah; diterima, dinilai, dicoba, selesai, ditolak beralasan), `berita_draf` (satu draf per laporan atau risalah), `pakar_tanya` dan `pakar_jawab`.

Rute (`src/tindak_lanjut.js`, D1 di `src/hak/tindak_lanjut.js`): `/api/proker-tugas` (9, 43), `/api/proker-rapor` (44, dihitung; bulan tanpa data bukan nol), `/api/percontohan*` (46), `POST /api/admin/berita-draf` (89: hanya judul dan tanggal yang diambil, `terbit` 0, tidak bisa terbit selama penanda draf masih ada), `/api/tanya-pakar*` dan `/api/admin/tanya-pakar*` (94).
