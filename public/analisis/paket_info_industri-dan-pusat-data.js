/* Kartu info tema industri-dan-pusat-data. Data: scripts/pipa/informasi/industri-dan-pusat-data.mjs. Panduan: docs/perencanaan/RUANG-ANALISIS.md. */
import { n, jumlah, persen, turun, kelompok, PROV } from "./alat.js";

const E = "informasi/industri-dan-pusat-data-energi.json", M = "informasi/industri-dan-pusat-data-manufaktur.json", P = "informasi/industri-dan-pusat-data-pusatdata.json", B = "informasi/industri-dan-pusat-data-ember.json", H = "informasi/industri-dan-pusat-data-panas.json";
const NEG = { IDN: n("Indonesia", "Indonesia", "印尼"), CHN: n("Tiongkok", "China", "中国"), IND: n("India", "India", "印度"), VNM: n("Vietnam", "Viet Nam", "越南"), THA: n("Thailand", "Thailand", "泰国"), MYS: n("Malaysia", "Malaysia", "马来西亚"), PHL: n("Filipina", "Philippines", "菲律宾"), SGP: n("Singapura", "Singapore", "新加坡") };
const NAMA_SDG = { Indonesia: "IDN", Malaysia: "MYS", Philippines: "PHL", Thailand: "THA", "Viet Nam": "VNM" };
const SEKTOR = { B27_1211: n("Besi, baja", "Iron and steel", "钢铁"), B28_1213: n("Kimia, petrokimia", "Chemicals and petrochemicals", "化工与石化"), B35_1214g: n("Kertas, pulp, cetak", "Paper, pulp and printing", "造纸与印刷"), B39_1214o: n("Tanpa rincian", "Not broken down", "未细分") };
const BAHAN = [["B00_CL", n("Batu bara", "Coal", "煤")], ["B03_OP", n("Produk minyak", "Oil products", "油品")], ["B04_NG", n("Gas bumi", "Natural gas", "天然气")], ["B07_EL", n("Listrik", "Electricity", "电力")], ["B05_BW", n("Nabati, limbah", "Biofuels and waste", "生物质与废弃物")]];
const KAW = { "North America (IEA)": n("Amerika Utara", "North America", "北美"), "Europe (IEA)": n("Eropa", "Europe", "欧洲"), China: NEG.CHN, World: n("Dunia", "World", "全球"), "Asia Pacific (IEA)": n("Asia Pasifik", "Asia Pacific", "亚太"), "Middle East (IEA)": n("Timur Tengah", "Middle East", "中东"), "Africa (IEA)": n("Afrika", "Africa", "非洲"), "Central and South America (IEA)": n("Amerika Tengah, Selatan", "Central and South America", "中南美") };
const captive = (d) => d["captive_power.json"].pembangkit.filter((p) => p.bahan_bakar === "batubara");
const dumbTwh = (o) => Object.entries(o).map(([c, [a, b]]) => ({ label: NEG[c], a, b })).toSorted((x, y) => y.b - x.b);

