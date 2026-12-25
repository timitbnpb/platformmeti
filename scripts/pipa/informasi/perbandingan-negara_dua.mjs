/* node scripts/pipa/informasi/perbandingan-negara_dua.mjs <folder>...
   Folder berisi ember.csv (Ember yearly full release), co2.csv (owid/co2-data), irena_2015.json dan irena_2025.json
   (IRENASTAT, kapasitas per negara dan teknologi), electric-car-sales-share.csv (grapher OWID, semua tahun). */
import fs from "node:fs";
import { csv, angka, tulis } from "./perbandingan-negara_alat.mjs";

const folder = process.argv.slice(2);
const baca = (f) => fs.readFileSync(`${folder.find((d) => fs.existsSync(`${d}/${f}`))}/${f}`, "utf8");
const n = (id, en, zh) => ({ id, en, zh });
const DN = ["id", "en", "zh"].map((b) => new Intl.DisplayNames([b], { type: "region" }));
const ISO = Object.fromEntries("IDN:ID VNM:VN THA:TH MYS:MY PHL:PH SGP:SG MMR:MM KHM:KH LAO:LA BRN:BN CHN:CN IND:IN JPN:JP KOR:KR PAK:PK BGD:BD LKA:LK NZL:NZ AUS:AU ZAF:ZA POL:PL ARE:AE BLR:BY IRN:IR BRA:BR CHL:CL URY:UY SEN:SN USA:US CAN:CA MEX:MX ARG:AR DEU:DE GBR:GB FRA:FR ITA:IT RUS:RU SAU:SA TUR:TR ESP:ES NLD:NL GRC:GR HUN:HU JOR:JO LBN:LB CYP:CY NAM:NA KEN:KE ISL:IS EGY:EG MAR:MA ISR:IL PRT:PT BEL:BE AUT:AT CHE:CH SWE:SE NOR:NO DNK:DK EST:EE NPL:NP TWN:TW NGA:NG ETH:ET KAZ:KZ UZB:UZ IRQ:IQ CUB:CU DOM:DO HND:HN SLV:SV".split(" ").map((x) => x.split(":")));
const negara = (a) => { if (!ISO[a]) throw new Error(`kode ${a}`); const [id, en, zh] = DN.map((d) => d.of(ISO[a])); return { id, en, zh }; };
const DUNIA = n("Dunia", "World", "全球"), KAWASAN = n("ASEAN", "ASEAN", "东盟");
const nm = (a) => (a === "World" ? DUNIA : a === "ASEAN" ? KAWASAN : negara(a));
const seri = (a) => a.map((k) => ({ k, nama: nm(k) }));
const tempel = (l, id, en, zh) => n(`${l.id} ${id}`, `${l.en} ${en}`, `${l.zh}${zh}`);

const E = new Map(), negaraEmber = new Map(), G20 = [];
for (const x of csv(baca("ember.csv"))) {
  const a = x["ISO 3 code"] || x.Area;
  E.set(`${a}|${x.Year}|${x["Electricity source"]}`, x);
  if (x["Area type"] === "Country or economy") { negaraEmber.set(a, x.Area); if (Number(x["G20 member"]) === 1 || x["G20 member"] === "True") if (!G20.includes(a)) G20.push(a); }
}
const g = (a, y, s, k = "Generation (TWh)") => angka(E.get(`${a}|${y}|${s}`)?.[k], 4);
const sh = (a, y, s) => g(a, y, s, "Share of generation (%)");
const cap = (a, y, s) => g(a, y, s, "Capacity (GW)");
const ASEAN = ["IDN", "VNM", "THA", "MYS", "PHL", "SGP", "MMR", "KHM", "LAO", "BRN"];
const RI = negara("IDN");
const th = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const bl = (x, d = 1) => (x === null || !Number.isFinite(x) ? null : Number(x.toFixed(d)));
const tambahkan = (...a) => (a.includes(null) ? null : a.reduce((t, x) => t + x, 0));
const wsr = (a, y) => tambahkan(sh(a, y, "Solar"), sh(a, y, "Wind") ?? (sh(a, y, "Solar") === null ? null : 0));
const deret = (tahun, negaraList, f, d = 1) => tahun.map((y) => ({ label: String(y), ...Object.fromEntries(negaraList.map((a) => [a, bl(f(a, y), d)])) })).filter((r) => negaraList.some((a) => r[a] !== null));
const akhir = (b, k) => b.findLast((r) => r[k] !== null)[k];
const kartu = (baris, nilai, nama, lain) => ({ baris, ringkas: { nilai, ...(nama ? { nama } : {}) }, ...lain });
if (G20.length < 15) throw new Error("G20");

