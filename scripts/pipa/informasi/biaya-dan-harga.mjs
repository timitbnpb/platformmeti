// Olahan kartu info tema biaya-dan-harga -> public/data/informasi/biaya-dan-harga-*.json
// Pakai: node scripts/pipa/informasi/biaya-dan-harga.mjs <folder-masukan>
// Isi folder masukan (data tak tepercaya, hanya dibaca):
//   atb.csv        https://oedi-data-lake.s3.amazonaws.com/ATB/electricity/csv/2024/v4.0.0/ATBe.csv
//   daily.csv, monthly.csv  https://files.ember-energy.org/public-downloads/price/outputs/european_wholesale_electricity_price_data_{daily,monthly}.csv
//   ember.csv      Yearly electricity data, https://ember-energy.org/data/yearly-electricity-data/
// BPP diambil dari data/peluang/bpp.json di repo.
import fs from "node:fs";
import readline from "node:readline";

const M = process.argv[2];
if (!M) throw new Error("pakai: node biaya-dan-harga.mjs <folder-masukan>");
const AKAR = new URL("../../../", import.meta.url), KELUAR = new URL("public/data/informasi/", AKAR);
const bulat = (x, d = 1) => +x.toFixed(d);
const tulis = (nama, meta, isi) => fs.writeFileSync(new URL(`biaya-dan-harga-${nama}.json`, KELUAR), JSON.stringify({ meta: { diakses: "2026-12-25", ...meta }, ...isi }) + "\n");
/* CSV dengan tanda kutip (tanpa baris ganda dalam sel). */
const pecah = (s) => { const o = []; let x = "", q = false; for (let i = 0; i < s.length; i++) { const c = s[i]; if (q) { if (c !== '"') x += c; else if (s[i + 1] === '"') { x += c; i++; } else q = false; } else if (c === '"') q = true; else if (c === ",") { o.push(x); x = ""; } else x += c; } o.push(x); return o; };
async function* csv(berkas) {
  let h;
  for await (const l of readline.createInterface({ input: fs.createReadStream(`${M}/${berkas}`), crlfDelay: Infinity })) {
    const a = pecah(l);
    if (!h) h = a; else yield Object.fromEntries(h.map((k, i) => [k, a[i]]));
  }
}

