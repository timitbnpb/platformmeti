/* node scripts/pipa/informasi/pendanaan-dan-investasi.mjs <folder berisi:
   gcf.json         GET https://api.gcfund.org/v1/projects (boleh masih gzip)
   irena.json       POST https://pxweb.irena.org/api/v1/en/IRENASTAT/Finance/PUBFIN_2026_H2_PX.px  {"query":[],"response":{"format":"json-stat2"}}
   wb_<kode>.json   https://api.worldbank.org/v2/country/IDN;VNM;THA;MYS;PHL;SGP;MMR;KHM;LAO;BRN;IND;CHN;BRA/indicator/<kode>?format=json&per_page=2000&date=1990:2025>
   Hanya agregat olahan; baris mentah tidak disalin. */
import fs from "node:fs";
import zlib from "node:zlib";
import { tulis, negara } from "./perbandingan-negara_alat.mjs";
const dir = process.argv[2];
if (!dir) { console.error("Pakai: node <skrip> <folder masukan>"); process.exit(1); }
const j = (f) => { const b = fs.readFileSync(`${dir}/${f}`); return JSON.parse(b[0] === 0x1f ? zlib.gunzipSync(b) : b); };
const bulat = (x, d = 1) => +x.toFixed(d);
const sum = (a, f = (x) => x) => a.reduce((s, x) => s + (f(x) || 0), 0);
const kuantil = (a, q) => { const s = a.toSorted((x, y) => x - y), i = (s.length - 1) * q, lo = Math.floor(i); return s[lo] + (s[Math.ceil(i)] - s[lo]) * (i - lo); };

/* ---------- Green Climate Fund ---------- */
const G = j("gcf.json");
const porsiEnergi = (x) => (parseFloat((x.ResultAreas ?? []).find((a) => a.Area === "Energy generation and access")?.Value) || 0) / 100;
const E = G.filter((x) => porsiEnergi(x) > 0);
const cair = (x) => sum(x.Disbursements ?? [], (d) => d.AmountDisbursedUSDeq);
const bln = (a, b) => (Date.parse(b) - Date.parse(a)) / (86400000 * 30.4375);
const rasio = (a) => bulat(sum(a, (x) => x.TotalCoFinancing) / sum(a, (x) => x.TotalGCFFunding), 2);
const NAMA = {
  FP083: ["Mitigasi risiko panas bumi", "Geothermal risk mitigation", "地热风险缓释"], FP099: ["Climate Investor One", "Climate Investor One", "气候投资者一号"], FP151: ["SnCF Global, bantuan teknis", "SnCF Global, technical help", "SnCF全球技术援助"],
  FP152: ["SnCF Global, ekuitas", "SnCF Global, equity", "SnCF全球股权"], FP156: ["Pembiayaan hijau ASEAN (ACGF)", "ASEAN green finance (ACGF)", "东盟绿色融资(ACGF)"], FP190: ["Climate Investor Two", "Climate Investor Two", "气候投资者二号"],
  FP197: ["Penjaminan obligasi hijau (GGC)", "Green Guarantee Company", "绿色担保公司"], FP204: ["Mitigasi risiko energi terbarukan", "Renewables risk mitigation", "可再生能源风险缓释"], FP223: ["Project GAIA", "Project GAIA", "GAIA项目"],
  FP240: ["Riset dan inovasi iklim", "Climate R&D programme", "气候研发计划"], FP296: ["Dana dekarbonisasi Navis", "Navis decarbonisation fund", "Navis脱碳基金"], FP317: ["Ekosistem biru Halo", "Blue Halo ecosystem", "蓝色生态机制"],
  FP130: ["Pembayaran hasil REDD+", "REDD+ results payment", "REDD+成果付款"], FP196: ["Efisiensi energi industri", "Industrial energy efficiency", "工业能效"], FP248: ["Lahan dan hutan yurisdiksi", "Jurisdictional land use", "辖区土地利用"],
  SAP070: ["Ketahanan banjir warga", "Community flood resilience", "社区防洪"],
};
const nm = (x) => { const a = NAMA[x.ApprovedRef]; if (!a) throw new Error(`nama ${x.ApprovedRef}`); return { id: a[0], en: a[1], zh: a[2] }; };
const idn = G.filter((x) => x.Countries.some((c) => c.ISO3 === "IDN"));
const pendamping = idn.filter((x) => porsiEnergi(x) > 0).map((x) => ({ label: nm(x), v: bulat(x.TotalCoFinancing / x.TotalGCFFunding, 2) })).toSorted((a, b) => b.v - a.v);
const tunggal = idn.filter((x) => x.Countries.length === 1).map((x) => ({ label: nm(x), a: bulat(x.TotalGCFFunding / 1e6), b: bulat(cair(x) / 1e6) })).toSorted((a, b) => b.a - a.a);

