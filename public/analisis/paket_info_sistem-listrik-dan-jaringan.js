/* Kartu info tema sistem-listrik-dan-jaringan. Data: scripts/pipa/informasi/sistem-listrik-dan-jaringan.mjs. Panduan: docs/perencanaan/RUANG-ANALISIS.md. */
import { n, jumlah, median, persen, bagi, turun, PROV, kelompok } from "./alat.js";

const F = "informasi/sistem-listrik-dan-jaringan-ruptl.json", NON = "informasi/sistem-listrik-dan-jaringan-nonpln.json";
const AKTIF = (d) => d[F].sistem;
const PROVINSI = (d) => d[F].provinsi.map((p) => ({ ...p, nama: PROV[p.kode] ?? p.nama }));
const WIL = { Sumatera: n("Sumatera", "Sumatra", "苏门答腊"), "Jawa-Madura-Bali": n("Jawa, Madura, Bali", "Java, Madura, Bali", "爪哇、马都拉、巴厘"), Kalimantan: n("Kalimantan", "Kalimantan", "加里曼丹"), Sulawesi: n("Sulawesi", "Sulawesi", "苏拉威西"), Maluku: n("Maluku, Papua, Nusa Tenggara", "Maluku, Papua, Nusa Tenggara", "马鲁古、巴布亚、努沙登加拉") };
const SEKTOR = [{ k: "industri", nama: n("Industri", "Industry", "工业") }, { k: "rumah_tangga", nama: n("Rumah tangga", "Households", "居民") }, { k: "bisnis", nama: n("Bisnis", "Business", "商业") }, { k: "publik", nama: n("Publik", "Public", "公共") }];
const BAHAN = [["batubara", n("Batu bara", "Coal", "煤")], ["gas", n("Gas", "Gas", "天然气")], ["diesel", n("Diesel", "Diesel", "柴油")], ["hidro", n("Air", "Hydro", "水电")], ["panas-bumi", n("Panas bumi", "Geothermal", "地热")], ["bioenergi", n("Bioenergi", "Bioenergy", "生物质")]];
const laju = (awal, akhir, tahun) => (awal > 0 ? (Math.pow(akhir / awal, 1 / tahun) - 1) * 100 : 0);

const LANJUT = "informasi/sistem-listrik-dan-jaringan-lanjut.json";