export const hitung = {
  "ind-sektor-neraca": (d) => {
    const b = turun(Object.entries(d[E].sektor).map(([k, v]) => ({ label: SEKTOR[k], v: v.B09_TE / 1000 })));
    return { baris: b, ringkas: { nilai: persen(d[E].sektor.B39_1214o.B09_TE, jumlah(Object.values(d[E].sektor), (v) => v.B09_TE)) } };
  },
  "ind-bahan-baja-kimia": (d) => {
    const s = d[E].sektor, baris = ["B27_1211", "B28_1213", "B39_1214o"].map((k) => ({ label: SEKTOR[k], ...Object.fromEntries(BAHAN.map(([b]) => [b, persen(s[k][b] || 0, s[k].B09_TE)])) }));
    return { baris, seri: BAHAN.map(([k, nama]) => ({ k, nama })), ringkas: { nilai: persen(s.B27_1211.B00_CL, s.B27_1211.B09_TE) } };
  },
  "ind-porsi-listrik": (d) => {
    const b = turun(Object.entries(d[E].negara).map(([c, v]) => ({ label: NEG[c], v: persen(v.B07_EL, v.B09_TE) })));
    return { baris: b, ringkas: { nilai: persen(d[E].negara.IDN.B07_EL, d[E].negara.IDN.B09_TE) } };
  },
  "ind-porsi-batubara": (d) => {
    const bara = (v) => persen(v.B00_CL + v.B01_CP, v.B09_TE);
    return { baris: turun(Object.entries(d[E].negara).map(([c, v]) => ({ label: NEG[c], v: bara(v) }))), ringkas: { nilai: bara(d[E].negara.IDN) } };
  },
  "ind-emisi-per-nilai": (d) => {
    const peta = Object.entries(d[M].co2).map(([nm, a]) => [NAMA_SDG[nm], new Map(a)]).filter(([c]) => c);
    const tahun = [...new Set(Object.values(d[M].co2).flatMap((a) => a.map((x) => x[0])))].toSorted((a, z) => a - z);
    const a = d[M].co2.Indonesia.toSorted((x, y) => x[0] - y[0]);
    return { baris: tahun.map((t) => ({ label: String(t), ...Object.fromEntries(peta.map(([c, m]) => [c, m.get(t) ?? null])) })), seri: peta.map(([c]) => ({ k: c, nama: NEG[c] })), ringkas: { nilai: a.at(-1)[1] } };
  },
  "ind-porsi-manufaktur": (d) => {
    const peta = Object.entries(d[M].pdb).map(([c, a]) => [c, new Map(a)]);
    const tahun = [...new Set(Object.values(d[M].pdb).flatMap((a) => a.map((x) => x[0])))].toSorted((a, z) => a - z);
    const a = d[M].pdb.IDN.toSorted((x, y) => x[0] - y[0]);
    return { baris: tahun.map((t) => ({ label: String(t), ...Object.fromEntries(peta.map(([c, m]) => [c, m.get(t) ?? null])) })), seri: peta.map(([c]) => ({ k: c, nama: NEG[c] })), ringkas: { nilai: a.at(-1)[1] } };
  },
  "ind-pusatdata-kawasan": (d) => {
    const k = d[P].kawasan, b = Object.entries(KAW).filter(([nm]) => k[nm]?.[2020] != null && k[nm][2025] != null).map(([nm, label]) => ({ label, a: k[nm][2020], b: k[nm][2025] })).toSorted((x, y) => y.b - x.b);
    return { baris: b, kepA: n("2020", "2020", "2020年"), kepB: n("2025", "2025", "2025年"), ringkas: { nilai: k["Asia Pacific (IEA)"][2025] } };
  },
  "ind-pusatdata-mw": (d) => ({ baris: turun(Object.entries(d[B].mw).map(([c, v]) => ({ label: NEG[c], v }))), ringkas: { nilai: d[B].mw.IDN } }),
  "ind-pusatdata-2030": (d) => ({ baris: dumbTwh(d[B].twh), kepA: n("2024", "2024", "2024年"), kepB: n("Proyeksi 2030", "2030 projection", "2030年预测"), ringkas: { nilai: d[B].twh.IDN[1] / d[B].twh.IDN[0] } }),
  "ind-pusatdata-emisi": (d) => ({ baris: dumbTwh(d[B].emisi), kepA: n("2024", "2024", "2024年"), kepB: n("Proyeksi 2030", "2030 projection", "2030年预测"), ringkas: { nilai: d[B].emisi.IDN[1] } }),
  "ind-panas-eropa": (d) => {
    const x = d[H].bagian;
    return { baris: [{ label: n("Bahan baku kimia", "Chemical feedstock", "化工原料"), v: x.bahan }, { label: n("Listrik", "Electricity", "电力"), v: x.listrik }, { label: n("Panas di bawah 100 °C", "Heat below 100 °C", "100 °C以下热量"), v: x.t100 }, { label: n("Panas 100 sampai 400 °C", "Heat 100 to 400 °C", "100至400 °C"), v: x.t400 }, { label: n("Panas 400 sampai 1.000 °C", "Heat 400 to 1,000 °C", "400至1000 °C"), v: x.t1000 }, { label: n("Panas di atas 1.000 °C", "Heat above 1,000 °C", "1000 °C以上"), v: x.atas }], ringkas: { nilai: x.t100 + x.t400 } };
  },
  "ind-captive-mulai": (d) => {
    const nama = new Map(d["captive_power.json"].kawasan.map((k) => [k.id, k.nama]));
    const g = kelompok(captive(d).filter((p) => p.mw_operasi > 0 && p.tahun_mulai?.[0]), (p) => p.zona);
    const baris = turun([...g].filter(([z]) => nama.has(z)).map(([z, a]) => ({ label: nama.get(z), v: jumlah(a, (p) => p.mw_operasi), titik: a.map((p) => ({ x: p.tahun_mulai[0], nama: p.nama, r: p.mw_operasi })) })));
    return { baris, ringkas: { nilai: baris[0].v, nama: baris[0].label } };
  },
  "ind-captive-boiler": (d) => {
    const g = kelompok(captive(d).filter((p) => p.mw_operasi > 0), (p) => p.teknologi?.[0] ?? "-"), mw = (k) => jumlah(g.get(k) ?? [], (p) => p.mw_operasi) / 1000;
    const total = mw("subcritical") + mw("supercritical") + mw("-");
    return { baris: [{ label: n("Subkritis", "Subcritical", "亚临界"), v: mw("subcritical") }, { label: n("Superkritis", "Supercritical", "超临界"), v: mw("supercritical") }, { label: n("Tak tercatat", "Not recorded", "未记录"), v: mw("-") }], ringkas: { nilai: persen(mw("-"), total) } };
  },
  "ind-kawasan-luas": (d) => {
    const a = d["kawasan_industri.json"].baris, g = kelompok(a.filter((x) => x.luas_ha > 0 && x.kode), (x) => x.kode);
    return { baris: turun([...g].map(([kode, x]) => ({ kode, label: PROV[kode] ?? x[0].provinsi, v: jumlah(x, (r) => r.luas_ha) / 1000 }))), ringkas: { nilai: a.filter((x) => !(x.luas_ha > 0)).length } };
  },
  "ind-listrikkan": (d) => {
    const t = d["informasi/industri-dan-pusat-data-listrikkan.json"].tahap;
    return { baris: [{ label: n("Mapan, semua industri", "Established, all industries", "成熟，各行业通用"), v: t[0] }, { label: n("Mapan, khusus proses", "Established, process-specific", "成熟，特定工艺"), v: t[1] }, { label: n("Masih dikembangkan", "Still in development", "仍在研发"), v: t[2] }, { label: n("Sisa tanpa opsi listrik", "Not electrifiable", "尚无法电气化"), v: t[3] }], ringkas: { nilai: t[0] + t[1] } };
  },
  "ind-teknologi-tinggi": (d) => {
    const x = d["informasi/industri-dan-pusat-data-teknologi.json"];
    const baris = x.teknologi.map((r) => ({ label: String(r.tahun), IDN: r.IDN, MYS: r.MYS, THA: r.THA, VNM: r.VNM, PHL: r.PHL }));
    return { baris, seri: ["IDN", "MYS", "THA", "VNM", "PHL"].map((k) => ({ k, nama: x.negara[k] })), ringkas: { nilai: x.teknologi.findLast((r) => r.IDN !== null).IDN } };
  },
  "ind-pue": (d) => {
    const p = d["informasi/industri-dan-pusat-data-listrikkan.json"].pue;
    return { baris: [{ label: "2014", v: p["2014"] }, { label: "2023", v: p["2023"] }, { label: n("2028 batas bawah", "2028 low", "2028年下限"), v: p.rendah2028 }, { label: n("2028 batas atas", "2028 high", "2028年上限"), v: p.tinggi2028 }], ringkas: { nilai: p["2023"] } };
  },
};

