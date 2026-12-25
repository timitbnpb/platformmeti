/* Kartu info tema rumah-tangga-dan-umkm. Data: scripts/pipa/informasi/rumah-tangga-dan-umkm.mjs. Panduan: docs/perencanaan/RUANG-ANALISIS.md. */
import { n, jumlah, persen, turun } from "./alat.js";

const C = "informasi/rumah-tangga-dan-umkm-clasp.json", U = "informasi/rumah-tangga-dan-umkm-usaha.json", K = "informasi/rumah-tangga-dan-umkm-kecil.json", J = "informasi/rumah-tangga-dan-umkm-jasa.json";
const ALAT = {
  penanak: n("Penanak nasi", "Rice cooker", "电饭煲"), kulkas: n("Kulkas", "Refrigerator", "冰箱"), lampu: n("Lampu", "Lighting", "照明"), tv: n("Televisi", "Television", "电视"),
  kipas: n("Kipas angin", "Fan", "电风扇"), ac: n("AC", "Air conditioner", "空调"), dispenser: n("Dispenser air", "Water dispenser", "饮水机"), cuci: n("Mesin cuci", "Washing machine", "洗衣机"),
  setrika: n("Setrika", "Iron", "电熨斗"), pompa: n("Pompa air", "Water pump", "水泵"),
};
const NEGARA = {
  IDN: n("Indonesia", "Indonesia", "印尼"), VNM: n("Vietnam", "Viet Nam", "越南"), THA: n("Thailand", "Thailand", "泰国"), PHL: n("Filipina", "Philippines", "菲律宾"), MYS: n("Malaysia", "Malaysia", "马来西亚"),
  KHM: n("Kamboja", "Cambodia", "柬埔寨"), LAO: n("Laos", "Laos", "老挝"), MMR: n("Myanmar", "Myanmar", "缅甸"), IND: n("India", "India", "印度"), CHN: n("Tiongkok", "China", "中国"),
};
const alat = (d, f) => turun(d[C].alat.map((a) => ({ label: ALAT[a.k], v: a[f] })));
const RENTANG = [n("00 sampai 04", "00 to 04", "0时至4时"), n("05 sampai 08", "05 to 08", "5时至8时"), n("09 sampai 16", "09 to 16", "9时至16时"), n("17 sampai 23", "17 to 23", "17时至23时")];

