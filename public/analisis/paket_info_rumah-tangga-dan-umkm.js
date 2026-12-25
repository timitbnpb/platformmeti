/* Kartu info tema rumah-tangga-dan-umkm. Data: scripts/pipa/informasi/rumah-tangga-dan-umkm.mjs. Panduan: docs/perencanaan/RUANG-ANALISIS.md. */
import { n, jumlah, persen, turun, tahunKe } from "./alat.js";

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

function surveiUsaha(d, medan) {
  const x = d["informasi/rumah-tangga-dan-umkm-survei.json"], b = turun(x[medan].map((r) => ({ label: Object.fromEntries(Object.entries(x.negara[r.iso]).map(([l, s]) => [l, `${s} (${r.tahun})`])), v: r.v, iso: r.iso })));
  return { baris: b.map(({ label, v }) => ({ label, v })), ringkas: { nilai: b.find((r) => r.iso === "IDN").v } };
}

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
  "rtu-padam-kali": (d) => surveiUsaha(d, "kali"),
  "rtu-padam-lama": (d) => surveiUsaha(d, "lama"),
  "rtu-genset-porsi": (d) => surveiUsaha(d, "genset"),
  "rtu-pinjaman": (d) => surveiUsaha(d, "pinjaman"),
  "rtu-kulkas-biaya": (d) => {
    const a = d[C].alat.find((x) => x.k === "kulkas"), kwh = (a.gwh * 1e6) / ((a.milik / 100) * 65235368);
    const b = d["plts_atap_hitung.json"].tarif.filter((t) => t.kelompok === "rumah tangga").map((t) => ({ label: t.golongan, v: kwh * t.tarif_idr_per_kwh })).toSorted((x, y) => y.v - x.v);
    return { baris: b, ringkas: { nilai: b.find((r) => r.label.includes("1.300")).v } };
  },
  "rtu-eropa-guna": (d) => {
    const L = { SH: n("Pemanas ruangan", "Space heating", "取暖"), SC: n("Pendingin ruangan", "Space cooling", "制冷"), WH: n("Air panas", "Water heating", "热水"), CK: n("Memasak", "Cooking", "炊事"), LE: n("Lampu, alat listrik", "Lighting and appliances", "照明与电器"), OE: n("Lain", "Other", "其他") };
    const g = d["informasi/rumah-tangga-dan-umkm-eropa.json"].guna;
    return { baris: g.map((x) => ({ label: L[x.k], v: x.v })), ringkas: { nilai: g.find((x) => x.k === "SH").v } };
  },
  "rtu-eropa-sejuk": (d) => {
    const s = d["informasi/rumah-tangga-dan-umkm-eropa.json"].sejuk;
    return { baris: s.map((x) => ({ label: x.nama, a: x.lama, b: x.baru })), kepA: n("2019", "2019", "2019年"), kepB: n("2024", "2024", "2024年"), ringkas: { nilai: s[0].baru } };
  },
  "rtu-tani-listrik": (d) => {
    const x = d["informasi/rumah-tangga-dan-umkm-tani.json"], b = turun(x.tani.map((r) => ({ label: x.negara[r.iso], v: r.listrik, iso: r.iso })));
    return { baris: b.map(({ label, v }) => ({ label, v })), ringkas: { nilai: b.find((r) => r.iso === "IDN").v } };
  },
  "rtu-dispenser": (d) => {
    const c = d["informasi/rumah-tangga-dan-umkm-dispenser.json"].cabut;
    return { baris: [n("Hampir tiap hari", "Daily or nearly", "几乎每天"), n("3 sampai 4 kali seminggu", "3 to 4 times a week", "每周3至4次"), n("1 sampai 2 kali seminggu", "1 to 2 times a week", "每周1至2次"), n("Kurang sekali seminggu", "Less than once a week", "每周不到1次")].map((label, i) => ({ label, v: c[i] })), ringkas: { nilai: c[3] } };
  },
  /* Rekomendasi warga: data scripts/pipa/informasi/rek_warga.mjs */
  "rk14-bunga": (d) => {
    const b0 = d["informasi/rek-14-kredit.json"].baris;
    const L = (r, i) => [n("LPDB Kopdes, konvensional", "LPDB village co-op, conventional", "LPDB乡村合作社（常规）"), n("LPDB Kopdes, syariah", "LPDB village co-op, sharia", "LPDB乡村合作社（伊斯兰）"), n("LPDB koperasi umum", "LPDB general co-op", "LPDB一般合作社"), n("KUR Hijau (perlu cek ulang)", "Green KUR (recheck)", "绿色KUR（待核实）"), n("Kredit PLTS BTN (perlu cek ulang)", "BTN solar loan (recheck)", "BTN光伏贷款（待核实）"), n("Kredit PLTS Bank Mandiri (perlu cek ulang)", "Bank Mandiri solar loan (recheck)", "Mandiri银行光伏贷款（待核实）"), n("Cicilan lewat penyedia PLTS (perlu cek ulang)", "Vendor instalments (recheck)", "供应商分期（待核实）")][i];
    const b = turun(b0.map((r, i) => ({ label: L(r, i), v: r.bunga_persen_tahun })).filter((r) => r.v !== null));
    return { baris: b, ringkas: { nilai: b[0].v, nama: b[0].label } };
  },
  "rk14-syarat": (d) => {
    const b0 = d["informasi/rek-14-kredit.json"].baris;
    const L = (r, i) => [n("LPDB Kopdes, konvensional", "LPDB village co-op, conventional", "LPDB乡村合作社（常规）"), n("LPDB Kopdes, syariah", "LPDB village co-op, sharia", "LPDB乡村合作社（伊斯兰）"), n("LPDB koperasi umum", "LPDB general co-op", "LPDB一般合作社"), n("KUR Hijau (perlu cek ulang)", "Green KUR (recheck)", "绿色KUR（待核实）"), n("Kredit PLTS BTN (perlu cek ulang)", "BTN solar loan (recheck)", "BTN光伏贷款（待核实）"), n("Kredit PLTS Bank Mandiri (perlu cek ulang)", "Bank Mandiri solar loan (recheck)", "Mandiri银行光伏贷款（待核实）"), n("Cicilan lewat penyedia PLTS (perlu cek ulang)", "Vendor instalments (recheck)", "供应商分期（待核实）")][i];
    const juta = (x) => (x === null ? null : x / 1e6);
    const b = turun(b0.map((r, i) => ({ label: L(r, i), v: r.tenor_maks_bulan, min: juta(r.plafon_min_rp), maks: juta(r.plafon_maks_rp) })).filter((r) => r.v !== null));
    return { baris: b, kolom: [{ k: "v", judul: n("Tenor, bulan", "Tenor, months", "期限（月）") }, { k: "min", judul: n("Plafon minimum, juta Rp", "Minimum, Rp million", "最低额度 百万印尼盾") }, { k: "maks", judul: n("Plafon maksimum, juta Rp", "Maximum, Rp million", "最高额度 百万印尼盾") }], ringkas: { nilai: b[0].v } };
  },
  "rk31-usd": (d) => {
    const b0 = d["informasi/rek-31-subsidi-desil.json"].baris;
    const J = (r) => (r.jenis === "Listrik" ? n("Listrik", "Electricity", "电力") : n("LPG 3 kg", "3 kg LPG", "3公斤液化气"));
    const L = (r) => { const d = r.kelompok.replace("desil ", ""), j = J(r), miskin = d === "1"; return n(`${j.id}, ${miskin ? "10% termiskin" : "10% terkaya"}`, `${j.en}, ${miskin ? "poorest 10%" : "richest 10%"}`, `${j.zh}，${miskin ? "最贫10%" : "最富10%"}`); };
    const b = b0.filter((r) => r.satuan.startsWith("USD")).map((r) => ({ label: L(r), v: r.nilai }));
    return { baris: b, ringkas: { nilai: b.at(-1).v } };
  },
  "rk31-belanja": (d) => {
    const b0 = d["informasi/rek-31-subsidi-desil.json"].baris;
    const J = (r) => (r.jenis === "Listrik" ? n("Listrik", "Electricity", "电力") : n("LPG 3 kg", "3 kg LPG", "3公斤液化气"));
    const L = (r) => { const d = r.kelompok.replace("desil ", ""), j = J(r), miskin = d === "1"; return n(`${j.id}, ${miskin ? "10% termiskin" : "10% terkaya"}`, `${j.en}, ${miskin ? "poorest 10%" : "richest 10%"}`, `${j.zh}，${miskin ? "最贫10%" : "最富10%"}`); };
    const b = b0.filter((r) => r.satuan.startsWith("%") && r.sumber_id === "g20").map((r) => ({ label: L(r), v: r.nilai }));
    return { baris: b, ringkas: { nilai: b[2].v } };
  },
  "rk31-penerima": (d) => {
    const b0 = d["informasi/rek-31-subsidi-desil.json"].baris;
    const L = { "desil 1-3": n("30% termiskin", "Poorest 30%", "最贫30%"), "desil 7": n("Desil 7", "Decile 7", "第7十分位"), "desil 10": n("10% terkaya", "Richest 10%", "最富10%") };
    const b = b0.filter((r) => r.sumber_id === "csis").map((r) => ({ label: L[r.kelompok], v: r.nilai }));
    return { baris: b, ringkas: { nilai: b.at(-1).v } };
  },
  "rk34-filter": (d) => {
    const b0 = d["informasi/rek-34-b50-e10.json"].baris;
    const L = { biasa: n("Jadwal ganti biasa", "Normal change interval", "通常更换里程"), dipakai: n("Bertahan pada uji B50", "Lasted in B50 test", "B50测试中使用里程"), diuji: n("Jarak uji disebut", "Test distance cited", "所称测试里程") };
    const b = b0.filter((r) => r.jenis === "filter").map((r) => ({ label: L[r.kunci], v: r.v }));
    return { baris: b, ringkas: { nilai: b[1].v } };
  },
  "rk34-e10": (d) => {
    const b0 = d["informasi/rek-34-b50-e10.json"].baris;
    const b = b0.filter((r) => r.jenis === "etanol").map((r) => ({ label: String(r.tahun), v: r.v }));
    return { baris: b, ringkas: { nilai: b.at(-1).v, nama: tahunKe(b.at(-1).label) } };
  },
  "rk35-sistem": (d) => {
    const b0 = d["informasi/rek-35-kuota-atap.json"].baris;
    const b = turun(b0.filter((r) => r.jenis === "sistem").map((r) => ({ label: r.sistem.includes(" dan ") ? n(r.sistem, r.sistem.replace(" dan ", " and "), r.sistem.replace(" dan ", "与")) : r.sistem, v: r.mw })));
    return { baris: b, ringkas: { nilai: b[0].v, nama: b[0].label } };
  },
  "rk35-tahun": (d) => {
    const b0 = d["informasi/rek-35-kuota-atap.json"].baris;
    const b = b0.filter((r) => r.jenis === "nasional").map((r) => ({ label: String(r.tahun), v: r.mw }));
    return { baris: b, ringkas: { nilai: b.at(-1).v, nama: tahunKe(b.at(-1).label) } };
  },
  "rk35-tiga-versi": (d) => {
    const b0 = d["informasi/rek-35-kuota-atap.json"].baris;
    const b = [{ label: n("Keputusan Dirjen 2024", "2024 decree", "2024年总司长决定"), v: b0.find((r) => r.jenis === "nasional" && r.tahun === 2026).mw }, { label: n("AESI", "AESI", "AESI协会"), v: b0.find((r) => r.jenis === "aesi").mw }, { label: n("RUPTL 2025-2034", "RUPTL 2025-2034", "RUPTL 2025-2034规划"), v: jumlah(b0.filter((r) => r.jenis === "ruptl"), (r) => r.mw) }];
    return { baris: b, ringkas: { nilai: b[1].v } };
  },
  "rk37-padam": (d) => {
    const b0 = d["informasi/rek-37-kompensasi.json"].baris;
    const L = [n("sampai 2 jam di atas standar", "up to 2 hours over", "超标不超过2小时"), n("lebih 2 sampai 4 jam", "2 to 4 hours over", "超标2至4小时"), n("lebih 4 sampai 8 jam", "4 to 8 hours over", "超标4至8小时"), n("lebih 8 sampai 16 jam", "8 to 16 hours over", "超标8至16小时"), n("lebih 16 sampai 40 jam", "16 to 40 hours over", "超标16至40小时"), n("lebih 40 jam", "over 40 hours", "超标逾40小时")];
    const b = b0.map((r, i) => ({ label: L[i], v: r.v }));
    return { baris: b, ringkas: { nilai: b.at(-1).v } };
  },
  "rk40-pendingin": (d) => {
    const b0 = d["informasi/rek-40-pendingin-label.json"].baris;
    const x = b0.filter((r) => r.jenis === "proyeksi"), v = (t, s) => x.find((r) => r.tahun === t && (r.skenario === s || r.skenario === "dasar")).nilai;
    const b = [2020, 2030, 2040].map((t) => ({ label: String(t), bau: v(t, "BAU"), aksi: v(t, "intervensi") }));
    return { baris: b, seri: [{ k: "bau", nama: n("Tanpa intervensi", "Business as usual", "无干预") }, { k: "aksi", nama: n("Memakai intervensi", "With measures", "有干预") }], ringkas: { nilai: b.at(-1).bau - b.at(-1).aksi } };
  },
  "rk40-skem": (d) => {
    const b0 = d["informasi/rek-40-pendingin-label.json"].baris;
    const L = { "rice cooker": n("Penanak nasi", "Rice cooker", "电饭煲"), "lemari pendingin": n("Kulkas", "Refrigerator", "冰箱"), televisi: n("Televisi", "Television", "电视"), "kipas angin": n("Kipas angin", "Fan", "电风扇"), AC: n("AC", "Air conditioner", "空调"), dispenser: n("Dispenser air", "Water dispenser", "饮水机"), "mesin cuci": n("Mesin cuci", "Washing machine", "洗衣机"), setrika: n("Setrika", "Iron", "电熨斗"), "pompa air": n("Pompa air", "Water pump", "水泵"), lampu: n("Lampu", "Lighting", "照明") };
    const b = turun(b0.filter((r) => r.jenis === "hemat").map((r) => ({ label: L[r.alat], v: r.nilai })));
    return { baris: b, ringkas: { nilai: b[0].v, nama: b[0].label } };
  },
  "rk40-label-ac": (d) => {
    const b0 = d["informasi/rek-40-pendingin-label.json"].baris;
    const b = b0.filter((r) => r.jenis === "ac").map((r) => ({ label: n(`Bintang ${r.bintang}`, `${r.bintang} star`, `${r.bintang}星`), v: r.nilai }));
    return { baris: b, ringkas: { nilai: b.at(-1).v } };
  },
};
