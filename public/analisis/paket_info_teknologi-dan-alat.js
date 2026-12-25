/* Kartu info tema teknologi-dan-alat. Panduan: docs/perencanaan/RUANG-ANALISIS.md. */
import { TEK, n, tahunKe, num, jumlah, turun, kelompok, persen } from "./alat.js";

const I = (d, nama) => d[`informasi/teknologi_${nama}.json`];
const bulat = (x, k = 1) => +x.toFixed(k);
const deret = (a, f) => a.map((r) => ({ label: String(r.t), ...f(r) }));
const akhir = (a) => a.at(-1);
const UNIT = {
  batubara: n("Batu bara", "Coal", "煤电"), "gas-ccgt": n("Gas siklus gabungan", "Combined cycle gas", "联合循环燃气"), "gas-turbin": n("Turbin gas", "Gas turbine", "燃气轮机"), "gas-uap": n("Uap berbahan gas", "Gas steam", "燃气蒸汽机组"),
  minyak: n("Minyak", "Oil", "燃油"), nuklir: TEK.nuklir, hidro: TEK.hidro, "panas-bumi": TEK["panas-bumi"], biomassa: n("Biomassa, gas sampah", "Biomass and waste gas", "生物质与垃圾气"), bayu: TEK.bayu,
};
const ATB = {
  OffShoreWind: n("Bayu lepas pantai", "Offshore wind", "海上风电"), LandbasedWind: n("Bayu darat", "Onshore wind", "陆上风电"), UtilityPV: n("PLTS skala besar", "Utility-scale solar", "集中式光伏"), ResPV: n("PLTS atap rumah", "Home rooftop solar", "户用光伏"),
  Geothermal: TEK["panas-bumi"], Hydropower: n("Hidro di bendungan lama", "Hydro at existing dams", "既有水坝加装水电"), Coal_FE: n("Batu bara baru", "New coal", "新建煤电"), NaturalGas_FE: n("Gas siklus gabungan", "Combined cycle gas", "联合循环燃气"), Nuclear: TEK.nuklir, Biopower: TEK.bioenergi, "Utility-Scale Battery Storage": n("Baterai jaringan", "Grid battery", "电网电池"),
};
const EMBER = { Solar: TEK.surya, Wind: TEK.bayu, Hydro: TEK.hidro, Bioenergy: TEK.bioenergi, "Other renewables": n("Terbarukan lain", "Other renewables", "其他可再生能源"), Nuclear: TEK.nuklir, Coal: n("Batu bara", "Coal", "煤电"), Gas: n("Gas", "Gas", "燃气"), "Other fossil": n("Fosil lain", "Other fossil", "其他化石能源") };
const GEM = { coal: n("PLTU", "Coal plants", "煤电厂"), geothermal: n("PLTP", "Geothermal plants", "地热电厂"), hydropower: n("PLTA", "Hydro plants", "水电站"), solar: n("PLTS", "Solar plants", "光伏电站"), wind: n("PLTB", "Wind farms", "风电场") };
const MEREK = [["Vestas", "Vestas"], ["GE", "GE"], ["Siemens Gamesa", "Siemens Gamesa"], ["Nordex", "Nordex"], ["lain", n("Lainnya", "Others", "其他")]];

