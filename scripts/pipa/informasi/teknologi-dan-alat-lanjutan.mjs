// Data olahan gelombang lanjutan tema teknologi-dan-alat dan penyimpanan.
// Keluaran: public/data/informasi/teknologi_{sel,angin,surya,armada,atbkelas}.json dan penyimpanan-lanjutan-*.json
// Pakai: node scripts/pipa/informasi/teknologi-dan-alat-lanjutan.mjs <folder-masukan>
// Isi folder masukan (data tak tepercaya, hanya dibaca):
//   uswtdb.json  https://energy.usgs.gov/api/uswtdb/v1/turbines (kolom case_id,p_name,p_year,p_tnum,t_cap,t_hh,t_rd,t_offshore)
//   eia/         2___Plant, 3_1_Generator, 3_2_Wind, 3_3_Solar, 3_4_Energy_Storage .xlsx (2024), https://www.eia.gov/electricity/data/eia860/
//   atb.csv      https://oedi-data-lake.s3.amazonaws.com/ATB/electricity/csv/2024/v4.0.0/ATBe.csv
//   cell.xlsx    https://www.nlr.gov/docs/libraries/pv/cell-efficiency-data-table.xlsx
import fs from "node:fs";
import zlib from "node:zlib";
import readline from "node:readline";

const M = process.argv[2];
if (!M) throw new Error("pakai: node teknologi-dan-alat-lanjutan.mjs <folder-masukan>");
const KELUAR = new URL("../../../public/data/informasi/", import.meta.url);
const bulat = (x, d = 1) => +x.toFixed(d);
const jumlah = (a, f) => a.reduce((s, x) => s + (f(x) || 0), 0);
const kuantil = (a, q) => { const s = a.toSorted((x, y) => x - y), i = (s.length - 1) * q, b = Math.floor(i); return s[b] + (s[Math.min(b + 1, s.length - 1)] - s[b]) * (i - b); };
const rentang = (a, d = 1) => ({ n: a.length, a: bulat(kuantil(a, 0.25), d), t: bulat(kuantil(a, 0.5), d), b: bulat(kuantil(a, 0.75), d) });
const angka = (s) => (s === "" || s === undefined || !Number.isFinite(+s) ? null : +s);
const tulis = (nama, meta, isi) => {
  const s = JSON.stringify({ meta: { diakses: "2026-12-25", ...meta }, ...isi }) + "\n";
  if (Buffer.byteLength(s) > 61440) throw new Error(`${nama} > 60 KB`);
  fs.writeFileSync(new URL(`${nama}.json`, KELUAR), s);
  console.log(nama, Buffer.byteLength(s));
};

/* Pembaca xlsx kecil (zip + XML). Kepala tabel = baris pertama yang memuat `kunci`. */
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
function xlsx(berkas, lembarKe, kunci = "Plant Code") {
  const z = zip(fs.readFileSync(`${M}/${berkas}`));
  const ss = [...z.get("xl/sharedStrings.xml")().matchAll(/<si>(.*?)<\/si>/gs)].map((s) => teks([...s[1].matchAll(/<t[^>]*>([^<]*)<\/t>/g)].map((t) => t[1]).join("")));
  const baris = [...z.get(`xl/worksheets/sheet${lembarKe}.xml`)().matchAll(/<row[^>]*>(.*?)<\/row>/gs)].map((r) => {
    const o = {};
    for (const [, kol, atr, isi] of r[1].matchAll(/<c r="([A-Z]+)\d+"([^>]*?)(?:\/>|>(.*?)<\/c>)/gs)) {
      const v = isi?.match(/<v>(.*?)<\/v>/s)?.[1];
      if (v !== undefined) o[kol] = atr.includes('t="s"') ? ss[+v] : teks(v);
    }
    return o;
  });
  const i = baris.findIndex((r) => Object.values(r).includes(kunci));
  const semua = baris.slice(i + 1).map((r) => Object.fromEntries(Object.entries(baris[i]).map(([k, nama]) => [nama, (r[k] ?? "").trim()])));
  /* Lembar Operable EIA (lembar 1) juga memuat unit siaga dan tidak beroperasi: hanya "OP" yang dihitung. */
  return lembarKe === 1 ? semua.filter((r) => r.Status === undefined || r.Status === "OP") : semua;
}
const MW = (r) => angka(r["Nameplate Capacity (MW)"]) ?? 0;
const mw = (a) => jumlah(a, MW);
const PUB = "Domain publik (pemerintah AS)";
const EIA = { sumber: "U.S. EIA, Form EIA-860 (data 2024)", url: "https://www.eia.gov/electricity/data/eia860/", lisensi: PUB, periode: "2024" };

