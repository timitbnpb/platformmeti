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