/* ATB 2024 */
const PAR = { LCOE: "lcoe", CAPEX: "capex", OCC: "occ", GCC: "gcc", CFC: "cfc", "Fixed O&M": "fom", "Variable O&M": "vom", CF: "cf", FCR: "fcr", "Heat Rate": "hr", "Additional OCC": "tambah", "WACC Real": "wacc", "Debt Fraction": "utang", "Interest Rate Nominal": "bunga", "Rate of Return on Equity Nominal": "ekuitas" };
/* techdetail wakil bila ATB tidak menandai bawaan */
const WAKIL = { NaturalGas_FE: "NG 2-on-1 Combined Cycle (H-Frame)", Coal_FE: "Coal-new", Coal_Retrofits: "" };
const B = new Map(); // tek|detail|kasus|skenario|crp|tahun -> {par: nilai}
const BAWAAN = {};
for await (const r of csv("atb.csv")) {
  const p = PAR[r.core_metric_parameter];
  if (!p || r.value === "") continue;
  /* PLTS+baterai punya dua kasus kredit pajak (ITC, PTC + ITC): dipilih PTC + ITC, bukan "baris terakhir" */
  if (r.technology === "Utility-Scale PV-Plus-Battery" && r.core_metric_case === "Market" && r.tax_credit_case === "ITC") continue;
  if (r.default === "1" && r.techdetail !== "*") (BAWAAN[r.technology] ??= new Set()).add(r.techdetail);
  const k = [r.technology, r.techdetail, r.core_metric_case, r.scenario, r.crpyears, r.core_metric_variable].join("|");
  const o = B.get(k) ?? B.set(k, {}).get(k);
  o[p] = +r.value;
}
/* Nilai satu teknologi: baris teknis techdetail bawaan, dilengkapi baris umum (*) untuk pembiayaan. */
function v(tek, par, { detail, kasus = "R&D", sk = "Moderate", crp = "30", t = "2030" } = {}) {
  const d = detail ?? WAKIL[tek] ?? [...(BAWAAN[tek] ?? [])][0];
  for (const dd of [d, "*"]) for (const s of [sk, "*"]) { const x = B.get([tek, dd, kasus, s, crp, t].join("|"))?.[par]; if (x !== undefined) return x; }
  return null;
}
const TEK = ["UtilityPV", "CommPV", "ResPV", "LandbasedWind", "OffShoreWind", "DistributedWind", "Hydropower", "Geothermal", "Biopower", "Nuclear", "Coal_FE", "NaturalGas_FE", "CSP", "Utility-Scale PV-Plus-Battery", "Utility-Scale Battery Storage", "Pumped Storage Hydropower"];
const rapi = (x, d = 2) => (x === null ? null : bulat(x, d));
const teks = {};
for (const t of TEK) {
  teks[t] = {};
  for (const p of ["lcoe", "capex", "occ", "gcc", "cfc", "fom", "vom", "cf", "fcr", "hr"]) teks[t][p] = rapi(v(t, p), p === "cf" || p === "fcr" ? 4 : 2);
  for (const p of ["wacc", "utang", "bunga", "ekuitas"]) teks[t][p] = rapi(v(t, p, { kasus: "Market" }), 4);
  teks[t].lcoe20 = rapi(v(t, "lcoe", { crp: "20" }));
}
const TAHUN = ["2025", "2030", "2035", "2040", "2045", "2050"];
const lcoeTahun = Object.fromEntries(TEK.filter((t) => v(t, "lcoe") !== null).map((t) => [t, TAHUN.map((th) => rapi(v(t, "lcoe", { t: th })))]));
const rentang = Object.fromEntries(Object.keys(lcoeTahun).map((t) => [t, ["Advanced", "Moderate", "Conservative"].map((sk) => rapi(v(t, "lcoe", { sk, t: "2050" })))]));
const waccSurya = ["2025", "2030", "2035", "2040", "2045", "2050"].map((t) => ({ t: +t, market: rapi(v("UtilityPV", "wacc", { kasus: "Market", t }), 4), rd: rapi(v("UtilityPV", "wacc", { t }), 4) }));
const kelas = (tek, daftar) => daftar.map(([d, nama]) => ({ k: nama, lcoe: rapi(v(tek, "lcoe", { detail: d })), capex: rapi(v(tek, "capex", { detail: d })), cf: rapi(v(tek, "cf", { detail: d }), 4) })).filter((x) => x.lcoe !== null);
const urut = (a, b, pre) => Array.from({ length: b - a + 1 }, (_, i) => [`${pre}${a + i}`, a + i]);
const ccs = [["Coal_FE", "Coal-new", "Coal-95%-CCS"], ["NaturalGas_FE", "NG 2-on-1 Combined Cycle (F-Frame)", "NG 2-on-1 Combined Cycle (F-Frame) 95% CCS"], ["NaturalGas_FE", "NG 2-on-1 Combined Cycle (H-Frame)", "NG 2-on-1 Combined Cycle (H-Frame) 95% CCS"], ["NaturalGas_FE", "NG 1-on-1 Combined Cycle (H-Frame)", "NG 1-on-1 Combined Cycle (H-Frame) 95% CCS"]]
  .map(([t, a, b]) => ({ tek: t, detail: a, tanpa: rapi(v(t, "capex", { detail: a })), dengan: rapi(v(t, "capex", { detail: b })) }));