/* Rekor efisiensi sel (tabel NLR, dulu NREL) */
{
  const R = xlsx("cell.xlsx", 1, "Record Identifier").map((r) => ({
    th: +r.Year, kel: r["Eff. Chart Material Class"], tipe: r["Eff. Chart Cell Type"].trim(), lembaga: r["Group(s)"], eff: angka(r["Combined efficiency (%)"]), luas: angka(r["Area (cm2)"]),
    voc: angka(r["VOC (V)"]), jsc: angka(r["Revised/ New Jsc (mA/cm2) (PIP #33 ->)"]) ?? angka(r["Jsc (mA/cm2)"]), ff: angka(r["FF (%)"]) <= 1 ? angka(r["FF (%)"]) * 100 : angka(r["FF (%)"]), /* entri lama ditulis sebagai pecahan */
  })).filter((r) => r.eff > 0 && r.th > 1970);
  const TIPE = {
    gaas: (r) => r.kel === "Single-Junction GaAs" && r.tipe !== "Concentrator",
    si: (r) => r.tipe === "Single crystal (non-concentrator)" && r.kel === "Crystalline Si Cells",
    hjt: (r) => r.tipe === "Silicon heterostructures (HIT)",
    multi: (r) => r.tipe === "Multicrystalline",
    cdte: (r) => r.tipe === "CdTe",
    cigs: (r) => r.tipe === "CIGS" && r.kel === "Thin-Film Technologies",
    perovskit: (r) => r.tipe === "Perovskite cells",
    organik: (r) => r.tipe === "Organic cells",
    qd: (r) => /Quantum dot/i.test(r.tipe),
    tandem: (r) => r.kel === "Hybrid Tandems" && r.tipe === "Perovskite/Si",
  };
  const ringkas = Object.entries(TIPE).map(([k, f]) => {
    const a = R.filter(f).toSorted((x, y) => x.th - y.th);
    const rekor = [];
    for (const r of a) if (!rekor.length || r.eff > rekor.at(-1).eff) rekor.push(r);
    const sebelum = rekor.filter((r) => r.th <= 2016).at(-1), kini = rekor.at(-1);
    const jeda = rekor.slice(1).map((r, i) => r.th - rekor[i].th);
    return { k, n: a.length, awal: rekor[0].th, e2016: sebelum?.eff ?? null, kini: kini.eff, th: kini.th, luas: kini.luas, rekor: rekor.length, jeda: jeda.length >= 5 ? bulat(kuantil(jeda, 0.5), 1) : null };
  });
  const deret = [];
  for (let y = 2016; y <= 2026; y++) {
    const o = { t: y };
    /* silikon = rekor terbaik sel kristalin tanpa konsentrator, termasuk heterojunction */
    for (const [k, f] of [["si", (r) => TIPE.si(r) || TIPE.hjt(r)], ["perovskit", TIPE.perovskit], ["tandem", TIPE.tandem]]) o[k] = bulat(Math.max(...R.filter((r) => f(r) && r.th <= y).map((r) => r.eff)), 2);
    deret.push(o);
  }
  const si = R.filter(TIPE.si).filter((r) => r.voc && r.jsc && r.ff).toSorted((x, y) => x.th - y.th || x.eff - y.eff);
  const s0 = si[0], s1 = si.toSorted((x, y) => y.eff - x.eff)[0];
  const AKRONIM = { "FhG-ISE": "Fraunhofer ISE", "ISE": "Fraunhofer ISE", "Fraunhofer-ISE": "Fraunhofer ISE", "ZSW Stuttgart": "ZSW", "U. New South Wales": "UNSW", "UNSW Sydney": "UNSW", "Univ. of New South Wales": "UNSW", "LONGI": "LONGi", "Longi": "LONGi", "Trina": "Trina Solar", "First Solar Inc.": "First Solar", "Boeing-Spectrolab": "Spectrolab", "Boeing Spectrolab": "Spectrolab" };
  const hit = new Map();
  for (const r of R) for (const g of new Set(r.lembaga.split(/\s*(?:\/|,|;| and | & |\+)\s*/).map((x) => x.replace(/\s*\(.*?\)\s*/g, " ").trim()).filter((x) => x && x !== "NA").map((x) => AKRONIM[x] ?? x))) hit.set(g, (hit.get(g) ?? 0) + 1);
  const lembaga = [...hit].toSorted((a, b) => b[1] - a[1]).slice(0, 12).map(([nama, n]) => ({ nama, n }));
  tulis("teknologi_sel", { sumber: "NLR (dulu NREL), Cell Efficiency Data Table", url: "https://www.nlr.gov/pv/cell-efficiency", lisensi: "Data publik laboratorium pemerintah AS, atribusi NLR", periode: "1976-2026", catatan: "Rekor sel di laboratorium, bukan modul di lapangan. Efisiensi memakai kolom gabungan tabel. Lembaga yang sama dengan ejaan berbeda disatukan; rekor bersama dihitung untuk tiap lembaga." },
    { ringkas, deret, si: { awal: { th: s0.th, eff: s0.eff, voc: s0.voc, jsc: s0.jsc, ff: s0.ff }, kini: { th: s1.th, eff: s1.eff, voc: s1.voc, jsc: s1.jsc, ff: s1.ff } }, lembaga, entri: R.length });
}

