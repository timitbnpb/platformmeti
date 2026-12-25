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

/* ---------- gelombang lanjutan ---------- */
const SEL = {
  gaas: n("GaAs sambungan tunggal", "Single-junction GaAs", "单结砷化镓"), si: n("Silikon monokristal", "Single-crystal silicon", "单晶硅"), sisemua: n("Silikon terbaik", "Best silicon", "最佳硅电池"), hjt: n("Silikon heterojunction", "Silicon heterojunction", "硅异质结"),
  multi: n("Silikon multikristal", "Multicrystalline silicon", "多晶硅"), cdte: "CdTe", cigs: "CIGS", perovskit: n("Perovskit", "Perovskite", "钙钛矿"), organik: n("Organik", "Organic", "有机"),
  qd: n("Titik kuantum", "Quantum dot", "量子点"), tandem: n("Tandem perovskit-silikon", "Perovskite-silicon tandem", "钙钛矿硅叠层"),
};
const satuTahun = (t) => n(`${t}`, `${t}`, `${t}年`);
const dasawarsa = (k) => n(`${k}-an`, `${k}s`, `${k}年代`);
/* kelompok tertua memuat semua yang lebih tua, kelompok terakhir sampai sekarang */
const era = (k, i, a) => (i === 0 ? n(`sampai ${+k + 9}`, `up to ${+k + 9}`, `${+k + 9}年及以前`) : i === a.length - 1 ? n(`sejak ${k}`, `since ${k}`, `${k}年起`) : dasawarsa(k));
const bin = (a, b, s) => (a === 0 ? n(`di bawah ${b} ${s}`, `under ${b} ${s}`, `${b} ${s}以下`) : b === 200 || b === 30 ? n(`${a} ${s} ke atas`, `${a} ${s} and up`, `${a} ${s}以上`) : n(`${a}-${b} ${s}`, `${a}-${b} ${s}`, `${a}-${b} ${s}`));
const unit = (d, medan, pilih) => {
  const U = I(d, "armada")[medan], baris = U.map((r) => ({ label: UNIT2[r.k], a: r.a, t: r.t, b: r.b }));
  return { baris, tengahNama: n("median", "median", "中位数"), ringkas: { nilai: U.find((r) => r.k === pilih).t, nama: UNIT2[pilih] } };
};
const porsiUnit = (d, medan) => {
  const baris = turun(I(d, "armada")[medan].map((r) => ({ label: UNIT2[r.k], v: r.persen })));
  return { baris, ringkas: { nilai: baris[0].v, nama: baris[0].label } };
};
const UNIT2 = { ...UNIT, "mesin-gas": n("Mesin gas", "Gas engine", "燃气内燃机"), surya: TEK.surya };
/* nilai tertulis pada spesifikasi; keluaran AC, pengisian, dan panel bukan tegangan baterai */
const voltBaterai = (spek) => {
  const t = spek.join(" ; ").replace(/(Output|Panel Surya)[^;]*/gi, "").replace(/(charge|cutoff|DC)\s+[\d.]+(\s*-\s*[\d.]+)?V/gi, "");
  const v = [...t.matchAll(/(\d+(?:[.,]\d+)?)\s*V(?:olt|DC)?(?![A-Za-z])/gi)].map((m) => +m[1].replace(",", "."));
  return v.length ? Math.max(...v) : null;
};
const BUKAN_TRAFO = /rangka|dudukan|cover|bushing|tangki|kubikel|cubicle|meter|radiator|accessor|aksesor/i;
const tegTrafo = (teks) => {
  const v = [...teks.matchAll(/((?:\d+(?:[.,]\d+)?\s*\/\s*)*\d+(?:[.,]\d+)?)\s*(kV|V)(?![A-Za-z])/gi)].flatMap((m) => m[1].split("/").map((x) => +x.replace(",", ".") / (m[2].toLowerCase() === "v" ? 1000 : 1)));
  return v.length ? Math.max(...v) : null;
};
const kuartil = (a, q) => { const s = a.toSorted((x, y) => x - y), i = (s.length - 1) * q, b = Math.floor(i); return s[b] + (s[Math.min(b + 1, s.length - 1)] - s[b]) * (i - b); };
const operasiPltu = (d) => d["pltu.json"].unit.filter((u) => u.st === "operasi" && u.mw > 0);
const PLTU_JARINGAN = n("PLTU penyedia jaringan", "Grid coal plants", "并网煤电"), PLTU_CAPTIVE = n("PLTU milik industri", "Captive coal plants", "自备煤电"), PLTP_LOKASI = n("PLTP", "Geothermal plants", "地热电厂");
const gemAktif = (d, k) => d["gem_pembangkit.json"].baris.filter((b) => b.tracker === k && b.status === "operating" && b.kapasitas_mw > 0 && b.jumlah_unit > 0);