const ember = {}, ember2 = {};

{ const l = ["IDN", "CHN", "IND", "ZAF", "POL", "AUS"], b = deret(th(2000, 2025), l, (a, y) => sh(a, y, "Coal"));
  ember.baraTurun = kartu(b, akhir(b, "IDN"), RI, { seri: seri(l) }); }

{ const b = ASEAN.flatMap((a) => {
    const t = th(2016, 2025).flatMap((y) => (cap(a, y, "Solar") === null || cap(a, y - 1, "Solar") === null ? [] : [[y, cap(a, y, "Solar") - cap(a, y - 1, "Solar")]]));
    const top = t.toSorted((p, q) => q[1] - p[1])[0];
    return top && top[1] >= 0.005 ? [{ label: tempel(negara(a), `(${top[0]})`, `(${top[0]})`, `（${top[0]}年）`), v: bl(top[1], 2), ri: a === "IDN" }] : [];
  }).toSorted((p, q) => q.v - p.v), i = b.find((r) => r.ri);
  ember.suryaLompat = kartu(b, i.v, i.label); }

{ const b = th(2018, 2025).map((y) => ({ label: String(y), ps: bl(g("PAK", y, "Solar")), pd: bl(g("PAK", y, "Demand")), is: bl(g("IDN", y, "Solar")), id: bl(g("IDN", y, "Demand")) }));
  ember.pakistan = kartu(b, bl(b.at(-1).ps - b.find((r) => r.label === "2021").ps), negara("PAK"), { skalaSendiri: true, seri: [{ k: "ps", nama: n("Pakistan: surya", "Pakistan: solar", "巴基斯坦：光伏") }, { k: "pd", nama: n("Pakistan: permintaan", "Pakistan: demand", "巴基斯坦：需求") }, { k: "is", nama: n("Indonesia: surya", "Indonesia: solar", "印尼：光伏") }, { k: "id", nama: n("Indonesia: permintaan", "Indonesia: demand", "印尼：需求") }] }); }

/* Peringkat di antara semua negara yang datanya ada; baris Indonesia selalu masuk delapan pertama. */
const tujuhPlusRI = (semua) => {
  const u = semua.toSorted((p, q) => q.v - p.v), i = u.findIndex((r) => r.a === "IDN"), atas = u.slice(0, 7);
  const riBaris = { a: "IDN", v: u[i].v };
  const b = (i < 7 ? u.slice(0, 8) : [...atas, riBaris]).map((r) => ({ label: r.a === "IDN" ? tempel(RI, `(peringkat ${i + 1} dari ${u.length})`, `(rank ${i + 1} of ${u.length})`, `（${u.length}个中第${i + 1}）`) : negara(r.a), v: bl(r.v), ri: r.a === "IDN" }));
  const x = b.find((r) => r.ri);
  return kartu(b, x.v, x.label);
};
const semuaNegara = [...negaraEmber.keys()];
const TANPA_HIDRO = ["Solar", "Wind", "Bioenergy", "Other renewables"];
const tanpaHidro = (a, y) => TANPA_HIDRO.reduce((t, s) => t + (sh(a, y, s) ?? 0), 0);
ember.tanpaHidro = tujuhPlusRI(semuaNegara.filter((a) => (g(a, 2024, "Total generation") ?? 0) >= 50 && sh(a, 2015, "Solar") !== null).map((a) => ({ a, v: tanpaHidro(a, 2024) - tanpaHidro(a, 2015) })));
ember.tambahAnginSurya = tujuhPlusRI(semuaNegara.filter((a) => g(a, 2024, "Solar") !== null && g(a, 2019, "Solar") !== null).map((a) => ({ a, v: g(a, 2024, "Solar") + (g(a, 2024, "Wind") ?? 0) - g(a, 2019, "Solar") - (g(a, 2019, "Wind") ?? 0) })));