/* Turbin angin: ukuran ladang, lepas pantai, rancangan */
{
  const T = JSON.parse(fs.readFileSync(`${M}/uswtdb.json`, "utf8"));
  const proyek = new Map();
  for (const t of T) if (t.p_year >= 2020 && !t.t_offshore && !/^unknown /i.test(t.p_name)) proyek.set(t.p_name, (proyek.get(t.p_name) ?? 0) + 1);
  const ukuran = [...proyek.values()];
  const ladang = [["1", 1, 1], ["2-10", 2, 10], ["11-50", 11, 50], ["51-100", 51, 100], [">100", 101, 1e9]].map(([k, a, b]) => ({ k, n: ukuran.filter((u) => u >= a && u <= b).length }));
  const sisi = (f) => { const a = T.filter((t) => t.p_year >= 2020 && f(t)); const r = (k) => { const v = a.map((t) => t[k]).filter((x) => x > 0); return { n: v.length, v: kuantil(v, 0.5) }; }; return { mw: r("t_cap"), hh: r("t_hh"), rd: r("t_rd") }; };
  const W = xlsx("eia/3_2_Wind_Y2024.xlsx", 1);
  const periode = [["2000", 0, 2009], ["2010", 2010, 2014], ["2015", 2015, 2019], ["2020", 2020, 2024]].map(([k, a, b]) => {
    const x = W.filter((r) => +r["Operating Year"] >= a && +r["Operating Year"] <= b && /^[1-4]$/.test(r["Wind Quality Class"]));
    return { k, n: x.length, ...Object.fromEntries(["1", "2", "3", "4"].map((c) => [`k${c}`, bulat((mw(x.filter((r) => r["Wind Quality Class"] === c)) * 100) / mw(x))])) };
  });
  const laju = W.map((r) => ({ v: angka(r["Design Wind Speed (mph)"]) * 0.44704, mw: MW(r) })).filter((r) => r.v > 0);
  const kecepatan = [[0, 6], [6, 7], [7, 8], [8, 9], [9, 10], [10, 30], [30, 200]].map(([a, b]) => ({ a, b, n: laju.filter((r) => r.v >= a && r.v < b).length, mw: bulat(jumlah(laju.filter((r) => r.v >= a && r.v < b), (r) => r.mw), 0) }));
  const menara = [[0, 70], [70, 80], [80, 90], [90, 100], [100, 200]].map(([a, b]) => {
    const x = W.filter((r) => { const h = angka(r["Turbine Hub Height (Feet)"]) * 0.3048; return h >= a && h < b && angka(r["Number of Turbines"]) > 0 && MW(r) > 0; });
    return { a, b, n: x.length, mw: bulat(mw(x) / jumlah(x, (r) => +r["Number of Turbines"]), 2) };
  });
  tulis("teknologi_angin", { sumber: "USWTDB (USGS, LBNL, ACP) dan U.S. EIA Form EIA-860 2024", url: "https://energy.usgs.gov/uswtdb/data/", lisensi: PUB, periode: "2005-2025", catatan: "Turbin di Amerika Serikat. Ladang = nama proyek di USWTDB, turbin darat yang proyeknya mulai 2020 atau sesudahnya; turbin tanpa nama proyek tidak ikut. Kelas angin, kecepatan rancangan, dan tinggi menara per unit dari lembar Wind EIA-860 2024 (unit beroperasi)." },
    { ladang, ladang_median: kuantil(ukuran, 0.5), darat: sisi((t) => !t.t_offshore), lepas: sisi((t) => t.t_offshore === 1), periode, kecepatan, menara });
}

