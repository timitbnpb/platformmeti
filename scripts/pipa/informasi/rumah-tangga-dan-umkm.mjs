/* Data kartu tema rumah-tangga-dan-umkm.
   Masukan (folder): wb_<kode>.json (api.worldbank.org/v2 .../indicator/<kode>?format=json), sdg_NV_IND_SSIS.json (UN SDG API), un.csv (UNdata neraca energi).
   Angka survei CLASP diketik dari tabel laporan PDF (halaman disebut di bawah). Pakai: node scripts/pipa/informasi/rumah-tangga-dan-umkm.mjs <folder masukan> */
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

if (!process.argv[2]) throw new Error("beri folder masukan");
const MASUK = resolve(process.argv[2]), KE = fileURLToPath(new URL("../../../public/data/informasi/", import.meta.url));
const baca = (f) => readFileSync(`${MASUK}/${f}`, "utf8"), json = (f) => JSON.parse(baca(f));
const simpan = (nama, meta, data) => { mkdirSync(KE, { recursive: true }); writeFileSync(`${KE}rumah-tangga-dan-umkm-${nama}.json`, JSON.stringify({ meta: { diakses: "2026-12-25", ...meta }, ...data }) + "\n"); };

/* CLASP, Indonesia Residential End-Use Survey (2020), survei 2019, 5.000 rumah tangga */
const ALAT = ["penanak", "kulkas", "lampu", "tv", "kipas", "ac", "dispenser", "cuci", "setrika", "pompa"];
/* tabel 2 dan 52: porsi rumah tangga pemilik (%), pemakaian (GWh/tahun); tabel 53: GWh per 1% kepemilikan */
const MILIK = [69, 69, 100, 93, 64, 5, 20, 29, 70, 35], GWH = [15057, 14354, 13112, 6378, 5153, 5057, 2420, 1066, 1063, 961], PER1 = [218, 209, 131, 68, 80, 958, 119, 37, 15, 28];
simpan("clasp", { sumber: "CLASP, Indonesia Residential End-Use Survey (2020)", url: "https://www.clasp.ngo/wp-content/uploads/2021/01/Indonesia-Residential-End-Use-Survey.pdf", lisensi: "Lisensi pakai ulang tidak dinyatakan; hanya angka ringkas dengan atribusi", periode: "2019", catatan: "Pemakaian adalah taksiran dari survei (daya, jam pakai, faktor koreksi), bukan pengukuran meter." }, {
  alat: ALAT.map((k, i) => ({ k, milik: MILIK[i], gwh: GWH[i], per1: PER1[i] })),
  /* tabel 54: porsi tiap alat dalam pemakaian pada empat rentang jam (%): 00-04, 05-08, 09-16, 17-23 */
  jam: { penanak: [8, 33, 35, 16], kulkas: [27, 21, 26, 17], lampu: [32, 13, 2, 31], tv: [1, 7, 11, 14], kipas: [9, 5, 8, 8], ac: [15, 4, 4, 9], dispenser: [5, 4, 4, 3] },
  /* gambar 54 dan teksnya: beban taksiran 42 alat (MW) */
  beban: { dasar: 6000, pagi: 8000, siang: 6500, malam: 11600 },
  /* tabel 30: umur kulkas 1..10 tahun dan lebih (% stok) */
  umurKulkas: [7, 11, 16, 10, 19, 9, 5, 5, 2, 7, 8],
  /* tabel 35: daya kipas angin (% unit) */
  dayaKipas: [["<30 W", 20], ["30-39 W", 13], ["40-49 W", 10], ["50-59 W", 12], ["60-79 W", 37], ["80-100 W", 6], [">100 W", 2]],
  /* tabel 41: stok AC (juta unit) */
  ac: { standar: 2.15, inverter: 0.21, lain: 1.65 },
  /* bagian 4.2.3: jenis lampu (juta unit) */
  lampu: { led: 183, cfl: 145, pijar: 21 },
});

const ASEAN = { IDN: 1, VNM: 1, THA: 1, PHL: 1, MYS: 1, KHM: 1, LAO: 1, MMR: 1, IND: 1, CHN: 1 };
const wb = (kode) => Object.fromEntries(Object.keys(ASEAN).map((c) => [c, json(`wb_${kode}.json`)[1].filter((x) => x.countryiso3code === c && x.value != null).map((x) => [+x.date, +x.value.toFixed(1)]).toSorted((a, z) => a[0] - z[0])]).filter(([, v]) => v.length));
simpan("usaha", { sumber: "World Bank Enterprise Surveys (lewat API Bank Dunia)", url: "https://www.enterprisesurveys.org/", lisensi: "CC BY 4.0", periode: "2009-2025", catatan: "Survei perusahaan formal; tahun survei berbeda antarnegara." },
  { padam: wb("IC.ELC.OUTG.ZS"), genset: wb("IC.FRM.INFRA.IN9") });

const kecil = Object.fromEntries(["Indonesia", "Malaysia"].map((neg) => [neg, json("sdg_NV_IND_SSIS.json").data.filter((x) => x.geoAreaName === neg).map((x) => [+x.timePeriodStart, +x.value])]));
simpan("kecil", { sumber: "UN SDG Global Database, seri NV_IND_SSIS", url: "https://unstats.un.org/sdgs/dataportal", lisensi: "Data PBB; bebas dipakai dengan atribusi", periode: "2005-2022", catatan: "Porsi industri skala kecil dalam nilai tambah industri pengolahan." }, { kecil });

const un = baca("un.csv").trim().split("\n").map((l) => l.split(","));
const jasa = Object.fromEntries(un.filter((r) => r[1] === "360" && r[3] === "B49_1235" && r[5] === "2022").map((r) => [r[2], Math.round(+r[6])]));
simpan("jasa", { sumber: "UNdata, neraca energi (UNSD), sektor perdagangan dan jasa publik", url: "https://data.un.org/", lisensi: "Data PBB; bebas dipakai dengan atribusi", periode: "2022", catatan: "Terajoule. Indonesia." }, { jasa });
