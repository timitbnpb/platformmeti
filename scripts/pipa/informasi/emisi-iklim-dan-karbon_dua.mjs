/* node scripts/pipa/informasi/emisi-iklim-dan-karbon_dua.mjs <folder>...
   Folder berisi co2.csv (owid/co2-data), ghg.csv (grapher OWID ghg-emissions-by-sector), ember.csv,
   ar5.txt (pdftotext -layout Annex III AR5 WG3), bulan.csv (grapher OWID average-monthly-surface-temperature, IDN, semua bulan). */
import fs from "node:fs";
import { csv, angka, negara, tulis } from "./perbandingan-negara_alat.mjs";

const folder = process.argv.slice(2);
const baca = (f) => fs.readFileSync(`${folder.find((d) => fs.existsSync(`${d}/${f}`))}/${f}`, "utf8");
const n = (id, en, zh) => ({ id, en, zh });
const th = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const bl = (x, d = 1) => (x === null || !Number.isFinite(x) ? null : Number(x.toFixed(d)));
const kartu = (baris, nilai, nama, lain) => ({ baris, ringkas: { nilai, ...(nama ? { nama } : {}) }, ...lain });
const ASEAN = ["IDN", "VNM", "THA", "MYS", "PHL", "SGP", "MMR", "KHM", "LAO", "BRN"];
const RI = negara("IDN"), DUNIA = n("Dunia", "World", "全球"), KAWASAN = n("ASEAN", "ASEAN", "东盟");
const nm = (a) => (a === "World" ? DUNIA : a === "ASEAN" ? KAWASAN : negara(a));
const seri = (a) => a.map((k) => ({ k, nama: nm(k) }));
const deret = (tahun, l, f, d = 2) => tahun.map((y) => ({ label: String(y), ...Object.fromEntries(l.map((a) => [a, bl(f(a, y), d)])) })).filter((r) => l.some((a) => r[a] !== null));
const tahunKe = (y) => n(`tahun ${y}`, `in ${y}`, `${y}年`);

const C = new Map(csv(baca("co2.csv")).map((x) => [`${x.iso_code || x.country}|${x.year}`, x]));
const c = (a, y, k) => angka(C.get(`${a}|${y}`)?.[k], 5);
const co2 = {};
{ const k = ["co2", "methane", "nitrous_oxide"], y1 = th(1990, 2025).findLast((y) => k.every((x) => c("IDN", y, x) !== null));
  const b = th(1970, y1).map((y) => ({ label: String(y), ...Object.fromEntries(k.map((x) => [x, bl(c("IDN", y, x))])) }));
  co2.gas = kartu(b, b.at(-1).methane, tahunKe(y1), { seri: [{ k: "co2", nama: n("CO2 fosil, semen", "Fossil and cement CO2", "化石与水泥CO2") }, { k: "methane", nama: n("Metana", "Methane", "甲烷") }, { k: "nitrous_oxide", nama: n("Dinitrogen oksida", "Nitrous oxide", "氧化亚氮") }] }); }
{ const k = ["co2", "ch4", "n2o"].map((x) => `temperature_change_from_${x}`), y = th(2000, 2025).findLast((t) => k.every((x) => c("IDN", t, x) !== null));
  const v = k.map((x) => c("IDN", y, x)), t = v.reduce((a, b) => a + b, 0);
  const b = [n("CO2, termasuk lahan", "CO2 incl. land use", "CO2（含土地利用）"), n("Metana", "Methane", "甲烷"), n("Dinitrogen oksida", "Nitrous oxide", "氧化亚氮")].map((label, i) => ({ label, v: bl((v[i] / t) * 100), derajat: bl(v[i], 4) }));
  co2.suhuGas = kartu(b, bl(t, 4), tahunKe(y)); }
{ const l = ["IDN", "CHN", "IND", "VNM", "World"], y1 = th(2000, 2025).findLast((y) => l.every((a) => c(a, y, "co2_per_unit_energy") !== null));
  const b = deret(th(1990, y1), l, (a, y) => c(a, y, "co2_per_unit_energy"), 3);
  co2.intensitasEnergi = kartu(b, b.at(-1).IDN, RI, { seri: seri(l) }); }
{ const b = th(1970, 2025).flatMap((y) => { const p = c("IDN", y, "co2_growth_prct"); return p !== null && p < 0 ? [{ label: String(y), v: bl(-p) }] : []; });
  co2.tahunTurun = kartu(b, b.length, null);
  co2.tahunTurun.ringkas.d = 0; /* cacah tahun, batangnya berdesimal */ }