/* PLTS: kemiringan, arah hadap, panas surya */
{
  const lintang = new Map(xlsx("eia/2___Plant_Y2024.xlsx", 1).map((r) => [r["Plant Code"], angka(r.Latitude)]));
  const S = xlsx("eia/3_3_Solar_Y2024.xlsx", 1).filter((r) => MW(r) > 0);
  const tetap = S.filter((r) => r["Prime Mover"] === "PV" && r["Fixed Tilt?"] === "Y" && r["Single-Axis Tracking?"] !== "Y" && r["Dual-Axis Tracking?"] !== "Y");
  const miring = [[18, 30], [30, 34], [34, 38], [38, 42], [42, 72]].map(([dari, sampai]) => ({ dari, sampai, ...rentang(tetap.filter((r) => { const l = lintang.get(r["Plant Code"]), t = angka(r["Tilt Angle"]); return l >= dari && l < sampai && t !== null && t >= 0 && t <= 90; }).map((r) => +r["Tilt Angle"])) }));
  const arah = { selatan: 0, tenggara: 0, baratdaya: 0, timurbarat: 0, lain: 0 };
  let tanpaArah = 0;
  for (const r of tetap) {
    const z = angka(r["Azimuth Angle"]);
    if (r["East West Fixed Tilt?"] === "Y") arah.timurbarat += MW(r);
    else if (z === null) tanpaArah += MW(r);
    else arah[z >= 170 && z <= 190 ? "selatan" : z >= 100 && z < 170 ? "tenggara" : z > 190 && z <= 260 ? "baratdaya" : "lain"] += MW(r);
  }
  for (const k in arah) arah[k] = bulat(arah[k]);
  tulis("teknologi_surya", { ...EIA, catatan: "Generator surya beroperasi di AS berkapasitas 1 MW ke atas. Kemiringan dan arah hanya PLTS panel dengan rangka tetap, tanpa pelacak. Arah 180 derajat berarti menghadap selatan." },
    { miring, arah, tanpaArah: bulat(tanpaArah) });
}

