/* Data kartu rekomendasi (nomor 1, 2, 4, 5, 6, 9, 45, 46, 48): salinan ringkas di data/rekomendasi/ menjadi public/data/informasi/rek-*.json.
   Pakai: node scripts/pipa/informasi/rek_sistem.mjs */
import { readFileSync } from "node:fs";
import { tulis } from "./perbandingan-negara_alat.mjs";

const baca = (n) => JSON.parse(readFileSync(new URL(`../../../data/rekomendasi/${n}.json`, import.meta.url), "utf8"));
const meta = (s, periode, catatan, lisensi = s.lisensi) => ({ sumber: s.nama, url: s.url, lisensi, diakses: s.tanggal_ambil, periode, catatan });
const keluar = (no, nama, periode, catatan, isi, lisensi) => { const d = baca(no); tulis(`rek-${no}-${nama}`, meta(d.sumber[0], periode, catatan, lisensi), isi(d.baris)); };

keluar(1, "neraca", "2015-2025", "Neraca energi HEESI 2025 dalam ribu BOE; baris [jenis, tahun, arus, produk atau kategori, nilai]. Sel nol tidak ditulis.", (baris) => ({
  neraca: baris.filter((r) => r[0] === "neraca").map((r) => [r[2], r[3], r[4]]),
  pasokan: baris.filter((r) => r[0] === "pasokan_primer").map((r) => [r[1], r[3], r[4]]),
  porsiListrik: baris.filter((r) => r[0] === "porsi_listrik").map((r) => [r[1], r[4]]),
}));
keluar(2, "faktor-emisi", "Data 2019", "Faktor emisi resmi per sistem (tCO2/MWh); kosong berarti tidak tersedia. Kolom terakhir adalah hitungan platform dari RUPTL 2025, bukan faktor resmi.", (baris) => ({
  kolom: ["sistem", "provinsi", "pembangkit", "om", "bm", "cmExAnte", "cmExPost", "turunanRuptl"], sistem: baris,
}));
keluar(4, "skenario", "Target 2030-2060", "Angka skenario per dokumen. PP 40/2025 dan Permen ESDM 10/2025 dicocokkan dengan naskahnya; RUKN, RUPTL, dan JETP diambil dari data situs tanpa membuka ulang naskah.", (baris) => ({ baris }), "Peraturan dan publikasi pemerintah; IEA CC BY 4.0; hanya angka dengan atribusi");
keluar(5, "dataset", "2015-2050", "Ringkasan isi berkas dataset; baris [lembar, jumlah baris, jumlah teknologi, tahun awal, tahun akhir].", (baris) => ({ lembar: baris }));
keluar(6, "fleksibilitas", "Model 2025, dibuat 2022", "Asumsi literatur untuk keluwesan pembangkit dan hasil model IEA untuk Jawa-Bali dan Sumatera.", (baris) => ({ baris }));
keluar(9, "keuangan-pln", "2023-2025", "Angka laporan keuangan audit dalam Rp triliun; baris [periode, pos, nilai]. Hanya angka ringkas dengan atribusi.", (baris) => ({ baris }));
keluar(45, "pompa", "Potensi 2022, kebutuhan 2050", "Potensi topografi pumped hydro di luar sungai kelas A dan B; belum menilai izin, adat, geologi, atau jaringan.", (baris) => ({ baris }));
keluar(46, "bahaya", "Aset 2024 dan sistem 2034", "Indeks paparan 0 sampai 1 per provinsi (InaRISK, rata-rata per aset) dan cadangan daya per sistem dari pracetak Aji dkk.", (baris) => ({
  provinsi: baris.filter((r) => r.jenis === "indeks_provinsi").map(({ jenis, ...r }) => r),
  sistem: baris.filter((r) => r.jenis === "sistem_2034").map(({ jenis, ...r }) => r),
}));
keluar(48, "iklim", "Regresi 2021-2024, proyeksi 2034", "Perubahan beban per kenaikan 1 derajat C dan cadangan daya 2034 dengan panas, dari pracetak Aji dkk.", (baris) => ({ baris }));