export const hitung = {
  "rtu-alat-boros": (d) => {
    const b = alat(d, "gwh");
    return { baris: b, ringkas: { nilai: persen(b[0].v + b[1].v + b[2].v, jumlah(b, (r) => r.v)) } };
  },
  "rtu-per-persen-pemilik": (d) => {
    const b = alat(d, "per1");
    return { baris: b, ringkas: { nilai: b[0].v / b[1].v } };
  },
  "rtu-milik-lawan-pakai": (d) => ({ baris: d[C].alat.map((a) => ({ label: ALAT[a.k], x: a.milik, y: a.gwh / 1000 })), sumbu: { x: n("Rumah pemilik, %", "Homes owning it, %", "拥有家庭 %"), y: n("Listrik setahun, TWh", "Electricity a year, TWh", "年用电 太瓦时") },
    sorot: [ALAT.penanak, ALAT.kulkas, ALAT.lampu, ALAT.ac, ALAT.setrika], ringkas: { nilai: d[C].alat.find((a) => a.k === "ac").milik } }),
  "rtu-alat-per-jam": (d) => {
    const baris = Object.entries(d[C].jam).flatMap(([k, a]) => a.map((v, i) => ({ label: ALAT[k], kolom: RENTANG[i], v })));
    return { baris, ringkas: { nilai: d[C].jam.lampu[3] + d[C].jam.kulkas[3] } };
  },
  "rtu-beban-sehari": (d) => {
    const b = d[C].beban;
    return { baris: [{ label: n("Malam larut", "Late night", "深夜"), v: b.dasar / 1000 }, { label: n("Pagi", "Morning", "早晨"), v: b.pagi / 1000 }, { label: n("Siang", "Daytime", "白天"), v: b.siang / 1000 }, { label: n("Sekitar 19.00", "Around 19.00", "约19时"), v: b.malam / 1000 }], ringkas: { nilai: b.malam / b.siang } };
  },
  "rtu-umur-kulkas": (d) => {
    const u = d[C].umurKulkas, baris = u.map((v, i) => ({ label: i === u.length - 1 ? ">10" : String(i + 1), v }));
    return { baris, ringkas: { nilai: persen(jumlah(u.slice(5)), jumlah(u)) } };
  },
  "rtu-daya-kipas": (d) => {
    const k = d[C].dayaKipas;
    return { baris: k.map(([label, v]) => ({ label, v })), ringkas: { nilai: persen(jumlah(k.slice(4), (x) => x[1]), jumlah(k, (x) => x[1])) } };
  },
  "rtu-jenis-ac": (d) => {
    const a = d[C].ac;
    return { baris: [{ label: n("Standar", "Standard", "定频"), v: a.standar }, { label: n("Inverter", "Inverter", "变频"), v: a.inverter }, { label: n("Lainnya, tak diketahui", "Other or unknown", "其他或不详"), v: a.lain }], ringkas: { nilai: persen(a.inverter, a.standar + a.inverter + a.lain) } };
  },
  "rtu-jenis-lampu": (d) => {
    const l = d[C].lampu;
    return { baris: [{ label: "LED", v: l.led }, { label: n("Neon hemat energi (CFL)", "Compact fluorescent (CFL)", "节能荧光灯（CFL）"), v: l.cfl }, { label: n("Pijar, halogen", "Incandescent and halogen", "白炽与卤素灯"), v: l.pijar }], ringkas: { nilai: persen(l.led, l.led + l.cfl + l.pijar) } };
  },
  "rtu-padam-usaha": (d) => {
    const b = Object.entries(d[U].padam).filter(([, v]) => v.length > 1).map(([c, v]) => ({ label: NEGARA[c], a: v.at(-2)[1], b: v.at(-1)[1] })).toSorted((x, y) => y.b - x.b);
    return { baris: b, kepA: n("Survei sebelumnya", "Earlier survey", "前一次调查"), kepB: n("Survei terbaru", "Latest survey", "最近一次调查"), ringkas: { nilai: d[U].padam.IDN.at(-1)[1] } };
  },
  "rtu-genset-usaha": (d) => {
    const b = turun(Object.entries(d[U].genset).map(([c, v]) => ({ c, t: v.at(-1)[0], v: v.at(-1)[1] })));
    return { baris: b.map((r) => ({ label: Object.fromEntries(Object.entries(NEGARA[r.c]).map(([l, s]) => [l, `${s} (${r.t})`])), v: r.v })), ringkas: { nilai: d[U].genset.IDN.at(-1)[1] } };
  },
  "rtu-industri-kecil": (d) => {
    const k = d[K].kecil, peta = Object.fromEntries(Object.entries(k).map(([neg, a]) => [neg, new Map(a)]));
    const tahun = [...new Set(Object.values(k).flatMap((a) => a.map((x) => x[0])))].toSorted((a, z) => a - z).filter((t) => t >= 2010);
    return { baris: tahun.map((t) => ({ label: String(t), id: peta.Indonesia.get(t) ?? null, my: peta.Malaysia.get(t) ?? null })), seri: [{ k: "id", nama: NEGARA.IDN }, { k: "my", nama: NEGARA.MYS }], ringkas: { nilai: k.Indonesia.at(-1)[1] } };
  },
  "rtu-energi-jasa": (d) => {
    const j = d[J].jasa, petajoule = (v) => v / 1000;
    return { baris: [["B07_EL", n("Listrik", "Electricity", "电力")], ["B03_OP", n("Produk minyak", "Oil products", "油品")], ["B05_BW", n("Bahan nabati, limbah", "Biofuels and waste", "生物燃料与废弃物")], ["B04_NG", n("Gas bumi", "Natural gas", "天然气")]].map(([k, label]) => ({ label, v: petajoule(j[k]) })), ringkas: { nilai: persen(j.B07_EL, j.B09_TE) } };
  },
};
