/* node scripts/pipa/informasi/sosial-kesehatan-dan-akses.mjs <folder berisi:
   wb_<kode>.json (API Bank Dunia v2, IDN): EG.CFT.ACCS.RU.ZS, EG.CFT.ACCS.UR.ZS, NY.ADJ.DPEM.GN.ZS
   gho_AIR_11|41|52|15.json, gho_fuels.json (PHE_HHAIR_PROP_POP_CATEGORY_FUELS), gho_PHE_HHAIR_POP_POLLUTING_FUELS.json (API GHO WHO)
   sdg_<seri>.json (API SDG PBB): SE_ACS_ELECT, ER_FFS_CMPT_PC_CD, ER_FFS_CMPT_GDP, ER_FFS_CMPT_CD, EG_IFF_RANDN
   deathtwh.csv (grapher OWID death-rates-from-energy-production-per-twh)> */
import { masukan, csv, angka, negara, tulis } from "./perbandingan-negara_alat.mjs";
const baca = masukan(), j = (f) => JSON.parse(baca(f));
const n = (id, en, zh) => ({ id, en, zh });

const wb = (k) => new Map(j(`wb_${k}.json`)[1].filter((r) => r.value !== null).map((r) => [r.date, angka(r.value, 2)]));
const desa = wb("EG.CFT.ACCS.RU.ZS"), kota = wb("EG.CFT.ACCS.UR.ZS");
const akses = [...desa.keys()].toSorted().map((y) => ({ label: y, desa: desa.get(y), kota: kota.get(y) ?? null }));
const rugi = [...wb("NY.ADJ.DPEM.GN.ZS")].toSorted().map(([y, v]) => ({ label: y, v }));
tulis("sosial-kesehatan-dan-akses_bank-dunia", { sumber: "Bank Dunia, World Development Indicators", url: "https://data.worldbank.org/country/indonesia", lisensi: "CC BY 4.0", periode: "1990-2024", catatan: "Indonesia: akses memasak bersih desa dan kota, dan kerugian akibat polusi partikel (persen pendapatan nasional bruto)." }, { akses, rugi });

const gho = (f) => j(`gho_${f}.json`).value;
const fuel = gho("fuels"), BB = [["biomassa", "BIOMASS"], ["arang", "CHARCOAL"], ["batubara", "COAL"], ["minyak", "KEROSENE"], ["gas", "GAS"], ["listrik", "ELECTRICITY"]];
const fv = (iso, y, k) => angka(fuel.find((r) => r.SpatialDim === iso && r.TimeDim === y && r.Dim1 === "RESIDENCEAREATYPE_TOTL" && r.Dim2 === `HOUSEHOLDCOOKINGFUEL_FUEL_${k}`)?.NumericValue, 1);
const thn = [...new Set(fuel.filter((r) => r.SpatialDim === "IDN").map((r) => r.TimeDim))].toSorted();
const ujung = thn.at(-1);
const bahan = thn.filter((y) => y % 2 === ujung % 2 && y >= 2000).map((y) => ({ label: String(y), ...Object.fromEntries(BB.map(([k, c]) => [k, fv("IDN", y, c)])) }));
const pop = gho("PHE_HHAIR_POP_POLLUTING_FUELS").filter((r) => r.SpatialDim === "IDN");
const pv = (y, t) => angka(pop.find((r) => r.TimeDim === y && r.Dim1 === `RESIDENCEAREATYPE_${t}`)?.NumericValue, 1);
const tp = [...new Set(pop.map((r) => r.TimeDim))].toSorted();
const polusi = tp.filter((y) => y % 2 === tp.at(-1) % 2 && y >= 2000).map((y) => ({ label: String(y), desa: pv(y, "RUR"), kota: pv(y, "URB"), total: pv(y, "TOTL") }));

