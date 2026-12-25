// Olahan kartu info tema teknologi-dan-alat -> public/data/informasi/teknologi_*.json
// Pakai: node scripts/pipa/informasi/teknologi-dan-alat.mjs <folder-masukan>
// Isi folder masukan (data tak tepercaya, hanya dibaca):
//   uswtdb.json  https://energy.usgs.gov/api/uswtdb/v1/turbines?select=case_id,p_year,p_name,t_manu,t_model,t_cap,t_hh,t_rd,t_ttlh,p_tnum,t_offshore,t_retrofit,t_retro_yr
//   eia/         3_1_Generator, 3_3_Solar, 3_4_Energy_Storage .xlsx dari https://www.eia.gov/electricity/data/eia860/ (diambil lewat peramban)
//   atb.csv      https://oedi-data-lake.s3.amazonaws.com/ATB/electricity/csv/2024/v4.0.0/ATBe.csv
//   ember.csv    Yearly electricity data, https://ember-energy.org/data/yearly-electricity-data/
//   hujan/<Kota>.json  NASA POWER temporal/daily/point, PRECTOTCORR, community RE, 2015-01-01 s.d. 2024-12-31
import fs from "node:fs";
import zlib from "node:zlib";
import readline from "node:readline";

const M = process.argv[2];
if (!M) throw new Error("pakai: node teknologi-dan-alat.mjs <folder-masukan>");
const KELUAR = new URL("../../../public/data/informasi/", import.meta.url);
const bulat = (x, d = 1) => +x.toFixed(d);
const jumlah = (a, f) => a.reduce((s, x) => s + (f(x) || 0), 0);
const kuantil = (a, q) => { const s = a.toSorted((x, y) => x - y), i = (s.length - 1) * q, b = Math.floor(i); return s[b] + (s[Math.min(b + 1, s.length - 1)] - s[b]) * (i - b); };
const tulis = (nama, meta, isi) => fs.writeFileSync(new URL(`teknologi_${nama}.json`, KELUAR), JSON.stringify({ meta: { diakses: "2026-12-25", ...meta }, ...isi }) + "\n");

/* Pembaca xlsx kecil (zip + XML), cukup untuk tabel EIA. */
function zip(buf) {
  let e = buf.length - 22;
  while (buf.readUInt32LE(e) !== 0x06054b50) e--;
  const m = new Map();
  for (let p = buf.readUInt32LE(e + 16), n = buf.readUInt16LE(e + 10); n--;) {
    const metode = buf.readUInt16LE(p + 10), pj = buf.readUInt32LE(p + 20), ln = buf.readUInt16LE(p + 28), o = buf.readUInt32LE(p + 42);
    const nama = buf.toString("utf8", p + 46, p + 46 + ln), awal = o + 30 + buf.readUInt16LE(o + 26) + buf.readUInt16LE(o + 28);
    m.set(nama, () => (metode ? zlib.inflateRawSync(buf.subarray(awal, awal + pj)) : buf.subarray(awal, awal + pj)).toString("utf8"));
    p += 46 + ln + buf.readUInt16LE(p + 30) + buf.readUInt16LE(p + 32);
  }
  return m;
}
const teks = (s) => s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&amp;/g, "&");
function xlsx(berkas, lembarKe) {
  const z = zip(fs.readFileSync(`${M}/eia/${berkas}`));
  const ss = [...z.get("xl/sharedStrings.xml")().matchAll(/<si>(.*?)<\/si>/gs)].map((s) => teks([...s[1].matchAll(/<t[^>]*>([^<]*)<\/t>/g)].map((t) => t[1]).join("")));
  const baris = [...z.get(`xl/worksheets/sheet${lembarKe}.xml`)().matchAll(/<row[^>]*>(.*?)<\/row>/gs)].map((r) => {
    const o = {};
    for (const [, kol, atr, isi] of r[1].matchAll(/<c r="([A-Z]+)\d+"([^>]*?)(?:\/>|>(.*?)<\/c>)/gs)) {
      const v = isi?.match(/<v>(.*?)<\/v>/s)?.[1];
      if (v !== undefined) o[kol] = atr.includes('t="s"') ? ss[+v] : teks(v);
    }
    return o;
  });
  const i = baris.findIndex((r) => Object.values(r).includes("Plant Code"));
  const semua = baris.slice(i + 1).map((r) => Object.fromEntries(Object.entries(baris[i]).map(([k, nama]) => [nama, (r[k] ?? "").trim()])));
  /* Lembar Operable EIA (lembar 1) juga memuat unit siaga dan tidak beroperasi: hanya "OP" yang dihitung. */
  return lembarKe === 1 ? semua.filter((r) => r.Status === undefined || r.Status === "OP") : semua;
}
const angka = (s) => (s === "" || s === undefined || !Number.isFinite(+s) ? null : +s);

