# Rancangan lengkap: melengkapi informasi platform METI

Diminta pemilik 25 Des 2026: "rancang dulu semua, eksekusinya belakangan". Dokumen ini usulan. Belum ada butirnya yang dikerjakan karena dokumen ini.
Angka keadaan sekarang berasal dari pengukuran `public/data` pada 25 Des 2026. Angka sasaran adalah usulan.

## 1. Tujuan

Pembaca bisa menjawab lima pertanyaan tanpa keluar dari platform:

1. Siapa METI, siapa pengurusnya, dan apa hasil kerjanya?
2. Berapa biaya sebuah proyek, berapa harga listriknya, dan apakah layak?
3. Apa yang benar-benar sudah terbangun, bukan hanya direncanakan?
4. Siapa orang, perusahaan, dan lowongan yang bisa saya hubungi?
5. Seberapa baru dan seberapa pasti data ini?

## 2. Aturan bersama untuk semua modul

- Tiap angka punya sumber, tanggal, dan tingkat bukti: resmi, media, atau perkiraan.
- Kosong ditulis "belum ada data", tidak pernah nol dan tidak dikarang.
- Dua sumber berbeda ditampilkan berdampingan beserta catatannya.
- Tiap angka kosong punya tombol "Bantu isi" ke sistem isian (`SISTEM-ISIAN.md`).
- Situs yang menolak akses otomatis tidak diterobos. Datanya masuk daftar permintaan resmi (bagian 9).
- Tiap entitas bertaut ke profilnya. Daftar panjang memakai paginasi bernomor.

## 3. Modul A: METI dan wilayahnya

| Ide | Isi | Keadaan |
| --- | --- | --- |
| A1 Admin METI Wilayah | Wewenang pusat dalam satu provinsi | Server jadi, layar dikerjakan (`ADMIN-WILAYAH.md`) |
| A2 Satu angka resmi wilayah | Jumlah wilayah berdiri dihitung dari SK yang disetujui, bukan ditulis tangan. Menghapus selisih 4, 6, atau 8 antar dokumen | Usulan |
| A3 Rapor wilayah | Per provinsi: pengurus, anggota, kegiatan 12 bulan, potensi, proyek, dan kelengkapan data | Usulan, menunggu halaman wilayah lengkap di sesi lain |
| A4 Serah terima pengurus | Saat masa SK habis: pengingat 90 dan 30 hari, lalu daftar periksa pergantian admin | Usulan |
| A5 Jejak pengaruh METI | Usulan kebijakan, tanggapan pemerintah, dan pasal yang akhirnya berubah | Usulan, bertaut ke naskah kebijakan |

## 4. Modul B: uang dan kelayakan proyek

| Ide | Isi | Keadaan |
| --- | --- | --- |
| B1 Kartu uang proyek | Nilai investasi, harga jual listrik, skema, pemberi dana, tanggal kesepakatan dana | Harga jual sudah ada untuk 23 proyek |
| B2 Biaya per MW | Sebaran juta USD per MW menurut teknologi, tahun, dan ukuran; tiap titik bertaut ke proyek | Usulan |
| B3 Tangga harga listrik | Harga PPA, harga lelang, batas tarif, dan BPP provinsi dalam satu grafik | Menunggu riset BPP |
| B4 Cek kelayakan awal | Isi provinsi, teknologi, dan ukuran; keluar kisaran biaya, harga batas, dan proyek pembanding. Berlabel perkiraan | Memakai kalkulator yang ada |
| B5 Peta pendana | Siapa mendanai apa, syarat minimum, dan proyek yang pernah didanai | Data pendana sudah ada, perlu dihubungkan |
| B6 Papan lelang | Lelang terbuka, tenggat, syarat, dan riwayat pemenang | `tender.json` dipegang sesi lain |

Proyek yang sama di dua sumber (misalnya Batang Toru `pj_0066` dan `pj_0197`) digabung dulu sebelum B2 dihitung, supaya tidak terhitung dua kali.

Paket lengkap modul ini: `uang-proyek/`.

## 5. Modul C: realisasi di lapangan

| Ide | Isi | Keadaan |
| --- | --- | --- |
| C1 Rencana lawan kenyataan | Per proyek: target operasi, tahun operasi nyata, selisih, dan alasan mundur | Tahun operasi nyata ada di 142 dari 548 proyek sebelum riset ini |
| C2 Papan proyek mandek | Lewat target dan belum beroperasi, dikelompokkan menurut sebab: izin, dana, lahan, jaringan, pembeli listrik | Usulan |
| C3 Rapor program pemerintah | Target, realisasi, dan sumber untuk 16 program | 6 program belum punya realisasi |
| C4 PLTS atap per provinsi | Pelanggan, kapasitas, dan kuota | Menunggu riset |
| C5 Panas bumi | Peta 82 wilayah kerja: pemegang, tahap, kapasitas; titik setingkat kabupaten diberi tanda | Data masuk, peta belum |
| C6 Mutu listrik provinsi | Emisi, susut jaringan, dan lama padam | Menunggu riset |
| C7 Laporan dari lapangan | Anggota mengirim foto dan status proyek; admin wilayah memeriksa sebelum tayang | Usulan, lewat sistem isian |

## 6. Modul D: orang, usaha, dan kerja

