/* Kartu lanjutan tema industri-dan-pusat-data.
   Pakai: node scripts/pipa/informasi/industri-dan-pusat-data_lanjut.mjs <folder berisi sdg_NV_IND_TECH.json (API SDG PBB)>
   Angka elektrifikasi panas (Madeddu dkk. 2020) dan PUE (LBNL 2024) diketik dari teks laporan. */
import { masukan, angka, negara, tulis } from "./perbandingan-negara_alat.mjs";
const t = JSON.parse(masukan()("sdg_NV_IND_TECH.json")).data;
const N = { Indonesia: "IDN", Malaysia: "MYS", Thailand: "THA", "Viet Nam": "VNM", Philippines: "PHL" };
const th = [...new Set(t.map((r) => r.timePeriodStart))].toSorted().filter((y) => y >= 2000);
const teknologi = th.map((y) => ({ tahun: y, ...Object.fromEntries(Object.entries(N).map(([nama, iso]) => [iso, angka(t.find((r) => r.geoAreaName === nama && r.timePeriodStart === y)?.value, 1)])) }));
tulis("industri-dan-pusat-data-teknologi", { sumber: "PBB, SDG Global Database, seri NV_IND_TECH (sumber asal UNIDO)", url: "https://unstats.un.org/sdgs/dataportal", lisensi: "Data PBB; dipakai ulang dengan atribusi", periode: "2000-2023", catatan: "Porsi nilai tambah industri berteknologi menengah dan tinggi dalam nilai tambah manufaktur. Sel tanpa data kosong." },
  { teknologi, negara: Object.fromEntries(Object.values(N).map((i) => [i, negara(i)])) });
tulis("industri-dan-pusat-data-listrikkan", { sumber: "Madeddu dkk., The CO2 reduction potential for the European industry via direct electrification of heat supply, Environ. Res. Lett. 15 (2020); Lawrence Berkeley National Laboratory, 2024 United States Data Center Energy Usage Report", url: "https://www.qualenergia.it/wp-content/uploads/2023/11/Madeddu_2020_Environ._Res._Lett._15_124004.pdf", lisensi: "CC BY 4.0 (Madeddu); laporan LBNL publik, hanya angka ringkas dengan atribusi", periode: "2014-2028", catatan: "Elektrifikasi: industri Eropa, energi terpakai. PUE: rata-rata pusat data Amerika Serikat; 2028 rentang proyeksi." },
  /* tahap 1, tambahan tahap 2, tambahan tahap 3, sisa (% energi terpakai industri Eropa) */
  { tahap: [42, 8, 10, 40], pue: { 2014: 1.6, 2023: 1.4, rendah2028: 1.15, tinggi2028: 1.35 } });