Object.assign(hitung, {
  "in-tek-sel-naik": (d) => {
    const baris = turun(I(d, "sel").ringkas.filter((r) => r.e2016 !== null).map((r) => ({ label: SEL[r.k], a: bulat(r.e2016), b: bulat(r.kini) })), (r) => r.b - r.a);
    return { baris, kepA: satuTahun(2016), kepB: n("Sekarang", "Now", "现在"), ringkas: { nilai: bulat(baris[0].b - baris[0].a), nama: baris[0].label } };
  },
  "in-tek-sel-lembaga": (d) => {
    const baris = I(d, "sel").lembaga.map((r) => ({ label: r.nama, v: r.n }));
    return { baris, ringkas: { nilai: baris[0].v, nama: baris[0].label } };
  },
  "in-tek-sel-luas": (d) => {
    const R = I(d, "sel").ringkas;
    return { baris: turun(R.map((r) => ({ label: SEL[r.k], v: bulat(r.luas, 2) }))), ringkas: { nilai: bulat(R.find((r) => r.k === "perovskit").luas, 2), nama: SEL.perovskit } };
  },
  "in-tek-sel-penyusun": (d) => {
    const { awal, kini } = I(d, "sel").si, naik = kini.eff - awal.eff;
    const ln = ["voc", "jsc", "ff"].map((k) => Math.log(kini[k] / awal[k])), s = jumlah(ln);
    /* titik kumulatif yang dibulatkan, supaya batang yang tampil (1 desimal) menjumlah tepat */
    const titik = [0, 1, 2, 3].map((i) => bulat(i === 3 ? kini.eff : awal.eff + (naik * jumlah(ln.slice(0, i))) / s));
    const langkah = [n("Tegangan (Voc)", "Voltage (Voc)", "电压(Voc)"), n("Arus (Jsc)", "Current (Jsc)", "电流(Jsc)"), n("Faktor isi", "Fill factor", "填充因子")].map((label, i) => ({ label, v: bulat(titik[i + 1] - titik[i]) }));
    return { baris: [{ label: satuTahun(awal.th), v: titik[0], total: true }, ...langkah, { label: satuTahun(kini.th), v: titik[3], total: true }], ringkas: { nilai: bulat((ln[0] * 100) / s) } };
  },
  "in-tek-sel-perovskit": (d) => {
    const R = I(d, "sel").deret, a = akhir(R);
    return { baris: deret(R, (r) => ({ si: r.si, pv: r.perovskit, td: r.tandem })), seri: [{ k: "si", nama: SEL.sisemua }, { k: "pv", nama: SEL.perovskit }, { k: "td", nama: SEL.tandem }], ringkas: { nilai: bulat(a.si - a.perovskit, 2), nama: tahunKe(a.t) } };
  },
  "in-tek-turbin-ladang": (d) => {
    const T = I(d, "angin");
    return { baris: T.ladang.map((r) => ({ label: n(`${r.k} turbin`, `${r.k} turbines`, `${r.k}台`), v: r.n })), ringkas: { nilai: T.ladang_median } };
  },
  "in-tek-turbin-lepas": (d) => {
    const { darat, lepas } = I(d, "angin");
    const baris = [["mw", n("Daya per turbin (MW)", "Capacity per turbine (MW)", "单机功率(MW)")], ["rd", n("Diameter rotor (m)", "Rotor diameter (m)", "风轮直径(米)")], ["hh", n("Tinggi poros (m)", "Hub height (m)", "轮毂高度(米)")]]
      .map(([k, label]) => ({ label, x: bulat(lepas[k].v / darat[k].v), darat: bulat(darat[k].v / (k === "mw" ? 1000 : 1), 2), lepas: bulat(lepas[k].v / (k === "mw" ? 1000 : 1), 2) } /* t_cap USWTDB dalam kW */));
    return { baris, kolom: [{ k: "x", judul: n("Kelipatan", "Multiple", "倍数"), d: 1 }, { k: "darat", judul: n("Darat", "Onshore", "陆上"), d: 1 }, { k: "lepas", judul: n("Lepas pantai", "Offshore", "海上"), d: 1 }], ringkas: { nilai: baris[0].x } };
  },
  "in-tek-angin-rancang": (d) => {
    const P = I(d, "angin").periode, label = { 2000: n("sampai 2009", "up to 2009", "2009年及以前"), 2010: "2010-2014", 2015: "2015-2019", 2020: n("sejak 2020", "since 2020", "2020年起") };
    const seri = [["k1", n("Kelas 1, angin kencang", "Class 1, high wind", "1级强风")], ["k2", n("Kelas 2, sedang", "Class 2, medium", "2级中风")], ["k3", n("Kelas 3, rendah", "Class 3, low", "3级低风")], ["k4", n("Kelas 4, sangat rendah", "Class 4, very low", "4级超低风")]].map(([k, nama]) => ({ k, nama }));
    return { baris: P.map((r) => ({ label: label[r.k], k1: r.k1, k2: r.k2, k3: r.k3, k4: r.k4 })), seri, ringkas: { nilai: akhir(P).k2 } };
  },
  "in-tek-angin-laju": (d) => {
    const K = I(d, "angin").kecepatan.filter((r) => r.mw > 0), total = jumlah(K, (r) => r.mw);
    return { baris: K.map((r) => ({ label: bin(r.a, r.b, "m/s"), v: bulat(r.mw / 1000) })), ringkas: { nilai: bulat(persen(jumlah(K.filter((r) => r.a === 7 || r.a === 8), (r) => r.mw), total)) } };
  },
  "in-tek-menara-daya": (d) => {
    const M = I(d, "angin").menara;
    return { baris: M.map((r) => ({ label: bin(r.a, r.b, "m"), v: r.mw })), ringkas: { nilai: bulat(akhir(M).mw / M[0].mw) } };
  },
  "in-tek-plts-miring": (d) => {
    const M = I(d, "surya").miring;
    const nama = (r) => n(`lintang ${r.dari}-${r.sampai}`, `latitude ${r.dari}-${r.sampai}`, `纬度${r.dari}-${r.sampai}`);
    return { baris: M.map((r) => ({ label: nama(r), a: r.a, t: r.t, b: r.b })), tengahNama: n("median", "median", "中位数"), ringkas: { nilai: M[0].t, nama: nama(M[0]) } };
  },
  "in-tek-plts-azimut": (d) => {
    const a = I(d, "surya").arah;
    const nama = { selatan: n("Selatan", "South", "正南"), baratdaya: n("Barat daya", "Southwest", "西南"), tenggara: n("Tenggara", "Southeast", "东南"), lain: n("Arah lain", "Other", "其他朝向"), timurbarat: n("Timur-barat berpasangan", "East-west paired", "东西向成对") };
    const baris = turun(Object.entries(a).map(([k, v]) => ({ label: nama[k], v: bulat(v / 1000, 2) })));
    return { baris, ringkas: { nilai: bulat(persen(a.selatan, jumlah(Object.values(a)))) } };
  },
  "in-tek-beban-minimum": (d) => unit(d, "minimum", "batubara"),
  "in-tek-umur-armada": (d) => unit(d, "umur", "batubara"),
  "in-tek-unit-ukuran": (d) => unit(d, "ukuran", "batubara"),
  "in-tek-pltp-jenis": (d) => {
    const B = I(d, "armada").bumi, baru = akhir(B);
    return { baris: B.map((r, i) => ({ label: era(r.k, i, B), uap: r.uap, biner: r.biner })), seri: [{ k: "uap", nama: n("Turbin uap", "Steam turbine", "汽轮机") }, { k: "biner", nama: n("Siklus biner", "Binary cycle", "双循环") }], ringkas: { nilai: bulat(persen(baru.biner, baru.biner + baru.uap)) } };
  },
  "in-tek-kogenerasi": (d) => porsiUnit(d, "kogen"),
  "in-tek-naik-daya": (d) => {
    const U = I(d, "armada").naik;
    return { baris: turun(U.map((r) => ({ label: UNIT2[r.k] ?? n("Lainnya", "Others", "其他"), v: r.mw }))), ringkas: { nilai: jumlah(U, (r) => r.mw) } };
  },
  "in-tek-boiler-era": (d) => {
    const B = I(d, "armada").boiler, a = akhir(B);
    const seri = [{ k: "sub", nama: n("Subkritis", "Subcritical", "亚临界") }, { k: "super", nama: n("Superkritis", "Supercritical", "超临界") }, { k: "ultra", nama: n("Ultra-superkritis", "Ultra-supercritical", "超超临界") }];
    return { baris: B.map((r, i) => ({ label: era(r.k, i, B), sub: bulat(r.sub / 1000), super: bulat(r.super / 1000), ultra: bulat(r.ultra / 1000) })), seri, ringkas: { nilai: bulat(persen(a.super + a.ultra, a.semua)) } };
  },
  "in-tek-bahan-ganda": (d) => porsiUnit(d, "ganda"),
  "in-tek-lepas-fondasi": (d) => {
    /* kelas 1-7 pondasi tetap, 8-14 terapung: lokasi berbeda, jadi tidak dipasangkan */
    const baris = I(d, "atbkelas").lepas.map(({ c, fk }) => ({ label: c <= 7 ? n(`Kelas ${c}, tetap`, `Class ${c}, fixed`, `${c}级固定式`) : n(`Kelas ${c}, terapung`, `Class ${c}, floating`, `${c}级漂浮式`), v: fk }));
    const atas = turun(baris)[0];
    return { baris, ringkas: { nilai: atas.v, nama: atas.label } };
  },
  "in-tek-angin-kecil": (d) => {
    const K = I(d, "atbkelas").kecil, c4 = K.find((r) => r.c === 4);
    const seri = [{ k: "rumah", nama: n("Rumah", "Residential", "户用") }, { k: "niaga", nama: n("Komersial", "Commercial", "商用") }, { k: "sedang", nama: n("Menengah", "Midsize", "中型") }, { k: "besar", nama: n("Besar", "Large", "大型") }];
    return { baris: K.map((r) => ({ label: n(`Kelas ${r.c}`, `Class ${r.c}`, `${r.c}级`), rumah: r.rumah, niaga: r.niaga, sedang: r.sedang, besar: r.besar })), seri, ringkas: { nilai: bulat(c4.besar - c4.rumah) } };
  },
  "in-tek-hidro-kelas": (d) => {
    const H = I(d, "atbkelas").hidro, rata = (p) => { const a = H.filter((r) => r.k.startsWith(p)); return jumlah(a, (r) => r.fk) / a.length; };
    const nama = (k) => { const i = k.slice(3); return k.startsWith("NPD") ? n(`Bendungan lama, kelas ${i}`, `Existing dam, class ${i}`, `既有水坝${i}级`) : n(`Sungai baru, kelas ${i}`, `New stream, class ${i}`, `新建河段${i}级`); };
    return { baris: turun(H.map((r) => ({ label: nama(r.k), v: r.fk }))), ringkas: { nilai: bulat(rata("NSD") - rata("NPD")) } };
  },
  "in-tek-surya-baterai-fk": (d) => {
    const S = I(d, "atbkelas").surya, c5 = S.find((r) => r.c === 5);
    return { baris: S.map((r) => ({ label: n(`Kelas ${r.c}`, `Class ${r.c}`, `${r.c}级`), a: r.skala, b: r.baterai })), kepA: n("PLTS saja", "Solar only", "纯光伏"), kepB: n("PLTS + baterai", "Solar with battery", "光伏配储"), ringkas: { nilai: bulat(c5.baterai - c5.skala) } };
  },
  "in-tek-tkdn-baterai": (d) => {
    const kelas = [n("sampai 15 V", "up to 15 V", "15 V及以下"), "24-36 V", "48-58 V", "60-100 V", n("di atas 100 V", "above 100 V", "100 V以上"), n("tak tercantum", "not stated", "未注明")];
    const c = kelas.map(() => 0);
    for (const b of d["tkdn_produk.json"].baris) {
      if (b.kategori !== "baterai" || !b.aktif) continue;
      const v = voltBaterai(b.spesifikasi ?? []);
      c[v === null ? 5 : v <= 15 ? 0 : v <= 36 ? 1 : v <= 58 ? 2 : v <= 100 ? 3 : 4]++;
    }
    return { baris: kelas.map((label, i) => ({ label, v: c[i] })), ringkas: { nilai: c[2], nama: kelas[2] } };
  },
  "in-tek-tkdn-trafo": (d) => {
    const kelas = [n("Rendah (sampai 1 kV)", "Low (up to 1 kV)", "低压(1 kV及以下)"), n("Menengah (di atas 1 sampai 36 kV)", "Medium (above 1 to 36 kV)", "中压(1至36 kV)"), n("Tinggi (di atas 36 kV)", "High (above 36 kV)", "高压(36 kV以上)"), n("tak tercantum", "not stated", "未注明")];
    const c = kelas.map(() => 0);
    for (const b of d["tkdn_produk.json"].baris) {
      const teks = `${b.tipe ?? ""} ; ${(b.spesifikasi ?? []).join(" ; ")}`;
      if (b.kategori !== "trafo" || !b.aktif || !/[kM]VA/i.test(teks) || BUKAN_TRAFO.test(b.tipe ?? "")) continue;
      const v = tegTrafo(teks);
      c[v === null ? 3 : v <= 1 ? 0 : v <= 36 ? 1 : 2]++;
    }
    return { baris: kelas.map((label, i) => ({ label, v: c[i] })), ringkas: { nilai: c[1], nama: kelas[1] } };
  },
  "in-tek-unit-indonesia": (d) => {
    const rentang = (label, a) => ({ label, a: bulat(kuartil(a, 0.25), 0), t: bulat(kuartil(a, 0.5), 0), b: bulat(kuartil(a, 0.75), 0) });
    const u = operasiPltu(d);
    const baris = [rentang(PLTU_JARINGAN, u.filter((x) => !x.captive).map((x) => x.mw)), rentang(PLTU_CAPTIVE, u.filter((x) => x.captive).map((x) => x.mw)), rentang(PLTP_LOKASI, gemAktif(d, "geothermal").map((b) => b.kapasitas_mw / b.jumlah_unit))];
    return { baris, tengahNama: n("median", "median", "中位数"), ringkas: { nilai: baris[0].t, nama: PLTU_JARINGAN } };
  },
  "in-tek-unit-lokasi": (d) => {
    const KELAS = [["a", 1, 1, n("1 unit", "1 unit", "1台")], ["b", 2, 2, n("2 unit", "2 units", "2台")], ["c", 3, 4, n("3-4 unit", "3-4 units", "3-4台")], ["e", 5, 999, n("5 unit ke atas", "5 units or more", "5台及以上")]];
    const u = operasiPltu(d), perLokasi = (captive) => [...kelompok(u.filter((x) => !!x.captive === captive), (x) => x.pid).values()].map((a) => a.length);
    const data = [[PLTU_JARINGAN, perLokasi(false)], [PLTU_CAPTIVE, perLokasi(true)], [PLTP_LOKASI, gemAktif(d, "geothermal").map((b) => b.jumlah_unit)]];
    const baris = data.map(([label, x]) => ({ label, ...Object.fromEntries(KELAS.map(([s, a, z]) => [s, x.filter((v) => v >= a && v <= z).length])) }));
    const batu = [...data[0][1], ...data[1][1]];
    return { baris, seri: KELAS.map(([k, , , nama]) => ({ k, nama })), ringkas: { nilai: bulat(persen(batu.filter((v) => v >= 2).length, batu.length)) } };
  },
  "in-tek-pltu-besar": (d) => {
    const u = operasiPltu(d).filter((x) => x.th > 1900);
    const baris = [[1980, 1989], [1990, 1999], [2000, 2009], [2010, 2019], [2020, 2099]].map(([a, z]) => {
      const x = u.filter((r) => r.th >= a && r.th <= z).map((r) => r.mw);
      return { label: n(`${a}-an (${x.length} unit)`, `${a}s (${x.length} units)`, `${a}年代（${x.length}台）`), a: bulat(kuartil(x, 0.25), 0), t: bulat(kuartil(x, 0.5), 0), b: bulat(kuartil(x, 0.75), 0) };
    });
    return { baris, tengahNama: n("median", "median", "中位数"), ringkas: { nilai: akhir(baris).t, nama: dasawarsa(2020) } };
  },
});

