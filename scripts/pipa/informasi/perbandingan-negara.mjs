/* node scripts/pipa/informasi/perbandingan-negara.mjs <folder berisi ember.csv (Ember yearly full release) dan wb_NY.GDP.PCAP.CD.json (API Bank Dunia)> */
import { masukan, csv, angka, negara, tulis } from "./perbandingan-negara_alat.mjs";
const baca = masukan();
const E = new Map(), kode = new Map();
for (const x of csv(baca("ember.csv"))) { E.set(`${x["ISO 3 code"] || x.Area}|${x.Year}|${x["Electricity source"]}`, x); kode.set(x.Area, x["ISO 3 code"]); }
const g = (a, y, s, k = "Generation (TWh)") => angka(E.get(`${a === "DUNIA" ? "World" : a}|${y}|${s}`)?.[k]);
const sh = (a, y, s) => g(a, y, s, "Share of generation (%)");
const ASEAN = ["IDN", "VNM", "THA", "MYS", "PHL", "SGP", "MMR", "KHM", "LAO", "BRN"];
const TAHUN = Array.from({ length: 26 }, (_, i) => 2000 + i);
const akhir = (a) => TAHUN.findLast((y) => g(a, y, "Total generation") !== null);
const bulat = (x, d = 1) => (x === null || !Number.isFinite(x) ? null : Number(x.toFixed(d)));
const jml = (a, y, ss, k) => ss.reduce((t, s) => t + (g(a, y, s, k) ?? 0), 0);
const lain = ["Bioenergy", "Other renewables"];

const vietnam = TAHUN.filter((y) => y >= 2012 && sh("VNM", y, "Solar") !== null || y >= 2012 && sh("VNM", y, "Coal") !== null)
  .map((y) => ({ label: String(y), surya: sh("VNM", y, "Solar") ?? 0, batubara: sh("VNM", y, "Coal"), hidro: sh("VNM", y, "Hydro") }));

const lima = [...ASEAN, "CHN", "IND", "JPN", "DUNIA"].flatMap((a) => {
  const t = (p) => TAHUN.find((y) => (sh(a, y, "Solar") ?? -1) >= p), s1 = t(1), s5 = t(5);
  return s1 && s5 ? [{ label: negara(a), s1, s5 }] : [];
});

const semuaTahun = ["AUS", "BRA", "CAN", "CHN", "DEU", "FRA", "GBR", "IND", "IDN", "ITA", "JPN", "KOR", "MEX", "RUS", "SAU", "TUR", "USA", "ZAF", "ARG", "VNM", "THA", "MYS", "PHL", "SGP", "MMR", "KHM", "LAO", "BRN", "PAK", "BGD"];
const wb = JSON.parse(baca("wb_NY.GDP.PCAP.CD.json"));
const pdbBaris = (Array.isArray(wb) ? wb[1] : wb.data);
const pdb = semuaTahun.flatMap((a) => {
  const p = pdbBaris.find((r) => r.countryiso3code === a && r.date === "2024" && r.value !== null), y = sh(a, 2024, "Solar");
  return p && y !== null ? [{ label: negara(a), x: Math.round(p.value), y, ri: a === "IDN" }] : [];
});

const bersih = ASEAN.flatMap((a) => {
  const d = [g(a, 2024, "Demand"), g(a, 2019, "Demand")], c = [g(a, 2024, "Clean"), g(a, 2019, "Clean")];
  return [...d, ...c].includes(null) ? [] : [{ label: negara(a), permintaan: bulat(d[0] - d[1]), bersih: bulat(c[0] - c[1]) }];
});

const puncak = semuaTahun.flatMap((a) => {
  const d = TAHUN.map((y) => [y, g(a, y, "Coal")]).filter((r) => r[1] !== null), t = akhir(a), kini = g(a, t, "Coal");
  if (!d.length || kini === null) return [];
  const [y, m] = d.reduce((x, r) => (r[1] > x[1] ? r : x));
  return y <= t - 3 && m >= 10 ? [{ label: negara(a), turun: bulat((1 - kini / m) * 100), tahun: y, puncak: bulat(m), kini: bulat(kini), akhir: t }] : [];
}).toSorted((a, b) => b.turun - a.turun).slice(0, 14);

const SUMBER_GANTI = [["gas", { id: "Gas", en: "Gas", zh: "天然气" }, ["Gas"]], ["angin", { id: "Angin", en: "Wind", zh: "风电" }, ["Wind"]], ["surya", { id: "Surya", en: "Solar", zh: "太阳能" }, ["Solar"]], ["hidro", { id: "Hidro", en: "Hydro", zh: "水电" }, ["Hydro"]], ["nuklir", { id: "Nuklir", en: "Nuclear", zh: "核电" }, ["Nuclear"]], ["bio", { id: "Bioenergi", en: "Bioenergy", zh: "生物质" }, ["Bioenergy"]]];
const turunBara = semuaTahun.flatMap((a) => { const x = sh(a, 2015, "Coal"), z = sh(a, 2024, "Coal"); return x === null || z === null ? [] : [[a, z - x]]; }).toSorted((p, q) => p[1] - q[1]).slice(0, 6);
const ganti = turunBara.flatMap(([a]) => SUMBER_GANTI.map(([, kolom, [s]]) => ({ label: negara(a), kolom, v: bulat((sh(a, 2024, s) ?? 0) - (sh(a, 2015, s) ?? 0)) })));

