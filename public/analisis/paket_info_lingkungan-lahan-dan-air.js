/* Kartu info tema lingkungan-lahan-dan-air. Panduan: docs/perencanaan/RUANG-ANALISIS.md. */
import { PROV, TEK, n, tahunKe, num, jumlah, turun, kelompok, persen } from "./alat.js";

const I = (d, nama) => d[`informasi/lingkungan_${nama}.json`];
const bulat = (x, k = 1) => +x.toFixed(k);
const KODE = Object.fromEntries(Object.entries(PROV).map(([k, v]) => [v.toLowerCase(), k]));
const LAHAN = {
  Nuclear: TEK.nuklir, Geothermal: TEK["panas-bumi"], "Wind (footprint)": n("Bayu, tapak saja", "Wind, footprint only", "风电(仅占地)"), "Residue biomass": n("Biomassa limbah", "Residue biomass", "废弃物生物质"), "Natural gas (footprint)": n("Gas, tapak saja", "Gas, footprint only", "燃气(仅占地)"),
  "Hydroelectric (single purpose dams)": n("PLTA bendungan khusus listrik", "Hydro dams built for power only", "单一发电水库"), Coal: n("Batu bara", "Coal", "煤电"), "Solar CSP": n("Panas surya terkonsentrasi", "Concentrated solar", "光热"),
  "Natural gas (spacing)": n("Gas, termasuk jarak antar sumur", "Gas, with well spacing", "燃气(含井距)"), "Ground-mounted PV": n("PLTS di atas tanah", "Ground-mounted solar", "地面光伏"), "Wind (spacing)": n("Bayu, termasuk jarak antar turbin", "Wind, with turbine spacing", "风电(含机组间距)"), "Dedicated biomass": n("Biomassa kebun energi", "Dedicated energy crops", "能源作物生物质"),
};
const TRACKER = { coal: "batubara", geothermal: "panas-bumi", hydropower: "hidro", solar: "surya", wind: "bayu" };
const NAMA = { ...TEK, batubara: n("Batu bara", "Coal", "煤电"), lain: n("Lainnya", "Others", "其他") };
const NEGARA = { Indonesia: n("Indonesia", "Indonesia", "印度尼西亚"), Malaysia: n("Malaysia", "Malaysia", "马来西亚"), India: n("India", "India", "印度"), Tiongkok: n("Tiongkok", "China", "中国"), Jepang: n("Jepang", "Japan", "日本"), "Korea Selatan": n("Korea Selatan", "South Korea", "韩国") };
const ASEAN = [["IDN", NEGARA.Indonesia], ["MYS", NEGARA.Malaysia], ["THA", n("Thailand", "Thailand", "泰国")], ["VNM", n("Vietnam", "Vietnam", "越南")], ["PHL", n("Filipina", "Philippines", "菲律宾")], ["MMR", n("Myanmar", "Myanmar", "缅甸")]];
const median1 = (d, k) => I(d, "lahan").baris.find((b) => b.sumber === k).median;

/** Proyek terbarukan di klaim_lahan.json berikut teknologinya (dari id GEM atau dari proyek.json). */
function proyek(d) {
  const tek = new Map(d["proyek.json"].baris.map((p) => [p.id, p.teknologi]));
  const semua = d["klaim_lahan.json"].proyek.filter((p) => p.jenis === "ebt").map((p) => ({ ...p, tek: TRACKER[p.id.match(/^gem[-_]([a-z]+)[-_]/)?.[1]] ?? tek.get(p.id) ?? "lain" }));
  // sumber berbeda mencatat lokasi yang sama: teknologi dan koordinat sama dihitung sekali
  return [...new Map(semua.map((p) => [`${p.tek} ${p.lat} ${p.lng}`, p])).values()];
}