export const hitung = {
  "slj-faktor-beban": (d) => {
    const s = AKTIF(d).filter((x) => x.puncak && Object.values(x.fb).every(Number.isFinite)).toSorted((a, z) => z.puncak - a.puncak).slice(0, 12);
    return { baris: s.flatMap((x) => Object.entries(x.fb).map(([t, v]) => ({ label: x.nama, kolom: t, v }))), ringkas: { nilai: median(s.map((x) => x.fb[2025])) } };
  },
  "slj-pendorong-sektor": (d) => {
    const w = d[F].wilayah, id = w.find((x) => x.nama === "Indonesia");
    return { baris: w.filter((x) => x !== id).map((x) => ({ label: WIL[x.nama.split(",")[0]] ?? WIL[x.nama], ...Object.fromEntries(SEKTOR.map((s) => [s.k, x.tambah[s.k] / 1000])) })), seri: SEKTOR,
      ringkas: { nilai: persen(id.tambah.industri, jumlah(SEKTOR, (s) => id.tambah[s.k])) } };
  },
  "slj-elastisitas": (d) => {
    const b = PROVINSI(d).filter((p) => p.ekonomi > 0 && p.penjualan[0] > 0).map((p) => ({ label: p.nama, x: p.ekonomi, y: laju(p.penjualan[0], p.penjualan[1], 9) }));
    return { baris: b, sumbu: { x: n("Ekonomi, % per tahun", "Economy, % a year", "经济年增%"), y: n("Penjualan listrik, % per tahun", "Electricity sales, % a year", "售电年增%") }, median: true,
      sorot: turun(b, (r) => r.y).slice(0, 4).map((r) => r.label), ringkas: { nilai: median(b.map((r) => r.y / r.x)) } };
  },
  "slj-selisih-produksi": (d) => {
    const b = turun(AKTIF(d).filter((s) => s.produksi > 0 && s.penjualan > 0).map((s) => ({ label: s.nama, v: persen(s.produksi - s.penjualan, s.produksi) })));
    return { baris: b, ringkas: { nilai: median(b.map((r) => r.v)) } };
  },
  "slj-pelanggan-baru": (d) => {
    const p = PROVINSI(d).filter((x) => x.pelanggan[0] && x.pelanggan[1]);
    return { baris: turun(p.map((x) => ({ kode: x.kode, label: x.nama, v: (x.pelanggan[1] - x.pelanggan[0]) / 9 / 1000 }))), ringkas: { nilai: jumlah(p, (x) => x.pelanggan[1] - x.pelanggan[0]) / 9e6 } };
  },
  "slj-puncak-lipat": (d) => {
    const b = turun(PROVINSI(d).filter((p) => p.puncak[0] > 0).map((p) => ({ label: p.nama, v: p.puncak[1] / p.puncak[0] }))).slice(0, 15);
    return { baris: b, ringkas: { nilai: b[0].v, nama: b[0].label } };
  },
  "slj-transmisi-puncak": (d) => {
    const b = PROVINSI(d).filter((p) => p.kms != null && p.puncak[0] > 0).map((p) => ({ label: p.nama, x: p.puncak[1] - p.puncak[0], y: p.kms }));
    return { baris: b, sumbu: { x: n("Tambahan beban puncak, MW", "Added peak load, MW", "新增峰荷 MW"), y: n("Transmisi baru, km sirkit", "New transmission, circuit km", "新增线路 回路公里") }, median: true,
      sorot: turun(b, (r) => r.y).slice(0, 8).filter((r) => r.x < 0.5 * Math.max(...b.map((q) => q.x))).slice(0, 4).map((r) => r.label), ringkas: { nilai: jumlah(b, (r) => r.y) / 1000 } };
  },
  "slj-mva-per-mw": (d) => {
    const p = PROVINSI(d).filter((x) => x.mva && x.puncak[1] > x.puncak[0]);
    const b = turun(p.map((x) => ({ label: x.nama, v: x.mva.total / (x.puncak[1] - x.puncak[0]) })));
    return { baris: b, ref: median(b.map((r) => r.v)), ringkas: { nilai: bagi(jumlah(p, (x) => x.mva.total), jumlah(p, (x) => x.puncak[1] - x.puncak[0])) } };
  },
  "slj-jenis-trafo": (d) => {
    const m = PROVINSI(d).filter((p) => p.mva).map((p) => p.mva), s = (k) => jumlah(m, (x) => x[k]);
    const utama = [["500/150", n("500 ke 150 kV", "500 to 150 kV", "500/150 千伏")], ["150/20", n("150 ke 20 kV (ke distribusi)", "150 to 20 kV (to distribution)", "150/20 千伏（配电）")], ["275/150", n("275 ke 150 kV", "275 to 150 kV", "275/150 千伏")], ["500/275", n("500 ke 275 kV", "500 to 275 kV", "500/275 千伏")]];
    const lain = s("total") - jumlah(utama, ([k]) => s(k));
    return { baris: [...utama.map(([k, label]) => ({ label, v: s(k) / 1000 })), { label: n("Lainnya", "Other", "其他"), v: lain / 1000 }], ringkas: { nilai: persen(s("150/20"), s("total")) } };
  },
  "slj-aliran-2025": (d) => {
    const r = d["resmi/produksi_listrik_2025.json"];
    const jenis = [["pltu", n("PLTU (uap)", "Steam", "蒸汽机组")], ["pltg", n("Gas", "Gas", "燃气")], ["plta", n("Air", "Hydro", "水电")], ["pltp", n("Panas bumi", "Geothermal", "地热")], ["bioenergi", n("Bioenergi", "Bioenergy", "生物质")], ["pltd", n("Diesel", "Diesel", "柴油")]];
    const pemilik = [["pln", n("Pembangkit PLN", "PLN plants", "PLN 电厂")], ["pembelian_pln_dari_ipp_captive_ppu", n("Dibeli PLN", "Bought by PLN", "PLN 购入")], ["iuptls_ppu", n("Non-PLN", "Non-PLN", "非 PLN")]];
    const lain = n("Surya, bayu", "Solar and wind", "光伏与风电"), baris = [];
    for (const [p, ke] of pemilik) {
      for (const [k, dari] of jenis) if (r[p][k] > 0) baris.push({ label: dari, dari, ke, v: r[p][k] / 1000, lapis: 0 });
      const v = ((r[p].plts || 0) + (r[p].pltb || 0)) / 1000;
      if (v > 0) baris.push({ label: lain, dari: lain, ke, v, lapis: 0 });
    }
    return { baris, kepala: [n("Jenis", "Type", "类型"), n("Siapa", "Who", "主体")], ringkas: { nilai: persen(r.pembelian_pln_dari_ipp_captive_ppu.subtotal, r.total_gwh) } };
  },
  "slj-bruto-neto": (d) => {
    const b = turun(AKTIF(d).filter((s) => s.bruto > 0 && s.puncak > 0).map((s) => ({ label: s.nama, v: persen(s.bruto - s.puncak, s.bruto) })));
    return { baris: b, ringkas: { nilai: median(b.map((r) => r.v)) } };
  },
  "slj-bahan-sistem": (d) => {
    const s = d["sistem_pln.json"].baris.filter((x) => x.kapasitas_mw?.total > 0);
    const baris = s.flatMap((x) => BAHAN.map(([k, kolom]) => ({ label: x.singkat, kolom, v: Math.round(persen(x.kapasitas_mw[k] || 0, x.kapasitas_mw.total)) })));
    const atas = turun(baris)[0];
    return { baris, ringkas: { nilai: atas.v, nama: atas.label } };
  },
  "slj-tambahan-harian": (d) => {
    const t = d[F].wilayah.find((x) => x.nama === "Indonesia").total;
    const b = t.slice(1).map((v, i) => ({ label: String(2026 + i), v: (v - t[i]) / 365 }));
    return { baris: b, ringkas: { nilai: jumlah(b, (r) => r.v) / b.length } };
  },
  "slj-rumah-nonpln": (d) => {
    const x = d[NON];
    return { baris: x.provinsi.map((p) => ({ label: p.nama, v: persen(p.nonpln, p.rumah) })), ringkas: { nilai: x.nasional.nonpln / 1e6 } };
  },
  "slj-porsi-industri": (d) => {
    const w = d[LANJUT].industri, K = { ri: n("Indonesia", "Indonesia", "印尼"), su: n("Sumatra", "Sumatra", "苏门答腊"), jw: n("Jawa, Madura, Bali", "Java, Madura, Bali", "爪哇、马都拉、巴厘"), ka: n("Kalimantan", "Kalimantan", "加里曼丹"), sw: n("Sulawesi", "Sulawesi", "苏拉威西"), mp: n("Maluku, Papua, Nusa Tenggara", "Maluku, Papua, Nusa Tenggara", "马鲁古、巴布亚、努沙登加拉") };
    const baris = w[0].porsi.map((_, i) => ({ label: String(2025 + i), ...Object.fromEntries(w.map((x) => [x.k, x.porsi[i]])) }));
    return { baris, seri: w.map((x) => ({ k: x.k, nama: K[x.k] })), ringkas: { nilai: w.find((x) => x.k === "sw").porsi.at(-1) } };
  },
  "slj-per-pelanggan": (d) => {
    const p = d[LANJUT].pelanggan;
    return { baris: turun(p.map((x) => ({ kode: x.kode, label: PROV[x.kode], v: x.mwh }))), ringkas: { nilai: median(p.map((x) => x.mwh)) } };
  },
  "slj-transmisi-tahun": (d) => {
    const t = d[LANJUT].transmisi, atas = turun(t, (x) => x.total).slice(0, 10);
    const baris = atas.flatMap((p) => p.tahun.map((v, i) => ({ label: PROV[p.kode], kolom: String(2025 + i), v })));
    return { baris, ringkas: { nilai: persen(jumlah(t, (p) => jumlah(p.tahun.slice(0, 3))), jumlah(t, (p) => jumlah(p.tahun))) } };
  },
  "slj-tanpa-ekstra": (d) => {
    const t = d[LANJUT].transmisi;
    return { baris: t.map((p) => ({ kode: p.kode, label: PROV[p.kode], v: p.ehv })).toSorted((a, z) => a.v - z.v), ringkas /* menaik: provinsi tanpa jalur tampil di daftar */: { nilai: t.filter((p) => !p.ehv).length } };
  },
  "slj-produksi-pakai": (d) => {
    const s = d["statistik_pln.json"], m = {};
    for (const w of s.wilayah_pln) { const id = w.id === "batam" ? "riau-kepri" : w.id; m[id] ??= { nama: w.id === "batam" ? null : w.nama, prov: new Set(), jual: 0 }; if (w.id !== "batam") m[id].nama = w.nama; w.provinsi.forEach((x) => m[id].prov.add(x)); m[id].jual += w.penjualan_gwh; }
    const rasio = Object.entries(m).map(([id, w]) => ({ id, label: w.nama, a: jumlah(s.baris.filter((b) => w.prov.has(b.provinsi)), (b) => b.produksi_pln_gwh.total), b: w.jual })).toSorted((x, y) => x.a / x.b - y.a / y.b);
    const dki = rasio.find((r) => r.id === "dki");
    return { baris: rasio.map(({ label, a, b }) => ({ label: label.replace(/,? dan /g, " & "), a, b })), kepA: n("Produksi di wilayah", "Produced in the area", "区内发电"), kepB: n("Terjual di wilayah", "Sold in the area", "区内售电"), ringkas: { nilai: persen(dki.a, dki.b) } };
  },
  "slj-diesel-sistem": (d) => {
    const ZH = { "jawa-bali": "爪哇马都拉巴厘", sumbagut: "苏门答腊北部", sumbagselteng: "苏门答腊中南部", kalbar: "西加里曼丹", kalseltengtimra: "加里曼丹南部、中部、东部和北部", sulbagut: "苏拉威西北部", sulbagsel: "苏拉威西南部", "nusa-tenggara": "努沙登加拉", maluku: "马鲁古与北马鲁古", papua: "巴布亚" };
    const b = turun(d["sistem_pln.json"].baris.map((x) => ({ label: { ...x.nama, zh: ZH[x.id] ?? x.nama.en }, v: persen(x.kapasitas_mw.diesel, x.kapasitas_mw.total) })));
    return { baris: b, ringkas: { nilai: b[0].v, nama: b[0].label } };
  },
  "slj-captive-puncak": (d) => {
    const puncak = new Map(d[LANJUT].pelanggan.map((x) => [x.kode, x.puncak])), m = kelompok(d["captive_power.json"].kawasan.filter((x) => x.mw_operasi > 0), (x) => x.kode);
    const b = turun([...m].filter(([kode]) => puncak.has(kode)).map(([kode, v]) => ({ kode, label: PROV[kode], a: puncak.get(kode), b: jumlah(v, (x) => x.mw_operasi) })), (x) => x.b);
    const st = b.find((x) => x.kode === "72");
    return { baris: b.map(({ label, a, b: c }) => ({ label, a, b: c })), kepA: n("Beban puncak PLN", "PLN peak load", "PLN峰荷"), kepB: n("PLTU milik industri", "Industry's own coal plants", "工业自备煤电"), ringkas: { nilai: st.b / st.a } };
  },
  "slj-puncak-jual": (d) => {
    const s = d[LANJUT].sistem;
    return { baris: s.map((x) => ({ label: x.nama, x: x.tumbuhJual, y: x.tumbuhPuncak })), sumbu: { x: n("Pertumbuhan penjualan, %", "Sales growth, %", "售电增长 %"), y: n("Pertumbuhan beban puncak, %", "Peak growth, %", "峰荷增长 %") }, sorot: ["Sulbagsel", "Jawa-Bali"], ringkas: { nilai: s.filter((x) => x.tumbuhJual > x.tumbuhPuncak).length } };
  },
  "slj-jarak-kawasan": (d) => {
    const j = d[LANJUT].jarakKw, B = [[0, 5, n("sampai 5 km", "up to 5 km", "5公里内")], [5, 10, n("5 sampai 10 km", "5 to 10 km", "5至10公里")], [10, 20, n("10 sampai 20 km", "10 to 20 km", "10至20公里")], [20, 50, n("20 sampai 50 km", "20 to 50 km", "20至50公里")], [50, Infinity, n("lebih 50 km, mungkin tak terpetakan", "over 50 km or unmapped", "超过50公里或未测绘")]];
    return { baris: B.map(([a, z, label]) => ({ label, v: j.filter((x) => (a === 0 || x > a) && x <= z).length })), ringkas: { nilai: persen(j.filter((x) => x <= 10).length, j.length) } };
  },
  "slj-pelanggan-jual": (d) => {
    const p = d[LANJUT].pelanggan, rata = (a) => jumlah(a) / a.length, x = p.map((r) => r.tambahRibu), y = p.map((r) => r.tambahGwh), mx = rata(x), my = rata(y);
    const r = bagi(jumlah(x.map((v, i) => (v - mx) * (y[i] - my))), Math.sqrt(jumlah(x.map((v) => (v - mx) ** 2)) * jumlah(y.map((v) => (v - my) ** 2))));
    return { baris: p.map((v) => ({ label: PROV[v.kode], x: v.tambahRibu, y: v.tambahGwh })), sumbu: { x: n("Pelanggan baru, ribu", "New customers, thousand", "新增用户 千户"), y: n("Tambahan penjualan, GWh", "Added sales, GWh", "新增售电 吉瓦时") }, sorot: [PROV["32"], PROV["31"], PROV["72"]], ringkas: { nilai: r } };
  },
};

