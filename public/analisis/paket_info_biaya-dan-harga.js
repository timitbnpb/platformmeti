/* Kartu info tema biaya-dan-harga. Panduan: docs/perencanaan/RUANG-ANALISIS.md. */
import { n, tahunKe, median, turun } from "./alat.js";
import { lcoe } from "../inti/kelayakan_rumus.js";
import { balikModal } from "./paket_buku_warga_usaha.js";
import { KURS_USD_IDR } from "../inti/kurs.js";

const I = (d, x) => d["informasi/biaya-dan-harga-" + x + ".json"];
const A = (d) => I(d, "atb");
const bulat = (x, k = 1) => +x.toFixed(k);
const TEK = {
  UtilityPV: n("PLTS skala besar", "Utility-scale solar", "集中式光伏"), CommPV: n("PLTS atap komersial", "Commercial rooftop solar", "工商业屋顶光伏"), ResPV: n("PLTS atap rumah", "Home rooftop solar", "户用光伏"),
  LandbasedWind: n("Bayu darat", "Onshore wind", "陆上风电"), OffShoreWind: n("Bayu lepas pantai", "Offshore wind", "海上风电"), Hydropower: n("Hidro", "Hydro", "水电"), Geothermal: n("Panas bumi", "Geothermal", "地热"),
  Biopower: n("Biomassa", "Biomass", "生物质"), Nuclear: n("Nuklir", "Nuclear", "核电"), Coal_FE: n("Batu bara", "Coal", "煤电"), NaturalGas_FE: n("Gas siklus gabungan", "Combined cycle gas", "联合循环燃气"),
  CSP: n("Surya termal", "Solar thermal", "光热"), "Utility-Scale PV-Plus-Battery": n("PLTS plus baterai", "Solar plus battery", "光伏加储能"), "Utility-Scale Battery Storage": n("Baterai jaringan", "Grid battery", "电网电池"), "Pumped Storage Hydropower": n("Pompa hidro", "Pumped hydro", "抽水蓄能"),
};
/* Batang per teknologi ATB; teknologi tanpa angka dilewati. */
const perTek = (d, f, k = 1) => turun(Object.entries(A(d).tek).flatMap(([t, r]) => { const v = f(r); return v === null || !TEK[t] ? [] : [{ kode: t, label: TEK[t], v: bulat(v, k) }]; }));
const batangTek = (d, f, pilih = "UtilityPV", k = 1) => { const baris = perTek(d, f, k); return { baris, ringkas: { nilai: baris.find((x) => x.kode === pilih).v, nama: TEK[pilih] } }; };
const persenDari = (a, b) => (a === null || b === null || !b ? null : (a / b) * 100);
/* MWh setahun per kW terpasang */
const mwh = (r) => r.cf * 8.76;
const KELAS = (k) => n(`Kelas ${k}`, `Class ${k}`, `${k}级`);
const kelas = (baris, pilih) => ({ baris: baris.map((r) => ({ label: KELAS(r.k), v: bulat(r.lcoe) })), ringkas: { nilai: baris.at(-1).lcoe / baris.find((r) => r.k === pilih).lcoe } });
const perTahun = (d, seri) => {
  const a = A(d), baris = a.tahun.map((t, i) => ({ label: String(t), ...Object.fromEntries(seri.map((s) => [s, a.lcoeTahun[s][i]])) })).filter((r) => seri.every((s) => r[s] !== null));
  return { baris, seri: seri.map((s) => ({ k: s, nama: TEK[s] })) };
};
const NEGARA = {
  Italy: n("Italia", "Italy", "意大利"), Ireland: n("Irlandia", "Ireland", "爱尔兰"), Hungary: n("Hungaria", "Hungary", "匈牙利"), Romania: n("Rumania", "Romania", "罗马尼亚"), Serbia: n("Serbia", "Serbia", "塞尔维亚"), Bulgaria: n("Bulgaria", "Bulgaria", "保加利亚"),
  Croatia: n("Kroasia", "Croatia", "克罗地亚"), Slovenia: n("Slovenia", "Slovenia", "斯洛文尼亚"), Poland: n("Polandia", "Poland", "波兰"), Greece: n("Yunani", "Greece", "希腊"), Slovakia: n("Slowakia", "Slovakia", "斯洛伐克"), Austria: n("Austria", "Austria", "奥地利"),
  Czechia: n("Ceko", "Czechia", "捷克"), "United Kingdom": n("Inggris", "United Kingdom", "英国"), Germany: n("Jerman", "Germany", "德国"), Luxembourg: n("Luksemburg", "Luxembourg", "卢森堡"), Netherlands: n("Belanda", "Netherlands", "荷兰"), Latvia: n("Latvia", "Latvia", "拉脱维亚"),
  Lithuania: n("Lituania", "Lithuania", "立陶宛"), Belgium: n("Belgia", "Belgium", "比利时"), Denmark: n("Denmark", "Denmark", "丹麦"), Estonia: n("Estonia", "Estonia", "爱沙尼亚"), Portugal: n("Portugal", "Portugal", "葡萄牙"), Spain: n("Spanyol", "Spain", "西班牙"),
  France: n("Prancis", "France", "法国"), Norway: n("Norwegia", "Norway", "挪威"), Sweden: n("Swedia", "Sweden", "瑞典"), Finland: n("Finlandia", "Finland", "芬兰"), Switzerland: n("Swiss", "Switzerland", "瑞士"), "North Macedonia": n("Makedonia Utara", "North Macedonia", "北马其顿"), Montenegro: n("Montenegro", "Montenegro", "黑山"),
};
const negara = (k) => NEGARA[k] ?? k;
const BULAN = (b) => n(`B${b}`, `M${b}`, `${b}月`);
/* golongan rumah tangga menurut tarif berlaku */
const GOL = [["R-1/TR 450 VA (subsidi)", "450 VA"], ["R-1/TR 900 VA (subsidi)", n("900 VA subsidi", "900 VA subsidised", "900 VA补贴")], ["R-1/TR 900 VA (rumah tangga mampu)", n("900 VA mampu", "900 VA standard", "900 VA非补贴")], ["R-1/TR 1.300 VA", "1.300-2.200 VA"], ["R-3/TR 6.600 VA ke atas", n("3.500 VA ke atas", "3,500 VA and up", "3500 VA及以上")]];
const atap = (d) => {
  const h = d["plts_atap_hitung.json"], nilai = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v.nilai]));
  return { h, a: { ...nilai(h.asumsi.umum), ...nilai(h.asumsi.rumah) }, gol: GOL.map(([g, label]) => ({ label, tarif: h.tarif.find((t) => t.golongan === g).tarif_idr_per_kwh })) };
};
const solar = (d) => d["dedieselisasi.json"];

