// Olahan kartu info tema rantai-pasok-dan-perdagangan -> public/data/informasi/rantai-pasok-dan-perdagangan-*.json
// Pakai: node scripts/pipa/informasi/rantai-pasok-dan-perdagangan.mjs <folder-masukan>
// Isi folder masukan (data tak tepercaya, hanya dibaca):
//   comtrade/  ct_*.json dan X_2024_*.json, jawaban https://comtradeapi.un.org/public/v1/preview/C/A/HS
//              ?reporterCode=360&period=<tahun>&cmdCode=<hs>&flowCode=<M|X>&partner2Code=0&motCode=0&customsCode=C00
//   usgs/      mcs.csv, t4.csv, f10.csv dari https://www.sciencebase.gov/catalog/item/696a75d5d4be0228872d3bf8
//   wb/        lpi_{OVRL,CUST,INFR,ITRN,LOGS,TRAC,TIME}.json dan tarif.json dari https://api.worldbank.org/v2/country/<iso>/indicator/<kode>?format=json
//   ember_cleantech.csv  https://files.ember-energy.org/public-downloads/customs/outputs/clean_tech_exports_full_release_monthly.csv
import fs from "node:fs";

const M = process.argv[2];
if (!M) throw new Error("pakai: node rantai-pasok-dan-perdagangan.mjs <folder-masukan>");
const PUB = new URL("../../../public/data/", import.meta.url);
const json = (f) => JSON.parse(fs.readFileSync(`${M}/${f}`, "utf8"));
const bulat = (x, d = 1) => +x.toFixed(d);
const tulis = (nama, meta, isi) => fs.writeFileSync(new URL(`informasi/rantai-pasok-dan-perdagangan-${nama}.json`, PUB), JSON.stringify({ meta: { diakses: "2026-12-25", ...meta }, ...isi }) + "\n");

function csv(teks) {
  const out = []; let r = [], s = "", q = false;
  for (let i = 0; i < teks.length; i++) {
    const c = teks[i];
    if (q) { if (c === '"') { if (teks[i + 1] === '"') { s += c; i++; } else q = false; } else s += c; }
    else if (c === '"') q = true;
    else if (c === ",") { r.push(s); s = ""; }
    else if (c === "\n") { r.push(s.replace(/\r$/, "")); out.push(r); r = []; s = ""; }
    else s += c;
  }
  if (s || r.length) { r.push(s); out.push(r); }
  const [k, ...b] = out;
  return b.map((x) => Object.fromEntries(k.map((n, i) => [n.replace(/^(\uFEFF|ï»¿)/, ""), x[i]])));
}

/* UN Comtrade: hanya agregat olahan (sepuluh mitra terbesar per kode, arah, tahun). */
{
  const mitra = JSON.parse(fs.readFileSync(new URL("dagang_komponen.json", PUB), "utf8")).mitra;
  const iso = new Map(mitra.map((x) => [x.kode, x.iso2.toUpperCase()]));
  for (const [k, v] of [[360, "ID"], [490, "XX"], [251, "FR"], [842, "US"], [699, "IN"], [757, "CH"], [579, "NO"], [12, "DZ"], [418, "LA"], [496, "MN"]]) iso.set(k, v);
  const data = {};
  for (const f of fs.readdirSync(`${M}/comtrade`).toSorted()) {
    const baris = json(`comtrade/${f}`).data;
    if (!baris) continue; // berkas berisi penolakan batas laju
    const g = Map.groupBy(baris, (r) => `${r.flowCode}-${r.cmdCode}-${r.period}`);
    for (const [k, a] of g) {
      const dunia = a.find((r) => r.partnerCode === 0), lain = a.filter((r) => r.partnerCode !== 0);
      const jml = lain.reduce((s, r) => s + r.primaryValue, 0);
      if (!dunia || Math.abs(jml - dunia.primaryValue) > dunia.primaryValue * 0.001 + 1) throw new Error(`${k}: jumlah mitra ${jml} bukan total ${dunia?.primaryValue}`);
      if (new Set(lain.map((r) => r.partnerCode)).size !== lain.length) throw new Error(`${k}: mitra ganda`);
      const isi = (r) => ({ usd: bulat(r.primaryValue / 1e6, 4), t: bulat((r.netWgt || 0) / 1000, 1) });
      data[k] = { ...isi(dunia), mitra: lain.toSorted((x, y) => y.primaryValue - x.primaryValue).slice(0, 10).map((r) => { const kode = iso.get(r.partnerCode); if (!kode) throw new Error(`mitra ${r.partnerCode} tanpa kode negara`); return { k: kode, ...isi(r) }; }) };
    }
  }
  tulis("comtrade", { sumber: "UN Comtrade (pelapor Indonesia), agregat olahan", url: "https://uncomtrade.org/", lisensi: "Data publik UN Comtrade, dikutip dengan atribusi; hanya agregat olahan", periode: "2024-2025", catatan: "usd dalam juta dolar AS (impor CIF, ekspor FOB), t dalam ton berat bersih. M impor, X ekspor. Sepuluh mitra bernilai terbesar per kode HS; total mencakup semua mitra. XX = Asia lain yang tidak dirinci." }, { data });
}