/* Unit pembangkit */
{
  const kel = (t) => (/Coal/.test(t) ? "batubara" : /Combined Cycle/.test(t) ? "gas-ccgt" : /Natural Gas Fired Combustion Turbine/.test(t) ? "gas-turbin" : /Natural Gas Steam/.test(t) ? "gas-uap" : /Internal Combustion/.test(t) ? "mesin-gas" : /Petroleum/.test(t) ? "minyak" : /Nuclear/.test(t) ? "nuklir" : /Conventional Hydro/.test(t) ? "hidro" : /Geothermal/.test(t) ? "panas-bumi" : /Wood|Biomass|Landfill|Municipal/.test(t) ? "biomassa" : /Onshore Wind/.test(t) ? "bayu" : /Photovoltaic/.test(t) ? "surya" : null);
  const G = xlsx("eia/3_1_Generator_Y2024.xlsx", 1).filter((r) => MW(r) > 0);
  const per = (f, min = 20, d = 1, urut = ["batubara", "gas-ccgt", "gas-turbin", "gas-uap", "mesin-gas", "minyak", "nuklir", "hidro", "panas-bumi", "biomassa", "bayu", "surya"]) =>
    urut.map((k) => ({ k, x: G.filter((r) => kel(r.Technology) === k).map(f).filter((v) => v !== null) })).filter((r) => r.x.length >= min).map((r) => ({ k: r.k, ...rentang(r.x, d) }));
  const minimum = per((r) => { const m = angka(r["Minimum Load (MW)"]); return m !== null && m >= 0 && m <= MW(r) ? (m * 100) / MW(r) : null; }).filter((r) => r.k !== "bayu" && r.k !== "surya");
  const umur = per((r) => (angka(r["Operating Year"]) ? 2024 - r["Operating Year"] : null));
  const ukuran = per((r) => MW(r));
  const porsi = (f) => ["batubara", "gas-ccgt", "gas-turbin", "gas-uap", "mesin-gas", "minyak", "biomassa", "panas-bumi"].map((k) => { const x = G.filter((r) => kel(r.Technology) === k); return { k, n: x.filter(f).length, persen: bulat((mw(x.filter(f)) * 100) / mw(x)) }; }).filter((r) => r.n > 0);
  const kogen = porsi((r) => r["Associated with Combined Heat and Power System"] === "Y");
  const ganda = porsi((r) => r["Cofire Fuels?"] === "Y" || r["Switch Between Oil and Natural Gas?"] === "Y");
  const naik = new Map();
  for (const r of G) { const u = angka(r["Planned Net Summer Capacity Uprate (MW)"]), k = kel(r.Technology) ?? "lain"; if (u > 0) naik.set(k, { n: (naik.get(k)?.n ?? 0) + 1, mw: (naik.get(k)?.mw ?? 0) + u }); }
  const bumi = [["1980", 0, 1989], ["1990", 1990, 1999], ["2000", 2000, 2009], ["2010", 2010, 2024]].map(([k, a, b]) => { const x = G.filter((r) => r.Technology === "Geothermal" && +r["Operating Year"] >= a && +r["Operating Year"] <= b); return { k, n: x.length, biner: bulat(mw(x.filter((r) => r["Prime Mover"] === "BT"))), uap: bulat(mw(x.filter((r) => r["Prime Mover"] === "ST"))) }; });
  const boiler = [["1960", 0, 1969], ["1970", 1970, 1979], ["1980", 1980, 1989], ["1990", 1990, 1999], ["2000", 2000, 2024]].map(([k, a, b]) => {
    const x = G.filter((r) => r.Technology === "Conventional Steam Coal" && +r["Operating Year"] >= a && +r["Operating Year"] <= b);
    const y = (kol) => bulat(mw(x.filter((r) => r[kol] === "Y")), 0);
    return { k, n: x.length, sub: y("Subcritical Technology?"), super: y("Supercritical Technology?"), ultra: y("Ultrasupercritical Technology?"), semua: bulat(mw(x), 0) };
  });
  tulis("teknologi_armada", { ...EIA, catatan: "Unit pembangkit beroperasi di AS (1 MW ke atas). Rentang = kuartil bawah, median, kuartil atas antar unit. Kapasitas pelat nama. Beban minimum dan kenaikan daya hanya unit yang mengisi kolomnya. Umur dihitung pada 2024." },
    { minimum, umur, ukuran, kogen, ganda, naik: [...naik].map(([k, v]) => ({ k, n: v.n, mw: bulat(v.mw) })), bumi, boiler });
}