export const hitung = {
  "in-lla-lahan-median": (d) => {
    const baris = turun(I(d, "lahan").baris.map((b) => ({ label: LAHAN[b.sumber] ?? b.sumber, v: b.median })));
    return { baris, ringkas: { nilai: median1(d, "Ground-mounted PV"), nama: LAHAN["Ground-mounted PV"] } };
  },
  "in-lla-lahan-sebaran": (d) => {
    const a = I(d, "lahan").baris.filter((b) => ["Nuclear", "Geothermal", "Coal", "Ground-mounted PV", "Wind (spacing)", "Hydroelectric (single purpose dams)"].includes(b.sumber));
    const u = turun(a, (b) => b.rata / b.median)[0];
    return { baris: turun(a.map((b) => ({ label: LAHAN[b.sumber], a: b.median, b: b.rata })), (r) => r.b), kepA: n("Median", "Median", "中位数"), kepB: n("Rata-rata", "Mean", "平均值"), ringkas: { nilai: bulat(u.rata / u.median), nama: LAHAN[u.sumber] } };
  },
  "in-lla-ganti-pltu": (d) => {
    const twh = (1 * 8760 * 0.65) / 1000; // 1 GW, faktor kapasitas anggapan 65%
    const baris = ["Ground-mounted PV", "Wind (spacing)", "Wind (footprint)", "Geothermal", "Nuclear"].map((k) => ({ label: LAHAN[k], v: Math.round(median1(d, k) * twh) }));
    return { baris: turun(baris), ringkas: { nilai: baris[0].v, nama: LAHAN["Ground-mounted PV"] } };
  },
  "in-lla-pltu-mangrove": (d) => {
    const J = I(d, "jarak"), baris = J.pltu_mangrove.map((r) => ({ label: n(`dalam ${r.km} km`, `within ${r.km} km`, `${r.km}公里内`), v: r.mw }));
    return { baris, ringkas: { nilai: J.pltu_mangrove[1].n } };
  },
  "in-lla-proyek-lindung": (d) => {
    const a = proyek(d), g = kelompok(a, (p) => p.tek);
    const baris = [...g].filter(([, v]) => v.length >= 5).map(([k, v]) => ({ label: NAMA[k] ?? k, ya: v.filter((p) => p.hit.lindung > 0).length, luar: v.filter((p) => !(p.hit.lindung > 0)).length }));
    return { baris: turun(baris, (r) => r.ya), seri: [{ k: "ya", nama: n("Menyentuh hutan lindung", "Touches protected forest", "触及防护林") }, { k: "luar", nama: n("Tak menyentuh", "Does not touch", "未触及") }], ringkas: { nilai: bulat(persen(a.filter((p) => p.hit.lindung > 0).length, a.length)) } };
  },
  "in-lla-pltp-hutan": (d) => {
    const a = proyek(d).filter((p) => p.tek === "panas-bumi"), l = (p) => p.hit.lindung > 0, q = (p) => p.hit.produksi > 0;
    const baris = [[n("Lindung saja", "Protected only", "仅防护林"), (p) => l(p) && !q(p)], [n("Lindung serta produksi", "Protected and production", "防护林与生产林"), (p) => l(p) && q(p)], [n("Produksi saja", "Production only", "仅生产林"), (p) => !l(p) && q(p)], [n("Di luar keduanya", "Outside both", "两者之外"), (p) => !l(p) && !q(p)]].map(([label, f]) => ({ label, v: a.filter(f).length }));
    return { baris, ringkas: { nilai: a.filter(l).length, nama: n(`total ${a.length} titik`, `of ${a.length} points`, `共${a.length}个点`) } };
  },
  "in-lla-klaim-ganda": (d) => {
    const baris = turun(Object.entries(d["klaim_lahan.json"].provinsi).map(([kode, p]) => ({ kode, label: p.nama, v: Math.round(jumlah(Object.values(p.tumpang)) / 1000) })));
    return { baris, ringkas: { nilai: baris[0].v, nama: baris[0].label } };
  },
  "in-lla-amdal-jenis": (d) => {
    const a = d["amdal.json"].baris, jenis = ["UKL-UPL", "AMDAL", "SPPL"].filter((j) => a.some((b) => b.jenis_dokumen.toUpperCase() === j.toUpperCase()));
    const seri = [...jenis.map((j, i) => ({ k: `j${i}`, nama: j })), { k: "z", nama: n("Lainnya", "Others", "其他") }];
    const kol = (b) => { const i = jenis.findIndex((j) => b.jenis_dokumen.toUpperCase() === j.toUpperCase()); return i < 0 ? "z" : `j${i}`; };
    const baris = turun([...kelompok(a, (b) => b.teknologi)].map(([t, v]) => ({ label: NAMA[t] ?? t, total: v.length, ...Object.fromEntries(seri.map((s) => [s.k, v.filter((b) => kol(b) === s.k).length])) })), (r) => r.total).slice(0, 8);
    return { baris, seri, ringkas: { nilai: bulat(persen(a.filter((b) => b.jenis_dokumen.toUpperCase() === "UKL-UPL").length, a.length)) } };
  },
  "in-lla-amdal-peta": (d) => {
    const g = kelompok(d["amdal.json"].baris, (b) => KODE[b.lokasi?.provinsi?.toLowerCase()]);
    const baris = turun([...g].map(([kode, v]) => ({ kode, label: PROV[kode], v: v.length })));
    return { baris, ringkas: { nilai: baris[0].v, nama: baris[0].label } };
  },
  "in-lla-deforestasi": (d) => {
    // Kunci tahun = awal periode FAO; yang 2020 mencakup periode yang belum selesai.
    const P = { 1990: "1990-2000", 2000: "2000-2010", 2010: "2010-2015", 2015: "2015-2020", 2020: "2020-2025" };
    const B = I(d, "deforestasi").baris, baris = B.map((r) => ({ label: P[r.t] ?? String(r.t), v: Math.round(r.ha / 1000) }));
    return { baris, ringkas: { nilai: baris.at(-1).v, nama: baris.at(-1).label } };
  },
  "in-lla-sawit-hasil": (d) => {
    const B = I(d, "sawit").baris, a = B.at(-1);
    return { baris: B.map((r) => ({ label: String(r.t), idn: r.idn, mys: r.mys })), seri: [{ k: "idn", nama: NEGARA.Indonesia }, { k: "mys", nama: NEGARA.Malaysia }], ringkas: { nilai: a.idn, nama: tahunKe(a.t) } };
  },
  "in-lla-air-orang": (d) => {
    const B = I(d, "air").baris, a = B.at(-1);
    return { baris: B.map(({ t, ...v }) => ({ label: String(t), ...v })), seri: ASEAN.map(([k, nama]) => ({ k, nama })), ringkas: { nilai: a.IDN, nama: tahunKe(a.t) } };
  },
  "in-lla-limbah-indonesia": (d) => {
    const L = I(d, "limbah"), r = L.negara.find((x) => x.negara === "Indonesia");
    const i = L.tahun.indexOf(2030);
    return { baris: L.tahun.map((t, j) => ({ label: String(t), biasa: r.biasa[j], dini: r.dini[j] })), seri: [{ k: "biasa", nama: n("Umur panel penuh", "Full panel life", "组件寿命期满") }, { k: "dini", nama: n("Rusak lebih awal", "Early failure", "提前损坏") }], ringkas: { nilai: r.dini[i], nama: tahunKe(L.tahun[i]) } };
  },
  "in-lla-limbah-asia": (d) => {
    const L = I(d, "limbah"), j = L.tahun.indexOf(2050);
    const baris = turun(L.negara.map((r) => ({ label: NEGARA[r.id], a: bulat(r.biasa[j] / 1e6, 2), b: bulat(r.dini[j] / 1e6, 2) })), (r) => r.b);
    return { baris, kepA: n("Umur panel penuh", "Full panel life", "组件寿命期满"), kepB: n("Rusak lebih awal", "Early failure", "提前损坏"), ringkas: { nilai: bulat(L.negara.find((r) => r.negara === "Indonesia").dini[j] / 1e6, 2), nama: NEGARA.Indonesia } };
  },
  "in-lla-panel-isi": (d) => {
    const k = I(d, "limbah").komposisi;
    const nama = { kaca: n("Kaca", "Glass", "玻璃"), polimer: n("Plastik pelapis", "Polymer layers", "聚合物"), aluminium: n("Aluminium", "Aluminium", "铝"), silikon: n("Silikon", "Silicon", "硅"), tembaga_dan_lain: n("Tembaga, logam lain", "Copper and other metals", "铜及其他金属") };
    return { baris: Object.entries(k).map(([x, v]) => ({ label: nama[x], v: num(v) })), ringkas: { nilai: k.kaca, nama: nama.kaca } };
  },
  "in-lla-karbon-hutan": (d) => {
    const g = kelompok(d["karbon_registri.json"].baris.filter((b) => ["redd", "gambut", "mangrove", "agroforestri"].includes(b.sektor)), (b) => KODE[b.lokasi?.provinsi?.toLowerCase()]);
    const baris = Object.entries(d["klaim_lahan.json"].provinsi).map(([kode, p]) => ({ label: p.nama, x: bulat((num(p.ha.lindung) + num(p.ha.produksi)) / 1e6, 2), y: g.get(kode)?.length ?? 0 }));
    const top = turun(baris, (r) => r.y)[0];
    return { baris, sumbu: { x: n("Hutan lindung plus produksi (juta ha)", "Protected and production forest (million ha)", "防护林与生产林(百万公顷)"), y: n("Proyek karbon berbasis lahan", "Land-based carbon projects", "土地类碳项目") }, sorot: [top.label], ringkas: { nilai: top.y, nama: top.label } };
  },
  "in-lla-industri-lindung": (d) => {
    const h = I(d, "jarak").hutan_lindung;
    const baris = [[n("Smelter beroperasi", "Operating smelters", "运营冶炼厂"), h.smelter], [n("Lokasi PLTU captive", "Captive coal sites", "自备煤电厂址"), h.captive]].map(([label, x]) => ({ label, a: x.dalam + x.km1, b: x.km5, c: x.jauh }));
    baris.push({ label: n("Gabungan", "Combined", "合计"), a: baris[0].a + baris[1].a, b: baris[0].b + baris[1].b, c: baris[0].c + baris[1].c });
    return { baris, seri: [{ k: "a", nama: n("Di dalam sampai 1 km", "Inside or within 1 km", "区内或1公里内") }, { k: "b", nama: n("Di atas 1 sampai 5 km", "Over 1 to 5 km", "1至5公里") }, { k: "c", nama: n("Di atas 5 km", "Over 5 km", "5公里以外") }], ringkas: { nilai: baris[2].a + baris[2].b } };
  },
  "in-lla-jarak-alam": (d) => {
    const m = I(d, "jarak").median.filter((r) => r.n >= 5);
    const baris = m.map((r) => ({ label: NAMA[TRACKER[r.k]], a: r.hutan, b: r.mangrove }));
    const p = m.find((r) => r.k === "hydropower");
    return { baris, kepA: n("Hutan lindung/konservasi", "Protected or conservation forest", "防护林或保护林"), kepB: n("Mangrove", "Mangrove", "红树林"), ringkas: { nilai: p.hutan, nama: TEK.hidro } };
  },
  "in-lla-pltu-kota": (d) => {
    const P = d["informasi/lingkungan_kota.json"].pita;
    const nama = (r) => (r.sampai === null ? n(`di atas ${r.dari} km`, `over ${r.dari} km`, `${r.dari}公里以外`) : n(`${r.dari} sampai ${r.sampai} km`, `${r.dari} to ${r.sampai} km`, `${r.dari}至${r.sampai}公里`));
    return { baris: P.map((r) => ({ label: nama(r), v: r.mw })), ringkas: { nilai: persen(jumlah(P.filter((r) => r.sampai !== null && r.sampai <= 25), (r) => r.mw), jumlah(P, (r) => r.mw)) } };
  },
};