const inst = new Map();
for (const x of E) for (const f of x.Funding ?? []) if (f.Source === "GCF") inst.set(f.Instrument, (inst.get(f.Instrument) || 0) + (f.BudgetUSDeq || 0) * porsiEnergi(x));
const instrumen = [...inst].map(([k, v]) => ({ k, v: bulat(v / 1e6) })).toSorted((a, b) => b.v - a.v);

/* minHari: tanggal mulai yang sama persis dengan persetujuan dianggap isian kosong */
const tunggu = (dari, ke, ok = (v) => v >= 0) => ["Public", "Private"].map((s) => {
  const a = G.filter((x) => x.Sector === s && dari(x) && ke(x)).map((x) => bln(dari(x), ke(x))).filter(ok);
  return { s, n: a.length, bawah: bulat(kuantil(a, 0.25)), tengah: bulat(kuantil(a, 0.5)), atas: bulat(kuantil(a, 0.75)) };
}).concat([(() => { const a = G.filter((x) => dari(x) && ke(x)).map((x) => bln(dari(x), ke(x))).filter(ok); return { s: "Semua", n: a.length, bawah: bulat(kuantil(a, 0.25)), tengah: bulat(kuantil(a, 0.5)), atas: bulat(kuantil(a, 0.75)) }; })()]);
const cairPertama = (x) => (x.Disbursements ?? []).map((d) => d.DateEffective).filter(Boolean).toSorted()[0];

const ent = new Map();
for (const x of E) { const e = x.Entities[0], k = e.Acronym || e.Name; ent.set(k, (ent.get(k) || 0) + x.TotalGCFFunding * porsiEnergi(x)); }
const entitas = [...ent].map(([label, v]) => ({ label: label === "WorldBank" ? "World Bank" : label, v: bulat(v / 1e6, 0) })).toSorted((a, b) => b.v - a.v).slice(0, 10);

const akses = new Map();
for (const x of G) { const e = x.Entities[0], k = e.Access === "International" ? "int" : e.Type; akses.set(k, (akses.get(k) || 0) + x.TotalGCFFunding); }
const ukuran = ["Micro", "Small", "Medium", "Large"].map((k) => ({ k, v: E.filter((x) => x.Size === k).length }));
const sektor = [["Public", "Mitigation"], ["Public", "Adaptation"], ["Public", "Cross-cutting"], ["Private", "Mitigation"], ["Private", "Adaptation"], ["Private", "Cross-cutting"]].map(([s, t]) => { const a = G.filter((x) => x.Sector === s && x.Theme === t); return { s, t, n: a.length, v: rasio(a) }; });
const rSektor = { Public: rasio(G.filter((x) => x.Sector === "Public")), Private: rasio(G.filter((x) => x.Sector === "Private")) };

const co2 = E.filter((x) => porsiEnergi(x) >= 0.5 && x.LifeTimeCO2 > 0).map((x) => x.TotalGCFFunding / x.LifeTimeCO2);
const KELAS = [[0, 2, "< 2"], [2, 5, "2-5"], [5, 10, "5-10"], [10, 20, "10-20"], [20, 50, "20-50"], [50, Infinity, "≥ 50"]];
const biayaCo2 = { n: co2.length, median: bulat(kuantil(co2, 0.5)), kelas: KELAS.map(([a, b, label]) => ({ label, v: co2.filter((v) => v >= a && v < b).length })) };

const thnSetuju = new Map();
for (const x of E) { const t = x.ApprovalDate.slice(0, 4); thnSetuju.set(t, (thnSetuju.get(t) || 0) + x.TotalGCFFunding * porsiEnergi(x)); }
const tahunan = [...thnSetuju].map(([label, v]) => ({ label, v: bulat(v / 1e6, 0) })).toSorted((a, b) => a.label.localeCompare(b.label));