/* Ember: ekspor teknologi bersih Tiongkok menurut tujuan (catatan bea cukai Tiongkok). */
{
  const ASEAN = { "Brunei Darussalam": "BN", Cambodia: "KH", Indonesia: "ID", "Lao PDR": "LA", Malaysia: "MY", Myanmar: "MM", "The Philippines": "PH", Singapore: "SG", "Timor-Leste": "TL", Thailand: "TH", "Viet Nam": "VN" };
  const KAWASAN = { Africa: "Africa", Asia: "Asia", Europe: "Europe", "Latin America and Caribbean": "LatAm", "Middle East": "MiddleEast", "North America": "NorthAmerica", Oceania: "Oceania" };
  const KAT = { "All technologies": "semua", "Solar PV": "surya", Batteries: "baterai", EVs: "ev", Grid: "jaringan", Wind: "angin", "Heating and cooling systems": "termal" };
  const TAHUN = [2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025];
  const th = {};
  for (const r of csv(fs.readFileSync(`${M}/ember_cleantech.csv`, "utf8"))) {
    const a = r["Area type"] === "Region" ? KAWASAN[r.Area] : ASEAN[r.Area], k = KAT[r["Commodity category"]], y = +r.Date.slice(0, 4);
    if (!a || !k || !TAHUN.includes(y)) continue;
    const v = +r["Amount (USD)"] / 1e6;
    ((th[a] ??= {})[k] ??= TAHUN.map(() => 0))[y - 2018] += v;
  }
  for (const a of Object.values(th)) for (const k in a) a[k] = a[k].map((v) => bulat(v, 2));
  tulis("ember", { sumber: "Ember, China's clean technology exports (catatan bea cukai Tiongkok)", url: "https://ember-energy.org/data/china-cleantech-exports-data-explorer/", lisensi: "CC BY 4.0", periode: "2018-2025", catatan: "Juta dolar AS nominal, nilai ekspor yang dicatat bea cukai Tiongkok menurut tujuan; tahun penuh saja. Bisa berbeda dari catatan impor negara tujuan." }, { tahun: TAHUN, area: th });
}