{ const imp = (a, y) => { const i = g(a, y, "Net imports"), d = g(a, y, "Demand"); return i === null || !d ? null : bl((i / d) * 100); };
  const b = ASEAN.filter((a) => a !== "LAO").flatMap((a) => (imp(a, 2015) === null || imp(a, 2024) === null ? [] : [{ label: negara(a), a: imp(a, 2015), b: imp(a, 2024) }])).toSorted((p, q) => q.b - p.b);
  ember.impor = kartu(b, imp("IDN", 2024), RI, { kepA: n("2015", "2015", "2015年"), kepB: n("2024", "2024", "2024年") }); }

{ const l = ["IDN", "THA", "SGP", "MYS", "VNM", "PHL", "MMR", "BRN"], b = deret(th(2000, 2025), l, (a, y) => sh(a, y, "Gas"));
  ember.gas = kartu(b, akhir(b, "IDN"), RI, { seri: seri(l) }); }


{ const l = ["IDN", "PHL", "JPN", "NZL", "LKA"], b = deret(th(2010, 2024), l, wsr);
  ember.pulau = kartu(b, akhir(b, "IDN"), RI, { seri: seri(l) }); }

{ const l = "IDN VNM THA MYS PHL SGP KHM CHN IND JPN KOR PAK BGD LKA NZL AUS ZAF TUR SAU ARE USA CAN MEX BRA ARG CHL URY DEU GBR FRA ITA ESP NLD GRC HUN BEL POL JOR LBN CYP NAM MAR EGY ISR EST SEN".split(" ");
  const b = l.flatMap((a) => { const x = g(a, 2024, "Demand"), y = sh(a, 2024, "Solar"), r = g(a, 2024, "Solar"); return x && y !== null ? [{ label: negara(a), x: bl(x, 2), y: bl(y, 2), r: bl(r, 2) }] : []; });
  ember.kecil = kartu(b, b[0].y, RI, { logX: true, sumbu: { x: n("Permintaan listrik (TWh)", "Electricity demand (TWh)", "用电需求（TWh）"), y: n("Porsi surya (%)", "Solar share (%)", "光伏占比（%）"), r: n("Listrik surya (TWh)", "Solar power (TWh)", "光伏发电量（TWh）") } }); }

{ const mw = (a, y) => { const c = cap(a, y, "Bioenergy"); return c === null ? null : bl(c * 1000, 0); };
  const b = ASEAN.flatMap((a) => (mw(a, 2015) === null || mw(a, 2024) === null || !(mw(a, 2015) || mw(a, 2024)) ? [] : [{ label: negara(a), a: mw(a, 2015), b: mw(a, 2024) }])).toSorted((p, q) => q.b - p.b);
  ember.bio = kartu(b, mw("IDN", 2024), RI, { kepA: n("2015", "2015", "2015年"), kepB: n("2024", "2024", "2024年") }); }

{ const R = ["Hydro", "Solar", "Wind", "Bioenergy", "Other renewables"], L = ["Coal", "Gas", "Other fossil", "Nuclear"];
  const naik = (a, y, ss) => ss.reduce((t, s) => t + Math.max(0, cap(a, y, s) !== null && cap(a, y - 1, s) !== null ? cap(a, y, s) - cap(a, y - 1, s) : 0), 0);
  const b = ASEAN.flatMap((a) => th(2019, 2024).flatMap((y) => { const r = naik(a, y, R), t = r + naik(a, y, L); return t >= 0.05 ? [{ label: negara(a), kolom: String(y), v: bl((r / t) * 100, 0), ri: a === "IDN" }] : []; }));
  const i = b.findLast((r) => r.ri);
  ember.tambahTerbarukan = kartu(b, i.v, tempel(RI, i.kolom, i.kolom, `${i.kolom}年`)); }