export const hitung = {
  "bh-plts-susunan": (d) => {
    const r = A(d).tek.UtilityPV, e = mwh(r), pokok = r.capex / 30 / e, modal = (r.capex * (r.fcr - 1 / 30)) / e, om = r.fom / e, total = r.lcoe;
    const baris = [
      { label: n("Cicilan pokok", "Capital repayment", "本金回收"), v: bulat(pokok), total: true }, { label: n("Bunga, imbal hasil, pajak", "Interest, return, tax", "利息收益税"), v: bulat(modal) },
      { label: n("Operasi, perawatan", "Operation, upkeep", "运维"), v: bulat(om) }, { label: n("Biaya listrik", "Cost of power", "度电成本"), v: bulat(total), total: true },
    ];
    return { baris, ringkas: { nilai: (modal / total) * 100 } };
  },
  "bh-wacc-teknologi": (d) => batangTek(d, (r) => (r.wacc === null ? null : r.wacc * 100), "UtilityPV", 2),
  "bh-wacc-surya": (d) => {
    const baris = A(d).waccSurya.map((r) => ({ label: String(r.t), market: bulat(r.market * 100, 2), rd: bulat(r.rd * 100, 2) }));
    return { baris, seri: [{ k: "market", nama: n("Kondisi pasar", "Market case", "市场情景") }, { k: "rd", nama: n("Pembanding tetap", "Fixed reference", "固定基准") }], ringkas: { nilai: baris.at(-1).market, nama: tahunKe(baris.at(-1).label) } };
  },
  "bh-porsi-utang": (d) => batangTek(d, (r) => (r.utang === null ? null : r.utang * 100)),
  "bh-bunga-ekuitas": (d) => {
    const baris = Object.entries(A(d).tek).filter(([t, r]) => TEK[t] && r.bunga !== null).map(([t, r]) => ({ label: TEK[t], a: bulat(r.bunga * 100, 2), b: bulat(r.ekuitas * 100, 2) })).toSorted((x, y) => y.b - y.a - (x.b - x.a));
    const s = A(d).tek.UtilityPV;
    return { baris, kepA: n("Bunga utang", "Debt interest", "债务利率"), kepB: n("Imbal hasil modal sendiri", "Return on equity", "股本回报"), ringkas: { nilai: (s.ekuitas - s.bunga) * 100, nama: TEK.UtilityPV } };
  },
  "bh-bunga-konstruksi": (d) => batangTek(d, (r) => (r.cfc === null ? null : persenDari(r.cfc, r.capex - r.cfc)), "Geothermal"),
  "bh-porsi-sambungan": (d) => batangTek(d, (r) => persenDari(r.gcc, r.capex), "OffShoreWind"),
  "bh-umur-kembali": (d) => {
    const baris = Object.entries(A(d).tek).filter(([t, r]) => TEK[t] && r.lcoe !== null && r.lcoe20 !== null).map(([t, r]) => ({ label: TEK[t], a: bulat(r.lcoe), b: bulat(r.lcoe20) })).toSorted((x, y) => y.b - y.a - (x.b - x.a));
    const s = A(d).tek.UtilityPV;
    return { baris, kepA: n("30 tahun", "30 years", "30年"), kepB: n("20 tahun", "20 years", "20年"), ringkas: { nilai: (s.lcoe20 / s.lcoe - 1) * 100, nama: TEK.UtilityPV } };
  },
  "bh-rawat-variabel": (d) => batangTek(d, (r) => r.vom, "Coal_FE", 2),
  "bh-ccs-modal": (d) => {
    const c = A(d).ccs, NAMA = [TEK.Coal_FE, n("Gas F 2 lawan 1", "Gas F 2-on-1", "燃气F型二拖一"), n("Gas H 2 lawan 1", "Gas H 2-on-1", "燃气H型二拖一"), n("Gas H 1 lawan 1", "Gas H 1-on-1", "燃气H型一拖一")];
    return { baris: c.map((r, i) => ({ label: NAMA[i], a: bulat(r.tanpa, 0), b: bulat(r.dengan, 0) })), kepA: n("Tanpa penangkapan", "Without capture", "不带捕集"), kepB: n("Penangkapan 95%", "With 95% capture", "带95%捕集"), ringkas: { nilai: (c[0].dengan / c[0].tanpa - 1) * 100, nama: TEK.Coal_FE } };
  },
  "bh-ccs-retrofit": (d) => {
    const c = A(d).retrofit, NAMA = [TEK.Coal_FE, n("Gas kerangka F", "F-frame gas", "F型燃气"), n("Gas kerangka H", "H-frame gas", "H型燃气")];
    return { baris: c.map((r, i) => ({ label: NAMA[i], a: bulat(r.retrofit, 0), b: bulat(r.baru, 0) })), kepA: n("Tambahan pada pembangkit lama", "Add-on to an old plant", "旧机组改造增量"), kepB: n("Baru, tangkap karbon", "New build with capture", "新建带捕集"), ringkas: { nilai: (c[0].retrofit / c[0].baru) * 100, nama: TEK.Coal_FE } };
  },
  "bh-panas-bumi-egs": (d) => {
    const NAMA = { hf: n("Konvensional flash", "Conventional flash", "常规闪蒸"), hb: n("Konvensional biner", "Conventional binary", "常规双循环"), nf: n("EGS dekat lapangan flash", "Near-field EGS flash", "近场EGS闪蒸"), nb: n("EGS dekat lapangan biner", "Near-field EGS binary", "近场EGS双循环"), df: n("EGS dalam flash", "Deep EGS flash", "深层EGS闪蒸"), db: n("EGS dalam biner", "Deep EGS binary", "深层EGS双循环") };
    const p = A(d).panasbumi;
    return { baris: turun(p.map((r) => ({ label: NAMA[r.k], v: bulat(r.lcoe) }))), ringkas: { nilai: p.find((r) => r.k === "db").lcoe / p.find((r) => r.k === "hf").lcoe } };
  },
  "bh-hidro-kelas": (d) => {
    const h = A(d).hidro, v = h.map((r) => r.lcoe);
    const nm = (k) => (k.startsWith("NPD") ? n(`Bendungan lama ${k.slice(4)}`, `Existing dam ${k.slice(4)}`, `既有坝${k.slice(4)}`) : n(`Sungai baru ${k.slice(4)}`, `New site ${k.slice(4)}`, `新址${k.slice(4)}`));
    return { baris: h.map((r) => ({ label: nm(r.k), v: bulat(r.lcoe) })), ringkas: { nilai: Math.max(...v) / Math.min(...v) } };
  },
  "bh-angin-kelas": (d) => kelas(A(d).angin, 1),
  "bh-surya-kelas": (d) => kelas(A(d).surya, 1),
  /* ATB: kelas 1-7 fondasi tetap, kelas 8-14 terapung; rasio hanya di dalam satu jenis */
  "bh-lepas-kelas": (d) => {
    const L = new Map(A(d).lepas.map((r) => [r.k, r.lcoe])), baris = [1, 2, 3, 4, 5, 6, 7].map((k) => ({ label: n(`Tingkat ${k}`, `Rank ${k}`, `第${k}档`), a: bulat(L.get(k)), b: bulat(L.get(k + 7)) }));
    return { baris, kepA: n("Fondasi tetap (kelas 1-7)", "Fixed bottom (classes 1-7)", "固定式(1-7级)"), kepB: n("Terapung (kelas 8-14)", "Floating (classes 8-14)", "漂浮式(8-14级)"), ringkas: { nilai: L.get(7) / L.get(1) } };
  },
  "bh-surya-skala": (d) => {
    const t = A(d).tek;
    return { baris: ["UtilityPV", "CommPV", "ResPV"].map((k) => ({ label: TEK[k], v: bulat(t[k].lcoe) })), ringkas: { nilai: t.ResPV.lcoe / t.UtilityPV.lcoe } };
  },
  "bh-angin-kecil": (d) => {
    const a = A(d), NAMA = { Residential: n("Turbin rumah", "Home turbine", "户用风机"), Commercial: n("Turbin komersial", "Commercial turbine", "商用风机"), Midsize: n("Turbin menengah", "Midsize turbine", "中型风机"), Large: n("Turbin besar terdistribusi", "Large distributed turbine", "大型分布式风机") };
    const darat = a.tek.LandbasedWind.capex;
    return { baris: [...a.kecil.map((r) => ({ label: NAMA[r.k], v: bulat(r.capex, 0) })), { label: n("Ladang angin darat", "Onshore wind farm", "陆上风电场"), v: bulat(darat, 0) }], ringkas: { nilai: a.kecil[0].capex / darat } };
  },
  "bh-csp-baterai": (d) => {
    const h = perTahun(d, ["CSP", "Utility-Scale PV-Plus-Battery"]), r = h.baris.find((x) => x.label === "2030");
    return { ...h, ringkas: { nilai: r.CSP - r["Utility-Scale PV-Plus-Battery"], nama: tahunKe(2030) } };
  },
  "bh-nuklir-baterai": (d) => {
    const h = perTahun(d, ["Nuclear", "Utility-Scale PV-Plus-Battery"]), r = h.baris.at(-1);
    return { ...h, ringkas: { nilai: r.Nuclear / r["Utility-Scale PV-Plus-Battery"], nama: tahunKe(r.label) } };
  },
  "bh-fcr": (d) => batangTek(d, (r) => (r.fcr === null ? null : r.fcr * 100), "UtilityPV", 2),
  "bh-porsi-rawat": (d) => batangTek(d, (r) => (r.lcoe === null ? null : persenDari(r.fom / mwh(r), r.lcoe)), "Hydropower"),
  "bh-panas-tahun": (d) => {
    const a = A(d), urut = Object.keys(a.lcoeTahun).filter((t) => TEK[t]).toSorted((x, y) => a.lcoeTahun[x][1] - a.lcoeTahun[y][1]);
    const baris = urut.flatMap((t) => a.tahun.flatMap((th, i) => (a.lcoeTahun[t][i] === null ? [] : [{ label: TEK[t], kolom: String(th), v: bulat(a.lcoeTahun[t][i], 0) }])));
    return { baris, ringkas: { nilai: a.lcoeTahun[urut[0]][1], nama: TEK[urut[0]] } };
  },
  "bh-skenario-2050": (d) => {
    const a = A(d);
    const baris = Object.entries(a.rentang).filter(([t]) => TEK[t]).map(([t, [x, y, z]]) => ({ label: TEK[t], a: bulat(Math.min(x, y, z)), t: bulat(y), b: bulat(Math.max(x, y, z)) })).toSorted((x, y) => y.b - y.a - (x.b - x.a));
    return { baris, tengahNama: n("Skenario sedang", "Moderate case", "中等情景"), ringkas: { nilai: baris[0].b - baris[0].a, nama: baris[0].label } };
  },
  "bh-efisiensi-termal": (d) => {
    const t = A(d).tek, baris = turun(["Coal_FE", "NaturalGas_FE", "Nuclear", "Biopower"].map((k) => ({ kode: k, label: TEK[k], v: bulat(341.2142 / t[k].hr) })));
    return { baris, ringkas: { nilai: baris.find((x) => x.kode === "Coal_FE").v, nama: TEK.Coal_FE } };
  },
  "bh-eropa-negara": (d) => {
    const a = I(d, "eropa").negara2025;
    return { baris: a.map((r) => ({ label: negara(r.k), v: r.v })), ringkas: { nilai: a[0].v, nama: negara(a[0].k) } };
  },
  "bh-eropa-bulan": (d) => {
    const P = I(d, "eropa").panas, top = turun(P, (x) => x.v)[0];
    return { baris: P.map((r) => ({ label: String(r.t), kolom: String(r.b), v: bulat(r.v, 0) })), ringkas: { nilai: top.v, nama: n(`bulan ${top.b} tahun ${top.t}`, `month ${top.b} of ${top.t}`, `${top.t}年${top.b}月`) } };
  },
  "bh-eropa-loncat": (d) => {
    const g = I(d, "eropa").gejolak;
    return { baris: g.map((r) => ({ label: negara(r.k), v: r.loncat })), ringkas: { nilai: g[0].loncat, nama: negara(g[0].k) } };
  },
  "bh-subsidi-kwh": (d) => {
    const R = d["pasar_listrik.json"].subsidi.realisasi, baris = R.map((r) => ({ label: String(r.tahun), v: (r.subsidi_rp_triliun * 1e12) / r.energi_bersubsidi_kwh })).map((r) => ({ label: r.label, subsidi: bulat(r.v, 0) }));
    return { baris, seri: [{ k: "subsidi", nama: n("Subsidi per kWh", "Subsidy per kWh", "每度补贴") }], ringkas: { nilai: baris.at(-1).subsidi, nama: tahunKe(baris.at(-1).label) } };
  },
  "bh-dmo-pelanggan": (d) => {
    const P = d["pasar_listrik.json"], orang = new Map(P.subsidi.pelanggan_total.map((r) => [r.tahun, r.jumlah]));
    const baris = P.analisis.tahunan.filter((r) => orang.has(r.tahun)).map((r) => ({ label: String(r.tahun), v: bulat((r.subsidi_tersirat_usd_miliar * 1e9 * KURS_USD_IDR) / orang.get(r.tahun) / 1000, 0) }));
    return { baris, ringkas: { nilai: baris.at(-1).v, nama: tahunKe(baris.at(-1).label) } };
  },
  "bh-bpp-pulau": (d) => {
    const B = I(d, "bpp");
    return { baris: B.pasangan.map((r) => ({ label: r.nama.split(" (")[0], a: bulat(r.pokok, 0), b: bulat(r.sub, 0) })), kepA: n("Sistem induk provinsi", "Main provincial system", "省主网"), kepB: n("Sub-sistem pulau", "Island subsystem", "海岛子系统"), ringkas: { nilai: B.pasangan[0].sub / B.pasangan[0].pokok, nama: B.pasangan[0].nama } };
  },
  "bh-bpp-kurs": (d) => {
    const B = d["biaya_listrik.json"].bpp_nasional, a = B[0], z = B.at(-1);
    const baris = [
      { label: `BPP ${a.tahun}`, v: a.rp_kwh, total: true }, { label: n("Akibat kurs", "From exchange rate", "汇率因素"), v: bulat((a.sen_usd_kwh * (z.kurs_rp_usd - a.kurs_rp_usd)) / 100) },
      { label: n("Akibat biaya dolar", "From dollar cost", "美元成本因素"), v: 0 }, { label: `BPP ${z.tahun}`, v: z.rp_kwh, total: true },
    ];
    baris[2].v = bulat(z.rp_kwh - a.rp_kwh - baris[1].v); /* sisa pembulatan data ikut di sini supaya langkahnya menjumlah */
    return { baris, ringkas: { nilai: baris[1].v } };
  },
  "bh-atap-balik": (d) => {
    const { h, a, gol } = atap(d);
    const baris = h.provinsi.flatMap((p) => gol.flatMap((g) => { const v = balikModal(a, p.pvout_kwh_per_kwp_tahun, g.tarif); return v === null ? [] : [{ label: p.provinsi, kolom: g.label, v: bulat(v) }]; }));
    const mid = balikModal(a, median(h.provinsi.map((p) => p.pvout_kwh_per_kwp_tahun)), gol[3].tarif);
    return { baris, ringkas: { nilai: mid } };
  },
  "bh-atap-tarif": (d) => {
    const { h, a, gol } = atap(d), pv = median(h.provinsi.map((p) => p.pvout_kwh_per_kwp_tahun)), capex = a.harga_per_kwp_idr;
    const v = lcoe({ capex, opex: (capex * a.om_persen_per_tahun) / 100, umur: a.umur_tahun, wacc: a.diskonto_persen / 100, kwhPerKw: pv * (a.pakai_sendiri_persen / 100) }) / 100;
    return { baris: gol.map((g) => ({ label: g.label, a: bulat(v, 0), b: bulat(g.tarif, 0) })), kepA: n("Biaya listrik atap", "Rooftop cost", "屋顶度电成本"), kepB: n("Tarif PLN", "PLN tariff", "PLN电价"), ringkas: { nilai: v } };
  },
  "bh-solar-kwh": (d, p) => {
    const D = solar(d), bpp = D.baris[0].bpp_nasional_rp_kwh, sfc = D.asumsi.sfc_l_kwh;
    const baris = [8000, 10000, 12000, 14000, 16000, 18000, 20000].map((h) => ({ label: `Rp${h / 1000}k`, v: bulat(h * sfc, 0) }));
    return { baris, ref: bpp, refNama: n("BPP nasional 2020", "National cost 2020", "2020年全国供电成本"), ringkas: { nilai: baris[0].v / bpp } };
  },
  "bh-solar-impas": (d) => {
    const D = solar(d), { sfc_l_kwh: sfc, kurs, biaya_sen_usd_kwh: b } = D.asumsi;
    const impas = (sen) => bulat(((sen / 100) * kurs) / sfc, 0);
    const baris = [10, 12, b.rendah, 16, b.dasar, 20, 22, b.tinggi, 28].map((s) => ({ label: `${s}`, harga: impas(s) }));
    return { baris, seri: [{ k: "harga", nama: n("Harga solar impas", "Breakeven diesel price", "盈亏平衡柴油价") }], ringkas: { nilai: impas(b.dasar) } };
  },
  "bh-belajar-modul": (d) => {
    const T = I(d, "belajar").titik, x = T.map((r) => Math.log2(r.gw)), y = T.map((r) => Math.log2(r.usd));
    const rx = x.reduce((s, v) => s + v, 0) / x.length, ry = y.reduce((s, v) => s + v, 0) / y.length;
    const miring = x.reduce((s, v, i) => s + (v - rx) * (y[i] - ry), 0) / x.reduce((s, v) => s + (v - rx) ** 2, 0);
    return { baris: T.map((r, i) => ({ label: String(r.t), x: bulat(x[i] - x[0], 2), y: r.usd })), sumbu: { x: n("Kelipatan dua sejak 2000", "Doublings since 2000", "2000年以来翻倍次数"), y: n("USD per watt", "USD per watt", "美元每瓦") }, ringkas: { nilai: (1 - 2 ** miring) * 100 } };
  },
};