/* Kartu rekomendasi 43 dan 47 (data dari scripts/pipa/informasi/rek_teknologi.mjs). */
const rk43 = (d) => {
  const a = d["informasi/rek-43-limbah-surya.json"].baris, perMw = a.find((r) => r.butir.startsWith("massa per daya")).nilai;
  return a.filter((r) => r.jenis === "masukan_model_kapasitas_surya_rencana").map((r) => ({ prov: r.butir, cod: r.tahun, ton: r.nilai * perMw }));
};
hitung["rk43-limbah-per-tahun"] = (d, p) => {
  const umur = +(p.umur || 30), m = new Map();
  for (const r of rk43(d)) m.set(r.cod + umur, (m.get(r.cod + umur) ?? 0) + r.ton);
  const baris = [...m].toSorted((x, y) => x[0] - y[0]).map(([t, v]) => ({ label: String(t), v: bulat(v, 0) }));
  return { baris, ringkas: { nilai: bulat(jumlah(rk43(d), (r) => r.ton), 0) } };
};
hitung["rk43-limbah-provinsi"] = (d) => {
  const m = new Map();
  for (const r of rk43(d)) if (r.prov !== "tanpa provinsi") m.set(r.prov, (m.get(r.prov) ?? 0) + r.ton);
  const baris = turun([...m].map(([label, v]) => ({ label, v: bulat(v, 0) })));
  return { baris, ringkas: { nilai: baris[0].v, nama: baris[0].label } };
};
const rk47 = (d) => d["informasi/rek-47-kinerja-panel.json"].baris;
const RK47_SISTEM = {
  "atap rumah multiorientasi 5 kWp": n("atap rumah 5 kWp", "5 kWp home rooftop", "5 kWp住宅屋顶"),
  "CIS 1 MW, inverter string": n("CIS 1 MW, inverter string", "CIS 1 MW, string inverters", "CIS 1 MW组串逆变器"),
  "CIS 1 MW, inverter sentral": n("CIS 1 MW, inverter sentral", "CIS 1 MW, central inverter", "CIS 1 MW集中逆变器"),
};
const rk47Nama = (r, ekor = n("", "", "")) => {
  const kota = r.lokasi.split(",")[0], th = r.studi.match(/\d{4}$/)[0], s = RK47_SISTEM[r.sistem] ?? n(...Array(3).fill(r.sistem.replace(/ \(.*/, "")));
  return n(`${kota}, ${s.id} (studi ${th})${ekor.id}`, `${kota}, ${s.en} (${th} study)${ekor.en}`, `${kota}，${s.zh}（${th}年研究）${ekor.zh}`);
};
hitung["rk47-performa"] = (d) => {
  const baris = rk47(d).map((r) => ({ label: rk47Nama(r), pr: r.pr_pct, laju: r.laju_perubahan_pct_per_tahun, kwp: r.kapasitas_kwp }));
  const k = [{ k: "pr", judul: n("Performance ratio, %", "Performance ratio, %", "性能比 %"), d: 2 }, { k: "laju", judul: n("Perubahan per tahun, %", "Change per year, %", "年变化 %"), d: 2 }, { k: "kwp", judul: n("Kapasitas, kWp", "Capacity, kWp", "容量 kWp"), d: 2 }];
  return { baris, kolom: k, ringkas: { nilai: Math.min(...baris.map((r) => r.pr)) } };
};
hitung["rk47-degradasi"] = (d) => {
  const [pku, cirata2020, cirata2019] = rk47(d);
  const baris = [
    [pku, pku.laju_perubahan_pct_per_tahun, n(", sensor tahun ke tahun", ", sensor year-on-year", "，传感器同比法")],
    [pku, pku.laju_clear_sky, n(", langit cerah tahun ke tahun", ", clear-sky year-on-year", "，晴空同比法")],
    [pku, pku.laju_stl, n(", dekomposisi STL", ", STL decomposition", "，STL分解法")],
    [cirata2020, cirata2020.laju_perubahan_pct_per_tahun, n(", dekomposisi STL", ", STL decomposition", "，STL分解法")],
    [cirata2019, cirata2019.laju_perubahan_pct_per_tahun, n(", tahun ke tahun", ", year-on-year", "，同比法")],
  ].map(([r, v, cara]) => ({ label: rk47Nama(r, cara), v }));
  return { baris, ringkas: { nilai: Math.min(...baris.map((r) => r.v)) } };
};
