/* Kartu rekomendasi 7, 38, 42, 43, 44, 47, 49, 50: data/rekomendasi/<no>.json -> public/data/informasi/rek-<no>-*.json. Deterministik, tanpa jaringan.
   Pakai: node scripts/pipa/informasi/rek_teknologi.mjs */
import fs from "node:fs";

const R = new URL("../../../", import.meta.url);
const SPEK = {
  7: ["profil-jam", "NASA POWER (CERES SYN1deg dan MERRA-2) lewat AWS Open Data; Atma (2025), Zenodo 14918964", "CC BY 4.0", "surya dan angin 2021-2025; beban 2022", "Rata-rata setahun per jam setempat, satu titik per sistem dan bukan rata-rata wilayah. Beban hanya tersedia untuk Jawa, Madura, dan Bali; jamnya dianggap WIB."],
  38: ["biomassa", "Katadata, Ecobiz Asia, JawaPos (mengutip PLN EPI); Permen ESDM 12/2023; Trend Asia", "Peraturan bebas hak cipta; media dan lembaga hanya angka dengan atribusi", "2023-2027", "Angka pasokan nasional dari media. Volume per PLTU dan harga rupiah tidak dimuat."],
  42: ["permintaan", "PLN, RUPTL 2025-2034; ESDM, UNESCAP, UNEP, I-NCAP (2024)", "Dokumen resmi pemerintah; I-NCAP hanya angka dengan atribusi", "2025-2040", "Proyeksi. Sumber berbeda memakai asumsi berbeda dan tidak dijumlahkan."],
  43: ["limbah-surya", "PLN, RUPTL 2025-2034 (proyek surya bernama); IRENA dan IEA-PVPS (2016)", "Dokumen resmi pemerintah; IRENA dan IEA-PVPS pakai ulang dengan atribusi", "2025-2034", "Masukan model: MW per provinsi dan tahun COD pertama, dijumlahkan dari proyek bernama."],
  44: ["panas", "LBNL, Industry Decarbonization Roadmaps for Indonesia", "Hak cipta LBNL; hanya angka dengan atribusi", "2020", "Intensitas baja adalah energi total proses, bukan hanya panas."],
  47: ["kinerja-panel", "Kunaifi dkk. (2019, 2020); Kamil dkk. (2022)", "CC BY 4.0 (Applied Sciences 2020, PSEES 2022); IJTech 2019 hanya angka dengan atribusi", "2016-2022", "Sampel sangat kecil di tiga lokasi."],
  49: ["potensi", "Langer dkk. (2023) dan data 4TU.ResearchData; IESR (2021)", "CC BY 4.0 (Langer dkk.); IESR hanya angka nasional dengan atribusi", "2021-2023", "Potensi teknis hasil model, bukan rencana."],
  50: ["neraca-mineral", "Badan Geologi, Neraca Sumber Daya dan Cadangan Mineral, Batubara dan Panas Bumi Indonesia Tahun 2026", "Hak cipta Badan Geologi, dilarang reproduksi; hanya total nasional dan tiga provinsi teratas sebagai fakta", "status Desember 2025", "Sumber daya sudah mencakup cadangan. Tabel provinsi lengkap tidak disalin."],
};
for (const [no, [nama, sumber, lisensi, periode, catatan]] of Object.entries(SPEK)) {
  const x = JSON.parse(fs.readFileSync(new URL(`data/rekomendasi/${no}.json`, R), "utf8"));
  const meta = { sumber, url: x.sumber[0].url, lisensi, diakses: x.sumber.map((s) => s.tanggal_ambil).toSorted().at(-1), periode, catatan };
  fs.writeFileSync(new URL(`public/data/informasi/rek-${no}-${nama}.json`, R), JSON.stringify({ meta, baris: x.baris }) + "\n");
}