const ASEAN = ["IDN", "VNM", "THA", "MYS", "PHL", "SGP", "MMR", "KHM", "LAO", "BRN"];
const asean = ASEAN.map((iso) => ({ label: negara(iso), ri: iso === "IDN", v: bulat(sum(E, (x) => sum(x.Countries.filter((c) => c.ISO3 === iso), (c) => sum(c.Financing ?? [], (f) => f.GCF)) * porsiEnergi(x)) / 1e6, 1) })).filter((r) => r.v > 0).toSorted((a, b) => b.v - a.v);

const uang = new Map();
for (const x of G) for (const f of x.Funding ?? []) if (f.Source === "GCF") uang.set(f.Currency, (uang.get(f.Currency) || 0) + (f.BudgetUSDeq || 0));

const durasi = [["mitigasi", (x) => x.Theme === "Mitigation"], ["adaptasi", (x) => x.Theme === "Adaptation"], ["lintas", (x) => x.Theme === "Cross-cutting"], ["energi", (x) => porsiEnergi(x) >= 0.5]].map(([k, f]) => { const a = G.filter((x) => f(x) && x.DurationMonths > 0).map((x) => x.DurationMonths); return { k, n: a.length, v: kuantil(a, 0.5) }; });

tulis("pendanaan-dan-investasi-gcf", { sumber: "Green Climate Fund, Open Data Library: daftar proyek", url: "https://data.greenclimate.fund", lisensi: "lisensi pemakaian ulang tidak tercantum di keluaran API; hanya angka ringkas beratribusi", periode: "disetujui 2015-2026", catatan: "Energi = proyek dengan porsi hasil pembangkitan dan akses energi di atas nol; nilai dananya dikalikan porsi itu. Nilai proyek multinegara penuh kecuali pada angka per negara." }, {
  nProyek: G.length, nEnergi: E.length, pendamping, tunggal, instrumen, setuju: tunggu((x) => x.ApprovalDate, (x) => x.DateImplementationStart, (v) => v > 0), cair: tunggu((x) => x.DateImplementationStart, cairPertama),
  entitas, akses: Object.fromEntries([...akses].map(([k, v]) => [k, bulat(v / 1e6, 0)])), ukuran, sektor, rSektor, biayaCo2, tahunan, asean, uang: Object.fromEntries([...uang].map(([k, v]) => [k, bulat(v / 1e6, 0)])), durasi,
});