/* Kartu rekomendasi (nomor 1, 2, 4, 5, 6, 9, 48). Data: scripts/pipa/informasi/rek_sistem.mjs. */
const R1 = "informasi/rek-1-neraca.json", R2 = "informasi/rek-2-faktor-emisi.json", R4 = "informasi/rek-4-skenario.json", R5 = "informasi/rek-5-dataset.json", R6 = "informasi/rek-6-fleksibilitas.json", R9 = "informasi/rek-9-keuangan-pln.json", R48 = "informasi/rek-48-iklim.json";
const BBM = {
  batubara: n("Batu bara", "Coal", "煤炭"), gas: n("Gas, LNG", "Gas and LNG", "天然气与LNG"), bbm: n("BBM", "Oil fuels", "成品油"), listrik: n("Listrik", "Electricity", "电力"), lpg: n("LPG", "LPG", "液化石油气"), biomassa: n("Biomassa", "Biomass", "生物质"),
  air: n("Tenaga air", "Hydro", "水能"), panas: n("Panas bumi", "Geothermal", "地热"), angin: n("Surya, bayu", "Solar and wind", "太阳能与风能"), terbarukanLain: n("Terbarukan lain", "Other renewables", "其他可再生"), lain: n("Lainnya", "Other", "其他"),
  minyak: n("Minyak bumi", "Oil", "石油"), biofuel: n("Biofuel", "Biofuel", "生物燃料"), terbarukanListrik: n("Air, panas bumi, surya, bayu", "Hydro, geothermal, solar, wind", "水能、地热、太阳能、风能"),
};
const PEMBANGKIT = n("Pembangkit listrik", "Power plants", "发电厂"), KELUAR = n("Listrik keluar", "Electricity out", "输出电力"), HILANG = n("Hilang saat konversi", "Lost in conversion", "转换损失");
const juta = (v) => Math.round(v / 100) / 10;
const baris1 = (d, arus) => Object.fromEntries(d[R1].neraca.filter((r) => r[0] === arus).map((r) => [r[1], r[2]]));
const SEKTOR1 = [["industri", n("Industri", "Industry", "工业")], ["transportasi", n("Transportasi", "Transport", "交通")], ["rumah_tangga", n("Rumah tangga", "Households", "居民")], ["komersial", n("Komersial", "Commercial", "商业")], ["sektor_lain", n("Sektor lain", "Other sectors", "其他部门")]];
const SKEN = { "RUKN 2025": n("RUKN 2025", "RUKN 2025", "RUKN 2025"), "IEA Announced Pledges (net zero 2060)": n("IEA, janji terumumkan", "IEA announced pledges", "IEA 已宣布承诺情景"), "JETP CIPP 2023": n("JETP 2023, hanya jaringan", "JETP 2023, on-grid only", "JETP 2023(仅并网)"), "IEA Net Zero 2050": n("IEA net zero 2050", "IEA net zero 2050", "IEA 2050净零") };
const cari = (d, skenario, teknologi, ukuran, tahun) => d[R4].baris.find((r) => r.skenario === skenario && r.teknologi === teknologi && r.ukuran === ukuran && r.tahun === tahun).nilai;
const KUNCI2 = (d) => d[R2].sistem.map((s) => Object.fromEntries(d[R2].kolom.map((k, i) => [k, s[i]])));
const TEKNIK = { pltu_batubara: n("PLTU batu bara", "Coal steam", "燃煤机组"), pltgu: n("PLTGU", "Combined cycle gas", "燃气联合循环"), pltg: n("PLTG", "Open cycle gas", "燃气轮机") };
const flek = (d, teknologi, ukuran, skenario) => d[R6].baris.find((r) => r.teknologi === teknologi && r.ukuran === ukuran && r.skenario === skenario).nilai;
const retrofit = (d, ukuran) => Object.entries(TEKNIK).map(([k, label]) => ({ label, a: flek(d, k, ukuran, "tipikal"), b: flek(d, k, ukuran, "retrofit") }));
const TIPIKAL = { kepA: n("Tipikal", "Typical", "典型"), kepB: n("Sesudah retrofit", "After retrofit", "改造后") };
const POS = [["Penjualan tenaga listrik", n("Penjualan listrik", "Electricity sales", "售电收入")], ["Subsidi listrik pemerintah (pendapatan)", n("Subsidi listrik", "Electricity subsidy", "电力补贴")], ["Pendapatan kompensasi", n("Kompensasi", "Compensation", "补偿收入")], ["Bahan bakar", n("Bahan bakar", "Fuel", "燃料费")], ["Pembelian tenaga listrik", n("Pembelian listrik", "Power purchases", "购电费")], ["Laba usaha", n("Laba usaha", "Operating profit", "营业利润")], ["Laba (rugi) periode berjalan", n("Laba bersih", "Net profit", "净利润")], ["Arus kas", n("Arus kas operasi", "Operating cash flow", "经营现金流")]];
const pos = (d, periode, nama) => d[R9].baris.find((r) => r[0] === periode && (nama.test ? nama.test(r[1]) : r[1].startsWith(nama)))[2];
const LEMBAR = { "Capital Cost": n("Biaya modal", "Capital cost", "投资成本"), "Fixed Cost": n("Biaya tetap", "Fixed cost", "固定成本"), "Variable Cost": n("Biaya variabel", "Variable cost", "可变成本"), "Operational Life": n("Umur operasi", "Operating life", "运行寿命"), "Capacity Factor": n("Faktor kapasitas", "Capacity factor", "容量因子"), "Demand Profile": n("Profil permintaan", "Demand profile", "需求曲线"), Demand: n("Permintaan", "Demand", "需求"), "Residual Capacity": n("Kapasitas tersisa", "Residual capacity", "存量装机"), "Electricity Production": n("Produksi listrik", "Electricity production", "发电量"), "Input Activity&Efficiency Ratio": n("Rasio masukan, efisiensi", "Input and efficiency ratios", "投入与效率系数"), "RE Potential": n("Potensi terbarukan", "Renewable potential", "可再生潜力"), "RE Realisation": n("Realisasi terbarukan", "Renewable realisation", "可再生利用现状") };
const judulSistem = (s) => s.toLowerCase().replace(/(^|[\s-])\p{L}/gu, (c) => c.toUpperCase()).replace("Ntb", "NTB").replace("Ntt", "NTT");