{ const l = ["ARE", "BLR", "IRN"], b = deret(th(2010, 2025), l, (a, y) => sh(a, y, "Nuclear"));
  ember.nuklirBaru = kartu(b, akhir(b, "ARE"), negara("ARE"), { seri: seri(l) }); }

{ const d = (ss) => bl(ss.reduce((t, s) => t + (g("JPN", 2014, s) ?? 0) - (g("JPN", 2010, s) ?? 0), 0));
  const langkah = [[n("Nuklir", "Nuclear", "核电"), d(["Nuclear"])], [n("Gas", "Gas", "天然气"), d(["Gas"])], [n("Batu bara", "Coal", "煤电"), d(["Coal"])], [n("Minyak, lainnya", "Oil and other", "石油等"), d(["Other fossil"])], [n("Terbarukan", "Renewables", "可再生能源"), d(["Renewables"])]].map(([label, v]) => ({ label, v }));
  ember.jepang = kartu([{ label: "2010", v: bl(g("JPN", 2010, "Total generation")), total: true }, ...langkah, { label: "2014", v: bl(g("JPN", 2014, "Total generation")), total: true }], -langkah[0].v, n("Nuklir", "Nuclear", "核电")); }

{ const b = th(2015, 2025).map((y) => { const d = (a) => g(a, y, "Solar") - g(a, y - 1, "Solar"); return { label: String(y), v: bl((d("CHN") / d("World")) * 100) }; });
  ember.cinaSurya = kartu(b, b.at(-1).v, tempel(negara("CHN"), "2025", "2025", "2025年")); }

{ const l = ["IDN", "ASEAN", "World"], b = deret(th(2000, 2025), l, wsr);
  ember.jarak = kartu(b, bl(akhir(b, "World") - akhir(b, "IDN")), null, { seri: seri(l) }); }

{ const l = ["IDN", "VNM", "ZAF", "SEN"], b = deret(th(2018, 2025), l, (a, y) => sh(a, y, "Renewables"));
  ember2.jetp = kartu(b, akhir(b, "IDN"), RI, { seri: seri(l) }); }

{ const b = G20.filter((a) => sh(a, 2015, "Renewables") !== null && sh(a, 2024, "Renewables") !== null).map((a) => ({ label: negara(a), a: bl(sh(a, 2015, "Renewables")), b: bl(sh(a, 2024, "Renewables")) })).toSorted((p, q) => q.b - p.b);
  ember2.g20 = kartu(b, bl(sh("IDN", 2024, "Renewables")), RI, { kepA: n("2015", "2015", "2015年"), kepB: n("2024", "2024", "2024年") }); }

const CO2 = csv(baca("co2.csv"));
const C = new Map(CO2.map((x) => [`${x.iso_code || x.country}|${x.year}`, x]));
const c = (a, y, k) => angka(C.get(`${a}|${y}`)?.[k], 4);

{ const b = ASEAN.flatMap((a) => { const t = g(a, 2024, "Clean"), p = c(a, 2024, "population"); return t !== null && p ? [{ label: negara(a), v: Math.round((t * 1e9) / p) }] : []; }).toSorted((p, q) => q.v - p.v);
  ember2.bersihOrang = kartu(b, b.find((r) => r.label.id === RI.id).v, RI); }

const G20A = [...new Set([...G20, ...ASEAN])];
{ const b = G20A.flatMap((a) => { const e = g(a, 2024, "Total generation", "Emissions (MtCO2e)"), p = c(a, 2024, "population"); return e !== null && p ? [{ label: negara(a), v: bl((e * 1e6) / p, 2) }] : []; }).toSorted((p, q) => q.v - p.v);
  ember2.emisiOrang = kartu(b, b.find((r) => r.label.id === RI.id).v, RI); }

