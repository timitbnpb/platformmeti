/* Panen ringkas untuk "Seribu informasi": API publik tanpa kunci -> data/informasi/<nama>.json (hanya baris yang dipakai bangun.mjs).
   Permintaan tidak memuat identitas pemilik. Pakai: node scripts/pipa/informasi/ambil.mjs */
import { writeFileSync, mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";

const KE = fileURLToPath(new URL("../../../data/informasi/", import.meta.url));
const tgl = new Date().toISOString().slice(0, 10);
const teks = async (u) => { const r = await fetch(u, { headers: { "user-agent": "data-client/1.0" } }); if (!r.ok) throw new Error(r.status + " " + u); return r.text(); };
const json = async (u) => JSON.parse(await teks(u));
/* CSV sederhana: kutip ganda dan koma di dalam kutip */
const csv = (s) => {
  const [h, ...rows] = s.trim().split(/\r?\n/).map((l) => [...l.matchAll(/("(?:[^"]|"")*"|[^,]*)(,|$)/g)].slice(0, -1).map((m) => m[1].replace(/^"|"$/g, "").replace(/""/g, '"')));
  return rows.map((r) => Object.fromEntries(h.map((k, i) => [k, r[i] ?? ""])));
};
const angka = (v) => (v === "" || v == null ? null : Number(v));
const simpan = (nama, url, lisensi, data) => { writeFileSync(KE + nama + ".json", JSON.stringify({ tanggal: tgl, url, lisensi, data }) + "\n"); console.log(nama, JSON.stringify(data).length); };
mkdirSync(KE, { recursive: true });

const ASEAN = ["IDN", "VNM", "THA", "MYS", "PHL", "SGP", "MMR", "KHM", "LAO", "BRN"];

/* World Bank */
for (const [nama, ind, lis] of [["kurs", "PA.NUS.FCRF"], ["masak_desa", "EG.CFT.ACCS.RU.ZS"], ["masak_kota", "EG.CFT.ACCS.UR.ZS"], ["masak", "EG.CFT.ACCS.ZS"]]) {
  const u = `https://api.worldbank.org/v2/country/IDN/indicator/${ind}?format=json&per_page=80`;
  const d = (await json(u))[1].filter((x) => x.value != null).map((x) => [Number(x.date), x.value]).sort((a, b) => a[0] - b[0]);
  simpan("wb_" + nama, u, lis ?? "CC BY 4.0 (World Bank Open Data)", d);
}

/* Our World in Data (asal Ember, GCP, Climate Watch); disaring ke negara ASEAN, tahun >= 2000 */
const owid = async (slug, q = "?csvType=full") => { const u = `https://ourworldindata.org/grapher/${slug}.csv${q}`; return [u, csv(await teks(u))]; };
for (const [nama, slug, neg] of [["listrik_sumber", "electricity-production-by-source", ASEAN], ["porsi_sumber", "share-elec-by-source", ASEAN], ["intensitas", "carbon-intensity-electricity", ASEAN], ["emisi_bahan", "co2-emissions-by-fuel-line", ["IDN"]], ["ghg_sektor", "ghg-emissions-by-sector", ["IDN"]]]) {
  const [u, rows] = await owid(slug, "?csvType=full&useColumnShortNames=false");
  const d = rows.filter((r) => neg.includes(r.Code) && Number(r.Year) >= 2000).map((r) => { const { Entity, Code, Year, ...v } = r; return { n: Code, t: Number(Year), v: Object.fromEntries(Object.entries(v).map(([k, x]) => [k, angka(x)]).filter(([, x]) => x != null)) }; });
  simpan("owid_" + nama, u, "CC BY 4.0 (Our World in Data; asal Ember, Global Carbon Project, Climate Watch)", d);
}
{
  const [u, rows] = await owid("death-rates-from-energy-production-per-twh");
  simpan("owid_kematian", u, "CC BY 4.0 (Our World in Data)", rows.map((r) => [r.Entity, Number(r.Year), Number(r["Deaths per terawatt-hour of energy production"])]));
}

/* ILOSTAT: hanya IDN, total dua jenis kelamin, sektor ISIC4 */
for (const id of ["EMP_TEMP_SEX_ECO_NB_A", "EAR_EMTA_SEX_ECO_NB_A", "EMP_TEMP_SEX_AGE_ECO_NB_A"]) {
  const u = `https://rplumber.ilo.org/data/indicator/?id=${id}&ref_area=IDN&format=.csv`;
  const d = csv(await teks(u)).filter((r) => r.sex === "SEX_T" && /ECO_ISIC4_[A-Z]$|ECO_ISIC4_TOTAL$/.test(r.classif1 + (r.classif2 ?? "")) || (r.sex === "SEX_T" && /ECO_ISIC4_[A-Z]$/.test(r.classif2 ?? "")))
    .filter((r) => Number(r.time) >= 2010).map((r) => ({ a: r.classif1, b: r.classif2 ?? "", t: Number(r.time), v: angka(r.obs_value) })).filter((r) => r.v != null);
  simpan("ilo_" + id.toLowerCase(), u, "CC BY 4.0 (ILOSTAT)", d);
}

/* WHO GHO */
for (const [nama, id] of [["juta", "PHE_HHAIR_POP_POLLUTING_FUELS"], ["bahan", "PHE_HHAIR_PROP_POP_CATEGORY_FUELS"]]) {
  const u = `https://ghoapi.azureedge.net/api/${id}?$filter=SpatialDim%20eq%20%27IDN%27`;
  simpan("who_" + nama, u, "CC BY-NC-SA 3.0 IGO (WHO), dipakai sebagai olahan beratribusi", (await json(u)).value.filter((x) => x.TimeDim >= 2000).map((x) => ({ d: x.Dim1, b: x.Dim2, t: x.TimeDim, v: x.NumericValue })));
}

/* UNSD SDG: subsidi bahan bakar fosil per orang */
{
  const u = "https://unstats.un.org/sdgs/UNSDGAPIV5/v1/sdg/Series/Data?seriesCode=ER_FFS_CMPT_PC_CD&areaCode=360&pageSize=500";
  simpan("sdg_subsidi", u, "UN SDG Global Database, atribusi UNSD", (await json(u)).data.map((r) => [r.timePeriodStart, Number(r.value)]).sort((a, b) => a[0] - b[0]));
}

/* Green Climate Fund: proyek yang menyentuh ASEAN */
{
  const u = "https://api.gcfund.org/v1/projects";
  const NEG = new Set(ASEAN);
  const d = (await json(u)).filter((p) => !p.DateCancelled && p.Countries.some((c) => NEG.has(c.ISO3))).map((p) => ({
    ref: p.ApprovedRef, nama: p.ProjectName, url: p.ProjectURL, gcf: p.TotalGCFFunding, ko: p.TotalCoFinancing,
    energi: Number.parseFloat(p.ResultAreas?.find((a) => a.Area === "Energy generation and access")?.Value ?? "0") || 0,
    cair: (p.Disbursements ?? []).reduce((a, x) => a + (x.AmountDisbursedUSDeq ?? 0), 0), jumlahNegara: p.Countries.length,
    negara: p.Countries.filter((c) => NEG.has(c.ISO3)).map((c) => [c.ISO3, c.Financing?.reduce((a, f) => a + (f.GCF ?? 0), 0) ?? 0]),
  }));
  simpan("gcf", u, "Data terbuka Green Climate Fund, atribusi GCF", d);
}

/* Ember, ekspor teknologi bersih Tiongkok: Indonesia bulanan + ASEAN per tahun */
{
  const u = "https://files.ember-energy.org/public-downloads/customs/outputs/clean_tech_exports_full_release_monthly.csv";
  const NAMA = ["Indonesia", "Viet Nam", "Vietnam", "Thailand", "Malaysia", "Philippines", "Singapore", "Myanmar", "Cambodia", "Laos", "Lao PDR", "Brunei", "Brunei Darussalam"];
  const d = csv(await teks(u)).filter((r) => NAMA.includes(r.Area) && r.Date >= "2023-01-01").map((r) => ({ n: r.Area, t: r.Date.slice(0, 7), k: r["Commodity category"], v: angka(r["Amount (USD)"]) }));
  simpan("ember_ekspor", u, "CC BY 4.0 (Ember)", d);
}

/* UN Comtrade preview: hanya pangsa dan harga per kg olahan, beratribusi */
for (const [nama, kode] of [["silikon", "280461"], ["trafo", "850422,850423,850440"], ["modul", "854143"]]) {
  const u = `https://comtradeapi.un.org/public/v1/preview/C/A/HS?reporterCode=360&period=2025&cmdCode=${kode}&flowCode=M&includeDesc=true`;
  const d = (await json(u)).data.filter((r) => r.partnerCode !== 0 && r.partner2Code === 0 && r.motCode === 0 && r.customsCode === "C00").map((r) => ({ n: r.partnerDesc, iso: r.partnerISO, hs: r.cmdCode, usd: r.primaryValue, kg: r.netWgt }));
  simpan("comtrade_" + nama, u, "UN Comtrade, hanya olahan beratribusi", d);
  await new Promise((s) => setTimeout(s, 3000));
}
