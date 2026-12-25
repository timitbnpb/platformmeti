/* Kartu info tema sistem-listrik-dan-jaringan. Data: scripts/pipa/informasi/sistem-listrik-dan-jaringan.mjs. Panduan: docs/perencanaan/RUANG-ANALISIS.md. */
import { n, jumlah, median, persen, bagi, turun, PROV } from "./alat.js";

const F = "informasi/sistem-listrik-dan-jaringan-ruptl.json", NON = "informasi/sistem-listrik-dan-jaringan-nonpln.json";
const AKTIF = (d) => d[F].sistem;
const PROVINSI = (d) => d[F].provinsi.map((p) => ({ ...p, nama: PROV[p.kode] ?? p.nama }));
const WIL = { Sumatera: n("Sumatera", "Sumatra", "苏门答腊"), "Jawa-Madura-Bali": n("Jawa, Madura, Bali", "Java, Madura, Bali", "爪哇、马都拉、巴厘"), Kalimantan: n("Kalimantan", "Kalimantan", "加里曼丹"), Sulawesi: n("Sulawesi", "Sulawesi", "苏拉威西"), Maluku: n("Maluku, Papua, Nusa Tenggara", "Maluku, Papua, Nusa Tenggara", "马鲁古、巴布亚、努沙登加拉") };
const SEKTOR = [{ k: "industri", nama: n("Industri", "Industry", "工业") }, { k: "rumah_tangga", nama: n("Rumah tangga", "Households", "居民") }, { k: "bisnis", nama: n("Bisnis", "Business", "商业") }, { k: "publik", nama: n("Publik", "Public", "公共") }];
const BAHAN = [["batubara", n("Batu bara", "Coal", "煤")], ["gas", n("Gas", "Gas", "天然气")], ["diesel", n("Diesel", "Diesel", "柴油")], ["hidro", n("Air", "Hydro", "水电")], ["panas-bumi", n("Panas bumi", "Geothermal", "地热")], ["bioenergi", n("Bioenergi", "Bioenergy", "生物质")]];
const laju = (awal, akhir, tahun) => (awal > 0 ? (Math.pow(akhir / awal, 1 / tahun) - 1) * 100 : 0);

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
};