{ const b = G20A.flatMap((a) => {
    const d = th(2000, 2025).map((y) => [y, g(a, y, "Total generation", "Emissions (MtCO2e)")]).filter((r) => r[1] !== null), kini = g(a, 2024, "Total generation", "Emissions (MtCO2e)");
    if (!d.length || kini === null) return [];
    const [y, m] = d.filter((r) => r[0] <= 2024).reduce((x, r) => (r[1] > x[1] ? r : x)), turun = (1 - kini / m) * 100;
    return turun >= 10 && m >= 5 ? [{ label: negara(a), turun: bl(turun), tahun: y, puncak: bl(m), kini: bl(kini) }] : [];
  }).toSorted((p, q) => q.turun - p.turun);
  ember2.puncakEmisi = kartu(b.map(({ tahun, ...r }) => ({ ...r, label: tempel(r.label, `(puncak ${tahun})`, `(peak ${tahun})`, `（峰值${tahun}年）`) })), b.length, null, { kolom: [{ k: "turun", judul: n("Turun dari puncak (%)", "Below peak (%)", "较峰值降幅（%）"), d: 1 }, { k: "puncak", judul: n("Puncak (juta ton)", "Peak (million t)", "峰值（百万吨）"), d: 1 }, { k: "kini", judul: n("2024 (juta ton)", "2024 (million t)", "2024年（百万吨）"), d: 1 }] }); }

{ const b = ASEAN.flatMap((a) => { const k = tambahkan(cap(a, 2024, "Fossil"), cap(a, 2024, "Clean")), d = g(a, 2024, "Demand"); return k && d ? [{ label: negara(a), v: bl(k / ((d * 1000) / 8784), 2) }] : []; }).toSorted((p, q) => q.v - p.v);
  ember2.kapasitasBeban = kartu(b, b.find((r) => r.label.id === RI.id).v, RI); }

{ const S = ["Coal", "Gas", "Other fossil", "Nuclear", "Hydro", "Wind", "Solar", "Bioenergy", "Other renewables"];
  const hhi = (a, y) => (sh(a, y, "Coal") === null && sh(a, y, "Gas") === null && sh(a, y, "Hydro") === null ? null : bl(S.reduce((t, s) => t + ((sh(a, y, s) ?? 0) / 100) ** 2, 0), 2));
  const b = ASEAN.flatMap((a) => (hhi(a, 2000) === null || hhi(a, 2024) === null ? [] : [{ label: negara(a), a: hhi(a, 2000), b: hhi(a, 2024) }])).toSorted((p, q) => q.b - p.b);
  ember2.hhi = kartu(b, hhi("IDN", 2024), RI, { kepA: n("2000", "2000", "2000年"), kepB: n("2024", "2024", "2024年") }); }

{ const acuan = sh("IDN", 2025, "Solar");
  const b = ["CHN", "IND", "VNM", "THA", "MYS", "PHL", "PAK", "JPN", "AUS", "BRA", "ZAF", "SAU"].flatMap((a) => {
    const y = th(2000, 2025).find((t) => (sh(a, t, "Solar") ?? -1) >= acuan), t = th(2000, 2025).findLast((t2) => sh(a, t2, "Solar") !== null);
    return y ? [{ label: tempel(negara(a), `(${y})`, `(${y})`, `（${y}年）`), lalu: 2025 - y, twh: bl(g(a, y, "Solar"), 2), kini: bl(sh(a, t, "Solar")) }] : [];
  }).toSorted((p, q) => q.lalu - p.lalu);
  ember2.setaraSurya = kartu(b, bl(acuan, 2), tempel(RI, "2025", "2025", "2025年"), { kolom: [{ k: "lalu", judul: n("Tahun sebelum 2025", "Years before 2025", "早于2025年（年）"), d: 0 }, { k: "twh", judul: n("Surya saat itu (TWh)", "Solar then (TWh)", "当时光伏（TWh）"), d: 2 }, { k: "kini", judul: n("Porsi surya terakhir (%)", "Latest solar share (%)", "最新光伏占比（%）"), d: 1 }] }); }

