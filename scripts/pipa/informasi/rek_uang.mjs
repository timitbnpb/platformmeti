// Rekomendasi 8, 10, 12, 13, 15, 22, 32: data/rekomendasi/<no>.json -> public/data/informasi/rek-<no>-*.json. Deterministik, tanpa jaringan.
import fs from "node:fs";

const R = new URL("../../../", import.meta.url);
const SPEK = {
  8: ["wacc", "IEA, biaya modal (WACC) per teknologi 2024; median PLTS dari pv magazine", "CC BY 4.0 (IEA); angka median dikutip dari media", "2024", "Survei IEA bersampel terbatas. WACC nominal setelah pajak, mata uang lokal."],
  10: ["ebtke", "Laporan Kinerja Ditjen EBTKE, Kementerian ESDM, 2022 sampai 2025", "Publikasi pemerintah; angka dengan atribusi", "2019 sampai 2025", "Serapan 2019 sampai 2021 hanya persentase dari grafik. Keluaran fisik dicatat pada posisi akhir tahun laporan."],
  12: ["subsidi", "Kemenkeu, Nota Keuangan RAPBN 2026; IISD, Energy Support Measures in Indonesia (2026)", "Publikasi pemerintah; IISD hak cipta, angka pilihan saja", "2021 sampai 2026", "APBN dan estimasi IISD berbeda definisi dan tidak dijumlahkan."],
  13: ["pinjaman", "AidData GCDF 3.0, JBIC, Latham & Watkins, dan media", "AidData ODC-By 1.0; selebihnya fakta yang dikutip dengan atribusi", "2013 sampai 2026", "Hanya proyek dengan sumber terbuka yang dibaca. Kosong berarti tidak diumumkan."],
  15: ["ppa", "NS Energy, CNBC Indonesia, 4initia; patokan Perpres 112/2022 Lampiran I", "Fakta yang dikutip dengan atribusi; peraturan", "2020 sampai 2022", "Harga PPA disepakati, harga pemenang, dan harga penawaran dilabeli terpisah."],
  22: ["apbd", "IESR, Indonesia Energy Transition Outlook 2026 (data Kemendagri); Perda RUED", "Hak cipta IESR, hanya angka dengan atribusi", "2025", "Alokasi yang ditandai pada sub kegiatan energi terbarukan, bukan realisasi. Dibaca dari label grafik."],
  32: ["dbh", "DJPK Kemenkeu, Portal Data SIKD: TKDD dan APBD per pemda", "Data publik pemerintah; lisensi terbuka tidak dinyatakan", "2024 dan 2025", "Hanya daerah yang diperiksa, bukan seluruh penerima. Jumlah dan porsi adalah hitungan platform."],
};
for (const [no, [nama, sumber, lisensi, periode, catatan]] of Object.entries(SPEK)) {
  const b = JSON.parse(fs.readFileSync(new URL(`data/rekomendasi/${no}.json`, R), "utf8"));
  const meta = { sumber, url: b.sumber[0].url.replaceAll(" ", "%20"), lisensi, diakses: b.sumber.map((s) => s.diakses).toSorted().at(-1), periode, catatan };
  fs.writeFileSync(new URL(`public/data/informasi/rek-${no}-${nama}.json`, R), JSON.stringify({ meta, baris: b.baris }) + "\n");
}