tulis("emisi-iklim-dan-karbon-gas", { sumber: "Our World in Data, CO2 and Greenhouse Gas Emissions (olahan Global Carbon Project, Jones dkk., dll.)", url: "https://github.com/owid/co2-data", lisensi: "CC BY 4.0", periode: "1970-2025", catatan: "Indonesia dan pembanding. Metana dan dinitrogen oksida dalam juta ton setara CO2 (termasuk dari lahan); sumbangan suhu menurut Jones dkk." }, co2);

const E = new Map(csv(baca("ember.csv")).map((x) => [`${x["ISO 3 code"] || x.Area}|${x.Year}|${x["Electricity source"]}`, x]));
const g = (a, y, s, k = "Generation (TWh)") => angka(E.get(`${a}|${y}|${s}`)?.[k], 4);
const em = {};
{ const l = ["IDN", "VNM", "MYS", "PHL", "ASEAN", "World"], b = deret(th(2000, 2025), l, (a, y) => g(a, y, "Total generation", "Emissions intensity (gCO2e/kWh)"), 0);
  em.intensitas = kartu(b, b.findLast((r) => r.IDN !== null).IDN, RI, { seri: seri(l) }); }
{ const b = th(2000, 2025).flatMap((y) => { const t = g("IDN", y, "Renewables"), i = g("IDN", y, "Fossil", "Emissions intensity (gCO2e/kWh)"); return t !== null && i !== null ? [{ label: String(y), v: bl((t * i) / 1000) }] : []; });
  em.terhindar = kartu(b, b.at(-1).v, tahunKe(b.at(-1).label)); }
em.emisiListrik = th(2019, 2025).map((y) => ({ tahun: y, juta_ton: bl(g("IDN", y, "Total generation", "Emissions (MtCO2e)"), 2) }));
tulis("emisi-iklim-dan-karbon-listrik", { sumber: "Ember, Yearly Electricity Data", url: "https://ember-energy.org/data/yearly-electricity-data/", lisensi: "CC BY 4.0", periode: "2000-2025", catatan: "Emisi pembangkitan listrik menurut Ember (setara CO2, faktor daur hidup). Emisi terhindar adalah taksiran olahan: pembangkitan terbarukan dikali intensitas rata-rata pembangkit fosil Indonesia pada tahun yang sama." }, em);

const GHG = csv(baca("ghg.csv")), sek = {};
const gg = (a, y, k) => angka(GHG.find((x) => x.code === a && x.year === String(y))?.[`${k}_ghg_emissions`], 0);
const yg = Math.max(...GHG.filter((x) => x.code === "IDN").map((x) => +x.year));
const tahunGhg = th(1990, yg);
{ const b = tahunGhg.map((y) => ({ label: String(y), v: bl(gg("IDN", y, "buildings") / 1e6, 2) }));
  sek.bangunan = kartu(b.map((r) => ({ label: r.label, rumah: r.v })), b.at(-1).v, tahunKe(yg), { seri: [{ k: "rumah", nama: n("Bangunan", "Buildings", "建筑") }] }); }
{ const b = ASEAN.flatMap((a) => { const w = gg(a, yg, "waste"), p = c(a, yg, "population"); return w !== null && p ? [{ label: negara(a), v: bl(w / p, 2) }] : []; }).toSorted((p, q) => q.v - p.v);
  sek.limbah = kartu(b, b.find((r) => r.label.id === RI.id).v, RI); }
{ const b = tahunGhg.map((y) => ({ label: String(y), v: bl(gg("IDN", y, "aviation_and_shipping") / 1e6, 2) }));
  sek.internasional = kartu(b, b.at(-1).v, tahunKe(yg)); }
tulis("emisi-iklim-dan-karbon-ghg", { sumber: "Our World in Data, greenhouse gas emissions by sector (data Climate Watch)", url: "https://ourworldindata.org/grapher/ghg-emissions-by-sector", lisensi: "CC BY 4.0", periode: `1990-${yg}`, catatan: "Juta ton atau ton per orang setara CO2. Penerbangan dan pelayaran adalah bunker internasional; penduduk dari OWID co2-data." }, sek);

