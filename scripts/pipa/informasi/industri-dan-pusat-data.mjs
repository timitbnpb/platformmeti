/* Data kartu tema industri-dan-pusat-data.
   Masukan (folder): un.csv (UNdata neraca energi), sdg_EN_ATM_CO2MVA.json (UN SDG API), wb_manf.json (Bank Dunia NV.IND.MANF.ZS), owid_pusatdata.csv (grapher data-centers-share-electricity-demand).
   Angka laporan Ember dan Madeddu dkk. diketik dari PDF-nya. Pakai: node scripts/pipa/informasi/industri-dan-pusat-data.mjs <folder masukan> */
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

if (!process.argv[2]) throw new Error("beri folder masukan");
const MASUK = resolve(process.argv[2]), KE = fileURLToPath(new URL("../../../public/data/informasi/", import.meta.url));
const baca = (f) => readFileSync(`${MASUK}/${f}`, "utf8"), json = (f) => JSON.parse(baca(f));
const simpan = (nama, meta, data) => { mkdirSync(KE, { recursive: true }); writeFileSync(`${KE}industri-dan-pusat-data-${nama}.json`, JSON.stringify({ meta: { diakses: "2026-12-25", ...meta }, ...data }) + "\n"); };

/* neraca energi 2022 (TJ): B27-B39 = subsektor industri (termasuk konstruksi dan tambang non-bahan bakar) */
const NEGARA = { 360: "IDN", 156: "CHN", 356: "IND", 704: "VNM", 764: "THA", 458: "MYS", 608: "PHL" };
const un = baca("un.csv").trim().split("\n").map((l) => l.split(",")).filter((r) => NEGARA[r[1]] && r[5] === "2022" && /^B(2[7-9]|3\d)_/.test(r[3]));
const tj = (a) => a.reduce((s, r) => s + +r[6], 0);
const negara = Object.fromEntries(Object.entries(NEGARA).map(([kode, c]) => [c, Object.fromEntries(["B09_TE", "B07_EL", "B00_CL", "B01_CP"].map((k) => [k, Math.round(tj(un.filter((r) => r[1] === kode && r[2] === k)))]))]));
const idn = un.filter((r) => r[1] === "360"), sektor = {};
for (const r of idn) { (sektor[r[3]] ??= {})[r[2]] = Math.round(+r[6]); }
simpan("energi", { sumber: "UNdata, neraca energi (UNSD)", url: "https://data.un.org/", lisensi: "Data PBB; bebas dipakai dengan atribusi", periode: "2022", catatan: "Terajoule. Industri = pengolahan, konstruksi, dan tambang non-bahan bakar; tanpa pemakaian non-energi." }, { negara, sektor });

const co2 = {};
for (const x of json("sdg_EN_ATM_CO2MVA.json").data) (co2[x.geoAreaName] ??= []).push([+x.timePeriodStart, +x.value]);
const mv = {};
for (const x of json("wb_manf.json")[1]) if (x.value != null && +x.date >= 2000) (mv[x.countryiso3code] ??= []).push([+x.date, +x.value.toFixed(1)]);
simpan("manufaktur", { sumber: "UN SDG (EN_ATM_CO2MVA) dan Bank Dunia (NV.IND.MANF.ZS)", url: "https://unstats.un.org/sdgs/dataportal", lisensi: "Data PBB bebas dengan atribusi; Bank Dunia CC BY 4.0", periode: "2000-2025", catatan: "co2: kg CO2 per dolar AS nilai tambah manufaktur (harga konstan). pdb: porsi manufaktur dalam PDB (%)." }, { co2, pdb: mv });

const kawasan = {};
for (const l of baca("owid_pusatdata.csv").trim().split(/\r?\n/).slice(1)) { const [nama, , t, v] = l.split(","); if (t === "2020" || t === "2025") (kawasan[nama] ??= {})[t] = +(+v).toFixed(2); }
simpan("pusatdata", { sumber: "Our World in Data, mengolah data IEA: porsi pusat data dalam permintaan listrik", url: "https://ourworldindata.org/grapher/data-centers-share-electricity-demand", lisensi: "Olahan Our World in Data CC BY 4.0; data dasar IEA dengan atribusi", periode: "2020-2025", catatan: "Persen permintaan listrik." }, { kawasan });

/* Ember, From AI to emissions (ASEAN, Mei 2025): kapasitas operasi Feb 2025 (MW), listrik pusat data 2024 dan 2030 (TWh), emisi (juta ton CO2e; Indonesia = jaringan Jawa-Madura-Bali) */
simpan("ember", { sumber: "Ember, From AI to emissions: aligning ASEAN's data centre boom (2025)", url: "https://ember-energy.org/app/uploads/2025/05/Report-From-AI-to-emissions-ASEAN.pdf", lisensi: "CC BY-SA 4.0", periode: "2024-2030", catatan: "Angka 2030 adalah proyeksi Ember, bukan realisasi." },
  { mw: { SGP: 1000, MYS: 507, IDN: 307, THA: 111 }, twh: { MYS: [8.5, 68], IDN: [6.7, 26], PHL: [1.1, 20], SGP: [5, 8.4], THA: [2.4, 6], VNM: [0.7, 1.2] }, emisi: { MYS: [5.9, 40], IDN: [5, 19], PHL: [0.8, 10.5] } });

/* Madeddu dkk. 2020, Environ. Res. Lett. 15 124004: industri Eropa (UE27 dan Inggris), 2015; porsi energi berguna (%) */
simpan("panas", { sumber: "Madeddu dkk. (2020), The CO2 reduction potential for the European industry via direct electrification, Environ. Res. Lett. 15 124004", url: "https://doi.org/10.1088/1748-9326/abbd02", lisensi: "CC BY 4.0", periode: "2015", catatan: "Eropa (UE27 dan Inggris), bukan Indonesia." },
  { bagian: { bahan: 36, listrik: 19, t100: 6, t400: 17, t1000: 4, atas: 18 }, tahap: [42, 50, 60] });