/* Kartu rekomendasi 42 dan 44 (data dari scripts/pipa/informasi/rek_teknologi.mjs). */
const rk42 = (d, jenis) => d["informasi/rek-42-permintaan.json"].baris.filter((r) => r.jenis === jenis);
hitung["rk42-pendinginan"] = (d) => {
  const a = rk42(d, "listrik_pendinginan"), v = (butir, t) => a.find((r) => r.butir.endsWith(butir) && r.tahun === t).nilai;
  const baris = [2030, 2040].flatMap((t) => [{ label: n(`${t}, tanpa tindakan`, `${t}, business as usual`, `${t}年基准情景`), v: v("BAU", t) }, { label: n(`${t}, intervensi`, `${t}, intervention`, `${t}年干预情景`), v: v("intervensi", t) }]);
  return { baris, ringkas: { nilai: v("BAU", 2040) - v("intervensi", 2040) } };
};
hitung["rk42-mobil-listrik"] = (d) => {
  const a = rk42(d, "kendaraan_listrik"), v = (butir, t) => a.find((r) => r.butir === butir && r.tahun === t)?.nilai ?? null;
  const baris = [...new Set(a.map((r) => r.tahun))].toSorted().map((t) => ({ label: String(t), mobil: v("proyeksi mobil listrik", t), spklu: v("kebutuhan SPKLU", t) }));
  return { baris, seri: [{ k: "mobil", nama: n("Mobil listrik", "Electric cars", "电动汽车") }, { k: "spklu", nama: n("SPKLU", "Public charging stations", "公共充电站") }], skalaSendiri: true, ringkas: { nilai: baris.at(-1).mobil } };
};
hitung["rk42-beban-puncak"] = (d) => {
  const NAMA = { "AC rumah tangga": n("Pendingin ruangan rumah tangga", "Household air conditioning", "家庭空调"), "sektor komersial": n("Sektor komersial", "Commercial sector", "商业部门"), "sektor industri": n("Sektor industri", "Industry", "工业部门") };
  const baris = turun(rk42(d, "beban_puncak_per_pemakaian").map((r) => ({ label: NAMA[r.butir], v: r.nilai, k: r.butir })));
  return { baris, ringkas: { nilai: baris.find((r) => r.k === "AC rumah tangga").v } };
};
const rk44 = (d, jenis) => d["informasi/rek-44-panas.json"].baris.filter((r) => r.jenis === jenis);
hitung["rk44-energi-baja"] = (d) => {
  const NAMA = [[/BOF/, n("Tanur tiup, konverter oksigen (BF-BOF)", "Blast furnace and oxygen converter (BF-BOF)", "高炉转炉（BF-BOF）")], [/^EAF/, n("Tungku listrik besi tua (EAF)", "Electric arc furnace with scrap", "废钢电弧炉")], [/^DRI/, n("Reduksi langsung, tungku listrik (DRI-EAF)", "Direct reduction and electric furnace (DRI-EAF)", "直接还原加电炉")], [/^pengerolan/, n("Pengerolan", "Rolling", "轧制")]];
  const nama = (b) => NAMA.find(([re]) => re.test(b))?.[1];
  const a = rk44(d, "intensitas_energi");
  return { baris: turun(a.filter((r) => nama(r.butir)).map((r) => ({ label: nama(r.butir), v: r.nilai }))), ringkas: { nilai: a.find((r) => r.butir === "rata-rata tertimbang").nilai } };
};
hitung["rk44-suhu-proses"] = (d) => {
  const NAMA = {
    semen: n("Semen: limbah, biomassa, hidrogen, klinker lebih rendah, CCS", "Cement: waste, biomass, hydrogen, less clinker, CCS", "水泥：废弃物、生物质、氢、降低熟料、CCS"),
    amonia: n("Amonia: hidrogen elektrolisis", "Ammonia: electrolytic hydrogen", "合成氨：电解氢"),
    tekstil: n("Tekstil: ketel listrik, pompa panas, surya termal", "Textiles: electric boilers, heat pumps, solar thermal", "纺织：电锅炉、热泵、太阳能热"),
  };
  const baris = turun(rk44(d, "pita_suhu").map((r) => ({ label: NAMA[r.subsektor], v: r.nilai ?? +r.teks.match(/\d+$/)[0] })));
  return { baris, ringkas: { nilai: baris[0].v } };
};
