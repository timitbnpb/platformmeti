/* node scripts/pipa/informasi/emisi-iklim-dan-karbon.mjs <folder berisi co2.csv (owid/co2-data), ghg.csv, sea.csv, temp.csv (unduhan CSV grapher OWID: ghg-emissions-by-sector, sea-level, annual-temperature-anomalies), ember.csv, ar5.txt (pdftotext -layout Annex III AR5 WG3)> */
import { masukan, csv, angka, negara, tulis } from "./perbandingan-negara_alat.mjs";
const baca = masukan();
const co2 = csv(baca("co2.csv"));
const ri = new Map(co2.filter((x) => x.iso_code === "IDN").map((x) => [+x.year, x]));
const v = (y, k, d = 2) => angka(ri.get(y)?.[k], d);
const rentang = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const b1 = (x) => Number(x.toFixed(1));
const ASEAN = ["IDN", "VNM", "THA", "MYS", "PHL", "SGP", "MMR", "KHM", "LAO", "BRN"];

const lahan = rentang(1990, 2025).map((y) => ({ label: String(y), lahan: v(y, "land_use_change_co2", 1), fosil: v(y, "co2", 1) })).filter((r) => r.lahan !== null && r.fosil !== null);
const bahan = [1980, 1985, 1990, 1995, 2000, 2005, 2010, 2015, 2020, 2025].map((y) => ({ label: String(y), bara: v(y, "coal_co2", 1), minyak: v(y, "oil_co2", 1), gas: v(y, "gas_co2", 1), semen: v(y, "cement_co2", 1), suar: v(y, "flaring_co2", 1) }));
const th = 2025;
const kumulatif = { tahun: th, fosil: v(th, "share_global_cumulative_co2"), lahan: v(th, "share_global_cumulative_luc_co2"), semua: v(th, "share_global_cumulative_co2_including_luc") };
const konsumsi = rentang(1990, 2025).map((y) => ({ label: String(y), produksi: v(y, "co2_per_capita"), konsumsi: v(y, "consumption_co2_per_capita") })).filter((r) => r.konsumsi !== null);

/* Identitas Kaya, pecahan LMDI: emisi = penduduk x PDB per orang x energi per PDB x CO2 per energi. */
const f = (y) => { const [p, g, e, c] = ["population", "gdp", "primary_energy_consumption", "co2"].map((k) => Number(ri.get(y)[k])); return { c, x: [p, g / p, e / g, c / e] }; };
const awal = 2000, ujung = rentang(2000, 2025).findLast((y) => ["population", "gdp", "primary_energy_consumption", "co2"].every((k) => ri.get(y)?.[k]));
const A = f(awal), Z = f(ujung), L = (Z.c - A.c) / Math.log(Z.c / A.c);
const langkah = A.x.map((x, i) => b1(L * Math.log(Z.x[i] / x)));
const kaya = { awal, ujung, c0: b1(A.c), c1: b1(Z.c), langkah };

const perkapita = ASEAN.flatMap((a) => {
  const x = co2.find((r) => r.iso_code === a && r.year === "2024");
  return x?.co2_per_capita && x.ghg_per_capita ? [{ label: negara(a), a: angka(x.co2_per_capita, 2), b: angka(x.ghg_per_capita, 2) }] : [];
}).toSorted((p, q) => q.b - p.b);

tulis("emisi-iklim-dan-karbon_co2", { sumber: "Our World in Data, CO2 and Greenhouse Gas Emissions (olahan Global Carbon Project, Jones dkk., dll.)", url: "https://github.com/owid/co2-data", lisensi: "CC BY 4.0", periode: "1980-2025", catatan: "Angka Indonesia dan negara ASEAN. CO2 fosil memuat semen; perubahan lahan dihitung terpisah." },
  { lahan, bahan, kumulatif, konsumsi, kaya, perkapita });

const ghg = csv(baca("ghg.csv")).filter((x) => x.code === "IDN");
const s = (x, ...k) => b1(k.reduce((t, n) => t + Number(x[`${n}_ghg_emissions`] || 0), 0) / 1e6);
const sektor = ghg.map((x) => ({ label: x.year, lahan: s(x, "land_use_change_and_forestry"), listrik: s(x, "electricity_and_heat"), tani: s(x, "agriculture"), transportasi: s(x, "transport"), industri: s(x, "industry", "manufacturing_and_construction"), lain: s(x, "waste", "buildings", "fugitive", "other_fuel_combustion", "aviation_and_shipping") }));
const suhu = csv(baca("temp.csv")).filter((x) => x.code === "IDN").map((x) => ({ label: x.year, v: angka(x.temperature_anomaly, 2) }));
const laut = new Map();
for (const x of csv(baca("sea.csv"))) { const t = angka(x.sea_level_average, 1); if (t === null) continue; const y = x.quarter.slice(0, 4); laut.set(y, [...(laut.get(y) ?? []), t]); }
const muka = [...laut].filter(([, a]) => a.length === 4).map(([y, a]) => ({ label: y, v: b1(a.reduce((p, q) => p + q, 0) / a.length) }));
tulis("emisi-iklim-dan-karbon_sektor", { sumber: "Our World in Data, greenhouse gas emissions by sector (data Climate Watch)", url: "https://ourworldindata.org/grapher/ghg-emissions-by-sector", lisensi: "CC BY 4.0", periode: `${sektor[0].label}-${sektor.at(-1).label}`, catatan: "Indonesia, juta ton setara CO2. Industri menggabungkan proses industri dan energi pabrik serta konstruksi." }, { sektor });
tulis("emisi-iklim-dan-karbon_suhu", { sumber: "Our World in Data, annual temperature anomalies (data Copernicus ERA5)", url: "https://ourworldindata.org/grapher/annual-temperature-anomalies", lisensi: "CC BY 4.0", periode: `${suhu[0].label}-${suhu.at(-1).label}`, catatan: "Selisih suhu rata-rata tahunan Indonesia terhadap rata-rata 1991-2020, derajat Celsius." }, { suhu });
tulis("emisi-iklim-dan-karbon_laut", { sumber: "Our World in Data, sea level (data Church and White serta University of Hawaii Sea Level Center)", url: "https://ourworldindata.org/grapher/sea-level", lisensi: "CC BY 4.0", periode: `${muka[0].label}-${muka.at(-1).label}`, catatan: "Rata-rata global tahunan dari data triwulanan, milimeter terhadap acuan sumber. Bukan angka pesisir Indonesia." }, { muka });