{ const m = csv(baca("bulan.csv")).map((x) => ({ y: +x.Month.slice(0, 4), b: +x.Month.slice(5, 7), v: Number(x["Monthly average"]) }));
  const rata = (b, a, z) => { const s = m.filter((r) => r.b === b && r.y >= a && r.y <= z); if (s.length !== z - a + 1) throw new Error(`bulan ${b}`); return s.reduce((t, r) => t + r.v, 0) / s.length; };
  const NAMA = [["Jan", "Jan", "1月"], ["Feb", "Feb", "2月"], ["Mar", "Mar", "3月"], ["Apr", "Apr", "4月"], ["Mei", "May", "5月"], ["Jun", "Jun", "6月"], ["Jul", "Jul", "7月"], ["Agu", "Aug", "8月"], ["Sep", "Sep", "9月"], ["Okt", "Oct", "10月"], ["Nov", "Nov", "11月"], ["Des", "Dec", "12月"]];
  const b = NAMA.map(([a, e, z], i) => ({ label: n(a, e, z), v: bl(rata(i + 1, 2016, 2025) - rata(i + 1, 1981, 1990), 2) }));
  const top = b.reduce((x, r) => (r.v > x.v ? r : x));
  tulis("emisi-iklim-dan-karbon-bulan", { sumber: "Our World in Data, average monthly surface temperature (data Copernicus ERA5)", url: "https://ourworldindata.org/grapher/average-monthly-surface-temperature", lisensi: "CC BY 4.0", periode: "1981-1990 dan 2016-2025", catatan: "Suhu permukaan rata-rata Indonesia per bulan; selisih rata-rata 2016-2025 terhadap 1981-1990, derajat Celsius." }, { bulan: kartu(b, top.v, top.label) }); }

{ const teks = baca("ar5.txt"), tabel = teks.slice(teks.indexOf("Table A.III.2 | Emissions of selected")).split("\n").map((l) => l.trim());
  const TEK = [["Coal — PC", "Batu bara", "Coal", "煤电"], ["Gas — Combined Cycle", "Gas siklus gabungan", "Gas combined cycle", "联合循环燃气"], ["Hydropower", "Hidro", "Hydro", "水电"], ["Solar PV — utility", "PLTS skala besar", "Utility solar PV", "集中式光伏"], ["Solar PV — rooftop", "PLTS atap", "Rooftop solar PV", "屋顶光伏"], ["Geothermal", "Panas bumi", "Geothermal", "地热"], ["Nuclear", "Nuklir", "Nuclear", "核电"], ["Wind onshore", "Angin darat", "Onshore wind", "陆上风电"]];
  const b = TEK.map(([k, id, en, zh]) => {
    /* kolom: langsung (min / median / maks), infrastruktur dan rantai pasok, biogenik, metana, daur hidup */
    const m = tabel.find((l) => l.startsWith(k)).slice(k.length).match(/^\s+(?:([\d.]+) \/ ([\d.]+) \/ ([\d.]+)|(0))\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)\s/);
    if (!m) throw new Error(k);
    return { label: n(id, en, zh), langsung: +(m[2] ?? m[4]), pasok: +m[5], metana: +m[7] };
  });
  const bara = b[0];
  tulis("emisi-iklim-dan-karbon-ipcc", { sumber: "IPCC AR5 WG3, Annex III, Tabel A.III.2", url: "https://www.ipcc.ch/site/assets/uploads/2018/02/ipcc_wg3_ar5_annex-iii.pdf", lisensi: "hak cipta IPCC; angka dikutip dengan atribusi", periode: "terbit 2014", catatan: "Median emisi langsung serta nilai tipikal infrastruktur, rantai pasok, dan metana (gCO2e per kWh). Jumlah komponen tidak persis sama dengan median daur hidup." },
    { rinci: kartu(b, bl((bara.langsung / (bara.langsung + bara.pasok + bara.metana)) * 100), bara.label, { seri: [{ k: "langsung", nama: n("Pembakaran di pembangkit", "Direct combustion", "电厂直接燃烧") }, { k: "pasok", nama: n("Pembangunan, rantai pasok", "Construction and supply chain", "建设与供应链") }, { k: "metana", nama: n("Metana", "Methane", "甲烷") }] }) }); }