const SISTEM = { Jamali: n("Jamali", "Java-Madura-Bali", "爪哇、马都拉、巴厘"), Sumatera: n("Sumatera", "Sumatra", "苏门答腊"), "Sistem Kalimantan": n("Sistem Kalimantan", "Kalimantan system", "加里曼丹系统"), Sulbagut: n("Sulbagut", "North Sulawesi", "苏拉威西北部"), Sulbagsel: n("Sulbagsel", "South Sulawesi", "苏拉威西南部") };
Object.assign(hitung, {
  "rk1-pembangkit": (d) => {
    const r = baris1(d, "pembangkit"), keluar = r.listrik, masuk = [[BBM.batubara, r.batubara], [BBM.gas, r.gas_bumi + r.lng], [BBM.air, r.plta], [BBM.terbarukanLain, r.ebt_lain], [BBM.bbm, r.bbm], [BBM.panas, r.panas_bumi], [BBM.angin, r.surya + r.angin]];
    const total = -jumlah(masuk, (m) => m[1]);
    const baris = masuk.map(([dari, v]) => ({ label: dari, dari, ke: PEMBANGKIT, v: juta(-v), lapis: 0 }));
    for (const [ke, v] of [[KELUAR, keluar], [HILANG, total - keluar]]) baris.push({ label: ke, dari: PEMBANGKIT, ke, v: juta(v), lapis: 1 });
    return { baris, kepala: [n("Bahan bakar", "Fuel", "燃料"), PEMBANGKIT, n("Hasil", "Output", "产出")], ringkas: { nilai: persen(total - keluar, total) } };
  },
  "rk1-akhir": (d) => {
    const s = SEKTOR1.map(([k, nama]) => [nama, baris1(d, k)]), baris = [];
    const gol = [["batubara", ["batubara"]], ["bbm", ["bbm"]], ["listrik", ["listrik"]], ["gas", ["gas_bumi"]], ["lpg", ["lpg"]], ["biomassa", ["biomassa_industri", "biomassa_tradisional"]], ["lain", ["biogas", "pemanas_surya", "panas_bumi_langsung"]]];
    for (const [ke, r] of s) for (const [g, ks] of gol) { const v = jumlah(ks, (k) => r[k]); if (v > 0 && juta(v) > 0) baris.push({ label: BBM[g], dari: BBM[g], ke, v: juta(v), lapis: 0 }); }
    const total = jumlah(baris, (x) => x.v);
    return { baris, kepala: [n("Bentuk energi", "Energy form", "能源形式"), n("Pemakai", "User", "用户")], ringkas: { nilai: persen(jumlah(baris.filter((x) => x.ke === SEKTOR1[0][1]), (x) => x.v), total) } };
  },
  "rk1-pasokan": (d) => {
    const gol = [["batubara", ["batubara"]], ["minyak", ["minyak_bumi"]], ["gas", ["gas_bumi"]], ["biofuel", ["biofuel"]], ["biomassa", ["biomassa_industri", "biomassa_tradisional"]], ["terbarukanListrik", ["plta", "panas_bumi", "plts", "bayu"]], ["lain", ["ebt_lain", "biogas", "pemanas_surya", "panas_bumi_langsung"]]];
    const tahun = [...new Set(d[R1].pasokan.map((r) => r[0]))].toSorted((a, z) => a - z);
    const baris = tahun.map((t) => { const r = Object.fromEntries(d[R1].pasokan.filter((x) => x[0] === t).map((x) => [x[1], x[2]])); return { label: String(t), ...Object.fromEntries(gol.map(([g, ks]) => [g, juta(jumlah(ks, (k) => r[k]))])) }; });
    const a = baris.at(-1);
    return { baris, seri: gol.map(([k]) => ({ k, nama: BBM[k] })), ringkas: { nilai: persen(a.batubara, jumlah(gol, ([k]) => a[k])) } };
  },
  "rk1-porsi-listrik": (d) => {
    const baris = d[R1].porsiListrik.map(([t, v]) => ({ label: String(t), v }));
    return { baris, ringkas: { nilai: baris.at(-1).v } };
  },
  "rk2-resmi-turunan": (d) => {
    const b = KUNCI2(d).filter((s) => s.turunanRuptl != null), j = b.find((s) => s.sistem === "Jamali");
    return { baris: turun(b.map((s) => ({ label: s.sistem, a: s.cmExAnte, b: s.turunanRuptl })), (r) => r.b - r.a), kepA: n("Resmi 2019", "Official 2019", "官方2019"), kepB: n("Turunan RUPTL 2025", "Derived from RUPTL 2025", "RUPTL 2025推算"), ringkas: { nilai: Math.round((j.turunanRuptl - j.cmExAnte) * 100) / 100, nama: j.sistem } };
  },
  "rk2-daftar": (d) => {
    const s = KUNCI2(d);
    const kolom = [["om", n("Operating margin", "Operating margin", "运行边际")], ["bm", n("Build margin", "Build margin", "建设边际")], ["cmExPost", n("CM ex-post", "CM ex-post", "事后组合边际")], ["cmExAnte", n("CM ex-ante", "CM ex-ante", "事前组合边际")], ["pembangkit", n("Jumlah pembangkit", "Number of plants", "电厂数")]].map(([k, judul]) => ({ k, judul, d: k === "pembangkit" ? 0 : 2 }));
    return { baris: turun(s.map((x) => ({ label: x.sistem, ...Object.fromEntries(kolom.map((c) => [c.k, x[c.k]])) })), (r) => r.pembangkit), kolom, ringkas: { nilai: s.length } };
  },
  "rk4-porsi-2030": (d) => {
    const baris = turun(d[R4].baris.filter((r) => r.ukuran === "porsi_listrik" && r.tahun === 2030).map((r) => ({ label: SKEN[r.skenario], v: r.nilai })));
    return { baris, ringkas: { nilai: Math.round((baris[0].v - baris.at(-1).v) * 10) / 10 } };
  },
  "rk4-ken": (d) => {
    const baris = d[R4].baris.filter((r) => r.ukuran === "porsi_energi_primer").map((r) => { const [a, b] = String(r.nilai).split("-").map(Number); return { label: String(r.tahun), a, b }; });
    return { baris, ringkas: { nilai: baris.at(-1).b } };
  },
  "rk4-kapasitas-2060": (d) => {
    const baris = [["hidro", n("Air", "Hydro", "水电")], ["panas_bumi", n("Panas bumi", "Geothermal", "地热")], ["bioenergi", n("Bioenergi", "Bioenergy", "生物质")]].map(([k, label]) => ({ label, a: cari(d, "RUKN / Permen ESDM 10/2025", k, "kapasitas_terpasang", 2060), b: cari(d, "IEA Announced Pledges (net zero 2060)", k, "kapasitas_terpasang", 2060) }));
    const u = baris.at(-1);
    return { baris, kepA: n("Permen ESDM 10/2025", "MEMR Reg. 10/2025", "能矿部2025年第10号条例"), kepB: n("IEA 2022", "IEA 2022", "IEA 2022"), ringkas: { nilai: Math.round((u.b - u.a) * 10) / 10, nama: u.label } };
  },
  "rk5-dataset": (d) => {
    const baris = d[R5].lembar.map(([nama, jml, tek, awal, akhir]) => ({ label: awal ? Object.fromEntries(Object.entries(LEMBAR[nama]).map(([b, s]) => [b, `${s}, ${awal}-${akhir}`])) : LEMBAR[nama], baris: jml, teknologi: tek }));
    const kolom = [["baris", n("Jumlah baris", "Rows", "行数")], ["teknologi", n("Teknologi/pos", "Technologies or items", "技术或项目数")]].map(([k, judul]) => ({ k, judul, d: 0 }));
    return { baris: turun(baris, (r) => r.baris), kolom, ringkas: { nilai: jumlah(baris, (r) => r.baris) } };
  },
  "rk6-beban-minimum": (d) => {
    const baris = retrofit(d, "beban_minimum");
    return { baris, ...TIPIKAL, ringkas: { nilai: baris[0].a - baris[0].b, nama: baris[0].label } };
  },
  "rk6-start": (d) => {
    const baris = retrofit(d, "start_hangat");
    return { baris, ...TIPIKAL, ringkas: { nilai: Math.round((baris[0].a - baris[0].b) * 10) / 10, nama: baris[0].label } };
  },
  "rk6-surya-2025": (d) => {
    const v = (sistem, ukuran, skenario) => d[R6].baris.find((r) => r.sistem === sistem && r.ukuran === ukuran && r.skenario === skenario)?.nilai ?? null;
    const J = "Jawa-Bali + Sumatera", R = "RUPTL (Base) 2025", S = "SolarPlus 2025";
    const baris = [
      [n("Pangsa surya di listrik, %", "Solar share of power, %", "光伏电量占比 %"), v(J, "pangsa_listrik", R), v(J, "pangsa_listrik", S)],
      [n("Kurtailmen surya Sumatera, %", "Sumatra solar curtailment, %", "苏门答腊弃光率 %"), null, v("Sumatera", "kurtailmen", S)],
      [n("Hemat biaya operasi, %", "Operating cost saving, %", "运行成本节省 %"), null, v(J, "penghematan_biaya_operasi", "SolarPlus lawan Base")],
      [n("Penurunan emisi CO2, %", "CO2 emission cut, %", "CO2减排 %"), null, v(J, "penurunan_emisi_co2", "SolarPlus lawan Base")],
    ].map(([label, rencana, plus]) => ({ label, plus, rencana }));
    const kolom = [["plus", n("SolarPlus", "SolarPlus", "SolarPlus")], ["rencana", n("RUPTL (dasar)", "RUPTL base", "RUPTL基准")]].map(([k, judul]) => ({ k, judul, d: 1, mini: false }));
    return { baris, kolom, ringkas: { nilai: baris[0].plus } };
  },
  "rk9-pos": (d) => {
    const baris = POS.map(([nama, label]) => ({ label, a: pos(d, "2024", nama), b: pos(d, "2025", nama) }));
    const u = baris.find((r) => r.label === POS[7][1]);
    return { baris, kepA: n("2024", "2024", "2024"), kepB: n("2025", "2025", "2025"), ringkas: { nilai: Math.round((u.a - u.b) * 10) / 10 } };
  },
  "rk9-piutang": (d) => {
    const baris = [["31 Des 2023 (saldo awal 1 Jan 2024)", n("Akhir 2023", "End 2023", "2023年末")], ["31 Des 2024", n("Akhir 2024", "End 2024", "2024年末")], ["31 Des 2025", n("Akhir 2025", "End 2025", "2025年末")]].map(([p, label]) => ({ label, v: pos(d, p, /^Piutang dari/) }));
    return { baris, ringkas: { nilai: baris.at(-1).v } };
  },
  "rk9-pendapatan": (d) => {
    const total = pos(d, "2025", "Jumlah pendapatan usaha"), bagian = [0, 1, 2].map((i) => [POS[i][1], pos(d, "2025", POS[i][0])]);
    const baris = [...bagian, [BBM.lain, total - jumlah(bagian, (b) => b[1])]].map(([label, v]) => ({ label, v: Math.round(persen(v, total) * 10) / 10 }));
    return { baris, ringkas: { nilai: Math.round(persen(bagian[1][1] + bagian[2][1], total) * 10) / 10 } };
  },
  "rk48-suhu": (d) => {
    const b = turun(d[R48].baris.filter((r) => r.variabel.startsWith("perubahan beban") && r.arah === "naik").map((r) => ({ label: judulSistem(r.sistem), v: r.nilai })));
    return { baris: b, ringkas: { nilai: median(b.map((r) => r.v)) } };
  },
  "rk48-cadangan": (d) => {
    const b = d[R48].baris.filter((r) => r.variabel === "cadangan daya 2034").map((r) => ({ label: SISTEM[r.sistem], a: r.pembanding, b: r.nilai }));
    const u = turun(b, (r) => r.a - r.b)[0];
    return { baris: b, kepA: n("Menurut rencana", "As planned", "按规划"), kepB: n("Memperhitungkan panas", "With heat", "计入高温"), ringkas: { nilai: Math.round((u.a - u.b) * 10) / 10, nama: u.label } };
  },
});