const retrofit = [["Coal_Retrofits", "", "Coal_FE", "Coal-95%-CCS"], ["NaturalGas_Retrofits", "F-Frame CC 95%-CCS", "NaturalGas_FE", "NG 2-on-1 Combined Cycle (F-Frame) 95% CCS"], ["NaturalGas_Retrofits", "H-Frame CC 95%-CCS", "NaturalGas_FE", "NG 2-on-1 Combined Cycle (H-Frame) 95% CCS"]]
  .map(([rt, rd, t, d]) => ({ tek: rt, detail: rd, retrofit: rapi(v(rt, "tambah", { detail: rd })), baru: rapi(v(t, "occ", { detail: d })) }));
const panasbumi = [["HydroFlash", "hf"], ["HydroBinary", "hb"], ["NFEGSFlash", "nf"], ["NFEGSBinary", "nb"], ["DeepEGSFlash", "df"], ["DeepEGSBinary", "db"]].map(([d, k]) => ({ k, lcoe: rapi(v("Geothermal", "lcoe", { detail: d })) }));
tulis("atb", {
  sumber: "Annual Technology Baseline 2024 (ATBe), NREL (kini National Laboratory of the Rockies)", url: "https://atb.nlr.gov/electricity/2024/data", lisensi: "Data terbuka NREL/OEDI, atribusi", periode: "2025-2050",
  catatan: "Asumsi untuk Amerika Serikat, skenario Moderate, dolar 2022, bukan hasil pengukuran dan bukan angka Indonesia. Biaya memakai kasus R&D (tanpa kredit pajak), masa pengembalian modal 30 tahun; parameter pendanaan memakai kasus Market. Teknologi memakai rincian bawaan ATB (gas: siklus gabungan 2-on-1 H-Frame).",
}, {
  tek: teks, tahun: TAHUN.map(Number), lcoeTahun, rentang, waccSurya,
  angin: kelas("LandbasedWind", urut(1, 10, "Class")), surya: kelas("UtilityPV", urut(1, 10, "Class")), lepas: kelas("OffShoreWind", urut(1, 14, "Class")),
  hidro: kelas("Hydropower", [...urut(1, 8, "NPD").map(([d, i]) => [d, `NPD ${i}`]), ...urut(1, 4, "NSD").map(([d, i]) => [d, `NSD ${i}`])]),
  panasbumi, ccs, retrofit,
  /* ATB menandai keempat skala angin terdistribusi sebagai bawaan; ditulis satu per satu */
  kecil: ["Residential", "Commercial", "Midsize", "Large"].map((k) => ({ k, capex: rapi(v("DistributedWind", "capex", { detail: `${k}ScaleClass7` })) })),
});

/* Harga grosir Eropa (Ember) */
const rerata = (a) => a.reduce((s, x) => s + x, 0) / a.length;
{
  const tahunan = {}, bulanNegara = {};
  for await (const r of csv("monthly.csv")) {
    const y = r.Date.slice(0, 4), m = +r.Date.slice(5, 7);
    if (y >= "2026") continue;
    ((tahunan[y] ??= {})[r.Country] ??= []).push(+r["Price (EUR/MWhe)"]);
    ((bulanNegara[`${y}-${m}`] ??= [])).push(+r["Price (EUR/MWhe)"]);
  }
  const negara2025 = Object.entries(tahunan["2025"]).filter(([, a]) => a.length === 12).map(([k, a]) => ({ k, v: bulat(rerata(a)) })).toSorted((a, b) => b.v - a.v);
  const harian = {};
  /* Berkas sumber kadang memuat dua baris untuk satu tanggal (pergantian jam); dirata-ratakan. */
  for await (const r of csv("daily.csv")) if (r.Date.startsWith("2025")) (((harian[r.Country] ??= {})[r.Date] ??= [])).push(+r["Price (EUR/MWhe)"]);
  for (const k in harian) harian[k] = Object.keys(harian[k]).toSorted().map((d) => rerata(harian[k][d]));
  const gejolak = Object.entries(harian).filter(([, a]) => a.length >= 360).map(([k, a]) => { const m = rerata(a); const d = a.slice(1).map((x, i) => Math.abs(x - a[i])); return { k, sb: bulat(Math.sqrt(rerata(a.map((x) => (x - m) ** 2)))), loncat: bulat(rerata(d)), rata: bulat(m), hari: a.length }; }).toSorted((a, b) => b.loncat - a.loncat);
  const panas = [];
  for (let y = 2019; y <= 2025; y++) for (let m = 1; m <= 12; m++) { const a = bulanNegara[`${y}-${m}`]; panas.push({ t: y, b: m, v: bulat(rerata(a)), n: a.length }); }
  tulis("eropa", { sumber: "Ember, European wholesale electricity price data", url: "https://ember-energy.org/data/european-wholesale-electricity-price-data/", lisensi: "CC BY 4.0 (Ember), atribusi", periode: "2019-2025",
    catatan: "Harga pasar sehari sebelumnya (day-ahead), EUR/MWh. Rata-rata tahunan dan bulanan lintas negara dihitung sederhana (tidak ditimbang pemakaian). Tahun 2026 belum lengkap dan tidak dipakai." },
    { negara2025, gejolak, panas });
}