/* Turbin angin (USWTDB) */
{
  const T = JSON.parse(fs.readFileSync(`${M}/uswtdb.json`, "utf8"));
  const tahun = [];
  for (let y = 2000; y <= 2025; y++) {
    const a = T.filter((t) => t.p_year === y);
    const lengkap = a.filter((t) => t.t_cap > 0 && t.t_rd > 0);
    if (lengkap.length < 100) continue;
    const rata = (f) => { const v = a.map(f).filter((x) => x > 0); return v.length ? bulat(jumlah(v, (x) => x) / v.length) : null; };
    const merek = {};
    for (const t of a) if (t.t_cap > 0) { const k = /^GE( |$)/.test(t.t_manu) ? "GE" : /Siemens|Gamesa/.test(t.t_manu ?? "") ? "Siemens Gamesa" : ["Vestas", "Nordex"].includes(t.t_manu) ? t.t_manu : "lain"; merek[k] = (merek[k] || 0) + t.t_cap / 1000; }
    for (const k in merek) merek[k] = bulat(merek[k]);
    tahun.push({ t: y, n: a.length, mw: rata((t) => t.t_cap / 1000 || 0) && bulat(jumlah(a, (t) => t.t_cap) / a.filter((t) => t.t_cap > 0).length / 1000, 2), menara: rata((t) => t.t_hh), rotor: rata((t) => t.t_rd), spesifik: bulat(jumlah(lengkap, (t) => (t.t_cap * 1000) / (Math.PI * (t.t_rd / 2) ** 2)) / lengkap.length), merek });
  }
  const umur = T.filter((t) => t.t_retrofit === 1 && t.t_retro_yr > t.p_year).map((t) => t.t_retro_yr - t.p_year);
  const kelas = [["1-5", 0, 5], ["6-8", 6, 8], ["9-10", 9, 10], ["11-12", 11, 12], ["13-15", 13, 15], ["16+", 16, 99]];
  tulis("turbin", { sumber: "USGS, LBNL, ACP: US Wind Turbine Database (USWTDB)", url: "https://energy.usgs.gov/uswtdb/data/", lisensi: "Domain publik (pemerintah AS)", periode: "2000-2025", catatan: "Turbin di Amerika Serikat yang tercatat saat diakses; rata-rata per tahun mulai operasi proyek; umur remajakan = tahun remajakan dikurangi tahun proyek. Tahun terakhir belum lengkap: banyak turbin belum tercatat dayanya." },
    { tahun, umur: kelas.map(([k, a, b]) => ({ k, n: umur.filter((u) => u >= a && u <= b).length })), umur_median: kuantil(umur, 0.5), umur_n: umur.length });
}