/* Paparan bahaya fisik pada pembangkit dan jaringan (rekomendasi 46). Data: scripts/pipa/informasi/rek_sistem.mjs. */
const R46 = "informasi/rek-46-bahaya.json";
const SISTEM = { Jamali: n("Jamali", "Java-Madura-Bali", "爪哇、马都拉、巴厘"), Sumatera: n("Sumatera", "Sumatra", "苏门答腊"), "Sistem Kalimantan": n("Sistem Kalimantan", "Kalimantan system", "加里曼丹系统"), Sulbagut: n("Sulbagut", "North Sulawesi", "苏拉威西北部"), Sulbagsel: n("Sulbagsel", "South Sulawesi", "苏拉威西南部") };
const prov46 = (p) => Object.values(PROV).find((v) => v.toUpperCase() === p) ?? p;
const tabel46 = (d, kunci, judul, urut) => {
  const kolom = kunci.map((k, i) => ({ k, judul: judul[i], d: 2 }));
  const baris = d[R46].provinsi.map((r) => ({ label: prov46(r.provinsi), ...Object.fromEntries(kunci.map((k) => [k, r[k]])) }));
  return { baris: turun(baris, (r) => r[urut]), kolom };
};
const ASET = (awal) => [n(`${awal[0]} pembangkit`, `${awal[1]} plants`, `电厂${awal[2]}`), n(`${awal[0]} gardu`, `${awal[1]} substations`, `变电站${awal[2]}`), n(`${awal[0]} transmisi`, `${awal[1]} lines`, `输电线${awal[2]}`)];