{ const b = deret(th(2010, 2025), ["ZAF"], () => 0).map((r) => ({ label: r.label, surya: bl(g("ZAF", +r.label, "Solar")), angin: bl(g("ZAF", +r.label, "Wind")) }));
  ember2.afsel = kartu(b, bl(b.at(-1).surya + b.at(-1).angin), tempel(negara("ZAF"), "2025", "2025", "2025年"), { seri: [{ k: "surya", nama: n("Surya", "Solar", "太阳能") }, { k: "angin", nama: n("Angin", "Wind", "风电") }] }); }

{ const J = [["Hydro", n("Terbanyak dari hidro", "Mostly hydro", "以水电为主")], ["Wind", n("Terbanyak dari angin", "Mostly wind", "以风电为主")], ["Solar", n("Terbanyak dari surya", "Mostly solar", "以光伏为主")], ["Bioenergy", n("Terbanyak dari bioenergi", "Mostly bioenergy", "以生物质为主")], ["Other renewables", n("Terbanyak dari panas bumi dan lainnya", "Mostly geothermal and other", "以地热等为主")]];
  const m = new Map();
  let total = 0;
  for (const a of semuaNegara) if ((sh(a, 2024, "Renewables") ?? 0) > 50) { const top = J.reduce((x, y) => ((sh(a, 2024, y[0]) ?? 0) > (sh(a, 2024, x[0]) ?? 0) ? y : x)); m.set(top, (m.get(top) ?? 0) + 1); total++; }
  ember2.mayoritas = kartu([...m].map(([[, label], v]) => ({ label, v })).toSorted((p, q) => q.v - p.v), total, null); }

{ const d = (a, s) => { const u = (y) => { const t = g(a, y, s), p = c(a, y, "population"); return t === null || !p ? null : (t * 1e9) / p; }; return u(2024) === null || u(2014) === null ? null : Math.round(u(2024) - u(2014)); };
  const b = ASEAN.flatMap((a) => (d(a, "Fossil") === null || d(a, "Clean") === null ? [] : [{ label: negara(a), a: d(a, "Fossil"), b: d(a, "Clean") }])).toSorted((p, q) => q.a + q.b - p.a - p.b);
  const i = b.find((r) => r.label.id === RI.id);
  ember2.tambahOrang = kartu(b, bl((i.a / (i.a + i.b)) * 100), RI, { kepA: n("Dari fosil", "From fossil", "来自化石能源"), kepB: n("Dari sumber bersih", "From clean sources", "来自清洁能源") }); }

const metaE = { sumber: "Ember, Yearly Electricity Data", url: "https://ember-energy.org/data/yearly-electricity-data/", lisensi: "CC BY 4.0", periode: "2000-2025" };
tulis("perbandingan-negara-ember_tren", { ...metaE, catatan: "Agregat olahan dari Ember: porsi, pembangkitan, kapasitas, dan impor bersih per negara. Tahun terakhir tiap negara berbeda; perbandingan lintas negara memakai 2024." }, ember);
tulis("perbandingan-negara-ember_orang", { ...metaE, sumber: "Ember, Yearly Electricity Data; penduduk dari Our World in Data (co2-data)", catatan: "Agregat olahan dari Ember; angka per orang memakai penduduk tahun yang sama. Kedua sumber CC BY 4.0." }, ember2);