/* kategori "kabel" TKDN juga memuat perabot, kompon, pengikat, sambungan, dan perlengkapan lain */
const BUKAN_KABEL = /^(Meja|PVC |PE |HDPE|XLPE|YJ\/|YM\/|SKF|SPWA|Anchoring|Grounding|Pipa|Bus ?Bar|FD$|Cable (Lug|Band)|Ornament|SK CU|Bimetal|Alumunium|Aluminium \(|Tembaga \(|2 hole|Binding|Terminating|Jointing|CS[IOJ] |SCD|TCD|PMS|COT|CIT|CJNT)|\bTies?\b/i;
const turbin = (d, medan, k = 1) => { const T = I(d, "turbin").tahun; return { baris: deret(T, (r) => ({ v: bulat(r[medan], k) })), ringkas: { nilai: akhir(T)[medan], nama: tahunKe(akhir(T).t) } }; };

export const hitung = {
  "in-tek-turbin-daya": (d) => turbin(d, "mw", 2),
  "in-tek-turbin-tinggi": (d) => {
    const T = I(d, "turbin").tahun;
    return { baris: deret(T, (r) => ({ menara: r.menara, rotor: r.rotor })), seri: [{ k: "menara", nama: n("Tinggi poros", "Hub height", "轮毂高度") }, { k: "rotor", nama: n("Diameter rotor", "Rotor diameter", "风轮直径") }], ringkas: { nilai: akhir(T).rotor, nama: tahunKe(akhir(T).t) } };
  },
  "in-tek-turbin-spesifik": (d) => turbin(d, "spesifik", 0),
  "in-tek-turbin-merek": (d) => {
    const T = I(d, "turbin").tahun.slice(-10), seri = MEREK.map(([k, nama], i) => ({ k: `m${i}`, asal: k, nama }));
    const baris = deret(T, (r) => { const s = jumlah(Object.values(r.merek)); return Object.fromEntries(seri.map((x) => [x.k, bulat(persen(num(r.merek[x.asal]), s))])); });
    const a = akhir(baris), top = turun(seri, (x) => a[x.k])[0];
    return { baris, seri: seri.map(({ k, nama }) => ({ k, nama })), ringkas: { nilai: a[top.k], nama: top.asal } };
  },
  "in-tek-turbin-remaja": (d) => {
    const T = I(d, "turbin");
    return { baris: T.umur.map((r) => ({ label: r.k, v: r.n })), ringkas: { nilai: T.umur_median } };
  },
  "in-tek-plts-lacak": (d) => {
    const T = I(d, "plts").tahun;
    return { baris: deret(T, (r) => ({ lacak: r.lacak, dwimuka: r.dwimuka })), seri: [{ k: "lacak", nama: n("Pelacak satu sumbu", "Single-axis tracking", "单轴跟踪") }, { k: "dwimuka", nama: n("Modul bifasial", "Bifacial modules", "双面组件") }], ringkas: { nilai: akhir(T).lacak, nama: tahunKe(akhir(T).t) } };
  },
  "in-tek-plts-dcac": (d) => { const T = I(d, "plts").tahun; return { baris: deret(T, (r) => ({ v: r.dcac })), ringkas: { nilai: akhir(T).dcac, nama: tahunKe(akhir(T).t) } }; },
  "in-tek-plts-sel": (d) => {
    const T = I(d, "plts").tahun;
    return { baris: deret(T, (r) => ({ si: r.silikon, cdte: r.cdte })), seri: [{ k: "si", nama: n("Silikon kristalin", "Crystalline silicon", "晶体硅") }, { k: "cdte", nama: n("Lapisan tipis CdTe", "CdTe thin film", "碲化镉薄膜") }], ringkas: { nilai: akhir(T).silikon, nama: tahunKe(akhir(T).t) } };
  },
  "in-tek-plts-ukuran": (d) => { const T = I(d, "plts").tahun; return { baris: deret(T, (r) => ({ v: r.median })), ringkas: { nilai: akhir(T).median, nama: tahunKe(akhir(T).t) } }; },
  "in-tek-baterai-jam": (d) => {
    const T = I(d, "baterai").durasi;
    return { baris: deret(T, (r) => ({ jam: r.jam })), seri: [{ k: "jam", nama: n("Jam simpan", "Storage hours", "储能时长") }], ringkas: { nilai: akhir(T).jam, nama: tahunKe(akhir(T).t) } };
  },
  "in-tek-baterai-tugas": (d) => {
    const nama = {
      Arbitrage: n("Beli murah, jual mahal", "Buy low, sell high", "低买高卖套利"), "Frequency Regulation": n("Pengaturan frekuensi", "Frequency regulation", "调频"), "Excess Wind and Solar Generation": n("Menyerap kelebihan surya, angin", "Absorbing surplus solar and wind", "消纳富余风光电"),
      "Ramping / Spinning Reserve": n("Cadangan putar, lonjakan", "Ramping and spinning reserve", "爬坡与旋转备用"), "Co-Located Renewable Firming": n("Memantapkan pembangkit selokasi", "Firming co-located renewables", "平滑同址可再生出力"),
      "System Peak Shaving": n("Memangkas beban puncak", "Peak shaving", "削峰"), "Voltage or Reactive Power Support": n("Menjaga tegangan", "Voltage support", "电压支撑"), "Load Following": n("Mengikuti beban", "Load following", "负荷跟踪"),
    };
    const baris = turun(I(d, "baterai").guna.map((r) => ({ label: nama[r.k], v: r.persen })));
    return { baris, ringkas: { nilai: baris[0].v, nama: baris[0].label } };
  },
  "in-tek-unit-umur": (d) => {
    const U = I(d, "unit").umur, baris = U.map((r) => ({ label: UNIT[r.k], a: r.a, t: r.t, b: r.b })), batu = U.find((r) => r.k === "batubara");
    return { baris, tengahNama: n("median", "median", "中位数"), ringkas: { nilai: batu.t, nama: UNIT.batubara } };
  },
  "in-tek-unit-nyala": (d) => {
    const U = I(d, "unit").nyala;
    return {
      baris: U.map((r) => ({ label: UNIT[r.k], a: r["10M"], b: r["1H"], c: r["12H"], e: r.OVER })),
      seri: [{ k: "a", nama: n("Sampai 10 menit", "Within 10 minutes", "10分钟内") }, { k: "b", nama: n("Sampai 1 jam", "Within 1 hour", "1小时内") }, { k: "c", nama: n("Sampai 12 jam", "Within 12 hours", "12小时内") }, { k: "e", nama: n("Di atas 12 jam", "Over 12 hours", "超过12小时") }],
      ringkas: { nilai: U.find((r) => r.k === "batubara").OVER, nama: UNIT.batubara },
    };
  },
  "in-tek-rawat": (d) => {
    const om = I(d, "atb").om, baris = turun(Object.entries(ATB).filter(([k]) => om[k] !== undefined).map(([k, label]) => ({ label, v: om[k] })));
    return { baris, ringkas: { nilai: om.UtilityPV, nama: ATB.UtilityPV } };
  },
  "in-tek-angin-kelas": (d) => {
    const c = I(d, "atb").cf;
    const nama = (i) => n(`Kelas angin ${i}`, `Wind class ${i}`, `风区等级${i}`);
    return { baris: deret(c, (r) => ({ a: r.Class1, b: r.Class4, c: r.Class7, e: r.Class10 })), seri: [{ k: "a", nama: nama(1) }, { k: "b", nama: nama(4) }, { k: "c", nama: nama(7) }, { k: "e", nama: nama(10) }], ringkas: { nilai: bulat(c[0].Class1 - c[0].Class10), nama: tahunKe(c[0].t) } };
  },
  "in-tek-fk-dunia": (d) => {
    const T = I(d, "dunia"), baris = turun(T.baris.map((r) => ({ label: EMBER[r.k] ?? r.k, v: r.fk }))), s = T.baris.find((r) => r.k === "Solar");
    return { baris, ringkas: { nilai: s.fk, nama: TEK.surya } };
  },
  "in-tek-hujan-debu": (d) => {
    const baris = turun(I(d, "hujan").kota.map((r) => ({ label: r.kota, v: r.bulan })));
    return { baris, ringkas: { nilai: baris[0].v, nama: baris[0].label } };
  },
  "in-tek-mulai-periode": (d) => {
    const PERIODE = ["<2000", "2000-2009", "2010-2014", "2015-2019", "2020+"], di = (t) => (t < 2000 ? 0 : t < 2010 ? 1 : t < 2015 ? 2 : t < 2020 ? 3 : 4);
    const label = [n("sebelum 2000", "before 2000", "2000年前"), PERIODE[1], PERIODE[2], PERIODE[3], n("sejak 2020", "since 2020", "2020年起")];
    const a = d["gem_pembangkit.json"].baris.filter((b) => b.status === "operating" && b.tahun_mulai > 1900 && b.kapasitas_mw > 0);
    const seri = Object.keys(GEM).map((k) => ({ k, nama: GEM[k] }));
    const baris = label.map((l, i) => ({ label: l, ...Object.fromEntries(seri.map((s) => [s.k, bulat(jumlah(a.filter((b) => b.tracker === s.k && di(b.tahun_mulai) === i), (b) => b.kapasitas_mw), 0)])) }));
    return { baris, seri, ringkas: { nilai: bulat(jumlah(a.filter((b) => b.tahun_mulai >= 2020), (b) => b.kapasitas_mw), 0), nama: label[4] } };
  },
  "in-tek-lokasi-pasti": (d) => {
    const a = d["gem_pembangkit.json"].baris.filter((b) => b.status === "operating" && b.kapasitas_mw > 0), mw = (x) => jumlah(x, (b) => b.kapasitas_mw);
    const baris = turun([...kelompok(a, (b) => b.tracker)].map(([k, v]) => ({ label: GEM[k] ?? k, v: bulat(persen(mw(v.filter((b) => b.akurasi === "exact")), mw(v))) })));
    return { baris, ringkas: { nilai: bulat(persen(mw(a.filter((b) => b.akurasi === "exact")), mw(a))) } };
  },
  "in-tek-tkdn-modul": (d) => {
    const g = new Map();
    for (const b of d["tkdn_produk.json"].baris) {
      if (b.kategori !== "modul" || !b.aktif) continue;
      // "20 - 330 Wp", "410 Wp - 660 Wp", "25 s.d 550 Wp", "340 WP"
      const w = [...`${b.spesifikasi?.join(" ")}`.matchAll(/(\d{2,4})\s*(?:Wp)?\s*(?:-|s\/d|s\.d\.?)\s*(\d{2,4})\s*Wp|(\d{2,4})\s*Wp/gi)].flatMap((m) => m.slice(1).filter(Boolean).map(Number));
      // nama dipendekkan supaya muat di label grafik
      const p = b.pabrikan.replace(/^PT\.? /i, "").replace(/ INDONESIA$/i, "").toLowerCase().replace(/\b[a-z]/g, (c) => c.toUpperCase());
      if (w.length) g.set(p, [...(g.get(p) ?? []), ...w]);
    }
    const baris = turun([...g].map(([p, w]) => ({ label: p, a: Math.min(...w), b: Math.max(...w) })), (r) => r.b).slice(0, 12);
    return { baris, ringkas: { nilai: baris[0].b, nama: baris[0].label } };
  },
  "in-tek-tkdn-kabel": (d) => {
    const kelas = [n("Rendah (sampai 1 kV)", "Low (up to 1 kV)", "低压(1 kV及以下)"), n("Menengah (di atas 1 sampai 36 kV)", "Medium (above 1 to 36 kV)", "中压(1至36 kV)"), n("Tinggi (di atas 36 kV)", "High (above 36 kV)", "高压(36 kV以上)")];
    const c = [0, 0, 0];
    let tanpa = 0;
    for (const b of d["tkdn_produk.json"].baris) {
      if (b.kategori !== "kabel" || !b.aktif || BUKAN_KABEL.test(b.tipe)) continue;
      // tegangan tertulis "0,6/1kV", "12/20 (24) kV", "750 V": ambil angka terbesar
      const v = [...`${b.tipe} ${b.spesifikasi?.join(" ")}`.replaceAll("20124 kV", "20/24 kV").matchAll(/([\d.,/() ]+?)\s*(kV|V)\b/g)].flatMap((m) => (m[1].match(/\d+(?:[.,]\d+)?/g) ?? []).map((x) => +x.replace(",", ".") / (m[2] === "V" ? 1000 : 1)));
      if (v.length) c[Math.max(...v) <= 1 ? 0 : Math.max(...v) <= 36 ? 1 : 2]++; else tanpa++;
    }
    return { baris: kelas.map((label, i) => ({ label, v: c[i] })), ringkas: { nilai: tanpa } };
  },
};