const E = csv(baca("ember.csv"));
const e = (a, y, src, k) => angka(E.find((x) => x["ISO 3 code"] === a && x.Year === String(y) && x["Electricity source"] === src)?.[k], 2);
const M = "Emissions (MtCO2e)", listrik = {};
listrik.awal = e("IDN", 2000, "Total generation", M); listrik.akhir = e("IDN", 2025, "Total generation", M);
listrik.langkah = [["Coal"], ["Gas"], ["Other fossil"], ["Hydro", "Bioenergy", "Other renewables", "Solar", "Wind"]].map((g) => b1(g.reduce((t, src) => t + (e("IDN", 2025, src, M) ?? 0) - (e("IDN", 2000, src, M) ?? 0), 0)));
const intensitas = ["IDN", "CHN", "IND", "VNM", "THA", "MYS", "PHL", "JPN", "KOR", "AUS", "ZAF", "USA", "DEU", "POL"].flatMap((a) => { const x = e(a, 2024, "Coal", "Emissions intensity (gCO2e/kWh)"); return x ? [{ label: negara(a), v: Math.round(x), ri: a === "IDN" }] : []; }).toSorted((p, q) => q.v - p.v);
const jaringan = { bara: e("IDN", 2025, "Coal", "Emissions intensity (gCO2e/kWh)"), gas: e("IDN", 2025, "Gas", "Emissions intensity (gCO2e/kWh)"), rata: e("IDN", 2025, "Total generation", "Emissions intensity (gCO2e/kWh)"), dunia: angka(E.find((x) => x.Area === "World" && x.Year === "2025" && x["Electricity source"] === "Total generation")?.["Emissions intensity (gCO2e/kWh)"], 2) };
tulis("emisi-iklim-dan-karbon_ember", { sumber: "Ember, Yearly Electricity Data", url: "https://ember-energy.org/data/yearly-electricity-data/", lisensi: "CC BY 4.0", periode: "2000-2025", catatan: "Emisi pembangkitan listrik menurut Ember (setara CO2, faktor daur hidup); negara pembanding memakai 2024." }, { listrik, intensitas, jaringan });

/* Tabel A.III.2: kolom terakhir = emisi daur hidup min / median / maks (gCO2eq/kWh). */
const teks = baca("ar5.txt"), tabel = teks.slice(teks.indexOf("Table A.III.2 | Emissions of selected"));
const daur = (nama) => { const baris = tabel.split("\n").map((l) => l.trim()).find((l) => l.startsWith(nama)); const m = [...baris.matchAll(/([\d.]+) \/ ([\d.]+) \/ ([\d.]+)/g)].at(-1); return { a: +m[1], t: +m[2], b: +m[3] }; };
const TEK = [["Coal — PC", "Batu bara", "Coal", "煤电"], ["Gas — Combined Cycle", "Gas siklus gabungan", "Gas combined cycle", "联合循环燃气"], ["Solar PV — utility", "PLTS skala besar", "Utility solar PV", "集中式光伏"], ["Solar PV — rooftop", "PLTS atap", "Rooftop solar PV", "屋顶光伏"], ["Geothermal", "Panas bumi", "Geothermal", "地热"], ["Nuclear", "Nuklir", "Nuclear", "核电"], ["Wind onshore", "Angin darat", "Onshore wind", "陆上风电"], ["Wind offshore", "Angin lepas pantai", "Offshore wind", "海上风电"]];
const ipcc = TEK.map(([k, id, en, zh]) => ({ label: { id, en, zh }, ...daur(k) }));
const hidro = daur("Hydropower");
tulis("emisi-iklim-dan-karbon_ipcc", { sumber: "IPCC AR5 WG3, Annex III, Tabel A.III.2", url: "https://www.ipcc.ch/site/assets/uploads/2018/02/ipcc_wg3_ar5_annex-iii.pdf", lisensi: "hak cipta IPCC; angka dikutip dengan atribusi", periode: "terbit 2014", catatan: "Emisi daur hidup termasuk efek albedo. Umur teknis PLTS dalam Annex III 25 tahun." }, { ipcc, hidro, umur_plts: 25 });