/* USGS Mineral Commodity Summaries 2026. Angka 2025 adalah perkiraan USGS. */
{
  const NEG = { "United States": "US", Australia: "AU", Argentina: "AR", Austria: "AT", Bahrain: "BH", Belgium: "BE", Bolivia: "BO", Brazil: "BR", Bulgaria: "BG", Burma: "MM", Canada: "CA", Chile: "CL", China: "CN", "Congo (Kinshasa)": "CD", Cuba: "CU", France: "FR", Gabon: "GA", Germany: "DE", Ghana: "GH", Guinea: "GN", India: "IN", Indonesia: "ID", Iran: "IR", Jamaica: "JM", Japan: "JP", Kazakhstan: "KZ", "Korea, North": "KP", "Korea, Republic of": "KR", Laos: "LA", Madagascar: "MG", Malaysia: "MY", Mali: "ML", Mexico: "MX", Mozambique: "MZ", "New Caledonia": "NC", Nigeria: "NG", Norway: "NO", "Papua New Guinea": "PG", Peru: "PE", Philippines: "PH", Poland: "PL", Portugal: "PT", Russia: "RU", Rwanda: "RW", "Saudi Arabia": "SA", "South Africa": "ZA", Sweden: "SE", Tanzania: "TZ", Thailand: "TH", Turkey: "TR", Ukraine: "UA", "United Arab Emirates": "AE", Uzbekistan: "UZ", Vietnam: "VN", Zambia: "ZM", Zimbabwe: "ZW", Bhutan: "BT", Iceland: "IS", Spain: "ES", Greece: "GR", Ireland: "IE", Greenland: "GL", "Sri Lanka": "LK" };
  const R = csv(fs.readFileSync(`${M}/usgs/mcs.csv`, "latin1")).filter((r) => r.Section.startsWith("World") && r.Year === "2025");
  const AMBIL = {
    nikel: ["Nickel", "Mine production"], nikel_cad: ["Nickel", "Reserves"], kobalt: ["Cobalt", "Mine production"], kobalt_cad: ["Cobalt", "Reserves"],
    tembaga: ["Copper", "Mine production"], tembaga_murni: ["Copper", "Refinery production"], bauksit_cad: ["Bauxite", "Bauxite reserves"], alumina: ["Alumina", "Alumina, refinery production"],
    silikon: ["Silicon", "Silicon metal"], grafit: ["Graphite (Natural)", "Mine production"], litium: ["Lithium", "Mine production"], litium_cad: ["Lithium", "Reserves"],
    tanah_jarang: ["Rare Earths", "Mine production"], perak: ["Silver", "Mine production"], galium: ["Gallium", "Production capacity"], mangan: ["Manganese", "Mine production"], timah: ["Tin", "Mine production"],
  };
  const data = {};
  for (const [k, [kom, stat]] of Object.entries(AMBIL)) {
    const o = { total: null, n: {} };
    for (const r of R.filter((x) => x.Commodity === kom && (x.Statistics_detail === stat || x.Statistics_detail === `${stat}: rounded`))) {
      if (!/^>?[\d,.]+$/.test(r.Value)) continue; // W, NA, tanda pisah: tidak ada angka
      const v = +r.Value.replace(/[>,]/g, "");
      if (r.Country.startsWith("World total")) o.total = v;
      else if (r.Country !== "Other countries") { const n = /^C.te d/.test(r.Country) ? "CI" : NEG[r.Country]; if (!n) throw new Error(`negara tak dikenal: ${r.Country}`); if (n in o.n) throw new Error(`${k}: ${n} ganda`); o.n[n] = v; }
    }
    if (!o.total || !Object.keys(o.n).length) throw new Error(`${k}: kosong`);
    if (Object.values(o.n).reduce((s, v) => s + v, 0) > o.total * 1.03) throw new Error(`${k}: jumlah negara melebihi total`);
    data[k] = o;
  }
  const larangan = csv(fs.readFileSync(`${M}/usgs/t4.csv`, "utf8")).filter((r) => r.Country).map((r) => [r.Country, r.Control_Type.trim()]);
  const HARGA = { "Lithium, battery-grade lithium carbonate": "litium", "Nickel": "nikel", "Cobalt (U.S. spot cathode)": "kobalt", "Silicon, metal": "silikon", "Graphite, natural, flake": "grafit", "Silver": "perak", "Tin (New York dealer)": "timah", "Copper (LME)": "tembaga", "Aluminum, bauxite": "bauksit", "Manganese": "mangan", "Gallium": "galium", "Germanium, metal": "germanium", "Indium (Rotterdam)": "indium", "Tellurium (U.S.)": "telurium", "Neodymium, oxide": "neodimium", "Dysprosium, oxide": "disprosium" };
  const harga = csv(fs.readFileSync(`${M}/usgs/f10.csv`, "utf8")).flatMap((r) => { const k = HARGA[r.critical_mineral_priced?.trim()]; return k ? [{ k, per_tahun: +r.CAGR_2021_2025 }] : []; });
  if (harga.length !== Object.keys(HARGA).length) throw new Error("harga: mineral tidak lengkap");
  tulis("usgs", { sumber: "USGS Mineral Commodity Summaries 2026 (data release)", url: "https://www.sciencebase.gov/catalog/item/696a75d5d4be0228872d3bf8", lisensi: "Domain publik (pemerintah AS)", periode: "2021-2025", catatan: "Produksi dan cadangan tahun 2025; angka 2025 adalah perkiraan USGS. Satuan per komoditas mengikuti USGS: nikel, kobalt, grafit, litium, tanah jarang, perak, timah dalam ton; tembaga, bauksit, alumina, silikon, mangan dalam ribu ton; galium (kapasitas) dalam kg. Daftar pembatasan ekspor memuat yang berlaku untuk Januari 2026." }, { data, larangan, harga });
}

/* Bank Dunia: LPI dan tarif impor rata-rata tertimbang. */
{
  const seri = (f) => { const o = {}; for (const r of json(`wb/${f}.json`)[1]) if (r.value !== null) (o[r.countryiso3code] ??= {})[r.date] = bulat(r.value, 2); return o; };
  const lpi = Object.fromEntries(["OVRL", "CUST", "INFR", "ITRN", "LOGS", "TRAC", "TIME"].map((k) => [k, seri(`lpi_${k}`)]));
  tulis("bankdunia", { sumber: "World Bank, World Development Indicators: Logistics Performance Index dan tarif impor", url: "https://data.worldbank.org/indicator/LP.LPI.OVRL.XQ", lisensi: "CC BY 4.0", periode: "2007-2022", catatan: "LPI skala 1 (rendah) sampai 5 (tinggi), dari survei pelaku logistik; tahun data 2022 diterbitkan sebagai LPI 2023. Tarif: tarif terpakai rata-rata tertimbang semua barang (TM.TAX.MRCH.WM.AR.ZS), persen." }, { lpi, tarif: seri("tarif") });
}