/* Penyimpanan AS */
{
  const P = xlsx("eia/2___Plant_Y2024.xlsx", 1);
  const negara = new Map(P.map((r) => [r["Plant Code"], r.State]));
  const semua = xlsx("eia/3_4_Energy_Storage_Y2024.xlsx", 1).filter((r) => r["Utility ID"] && MW(r) > 0);
  const B = semua.filter((r) => r["Prime Mover"] === "BA");
  const usul = xlsx("eia/3_4_Energy_Storage_Y2024.xlsx", 2).filter((r) => r["Utility ID"] && r["Prime Mover"] === "BA" && MW(r) > 0);
  const G = xlsx("eia/3_1_Generator_Y2024.xlsx", 1).filter((r) => MW(r) > 0);
  const mwh = (r) => angka(r["Nameplate Energy Capacity (MWh)"]) ?? 0;
  const gabung = (a, f, g) => { const m = new Map(); for (const r of a) m.set(f(r), (m.get(f(r)) ?? 0) + g(r)); return m; };
  const st = (r) => negara.get(r["Plant Code"]) ?? "?";
  const ada = gabung(B, st, MW), energi = gabung(B, st, mwh), antre = gabung(usul, st, MW), surya = gabung(G.filter((r) => r.Technology === "Solar Photovoltaic"), st, MW);
  const bagian = [...new Set([...ada.keys(), ...antre.keys(), ...surya.keys()])].map((k) => ({ k, mw: bulat(ada.get(k) ?? 0), mwh: bulat(energi.get(k) ?? 0, 0), antre: bulat(antre.get(k) ?? 0), surya: bulat(surya.get(k) ?? 0) }))
    .filter((r) => r.mw >= 200 || r.antre >= 1000 || r.surya >= 2000);
  const lain = gabung(semua.filter((r) => r["Prime Mover"] !== "BA"), (r) => r.Technology, MW);
  lain.set("Hydroelectric Pumped Storage", mw(G.filter((r) => r.Technology === "Hydroelectric Pumped Storage")));
  const KIMIA = { LIB: "litium", NAB: "natrium", PBB: "timbal", NIB: "nikel", FLB: "aliran", OTH: "lain" };
  const kimia = gabung(B, (r) => KIMIA[r["Storage Technology 1"]] ?? "lain", MW);
  const TUGAS = ["Arbitrage", "Frequency Regulation", "Load Following", "Ramping / Spinning Reserve", "Co-Located Renewable Firming", "Transmission and Distribution Deferral", "System Peak Shaving", "Load Management", "Voltage or Reactive Power Support", "Backup Power", "Excess Wind and Solar Generation"];
  const nt = (r) => TUGAS.filter((k) => r[k] === "Y").length;
  const banyak = [[0, 0], [1, 1], [2, 2], [3, 3], [4, 11]].map(([a, b]) => ({ k: a === 4 ? "4+" : String(a), mw: bulat(mw(B.filter((r) => nt(r) >= a && nt(r) <= b))) }));
  const tahun = [], rasio = [], besar = [];
  for (let y = 2016; y <= 2024; y++) {
    const a = B.filter((r) => +r["Operating Year"] === y);
    const p = (k) => bulat((mw(a.filter((r) => r[k] === "Y")) * 100) / mw(a));
    tahun.push({ t: y, n: a.length, arbitrase: p("Arbitrage"), frekuensi: p("Frequency Regulation") });
    const perLokasi = gabung(a, (r) => r["Plant Code"], mwh);
    besar.push({ t: y, n: perLokasi.size, median: bulat(kuantil([...perLokasi.values()].filter((v) => v > 0), 0.5)) });
    /* rasio baterai terhadap PLTS di lokasi yang sama; lokasi dipakai pada tahun baterai pertamanya */
    const awal = new Map();
    for (const r of B) awal.set(r["Plant Code"], Math.min(awal.get(r["Plant Code"]) ?? 9999, +r["Operating Year"]));
    const x = [...awal].filter(([, th]) => th === y).map(([kode]) => { const pv = mw(G.filter((r) => r["Plant Code"] === kode && r.Technology === "Solar Photovoltaic")); return pv ? (mw(B.filter((r) => r["Plant Code"] === kode)) * 100) / pv : null; }).filter((v) => v !== null);
    if (x.length >= 10) rasio.push({ t: y, n: x.length, median: bulat(kuantil(x, 0.5)) });
  }
  const sambung = Object.fromEntries([["ac", "AC Coupled"], ["dc", "DC Coupled"], ["dcketat", "DC Tightly Coupled"], ["mandiri", "Independent"]].map(([k, kol]) => [k, bulat(mw(B.filter((r) => r[kol] === "Y")))]));
  const sambungGanda = B.filter((r) => ["AC Coupled", "DC Coupled", "DC Tightly Coupled", "Independent"].filter((k) => r[k] === "Y").length > 1).length;
  const wadah = Object.fromEntries(gabung(B, (r) => r["Storage Enclosure Type"] || "kosong", MW));
  for (const k in wadah) wadah[k] = bulat(wadah[k]);
  tulis("penyimpanan-lanjutan-eia", { ...EIA, catatan: "Baterai beroperasi di AS (unit 1 MW ke atas). Antrean = unit usulan semua tahap. Surya = PLTS panel beroperasi. Pumped storage diambil dari lembar Generator. Satu baterai boleh mencatat beberapa tugas." },
    { total: bulat(mw(B)), bagian, lain: [...lain].map(([k, v]) => ({ k, mw: bulat(v) })), kimia: [...kimia].map(([k, v]) => ({ k, mw: bulat(v) })), banyak, tahun, rasio, besar, sambung, sambungGanda, wadah });
}