/* ---------- IRENA public finance ---------- */
const I = j("irena.json");
const idx = (d) => I.dimension[d].category.index;
const urut = (d) => { const i = idx(d); return Array.isArray(i) ? i : Object.keys(i).toSorted((a, b) => i[a] - i[b]); };
const C = urut("Country/area"), T = urut("Technology"), Y = urut("Year").map((k) => Number(I.dimension.Year.category.label[k]));
const NEGARA = C.filter((c) => !/^(EUE|XMX|XCS|XAS|XLA|XAA|XOC|XAF|XME|XDX)$/.test(c));
const RE = ["0", "1", "3", "5", "8", "9", "10", "11", "12", "13", "15", "17", "18"];
const nilai = (c, teks, th) => { let s = 0, ada = false; const ci = C.indexOf(c); if (ci < 0) return null; for (const t of teks) for (let y = 0; y < Y.length; y++) { if (th && (Y[y] < th[0] || Y[y] > th[1])) continue; const v = I.value[(ci * T.length + T.indexOf(t)) * Y.length + y]; if (v !== null) { s += v; ada = true; } } return ada ? s : null; };
const ISO2 = { IDN: "ID", BLR: "BY", AZE: "AZ", LBR: "LR", NER: "NE", BDI: "BI", SLE: "SL", AFG: "AF", MMR: "MM", VNM: "VN", THA: "TH", MYS: "MY", PHL: "PH", SGP: "SG", KHM: "KH", LAO: "LA", BRN: "BN", IND: "IN", CHN: "CN", BRA: "BR", PAK: "PK", ZAF: "ZA", EGY: "EG", MAR: "MA", ARG: "AR", CHL: "CL", MEX: "MX", KEN: "KE", ETH: "ET", UZB: "UZ", KAZ: "KZ", TUR: "TR", BGD: "BD", LKA: "LK", NPL: "NP", COL: "CO", PER: "PE", SAU: "SA", ARE: "AE", NGA: "NG", ZMB: "ZM", UGA: "UG", TZA: "TZ", COD: "CD", AGO: "AO", ECU: "EC", PAN: "PA", DOM: "DO", JOR: "JO", UKR: "UA", RUS: "RU", IRN: "IR", SRB: "RS", CIV: "CI", CMR: "CM", GHA: "GH", SEN: "SN", TUN: "TN", DJI: "DJ", GIN: "GN", SLV: "SV", CRI: "CR", NIC: "NI", BOL: "BO", HND: "HN", GTM: "GT", PNG: "PG", GEO: "GE", ARM: "AM", TJK: "TJ", KGZ: "KG", BTN: "BT", MNG: "MN", MDV: "MV", FJI: "FJ", GAB: "GA", MOZ: "MZ", MWI: "MW", RWA: "RW", BFA: "BF", MLI: "ML", MRT: "MR", NAM: "NA", BWA: "BW", URY: "UY", PRY: "PY", CUB: "CU", VEN: "VE", IRQ: "IQ", DZA: "DZ" };
const DN = ["id", "en", "zh"].map((b) => new Intl.DisplayNames([b], { type: "region" }));
const nn = (c) => { if (!ISO2[c]) throw new Error(`ISO2 ${c}`); const [id, en, zh] = DN.map((d) => d.of(ISO2[c])); return { id, en, zh }; };
const juta = (v) => bulat(v, 0);
const peringkat = (teks, th, n) => {
  const s = NEGARA.map((c) => [c, nilai(c, teks, th)]).filter(([, v]) => v > 0).toSorted((a, b) => b[1] - a[1]);
  const pos = s.findIndex(([c]) => c === "IDN") + 1, baris = s.slice(0, n).map(([c, v]) => ({ label: nn(c), ri: c === "IDN", v: juta(v) }));
  if (pos > n) baris.push({ label: nn("IDN"), ri: true, v: juta(s[pos - 1][1]) });
  return { pos, dari: s.length, idn: pos ? juta(s[pos - 1][1]) : 0, baris };
};
const sepuluh = [2015, 2024];
const reAsean = ASEAN.map((c) => ({ label: negara(c), ri: c === "IDN", v: nilai(c, RE, sepuluh) })).filter((r) => r.v !== null).map((r) => ({ ...r, v: juta(r.v) })).toSorted((a, b) => b.v - a.v);
const bayu = ["IDN", "VNM", "PHL", "IND", "THA"].map((c) => ({ label: nn(c), ri: c === "IDN", v: juta(nilai(c, ["8", "10", "17"], sepuluh) ?? 0) })).toSorted((a, b) => b.v - a.v);
const hidro = ASEAN.map((c) => ({ label: negara(c), ri: c === "IDN", a: nilai(c, ["0"], [2005, 2014]), b: nilai(c, ["0"], sepuluh) })).filter((r) => r.a !== null || r.b !== null).map((r) => ({ ...r, a: juta(r.a ?? 0), b: juta(r.b ?? 0) })).toSorted((x, y) => y.a + y.b - x.a - x.b);
const pusat = Y.map((t) => { const s = NEGARA.map((c) => nilai(c, RE, [t, t]) ?? 0).toSorted((a, b) => b - a); return { label: String(t), v: bulat((sum(s.slice(0, 10)) / sum(s)) * 100) }; });
const porsiRi = [[2000, 2004], [2005, 2009], [2010, 2014], [2015, 2019], [2020, 2024]].map((th) => ({ label: `${th[0]}-${th[1]}`, v: bulat(((nilai("IDN", RE, th) ?? 0) / sum(ASEAN, (c) => nilai(c, RE, th) ?? 0)) * 100) }));
const TEKG = [["surya", ["1", "12"]], ["bayu", ["8", "10", "17"]], ["hidro", ["0"]], ["panas-bumi", ["11"]], ["bioenergi", ["5", "9", "15", "18"]], ["gabungan", ["3"]]];
const porsiTek = (th) => { const t = sum(NEGARA, (c) => nilai(c, RE, th) ?? 0); return TEKG.map(([, a]) => bulat((sum(NEGARA, (c) => nilai(c, a, th) ?? 0) / t) * 100)); };
const awal = porsiTek([2000, 2009]), akhir = porsiTek(sepuluh);
tulis("pendanaan-dan-investasi-irena", { sumber: "IRENA Public Finance Database dan OECD DAC (IRENASTAT PUBFIN 2026 H2)", url: "https://pxweb.irena.org/pxweb/en/IRENASTAT/IRENASTAT__Finance/", lisensi: "IRENA: pemakaian nonkomersial dengan atribusi", periode: "2000-2024", catatan: "Komitmen keuangan publik menurut negara penerima, juta dolar tetap 2023. Baris regional dan multilateral yang tidak bisa dipetakan ke satu negara tidak dihitung. Terbarukan tidak termasuk penyimpanan, nuklir, dan fosil." }, {
  reAsean, surya: peringkat(["1"], sepuluh, 12), bayu, panas: peringkat(["11"], null, 10), hidro, bio: peringkat(["5", "9", "15"], sepuluh, 10), pusat, porsiRi,
  tek: TEKG.map(([k], i) => ({ k, a: awal[i], b: akhir[i] })),
});

