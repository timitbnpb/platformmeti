# Gaya tulis situs

Berlaku untuk semua teks yang dibaca pengguna: `public/i18n/*.json`, `public/data/teks_*.json`, judul halaman, keterangan grafik, dan surel. Melengkapi `docs/ATURAN-PEMILIK.md` bagian 7.

Pemeriksa: `node scripts/mesin/periksa_tulisan.mjs`. Gerbang: `tests/gerbang-tulisan.test.mjs`. Mesin hanya menangkap kata dan pola yang jelas; daftar "dibaca orang" di bawah tetap diperiksa saat meninjau.

## Cara menulis

1. Tulis faktanya dulu: siapa, berapa, kapan, di mana. "PLTS terapung Cirata beroperasi sejak 2023" lebih berguna daripada "Cirata menandai babak baru energi surya".
2. Pakai kata kerja biasa: adalah, punya, naik, turun, membangun. Hindari "berfungsi sebagai" dan "melakukan pencarian"; tulis "cari".
3. Judul grafik menyebut temuan dan angkanya. Keterangan menyebut cakupan, satuan, tahun, dan sumber. Tidak ada kalimat yang mengulang judul.
4. Sebut sumbernya. "Para ahli menilai" diganti nama orang atau lembaga, atau dihapus.
5. Satu hal satu nama. Kalau sudah disebut "lelang", jangan berganti jadi "tender" lalu "pengadaan" di halaman yang sama.
6. Ketidakpastian ditulis sekali dan jelas: EST, Hipotesis, atau "belum ada datanya". Jangan menumpuk "mungkin", "dapat", dan "berpotensi" dalam satu kalimat.
7. Berhenti di fakta terakhir. Tidak perlu kalimat penutup yang optimistis.
8. Label tombol menyebut hasilnya: "Buka daftar proyek", bukan "Jelajahi".

## Dijaga mesin

| Aturan | Contoh yang ditolak | Tulis begini |
| --- | --- | --- |
| Kontras retoris | "bukan hanya X, tetapi Y", "not just X" | sebut X dan Y langsung |
| Bukan X melainkan Y | "bukan peringkat, melainkan asal" | sebut Y saja |
| Kata sanjung | komprehensif, holistik, krusial, inovatif, terdepan | angka atau ciri yang nyata, atau hapus |
| Makna dibesar-besarkan | berperan penting, tonggak penting, tulang punggung | apa yang terjadi dan kapan |
| Ajakan iklan | mari, jelajahi, wujudkan, satu klik, ujung ke ujung | nama tindakan dan isinya |
| Pengantar kosong | perlu dicatat bahwa, pada dasarnya, di era | langsung ke isinya |
| Sumber kabur | para ahli, banyak pihak, industry reports | nama sumber |
| Sisa obrolan | semoga membantu, jangan ragu, let me know | hapus |
| Kosakata AI (Inggris) | delve, pivotal, seamless, leverage, showcase, landscape | kata biasa |
| Ekor -ing (Inggris) | ", highlighting its importance" | kalimat sendiri bila memang fakta |
| Tanda baca dan sisa format | tanda pisah panjang, kutip melengkung, emoji, tanda seru, `**` | titik, koma, titik dua |

Nama resmi, judul peraturan, dan kutipan tidak diubah. Kalau memuat kata terlarang, daftarkan kuncinya di `KECUALI` berikut alasannya.

## Dibaca orang

- Tiga serangkai yang dipaksakan. Daftar tiga hal boleh kalau memang ada tiga.
- Kalimat pertama yang mengulang judul seksi.
- Kalimat pendek berderet untuk efek dramatis.
- Benda mati yang berlaku seperti orang: "data berbicara", "pasar merespons dengan antusias".
- Pasif yang menyembunyikan pelaku, kalau pelakunya diketahui.
- Rentang palsu "dari X hingga Y" yang bukan rentang.
- Kalimat yang bercerita tentang halaman ("bagian ini menampilkan ...") alih-alih isinya.
- Kalimat Inggris yang diterjemahkan kata per kata dari Indonesia, atau sebaliknya.

Satu kata tidak membuktikan apa pun. Yang dicari adalah kalimat yang tidak memberi tahu pembaca apa-apa.

## Sumber

Pola diringkas dan disesuaikan untuk bahasa Indonesia dari:

- Wikipedia bahasa Inggris, "Signs of AI writing" (WikiProject AI Cleanup), dibaca 25 Desember 2026. Versi Indonesianya belum ada.
- `blader/humanizer` 5.0.2, lisensi MIT.
- `hardikpandya/stop-slop`, lisensi MIT.

Daftar kata Indonesia disusun sendiri, karena ketiga sumber itu hanya membahas bahasa Inggris. Larangan semua kata keterangan dari `stop-slop` tidak dipakai: terlalu kaku untuk teks data.