/* --- energi dan CO2 per orang (OWID co2-data) --- */
const co2 = {};
{ const l = ["IDN", "VNM", "THA", "MYS", "IND", "CHN"], y1 = th(2000, 2025).findLast((y) => l.every((a) => c(a, y, "energy_per_capita") !== null));
  const b = deret(th(2000, y1), l, (a, y) => c(a, y, "energy_per_capita"), 0);
  co2.energiOrang = kartu(b, akhir(b, "IDN"), RI, { seri: seri(l) }); }
{ const l = ["IDN", "VNM", "THA", "IND", "CHN", "World"], b = deret(th(2000, 2024), l, (a, y) => c(a === "World" ? "World" : a, y, "co2_per_capita"), 2);
  co2.co2Orang = kartu(b, akhir(b, "IDN"), RI, { seri: seri(l) }); }
{ const ch = (a, k) => { const u = (y) => (k === "pdb" ? (c(a, y, "gdp") && c(a, y, "population") ? c(a, y, "gdp") / c(a, y, "population") : null) : c(a, y, "co2_per_capita")); return u(2012) && u(2022) !== null ? bl((u(2022) / u(2012) - 1) * 100) : null; };
  const b = ["IDN", "VNM", "THA", "MYS", "PHL", "IND", "CHN", "JPN", "KOR", "USA", "DEU", "GBR"].flatMap((a) => (ch(a, "pdb") === null || ch(a, "co2") === null ? [] : [{ label: negara(a), a: ch(a, "pdb"), b: ch(a, "co2") }]));
  co2.lepas = kartu(b, ch("IDN", "co2"), RI, { kepA: n("PDB per orang", "GDP per person", "人均GDP"), kepB: n("CO2 per orang", "CO2 per person", "人均CO2") }); }
tulis("perbandingan-negara-co2", { sumber: "Our World in Data, CO2 and Greenhouse Gas Emissions (olahan Global Carbon Project, Energy Institute, Maddison, dll.)", url: "https://github.com/owid/co2-data", lisensi: "CC BY 4.0", periode: "2000-2024", catatan: "Energi per orang adalah energi primer (kWh). CO2 hanya bahan bakar fosil dan semen. PDB dalam dolar internasional (Maddison), tersedia sampai 2022." }, co2);

/* --- kapasitas menurut IRENA --- */
const irena = (t) => {
  const d = JSON.parse(baca(`irena_${t}.json`)), [, nT] = d.size, ia = d.dimension["Country/area"].category.index, it = d.dimension.Technology.category.index;
  return (a, tek) => d.value[ia[a] * nT + it[tek]] ?? null;
};
const lama = irena(2015), baru = irena(2025), ir = {};
const dua = (l, tek, f) => l.flatMap((a) => (baru(a, tek) ? [{ label: negara(a), a: f(lama(a, tek) ?? 0), b: f(baru(a, tek)) }] : [])).toSorted((p, q) => q.b - p.b);
const kep = { kepA: n("2015", "2015", "2015年"), kepB: n("2025", "2025", "2025年") };
{ const b = dua(["CHN", "VNM", "JPN", "KOR", "TWN", "IND"], "21", (v) => bl(v / 1000, 2));
  ir.lepas = kartu(b, b[0].b, b[0].label, kep); }
{ const b = dua(["USA", "IDN", "PHL", "TUR", "NZL", "KEN", "MEX", "ITA", "ISL", "JPN"], "15", (v) => Math.round(v));
  ir.panas = kartu(b, b.find((r) => r.label.id === RI.id).b, RI, kep); }
tulis("perbandingan-negara-irena", { sumber: "IRENA (2026), Renewable Energy Statistics 2026, IRENASTAT", url: "https://pxweb.irena.org/pxweb/en/IRENASTAT/", lisensi: "IRENA: pemakaian nonkomersial dengan atribusi", periode: "2015 dan 2025", catatan: "Kapasitas terpasang listrik akhir tahun, semua sambungan jaringan." }, ir);

/* --- mobil listrik --- */
{ const m = new Map(csv(baca("electric-car-sales-share.csv")).map((x) => [`${x.Code === "OWID_WRL" ? "World" : x.Code}|${x.Year}`, x["Share of new cars that are electric"]]));
  const l = ["IDN", "VNM", "THA", "CHN", "IND", "World"], b = deret(th(2019, 2025), l, (a, y) => angka(m.get(`${a}|${y}`)), 2);
  tulis("perbandingan-negara-mobil", { sumber: "Our World in Data, electric car sales share (data IEA Global EV Outlook)", url: "https://ourworldindata.org/grapher/electric-car-sales-share", lisensi: "CC BY 4.0", periode: "2019-2025", catatan: "Mobil listrik mencakup baterai murni dan hibrida colok, sebagai persen penjualan mobil baru." }, { mobil: kartu(b, akhir(b, "IDN"), RI, { seri: seri(l) }) }); }