const SEBAB = [["001130", n("Jantung iskemik", "Ischaemic heart disease", "缺血性心脏病")], ["001140", n("Strok", "Stroke", "中风")], ["001180", n("Paru obstruktif kronis", "COPD", "慢阻肺")], ["000390", n("Infeksi napas bawah", "Lower respiratory infection", "下呼吸道感染")], ["000680", n("Kanker paru", "Lung cancer", "肺癌")]];
const ambil = (d, iso, kode, sex = "BTSX") => d.find((r) => r.SpatialDim === iso && r.Dim1 === `SEX_${sex}` && r.Dim2 === `GHECAUSE_GHE${kode}`);
const rumah = gho("AIR_11"), luar = gho("AIR_41"), daly = gho("AIR_15"), laju = gho("AIR_52");
const thk = ambil(rumah, "IDN", "000000").TimeDim;
const per = (f) => SEBAB.map(([k, label]) => ({ label, ...f(k) }));
const r0 = (x) => Math.round(x.NumericValue);
const sebabRumah = per((k) => ({ v: r0(ambil(rumah, "IDN", k)) })).toSorted((a, b) => b.v - a.v);
const gender = per((k) => ({ a: r0(ambil(rumah, "IDN", k, "FMLE")), b: r0(ambil(rumah, "IDN", k, "MLE")) }));
const dalyBanding = per((k) => ({ a: Math.round(ambil(daly, "IDN", k).NumericValue / 1000), b: Math.round(ambil(rumah, "IDN", k).NumericValue / 1000) }));
const rumahLuar = per((k) => ({ a: r0(ambil(rumah, "IDN", k)), b: r0(ambil(luar, "IDN", k)) }));
const lajuAsean = ["IDN", "VNM", "THA", "MYS", "PHL", "SGP", "MMR", "KHM", "LAO", "BRN"].flatMap((a) => { const x = ambil(laju, a, "000000"); return x && x.NumericValue !== null ? [{ label: negara(a), v: angka(x.NumericValue, 1), ri: a === "IDN" }] : []; }).toSorted((p, q) => q.v - p.v);
tulis("sosial-kesehatan-dan-akses_who", { sumber: "WHO Global Health Observatory: bahan bakar memasak dan polusi udara", url: "https://www.who.int/data/gho/data/themes/air-pollution", lisensi: "CC BY-NC-SA 3.0 IGO (nonkomersial, atribusi WHO)", periode: `2000-${thk}`, catatan: "Perkiraan model WHO, bukan hasil sensus. Kematian per penyakit untuk Indonesia; laju kematian ASEAN disesuaikan umur per 100 ribu penduduk." },
  { bahan, polusi, sebabRumah, gender, rumahLuar, lajuAsean, tahunSebab: thk });

const sdg = (s) => j(`sdg_${s}.json`).data;
const deret = (s, iso, f = () => true) => new Map(sdg(s).filter((r) => String(r.geoAreaCode) === iso && f(r.dimensions)).map((r) => [String(r.timePeriodStart), angka(r.value, 2)]));
const jenjang = ["PRIMAR", "LOWSEC", "UPPSEC"].map((k) => deret("SE_ACS_ELECT", "360", (d) => d["Education level"] === k));
const sekolah = [...new Set(jenjang.flatMap((m) => [...m.keys()]))].toSorted().map((y) => ({ label: y, sd: jenjang[0].get(y) ?? null, smp: jenjang[1].get(y) ?? null, sma: jenjang[2].get(y) ?? null }));
const subsidiOrang = [...deret("ER_FFS_CMPT_PC_CD", "360")].toSorted().map(([y, v]) => ({ label: y, v }));
const ASEAN = { 360: "IDN", 704: "VNM", 764: "THA", 458: "MYS", 608: "PHL", 702: "SGP", 104: "MMR", 116: "KHM", 418: "LAO", 96: "BRN" };
const subsidiPdb = Object.entries(ASEAN).flatMap(([k, a]) => { const v = deret("ER_FFS_CMPT_GDP", k).get("2024"); return v === undefined || v === null ? [] : [{ label: negara(a), v, ri: a === "IDN" }]; }).toSorted((p, q) => q.v - p.v);
const dana = deret("EG_IFF_RANDN", "360", (d) => d["Type of renewable technology"] === "ALL");
const subsidi = deret("ER_FFS_CMPT_CD", "360");
const banding = [...subsidi].toSorted().filter(([y]) => dana.has(y) && y >= "2015").map(([y, v]) => ({ label: y, a: angka(dana.get(y) / 1000, 2), b: v }));
tulis("sosial-kesehatan-dan-akses_pbb", { sumber: "PBB, SDG Global Database (subsidi dari IEA dan OECD; aliran dana dari IRENA dan OECD)", url: "https://unstats.un.org/sdgs/dataportal", lisensi: "data PBB, dipakai ulang dengan atribusi; syarat sumber asal tetap berlaku", periode: "2000-2025", catatan: "Indonesia dan negara ASEAN. Subsidi dalam dolar AS berjalan; dana internasional dalam dolar AS tetap 2023." }, { sekolah, subsidiOrang, subsidiPdb, banding });

const NAMA = { Coal: n("Batu bara", "Coal", "煤电"), "Brown coal": n("Lignit", "Lignite", "褐煤"), Oil: n("Minyak", "Oil", "石油"), Biomass: n("Biomassa", "Biomass", "生物质"), Gas: n("Gas", "Gas", "天然气"), Hydropower: n("Hidro", "Hydro", "水电"), Wind: n("Angin", "Wind", "风电"), Nuclear: n("Nuklir", "Nuclear", "核电"), Solar: n("Surya", "Solar", "太阳能") };
const twh = csv(baca("deathtwh.csv")).map((r) => ({ label: NAMA[r.entity], v: Number(r.deaths_per_twh_of_electricity_production), k: r.entity })).toSorted((a, b) => b.v - a.v);
tulis("sosial-kesehatan-dan-akses_owid", { sumber: "Our World in Data, death rates per unit of electricity (Markandya dan Wilkinson; Sovacool dkk.)", url: "https://ourworldindata.org/grapher/death-rates-from-energy-production-per-twh", lisensi: "CC BY 4.0", periode: "disajikan bertahun 2021", catatan: "Kematian akibat kecelakaan dan polusi udara per TWh listrik, rata-rata kajian global (banyak dari Eropa), bukan ukuran khusus Indonesia." }, { twh });