/* Harga modul vs kapasitas surya dunia */
{
  const H = JSON.parse(fs.readFileSync(new URL("public/data/harga_komponen.json", AKAR), "utf8"));
  const modul = new Map(H.deret.find((d) => d.id === "modul").titik.map((p) => [p.x, p.y]));
  const titik = [];
  for await (const r of csv("ember.csv")) if (r.Area === "World" && r["Electricity source"] === "Solar" && modul.has(+r.Year) && +r["Capacity (GW)"] > 0) titik.push({ t: +r.Year, gw: +r["Capacity (GW)"], usd: modul.get(+r.Year) });
  tulis("belajar", { sumber: "Ember (kapasitas surya dunia) dan IRENA lewat Our World in Data (harga modul)", url: "https://ember-energy.org/data/yearly-electricity-data/", lisensi: "CC BY 4.0 (Ember, OWID); data harga asal IRENA, atribusi, nonkomersial", periode: `${titik[0].t}-${titik.at(-1).t}`,
    catatan: "Kapasitas terpasang surya dunia akhir tahun (GW) dan harga rata-rata modul (USD/W, dolar konstan 2025). Harga modul dari data komponen di situs ini." }, { titik });
}

/* BPP: sub-sistem lawan sistem induknya (provinsi sama, tingkat "sistem") */
{
  const S = JSON.parse(fs.readFileSync(new URL("data/peluang/bpp.json", AKAR), "utf8")), T = S.tahun["2020"];
  const rp = new Map(T.baris.map((x) => [x.kunci, x.rp_kwh]));
  const pasangan = Object.entries(S.sistem).filter(([, s]) => s.tingkat === "sub").flatMap(([k, s]) => {
    const induk = S.utama_provinsi[s.provinsi[0]];
    return rp.has(k) && rp.has(induk) ? [{ nama: s.nama, induk: S.sistem[induk].nama.split(" (")[0], sub: rp.get(k), pokok: rp.get(induk) }] : [];
  }).toSorted((a, b) => b.sub / b.pokok - a.sub / a.pokok);
  tulis("bpp", { sumber: "Kementerian ESDM, Kepmen 169.K/HK.02/MEM.M/2021 (BPP Pembangkitan PLN 2020)", url: "https://jdih.esdm.go.id", lisensi: "Keputusan menteri (tanpa lisensi terbuka terbaca); hanya angka ringkas beratribusi", periode: "2020",
    catatan: "Cuplikan: sepuluh sub-sistem dengan rasio tertinggi terhadap sistem induk provinsinya; jumlah pasangan yang bisa dibandingkan dicatat di medan jumlah." }, { jumlah: pasangan.length, atas: pasangan.filter((p) => p.sub > p.pokok).length, pasangan: pasangan.slice(0, 10) });
}