| Ide | Isi | Keadaan |
| --- | --- | --- |
| D1 Kontak lembaga | Surel kantor, telepon kantor, dan laman resmi. Tanpa nomor pribadi | 121 dari 896 lembaga sebelum riset |
| D2 Cari ahli | Saring menurut keahlian, teknologi, dan provinsi; permintaan kontak lewat platform | Kepakaran ada di 30 dari 468 orang |
| D3 Klaim profil | Orang atau perusahaan mengambil alih profilnya dan melengkapi sendiri | Alur klaim sudah ada, perlu ajakan di tiap profil kosong |
| D4 Penyedia teknologi | Proyek rujukan, sertifikat, dan wilayah layanan | Proyek rujukan ada pada 8% dari 186 penyedia |
| D5 Temu usaha | Kebutuhan proyek dicocokkan dengan penyedia di provinsi yang sama | Usulan |
| D6 Lowongan | Dari perusahaan anggota dan laman karier resmi; hilang otomatis setelah tenggat | Data tenaga kerja dipegang sesi lain |
| D7 Paten dan inovasi | Paten energi terbarukan Indonesia beserta pemilik dan lembaganya | Menunggu riset |

## 7. Modul E: kesegaran dan kepercayaan

| Ide | Isi |
| --- | --- |
| E1 Label umur data | Tiap kumpulan data menampilkan tanggal terakhir dan jadwal berikutnya |
| E2 Papan kelengkapan | Persentase kolom terisi per kumpulan data; admin melihat celah terbesar lebih dulu |
| E3 Antrean basi | Data yang lewat batas umur masuk daftar kerja admin |
| E4 Riwayat perubahan | Nilai lama, nilai baru, sumber, dan tanggal untuk tiap koreksi |
| E5 Lapor keliru | Satu tombol di tiap angka; pelapor diberi kabar hasilnya |
| E6 Kabar mingguan | Ringkasan perubahan data yang diikuti pengguna |

## 8. Sumber publik yang dipakai

| Kebutuhan | Sumber |
| --- | --- |
| Investasi, pendapatan, harga jual | Laporan tahunan emiten di BEI, dokumen proyek ADB, Bank Dunia, JICA, AIIB, CIF |
| Tarif dan BPP | Keputusan Menteri ESDM, RUPTL PLN |
| Realisasi dan mutu listrik | Statistik PLN, Statistik Ketenagalistrikan, laporan kinerja ESDM dan EBTKE |
| Panas bumi | Laman EBTKE, Geoportal ESDM |
| Lembaga dan orang | Laman resmi perusahaan, kampus, dan asosiasi |
| Berita | Penguat tanggal dan status, selalu berlabel media |

## 9. Data yang perlu diminta resmi

Surat METI ke pemilik data, karena tidak terbit lengkap untuk umum:

1. PLN: harga jual per proyek, susut dan lama padam per provinsi, pelanggan PLTS atap.
2. EBTKE: pemegang izin panas bumi terbaru, realisasi program, batas wilayah kerja.
3. DJKI: paten energi terbarukan.
4. METI Wilayah: SK, susunan pengurus, jumlah anggota.

## 10. Urutan pengerjaan

| Tahap | Isi | Selesai bila |
| --- | --- | --- |
| 1 Tuntaskan yang berjalan | A1, pasang hasil riset, B1 | Uji hak lulus; tiap isian baru bersumber |
| 2 Rapikan dasar | Gabung proyek ganda, A2, E1, E2 | Tidak ada proyek ganda yang diketahui; angka wilayah satu |
| 3 Jawab soal uang | B2, B3, B4, B5 | Tiap titik grafik bisa dibuka sumbernya |
| 4 Jawab soal kenyataan | C1, C2, C3, C5, lalu C4 dan C6 | Tiap proyek mandek punya sebab atau tertulis "belum diketahui" |
| 5 Hubungkan orang | D1 sampai D5, D7 | Ahli dan penyedia bisa dicari per provinsi |
| 6 Jaga tetap segar | A3, A4, A5, C7, E3 sampai E6 | Data basi muncul sendiri di antrean admin |

Tiap modul besar mendapat paket dokumen sendiri sebelum kode ditulis.

## 11. Batas dengan sesi lain

Persuratan, anggota, dan unit; halaman wilayah dan ruang acara; mitra, naskah kebijakan, panduan, tarif, tender, dan tenaga kerja dirancang di sesi lain (`SURAT-ANGGOTA-UNIT.md`, `RUANG-ACARA-WILAYAH.md`, `PENGETAHUAN-MITRA.md`). Dokumen ini hanya memakai hasilnya.

## 12. Keputusan yang ditunggu dari pemilik

1. Bolehkah admin wilayah melihat surel dan telepon anggota provinsinya? Bawaan: tidak.
2. Bolehkah wilayah memeriksa iuran sendiri? Bawaan: tidak, tetap di pusat.
3. Papan proyek mandek (C2) menyebut nama perusahaan. Terbuka untuk semua anggota atau pengurus saja? Usulan: anggota, dengan hak jawab.
4. Siapa yang menandatangani surat permintaan data (bagian 9)?
5. Urutan tahap 3 dan 4: DIPUTUS pemilik 25 Des 2026, uang dulu (Modul B).
