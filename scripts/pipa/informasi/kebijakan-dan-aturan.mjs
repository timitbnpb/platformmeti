/* node scripts/pipa/informasi/kebijakan-dan-aturan.mjs <folder berisi wb_elc.json
   (API Bank Dunia v2: country/IDN;IND;VNM/indicator/EG.ELC.ACCS.ZS?format=json&per_page=200&date=1990:2025)> */
import { masukan, angka, tulis } from "./perbandingan-negara_alat.mjs";
const baca = masukan();
const d = {};
for (const r of JSON.parse(baca("wb_elc.json"))[1]) if (r.value !== null) (d[r.date] ??= {})[r.countryiso3code] = angka(r.value, 2);
tulis("kebijakan-dan-aturan-listrik", { sumber: "Bank Dunia, World Development Indicators (EG.ELC.ACCS.ZS)", url: "https://data.worldbank.org/indicator/EG.ELC.ACCS.ZS", lisensi: "CC BY 4.0", periode: "1990-2023",
  catatan: "Porsi penduduk dengan akses listrik, India, Indonesia, Vietnam. Sebagian tahun perkiraan." }, { akses: Object.keys(d).toSorted().map((t) => ({ t: +t, ...d[t] })) });