/* PLTS skala besar, baterai, dan unit pembangkit (EIA-860 2024) */
const META_EIA = { sumber: "U.S. EIA, Form EIA-860 (data 2024)", url: "https://www.eia.gov/electricity/data/eia860/", lisensi: "Domain publik (pemerintah AS)", periode: "2024" };
{
  const P = xlsx("3_3_Solar_Y2024.xlsx", 1).filter((r) => r["Prime Mover"] === "PV");
  const tahun = [];
  for (let y = 2012; y <= 2024; y++) {
    const a = P.filter((r) => +r["Operating Year"] === y && angka(r["Nameplate Capacity (MW)"]) > 0);
    const mw = jumlah(a, (r) => +r["Nameplate Capacity (MW)"]);
    const porsi = (kol) => bulat((jumlah(a.filter((r) => r[kol] === "Y"), (r) => +r["Nameplate Capacity (MW)"]) * 100) / mw);
    const dc = a.filter((r) => angka(r["DC Net Capacity (MW)"]) > 0);
    tahun.push({ t: y, n: a.length, mw: bulat(mw), lacak: porsi("Single-Axis Tracking?"), dwimuka: porsi("Bifacial?"), dcac: bulat(jumlah(dc, (r) => +r["DC Net Capacity (MW)"]) / jumlah(dc, (r) => +r["Nameplate Capacity (MW)"]), 2),
      silikon: porsi("Crystalline Silicon?"), cdte: porsi("Thin-Film (CdTe)?"), median: bulat(kuantil(a.map((r) => +r["Nameplate Capacity (MW)"]), 0.5), 2) });
  }
  tulis("plts", { ...META_EIA, catatan: "Generator PV beroperasi di AS berkapasitas 1 MW ke atas, menurut tahun mulai operasi; porsi ditimbang kapasitas AC; kapasitas yang dipensiunkan tidak ikut." }, { tahun });
}
{
  const B = xlsx("3_4_Energy_Storage_Y2024.xlsx", 1).filter((r) => r["Prime Mover"] === "BA" && angka(r["Nameplate Capacity (MW)"]) > 0);
  const mw = (a) => jumlah(a, (r) => +r["Nameplate Capacity (MW)"]);
  const durasi = [];
  for (let y = 2015; y <= 2024; y++) {
    const a = B.filter((r) => +r["Operating Year"] === y && angka(r["Nameplate Energy Capacity (MWh)"]) > 0);
    durasi.push({ t: y, n: a.length, mw: bulat(mw(a)), jam: bulat(jumlah(a, (r) => +r["Nameplate Energy Capacity (MWh)"]) / mw(a), 2) });
  }
  const guna = ["Arbitrage", "Frequency Regulation", "Excess Wind and Solar Generation", "Ramping / Spinning Reserve", "Co-Located Renewable Firming", "System Peak Shaving", "Voltage or Reactive Power Support", "Load Following"].map((k) => ({ k, persen: bulat((mw(B.filter((r) => r[k] === "Y")) * 100) / mw(B)) }));
  const kimia = {};
  for (const r of B) { const k = r["Storage Technology 1"] || "?"; kimia[k] = (kimia[k] || 0) + +r["Nameplate Capacity (MW)"]; }
  for (const k in kimia) kimia[k] = bulat(kimia[k]);
  tulis("baterai", { ...META_EIA, catatan: "Baterai beroperasi di AS (unit 1 MW ke atas). Jam simpan = total MWh dibagi total MW menurut tahun mulai operasi. Satu baterai boleh mencatat beberapa tugas." }, { total_mw: bulat(mw(B)), durasi, guna, kimia });
}
{
  const kel = (t) => (/Coal/.test(t) ? "batubara" : /Combined Cycle/.test(t) ? "gas-ccgt" : /Natural Gas Fired Combustion Turbine/.test(t) ? "gas-turbin" : /Natural Gas Steam/.test(t) ? "gas-uap" : /Petroleum/.test(t) ? "minyak" : /Nuclear/.test(t) ? "nuklir" : /Conventional Hydro/.test(t) ? "hidro" : /Geothermal/.test(t) ? "panas-bumi" : /Wood|Biomass|Landfill|Municipal/.test(t) ? "biomassa" : /Onshore Wind/.test(t) ? "bayu" : null);
  const urut = ["batubara", "gas-ccgt", "gas-turbin", "gas-uap", "minyak", "nuklir", "hidro", "panas-bumi", "biomassa", "bayu"];
  const pensiun = xlsx("3_1_Generator_Y2024.xlsx", 3).filter((r) => angka(r["Retirement Year"]) && angka(r["Operating Year"]));
  const hidup = xlsx("3_1_Generator_Y2024.xlsx", 1).filter((r) => angka(r["Nameplate Capacity (MW)"]) > 0);
  const rentang = (a) => ({ n: a.length, a: bulat(kuantil(a, 0.25)), t: bulat(kuantil(a, 0.5)), b: bulat(kuantil(a, 0.75)) });
  const umur = [], nyala = [];
  for (const k of urut) {
    const p = pensiun.filter((r) => kel(r.Technology) === k).map((r) => r["Retirement Year"] - r["Operating Year"]).filter((u) => u >= 0);
    if (p.length >= 20) umur.push({ k, ...rentang(p) });
    const h = hidup.filter((r) => kel(r.Technology) === k), s = h.filter((r) => ["10M", "1H", "12H", "OVER"].includes(r["Time from Cold Shutdown to Full Load"]));
    const mw = jumlah(s, (r) => +r["Nameplate Capacity (MW)"]);
    if (mw && s.length >= 20) nyala.push({ k, n: s.length, ...Object.fromEntries(["10M", "1H", "12H", "OVER"].map((c) => [c, bulat((jumlah(s.filter((r) => r["Time from Cold Shutdown to Full Load"] === c), (r) => +r["Nameplate Capacity (MW)"]) * 100) / mw)])) });
  }
  tulis("unit", { ...META_EIA, catatan: "Unit pembangkit di AS. Umur pensiun = tahun pensiun dikurangi tahun mulai operasi (kuartil). Waktu dari mati dingin ke beban penuh ditimbang kapasitas, hanya unit yang mengisi kolomnya." }, { umur, nyala });
}

