/* Kartu info tema emisi-iklim-dan-karbon. Panduan: docs/perencanaan/RUANG-ANALISIS.md. */
import { n, jumlah, persen, turun } from "./alat.js";

const F = (d, x) => d["informasi/emisi-iklim-dan-karbon_" + x + ".json"];
const hasil = (baris, nilai, nama, lain) => ({ baris, ringkas: { nilai, ...(nama ? { nama } : {}) }, ...lain });
const seri = (...a) => a.map(([k, id, en, zh]) => ({ k, nama: n(id, en, zh) }));
const langkah = (label, v) => ({ label, v });
const total = (label, v) => ({ label, v, total: true });
const unitHidup = (d) => d["pltu.json"].unit.filter((u) => (u.st === "operasi" || u.st === "konstruksi") && u.th && u.co2_gem_jt);
const PAYBACK = [["bara", "PLTU batu bara Indonesia", "Indonesian coal power", "印尼煤电"], ["gas", "Pembangkit gas Indonesia", "Indonesian gas power", "印尼燃气发电"], ["rata", "Rata-rata listrik Indonesia", "Indonesian grid average", "印尼电网平均"], ["dunia", "Rata-rata listrik dunia", "World grid average", "全球电网平均"]];

export const hitung = {
  "in-eik-sektor": (d) => { const b = F(d, "sektor").sektor, s = seri(["lahan", "Lahan, hutan", "Land and forests", "土地与森林"], ["listrik", "Listrik, panas", "Electricity and heat", "电力与热力"], ["tani", "Pertanian", "Agriculture", "农业"], ["transportasi", "Transportasi", "Transport", "交通"], ["industri", "Industri", "Industry", "工业"], ["lain", "Lainnya", "Other", "其他"]), top = s.reduce((a, x) => (b.at(-1)[x.k] > b.at(-1)[a.k] ? x : a)); return hasil(b, b.at(-1)[top.k], top.nama, { seri: s }); },
  "in-eik-lahan-fosil": (d) => { const b = F(d, "co2").lahan; return hasil(b, b.filter((r) => r.lahan > r.fosil).length, null, { seri: seri(["lahan", "Perubahan lahan", "Land-use change", "土地利用变化"], ["fosil", "Fosil, semen", "Fossil and cement", "化石燃料与水泥"]) }); },
  "in-eik-bahan-bakar": (d) => { const b = F(d, "co2").bahan, t = b.at(-1); return hasil(b, persen(t.bara, jumlah(["bara", "minyak", "gas", "semen", "suar"], (k) => t[k])), null, { seri: seri(["bara", "Batu bara", "Coal", "煤炭"], ["minyak", "Minyak", "Oil", "石油"], ["gas", "Gas", "Gas", "天然气"], ["semen", "Semen", "Cement", "水泥"], ["suar", "Suar bakar", "Flaring", "火炬燃烧"]) }); },
  "in-eik-kumulatif": (d) => { const k = F(d, "co2").kumulatif; return hasil([{ label: n("Hanya fosil, semen", "Fossil and cement only", "仅化石与水泥"), v: k.fosil }, { label: n("Hanya perubahan lahan", "Land-use change only", "仅土地利用变化"), v: k.lahan }, { label: n("Gabungan", "Combined", "合计"), v: k.semua }], k.semua, n("Gabungan", "Combined", "合计")); },
  "in-eik-konsumsi": (d) => { const b = F(d, "co2").konsumsi, t = b.at(-1); return hasil(b, t.konsumsi, null, { seri: seri(["produksi", "Di dalam negeri (produksi)", "Territorial (production)", "生产端"], ["konsumsi", "Basis konsumsi", "Consumption-based", "消费端"]) }); },
  "in-eik-kaya": (d) => {
    const k = F(d, "co2").kaya, [p, g, e, c] = k.langkah;
    return hasil([total(String(k.awal), k.c0), langkah(n("Penduduk", "Population", "人口"), p), langkah(n("PDB per orang", "GDP per person", "人均GDP"), g), langkah(n("Energi per PDB", "Energy per GDP", "单位GDP能耗"), e), langkah(n("CO2 per energi", "CO2 per energy", "单位能耗CO2"), c), total(String(k.ujung), k.c1)], g, n("PDB per orang", "GDP per person", "人均GDP"));
  },
  "in-eik-emisi-listrik": (d) => {
    const l = F(d, "ember").listrik, [bara, gas, minyak, lain] = l.langkah;
    return hasil([total("2000", l.awal), langkah(n("Batu bara", "Coal", "煤电"), bara), langkah(n("Gas", "Gas", "天然气"), gas), langkah(n("Minyak, lainnya", "Oil and other fossil", "石油等"), minyak), langkah(n("Terbarukan", "Renewables", "可再生能源"), lain), total("2025", l.akhir)], persen(bara, l.akhir - l.awal), n("Batu bara", "Coal", "煤电"));
  },
  "in-eik-intensitas-bara": (d) => { const b = F(d, "ember").intensitas, i = b.find((r) => r.ri); return hasil(b, i.v, i.label); },
  "in-eik-pltu-2050": (d) => {
    const u = unitHidup(d), U = [30, 35, 40], tahun = Array.from({ length: 8 }, (_, i) => 2026 + i * 5);
    const hidup = (y, L) => jumlah(u.filter((x) => x.th <= y && y < x.th + L), (x) => x.co2_gem_jt);
    const b = tahun.map((y) => ({ label: String(y), ...Object.fromEntries(U.map((L) => [`u${L}`, hidup(y, L)])) }));
    const sesudah = jumlah(u, (x) => x.co2_gem_jt * Math.max(0, x.th + 35 - Math.max(x.th, 2051)));
    return hasil(b, sesudah / 1000, null, { seri: seri(["u30", "Umur 30 tahun", "30-year life", "寿命30年"], ["u35", "Umur 35 tahun", "35-year life", "寿命35年"], ["u40", "Umur 40 tahun", "40-year life", "寿命40年"]) });
  },
  "in-eik-co2-terkunci": (d) => {
    const u = d["pltu.json"].unit.filter((x) => x.st === "operasi" && x.th && x.co2_gem_jt && x.sisa_umur > 0), m = new Map();
    for (const x of u) { const k = x.th < 2000 ? 0 : Math.floor(x.th / 5) * 5; m.set(k, (m.get(k) ?? 0) + x.co2_gem_jt * x.sisa_umur); }
    const b = [...m].toSorted((p, q) => p[0] - q[0]).map(([k, v]) => ({ label: k ? `${k}-${k + 4}` : n("Sebelum 2000", "Before 2000", "2000年以前"), v: v / 1000 }));
    return hasil(b, jumlah(b, (r) => r.v));
  },
  "in-eik-teknologi-pltu": (d) => {
    const nama = { subcritical: n("Subkritis", "Subcritical", "亚临界"), supercritical: n("Superkritis", "Supercritical", "超临界"), "ultra-supercritical": n("Ultra-superkritis", "Ultra-supercritical", "超超临界") }, u = d["pltu.json"].unit.filter((x) => x.st === "operasi" && x.co2_gem_jt), m = new Map();
    for (const x of u) { const k = x.tek ?? ""; m.set(k, (m.get(k) ?? 0) + x.co2_gem_jt); }
    const b = turun([...m].map(([k, v]) => ({ label: nama[k] ?? n("Tak tercatat", "Not recorded", "未记录"), v, k })));
    return hasil(b, persen(m.get("subcritical") ?? 0, jumlah(b, (r) => r.v)), nama.subcritical);
  },
  "in-eik-daur-hidup": (d) => { const b = F(d, "ipcc").ipcc, bara = b[0], surya = b.find((r) => r.label.en === "Utility solar PV"); return hasil(b, bara.t / surya.t, null, { tengahNama: n("Garis tegak: median", "Tick: median", "竖线：中位数") }); },
  "in-eik-balik-emisi": (d) => {
    const { ipcc, umur_plts: L } = F(d, "ipcc"), s = ipcc.find((r) => r.label.en === "Utility solar PV"), j = F(d, "ember").jaringan;
    const b = PAYBACK.map(([k, id, en, zh]) => ({ label: n(id, en, zh), a: (L * s.a) / j[k], b: (L * s.b) / j[k], t: (L * s.t) / j[k] }));
    return hasil(b, b[2].t, b[2].label, { tengahNama: n("Garis tegak: median", "Tick: median", "竖线：中位数") });
  },
  "in-eik-suhu": (d) => {
    const s = F(d, "suhu").suhu, rata = (y) => { const a = s.filter((r) => Math.floor(r.label / 10) * 10 === y); return jumlah(a, (r) => r.v) / a.length; }, awal = rata(1980);
    const b = [1990, 2000, 2010, 2020].map((y) => ({ label: `${y}-${String(Math.min(y + 9, +s.at(-1).label)).slice(2)}`, v: Math.max(0, rata(y) - awal) }));
    return hasil(b, b.at(-1).v);
  },
  "in-eik-muka-laut": (d) => {
    const m = F(d, "laut").muka, dasar = Math.min(...m.map((r) => r.v)), b = m.filter((r) => r.label % 10 === 0 || r === m.at(-1)).map((r) => ({ label: r.label, naik: r.v - dasar }));
    return hasil(b, m.at(-1).v - m[0].v, null, { seri: seri(["naik", "Di atas titik terendah", "Above the lowest year", "高于最低年份"]) });
  },
  "in-eik-semua-gas": (d) => { const b = F(d, "co2").perkapita, i = b.find((r) => r.label.id === "Indonesia"); return hasil(b, i.b, i.label, { kepA: n("CO2 fosil saja", "Fossil CO2 only", "仅化石CO2"), kepB: n("Semua gas rumah kaca, lahan", "All greenhouse gases and land", "全部温室气体含土地") }); },
};