Object.assign(hitung, {
  "rk46-banjir-longsor": (d) => {
    const h = tabel46(d, ["flood_gen_risk", "flood_subs_risk", "flood_trans_risk", "landslides_gen_risk", "landslides_subs_risk", "landslides_trans_risk"], [...ASET(["Banjir", "Flood,", "洪水"]), ...ASET(["Longsor", "Landslide,", "滑坡"])], "flood_gen_risk");
    return { ...h, ringkas: { nilai: h.baris.filter((r) => r.flood_trans_risk > 0.5).length } };
  },
  "rk46-rob": (d) => {
    const h = tabel46(d, ["slr_gen_risk", "slr_subs_risk", "slr_trans_risk"], ASET(["Tergenang", "Inundated", "淹没占比"]), "slr_gen_risk");
    return { ...h, ringkas: { nilai: h.baris.filter((r) => r.slr_gen_risk + r.slr_subs_risk + r.slr_trans_risk > 0).length } };
  },
  "rk46-cadangan": (d) => {
    const kolom = [["dasar", n("Cadangan rencana, %", "Planned reserve, %", "规划备用率 %")], ["guncangan", n("Terkena guncangan, %", "With shocks, %", "计入冲击 %")], ["gabungan", n("Gabungan, %", "Combined, %", "叠加情景 %")], ["hilang", n("Hilang karena guncangan, MW", "Lost to shocks, MW", "冲击损失 MW")]].map(([k, judul]) => ({ k, judul, d: k === "hilang" ? 0 : 1 }));
    const baris = d[R46].sistem.map((r) => ({ label: SISTEM[r.sistem], dasar: r.cadangan_dasar_pct, guncangan: r.cadangan_guncangan_pct, gabungan: r.cadangan_gabungan_pct, hilang: r.kehilangan_guncangan_mw }));
    const u = turun(baris, (r) => r.dasar - r.gabungan)[0];
    return { baris, kolom, ringkas: { nilai: Math.round((u.dasar - u.gabungan) * 10) / 10, nama: u.label } };
  },
});