/* ATB 2024 */
{
  let kol;
  const A = [];
  for await (const s of readline.createInterface({ input: fs.createReadStream(`${M}/atb.csv`), crlfDelay: Infinity })) {
    const v = s.match(/("[^"]*"|[^,]*)(,|$)/g).map((x) => x.replace(/,$/, "").replace(/^"|"$/g, ""));
    if (!kol) { kol = v; continue; }
    const r = Object.fromEntries(kol.map((k, i) => [k, v[i]]));
    if (r.core_metric_case === "Market" && r.crpyears === "20" && ["CF", "CAPEX"].includes(r.core_metric_parameter) && r.techdetail !== "*")
      A.push({ t: r.technology, p: r.core_metric_parameter, d: r.techdetail, s: r.scenario, y: +r.core_metric_variable, v: +r.value });
  }
  const satu = (t, p, d, y, s = "Moderate") => {
    const x = A.filter((r) => r.t === t && r.p === p && r.d === d && r.y === y && r.s === s);
    if (!x.length || x.some((r) => Math.abs(r.v - x[0].v) > 1e-6)) throw new Error(`ATB tidak tunggal: ${[t, p, d, y, s, x.length]}`);
    return x[0].v;
  };
  const Y = 2023, K = (n) => Array.from({ length: n }, (_, i) => i + 1), fk = (t, d) => bulat(satu(t, "CF", d, Y) * 100);
  const lepas = K(14).map((c) => ({ c, fk: bulat(satu("OffShoreWind", "CF", `Class${c}`, 2030) * 100, 2) }));
  const surya = K(10).map((c) => ({ c, skala: fk("UtilityPV", `Class${c}`), baterai: fk("Utility-Scale PV-Plus-Battery", `Class${c}`) }));
  const kecil = K(10).map((c) => ({ c, rumah: fk("DistributedWind", `ResidentialScaleClass${c}`), niaga: fk("DistributedWind", `CommercialScaleClass${c}`), sedang: fk("DistributedWind", `MidsizeScaleClass${c}`), besar: fk("DistributedWind", `LargeScaleClass${c}`) }));
  const hidro = [...K(8).map((i) => `NPD${i}`), ...K(4).map((i) => `NSD${i}`)].map((d) => ({ k: d, fk: fk("Hydropower", d) }));
  const gas = [2023, 2025, 2030, 2035, 2040, 2045, 2050].map((y) => ({ t: y, baterai: bulat(satu("Utility-Scale Battery Storage", "CAPEX", "4Hr Battery Storage", y), 0), turbin: bulat(satu("NaturalGas_FE", "CAPEX", "NG Combustion Turbine (F-Frame)", y), 0) }));
  tulis("teknologi_atbkelas", { sumber: "NLR (dulu NREL) Annual Technology Baseline 2024 (ATBe)", url: "https://atb.nlr.gov/electricity/2024/data", lisensi: "Data terbuka NLR/OEDI, atribusi", periode: "2023-2050", catatan: "Asumsi teknologi untuk Amerika Serikat, skenario Moderate, kasus Market, umur modal 20 tahun, tahun dasar 2023 (angin lepas pantai 2030 karena turbin terapung baru diisi mulai 2030). Kelas menggambarkan mutu sumber daya di lokasi Amerika Serikat. Bukan hasil ukur dan bukan angka Indonesia." },
    { lepas, surya, kecil, hidro });
  tulis("penyimpanan-lanjutan-atb", { sumber: "NLR (dulu NREL) Annual Technology Baseline 2024 (ATBe)", url: "https://atb.nlr.gov/electricity/2024/data", lisensi: "Data terbuka NLR/OEDI, atribusi", periode: "2023-2050", catatan: "Biaya di Amerika Serikat, dolar 2022, skenario Moderate, kasus Market. Bukan harga Indonesia." },
    { gas });
}