/* ---------- Bank Dunia ---------- */
const wb = (k, iso) => Object.fromEntries(j(`wb_${k}.json`)[1].filter((r) => r.countryiso3code === iso && r.value !== null).map((r) => [r.date, r.value]));
const terakhir = (o) => { const t = Object.keys(o).toSorted().at(-1); return t ? { t: Number(t), v: o[t] } : null; };
const bunga = ["IDN", "VNM", "THA", "MYS", "IND", "CHN"].map((c) => {
  const a = wb("FR.INR.LEND", c), b = wb("FR.INR.RINR", c), t = Object.keys(a).filter((x) => x in b).toSorted().at(-1);
  return { c, t: Number(t), a: bulat(a[t]), b: bulat(b[t]) };
});
const selisih = ["IDN", "VNM", "THA", "MYS", "CHN", "SGP", "KHM", "LAO", "PHL", "BRA"].map((c) => ({ c, o: terakhir(wb("FR.INR.LNDP", c)) })).filter((r) => r.o && r.o.t >= 2023).map((r) => ({ c: r.c, t: r.o.t, v: bulat(r.o.v) })).toSorted((a, b) => b.v - a.v);
const kredit = ["IDN", "VNM", "THA", "MYS", "PHL", "IND", "CHN", "BRA", "KHM"].map((c) => ({ c, ...terakhir(wb("FS.AST.PRVT.GD.ZS", c)) })).map((r) => ({ c: r.c, t: r.t, v: bulat(r.v) })).toSorted((a, b) => b.v - a.v);
const kurs = Object.entries(wb("PA.NUS.FCRF", "IDN")).filter(([t]) => t >= "2000").map(([t, v]) => ({ label: t, v: Math.round(v) })).toSorted((a, b) => a.label.localeCompare(b.label));
const fdi = ["2005", "2006", "2007", "2008", "2009", "2010", "2011", "2012", "2013", "2014", "2015", "2016", "2017", "2018", "2019", "2020", "2021", "2022", "2023", "2024", "2025"].map((t) => ({ label: t, ...Object.fromEntries(["IDN", "VNM", "THA", "MYS", "PHL"].map((c) => { const v = wb("BX.KLT.DINV.WD.GD.ZS", c)[t]; return [c, v === undefined ? null : bulat(v, 2)]; })) }));
const perOrang = ["IDN", "VNM", "THA", "MYS", "PHL", "MMR", "KHM", "LAO"].map((c) => { const p = wb("IE.PPI.ENGY.CD", c), th = Object.keys(p).filter((t) => t >= "2015" && t <= "2024"); return { c, n: th.length, v: bulat(sum(th, (t) => p[t]) / wb("SP.POP.TOTL", c)["2024"]) }; }).filter((r) => r.n).toSorted((a, b) => b.v - a.v);
const lbl = (a) => a.map(({ c, ...r }) => ({ label: negara(c), ri: c === "IDN", ...r }));
tulis("pendanaan-dan-investasi-bankdunia", { sumber: "Bank Dunia, World Development Indicators", url: "https://data.worldbank.org/", lisensi: "CC BY 4.0", periode: "2000-2025", catatan: "Bunga, kurs, kredit, investasi asing, dan investasi energi berpartisipasi swasta. Tahun data tiap negara tidak selalu sama." }, { bunga: lbl(bunga), selisih: lbl(selisih), kredit: lbl(kredit), kurs, fdi, perOrang: lbl(perOrang) });
