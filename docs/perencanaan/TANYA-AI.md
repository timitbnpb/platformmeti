# Tanya data: cara kerja (24 Des 2026)

Model tetap Llama di Cloudflare Workers AI (E-17), tanpa Claude API.

## Urutan menjawab (`src/tanya.js`)

1. Batas laju 40 pertanyaan per jam per akun.
2. Alat data (`src/tanya_alat.js`, fungsi murni): status dan pencarian regulasi, proyek menurut provinsi, teknologi, status, atau nama, angka provinsi, banding dua provinsi, angka nasional. Sumber: `angka_kunci`, `lembar_fakta`, `wilayah`, `proyek_terpadu`, `regulasi`. Tanpa model. Ada kata yang tidak dikenali, atau tahun yang diminta bukan tahun datum: alat diam.
3. Cache API 6 jam, kunci: pertanyaan ternormalisasi, pertanyaan sebelumnya, tanggal bangun data, dan versi terpasang.
4. Potongan (Vectorize dan kata kunci), lalu model, lalu pemeriksa kutipan dan angka.

Pertanyaan lanjutan ("kalau di Riau?") memakai pertanyaan sebelumnya yang dikirim peramban (`sebelum`). Tiap jawaban membawa tiga saran.

## Satu pintu model (`src/ai_pintu.js`)

Semua panggilan Tanya, hukum, dan embedding lewat `aiJalan`: plafon bersama `PLAFON_AI` per hari, catatan di `ai_log` (migrations/0057: fitur, model, lama, sidik, panjang, klaim sah dan dibuang; tanpa isi dan tanpa akun; 90 hari). Galat, plafon habis, atau tanpa binding = jawaban kata kunci. Tabel belum ada = tetap jalan. `src/direktori.js` belum lewat pintu ini.

## Konteks halaman, penilaian, penjelasan (B55, B59, B60, B64)

- Tombol obrolan melayang membuka "Tanya tentang halaman ini" (`public/inti/tanya_hal.js`); tab "Pesan admin" tetap ada. Klik dari tautan "hubungi sekretariat" dan ada balasan baru membuka pesan.
- Klien hanya mengirim `halaman: {jalur, saringan}`. `konteksHalaman` (`src/tanya_alat.js`) memvalidasi jalur lewat peta situs dan menerjemahkan nilai lewat data; teks klien tidak masuk ke jawaban atau model.
- Jempol naik/turun: `POST /api/tanya/nilai`, tabel `ai_nilai` (migrations/0059): sidik pertanyaan, pilihan alasan, mode, alat, jalur halaman; tanpa isi dan akun; 1 tahun. Tanpa tabel: `tersimpan: false`.
- "Jelaskan grafik ini" (`public/inti/analisis_jelas.js`) dan ringkasan perubahan di `/saya` (`public/saya_ringkas.js`, sumber `data/perubahan_data.json`, cadangan `data/beranda.json`) deterministik, tanpa model.

## Uji

`node --test tests/tanya-uji60.test.mjs`: 60 soal di `tests/fixture/ai_uji.json`, lapisan alat saja. Jalan pertama 58 tepat (PLTA satu provinsi terjawab daftar proyek; potensi bertahun terjawab "belum ada data"), sesudah diperbaiki 60. Soal dan alat ditulis orang yang sama, jadi angka ini gerbang regresi, bukan ukuran ketepatan pada pertanyaan pengguna sungguhan. Ketepatan jawaban model belum diukur.