/* ATB 2024: faktor kapasitas bayu darat menurut kelas angin dan biaya rawat tetap */
{
  let kol, cf = {}, om = {};
  for await (const s of readline.createInterface({ input: fs.createReadStream(`${M}/atb.csv`) })) {
    const v = s.match(/("[^"]*"|[^,]*)(,|$)/g).map((x) => x.replace(/,$/, "").replace(/^"|"$/g, ""));
    if (!kol) { kol = v; continue; }
    const r = Object.fromEntries(kol.map((k, i) => [k, v[i]]));
    if (r.core_metric_case !== "Market" || r.scenario !== "Moderate" || r.crpyears !== "20") continue;
    const y = +r.core_metric_variable;
    if (r.core_metric_parameter === "CF" && r.technology === "LandbasedWind" && /^Class(1|4|7|10)$/.test(r.techdetail) && [2022, 2025, 2030, 2035, 2040, 2045, 2050].includes(y)) (cf[y] ??= {})[r.techdetail] = bulat(+r.value * 100);
    // dua baris bawaan batu bara: ambil tanpa penangkapan karbon. Gas tidak punya baris bawaan.
    if (r.core_metric_parameter === "Fixed O&M" && y === 2030 && (r.technology === "NaturalGas_FE" ? r.techdetail === "NG 2-on-1 Combined Cycle (F-Frame)" : r.default === "1" && !r.techdetail.includes("CCS"))) om[r.technology] = bulat(+r.value);
  }
  const m = { sumber: "NREL Annual Technology Baseline 2024 (ATBe)", url: "https://atb.nlr.gov/electricity/2024/data", lisensi: "Data terbuka NREL/OEDI, atribusi", periode: "2022-2050", catatan: "Asumsi teknologi untuk Amerika Serikat, skenario Moderate, kasus Market; bukan hasil pengukuran dan bukan angka Indonesia." };
  tulis("atb", m, { cf: Object.entries(cf).map(([t, v]) => ({ t: +t, ...v })), om });
}

/* Ember: faktor kapasitas dunia */
{
  const [kepala, ...isi] = fs.readFileSync(`${M}/ember.csv`, "utf8").split("\n");
  const k = kepala.split(","), I = (n) => k.indexOf(n);
  const W = isi.filter((s) => s.startsWith("World,")).map((s) => s.split(","));
  const ambil = (y) => W.filter((v) => +v[I("Year")] === y && v[I("Is aggregated source")] === "False" && +v[I("Capacity (GW)")] > 0 && v[I("Generation (TWh)")] !== "")
    .map((v) => ({ k: v[I("Electricity source")], fk: bulat((+v[I("Generation (TWh)")] * 1000 * 100) / (+v[I("Capacity (GW)")] * 8760)) }));
  const y = Math.max(...W.filter((v) => v[I("Electricity source")] === "Coal" && v[I("Capacity (GW)")]).map((v) => +v[I("Year")]));
  tulis("dunia", { sumber: "Ember, Yearly Electricity Data", url: "https://ember-energy.org/data/yearly-electricity-data/", lisensi: "CC BY 4.0", periode: String(y), catatan: "Dihitung: produksi dibagi (kapasitas akhir tahun x 8760 jam). Kapasitas yang baru masuk di akhir tahun membuat angka teknologi yang tumbuh cepat tampak lebih rendah." }, { tahun: y, baris: ambil(y) });
}

/* Hujan pembilas debu panel (NASA POWER, 2015-2024) */
{
  const kota = fs.readdirSync(`${M}/hujan`).map((f) => {
    const h = JSON.parse(fs.readFileSync(`${M}/hujan/${f}`, "utf8")).properties.parameter.PRECTOTCORR;
    const bln = new Map();
    for (const [t, v] of Object.entries(h)) if (v >= 0) bln.set(t.slice(0, 6), bln.get(t.slice(0, 6)) || v > 10);
    return { kota: f.replace(".json", ""), bulan: bulat(([...bln.values()].filter((x) => !x).length * 12) / bln.size) };
  });
  tulis("hujan", { sumber: "NASA POWER, curah hujan harian terkoreksi (PRECTOTCORR)", url: "https://power.larc.nasa.gov/", lisensi: "Data terbuka NASA, atribusi", periode: "2015-2024", catatan: "Rata-rata per tahun jumlah bulan tanpa satu pun hari berhujan di atas 10 mm, pada satu titik per kota (sel grid sekitar 50 km). Ambang 10 mm adalah anggapan kerja, bukan standar pencucian panel." }, { kota });
}
console.log("selesai");