const tumbuh = TAHUN.filter((y) => y >= 2015).map((y) => {
  const r = { label: String(y) };
  for (const a of ["IDN", "VNM", "IND", "PHL", "CHN"]) { const v = g(a, y, "Demand"), d = g(a, 2015, "Demand"); r[a] = v === null || d === null ? null : bulat((v / d) * 100); }
  return r;
}).filter((r) => r.IDN !== null);

const porsi = ["IDN", "VNM", "THA", "MYS", "PHL", "SGP", "MMR", "LAO"].map((a) => {
  const t = 2024;
  return { label: negara(a), bara: bulat(g(a, t, "Coal") ?? 0), gas: bulat(g(a, t, "Gas") ?? 0), hidro: bulat(g(a, t, "Hydro") ?? 0), surya: bulat(jml(a, t, ["Solar", "Wind"])), lain: bulat(jml(a, t, lain)), minyak: bulat(g(a, t, "Other fossil") ?? 0) };
}).toSorted((x, y) => (y.bara + y.gas + y.hidro + y.surya + y.lain + y.minyak) - (x.bara + x.gas + x.hidro + x.surya + x.lain + x.minyak));

const fk = ["IDN", "CHN", "IND", "JPN", "KOR", "VNM", "THA", "MYS", "PHL", "PAK", "BGD", "KHM", "LAO"].flatMap((a) => {
  const t = 2024, gen = g(a, t, "Coal"), cap = g(a, t, "Coal", "Capacity (GW)");
  return gen && cap ? [{ label: negara(a), v: bulat((gen * 1000 * 100) / (cap * 8784)), ri: a === "IDN" }] : [];
}).toSorted((p, q) => q.v - p.v);

const sebaran = TAHUN.flatMap((y) => {
  const v = ASEAN.map((a) => sh(a, y, "Fossil")).filter((x) => x !== null), i = sh("IDN", y, "Fossil");
  return v.length >= 9 && i !== null ? [{ label: String(y), a: bulat(Math.min(...v)), b: bulat(Math.max(...v)), t: bulat(i), n: v.length }] : [];
}).filter((r) => r.label % 4 === 0);

const emisi = ASEAN.flatMap((a) => { const v = g(a, 2024, "Total generation", "Emissions (MtCO2e)"); return v ? [{ label: negara(a), v }] : []; }).toSorted((p, q) => q.v - p.v);
const emisiAsean = [...emisi.slice(0, 5).map((r) => ({ ...r, v: bulat(r.v) })), { label: { id: "Negara ASEAN lain", en: "Other ASEAN", zh: "东盟其他国家" }, v: bulat(emisi.slice(5).reduce((t, r) => t + r.v, 0)) }];

const d25 = (s) => bulat(g("DUNIA", 2025, s) - g("DUNIA", 2024, s));
const tambah = [[{ id: "Surya", en: "Solar", zh: "太阳能" }, d25("Solar")], [{ id: "Angin", en: "Wind", zh: "风电" }, d25("Wind")], [{ id: "Hidro", en: "Hydro", zh: "水电" }, d25("Hydro")], [{ id: "Nuklir", en: "Nuclear", zh: "核电" }, d25("Nuclear")], [{ id: "Bio, lainnya", en: "Bio, other", zh: "生物质及其他" }, bulat(d25("Bioenergy") + d25("Other renewables"))], [{ id: "Fosil", en: "Fossil", zh: "化石能源" }, d25("Fossil")]].map(([label, v]) => ({ label, v }));
const totalTambah = bulat(tambah.reduce((t, r) => t + r.v, 0));

const mekong = TAHUN.map((y) => ({ label: String(y), VNM: g("VNM", y, "Hydro"), LAO: g("LAO", y, "Hydro"), MMR: g("MMR", y, "Hydro"), KHM: g("KHM", y, "Hydro"), THA: g("THA", y, "Hydro") }));

const semuaNegara = [...E.values()].filter((x) => x["ISO 3 code"] && x["Area type"] !== "Region" && x["Electricity source"] === "Solar");
const lewat = TAHUN.filter((y) => y >= 2012 && y <= 2024).map((y) => ({ label: String(y), v: semuaNegara.filter((x) => x.Year === String(y) && Number(x["Share of generation (%)"]) >= 10).length }));

tulis("perbandingan-negara_ember", { sumber: "Ember, Yearly Electricity Data", url: "https://ember-energy.org/data/yearly-electricity-data/", lisensi: "CC BY 4.0", periode: "2000-2025", catatan: "Agregat olahan dari pembangkitan, kapasitas, dan emisi tahunan per negara. Tahun terakhir tiap negara berbeda; perbandingan lintas negara memakai 2024." },
  { vietnam, lima, bersih, puncak, ganti, tumbuh, porsi, fk, sebaran, emisiAsean, tambah, totalTambah, mekong, lewat });
tulis("perbandingan-negara_pdb", { sumber: "Bank Dunia (PDB per orang) dan Ember (porsi surya)", url: "https://data.worldbank.org/indicator/NY.GDP.PCAP.CD", lisensi: "CC BY 4.0", periode: "2024", catatan: "PDB per orang dalam dolar AS berjalan; porsi surya dari pembangkitan listrik." }, { pdb });
