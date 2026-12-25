/* Kartu info tema pekerjaan-dan-keterampilan. Panduan: docs/perencanaan/RUANG-ANALISIS.md. */
import { n, tahunKe, turun, jumlah, persen, PROV } from "./alat.js";

const AWAL = "informasi/pekerjaan-dan-keterampilan";
const I = (d, nama) => d[`${AWAL}-${nama}.json`];
const bulat = (x, k = 1) => (x === null || x === undefined || !Number.isFinite(x) ? null : +x.toFixed(k));
const persenB = (a, b, k = 1) => bulat(persen(a, b), k);

const SEKTOR = {
  A: n("Pertanian", "Agriculture", "农业"), B: n("Tambang", "Mining", "采矿"), C: n("Pabrik", "Manufacturing", "制造业"), D: n("Listrik, gas", "Power, gas", "电力燃气"), E: n("Air, limbah", "Water, waste", "水务废物"),
  F: n("Konstruksi", "Construction", "建筑"), G: n("Perdagangan", "Trade", "批发零售"), H: n("Angkutan, gudang", "Transport", "运输仓储"), I: n("Hotel, makan", "Lodging, food", "住宿餐饮"), J: n("Informasi", "Information", "信息通信"),
  K: n("Keuangan", "Finance", "金融"), L: n("Real estat", "Real estate", "房地产"), M: n("Jasa profesional", "Professional", "专业服务"), N: n("Jasa penunjang", "Support services", "支持服务"), O: n("Pemerintahan", "Government", "公共管理"),
  P: n("Pendidikan", "Education", "教育"), Q: n("Kesehatan", "Health", "卫生"), R: n("Seni, hiburan", "Arts", "文娱"), S: n("Jasa lain", "Other services", "其他服务"), TOTAL: n("Semua sektor", "All sectors", "全部行业"),
};
const KUNCI = Object.keys(SEKTOR);
const DIDIK = [["LTB", n("Di bawah SD", "Below primary", "小学以下")], ["BAS", n("Dasar (SD, SMP)", "Basic", "基础教育")], ["INT", n("Menengah (SMA, SMK)", "Upper secondary", "高中")], ["ADV", n("Tinggi (diploma ke atas)", "Tertiary", "大专及以上")]];
const UMUR = [n("15-24 tahun", "15-24 years", "15-24岁"), n("25-54 tahun", "25-54 years", "25-54岁"), n("55-64 tahun", "55-64 years", "55-64岁"), n("65 ke atas", "65 and over", "65岁及以上")];
const perSektor = (obj, f = (v) => v, lewati = []) => KUNCI.filter((k) => !lewati.includes(k) && Number.isFinite(obj[k])).map((k) => ({ label: SEKTOR[k], v: f(obj[k], k) }));
const thnBaris = (a, f) => a.map((r) => ({ label: String(r.t), ...f(r) }));
const sebagian = (d, k) => { const x = d.didik[k]; return Object.fromEntries(DIDIK.map(([e]) => [e, persenB(x[e], x.TOTAL)])); };
const kerjaTeratas = (irena, medan) => {
  const t = irena[medan], nama = [["cn", n("Tiongkok", "China", "中国")], ["eu", n("Uni Eropa", "European Union", "欧盟")], ["in", n("India", "India", "印度")], ["us", n("Amerika Serikat", "United States", "美国")], ["br", n("Brasil", "Brazil", "巴西")]];
  const baris = turun(nama.map(([k, label]) => ({ label, v: t[k] })));
  const sisa = t.dunia - jumlah(baris, (r) => r.v);
  return { baris: [...baris, { label: n("Negara lain", "Other countries", "其他国家"), v: sisa }], ringkas: { nilai: persenB(t.cn, t.dunia), nama: n("Tiongkok", "China", "中国") } };
};

export const hitung = {
  "in-krj-teknologi": (d) => {
    const i = I(d, "irena");
    return { baris: i.teknologi.map((r) => ({ label: r.label, v: r.v })), ringkas: { nilai: bulat(i.total / 1000, 1), nama: tahunKe(2024) } };
  },
  "in-krj-plts-negara": (d) => kerjaTeratas(I(d, "irena"), "pv"),
  "in-krj-angin-negara": (d) => kerjaTeratas(I(d, "irena"), "bayu"),
  "in-krj-hidro-negara": (d) => {
    const h = I(d, "irena").hidro;
    return { baris: turun(h.filter((r) => !r.lain)).concat(h.filter((r) => r.lain)).map((r) => ({ label: r.label, v: r.v })), ringkas: { nilai: h[0].v, nama: h[0].label } };
  },
  "in-krj-bioenergi": (d) => {
    const T = I(d, "irena").teknologi, cari = (en) => T.find((r) => r.label.en === en);
    const baris = [cari("Liquid biofuels"), cari("Solid biomass"), cari("Biogas")].map((r) => ({ label: r.label, v: r.v }));
    return { baris, ringkas: { nilai: persenB(baris[0].v, jumlah(baris, (r) => r.v)), nama: baris[0].label } };
  },
  "in-krj-didik-gender": (d) => {
    const x = I(d, "ilo"), F = sebagian(x, "F"), M = sebagian(x, "M");
    return { baris: DIDIK.map(([e, label]) => ({ label, a: M[e], b: F[e] })), kepA: n("Laki-laki", "Men", "男性"), kepB: n("Perempuan", "Women", "女性"), ringkas: { nilai: F.ADV, nama: tahunKe(x.tahun) } };
  },
  "in-krj-pekerja-listrik": (d) => {
    const x = I(d, "ilo");
    return { baris: x.empDeret.map((r) => ({ label: String(r.t), v: bulat(r.D) })), ringkas: { nilai: bulat(x.empDeret.at(-1).D), nama: tahunKe(x.tahun) } };
  },
  "in-krj-porsi-perempuan": (d) => {
    const x = I(d, "ilo");
    return { baris: x.porsiF.map((r) => ({ label: String(r.t), v: r.v })), ringkas: { nilai: x.porsiF.at(-1).v, nama: tahunKe(x.tahun) } };
  },
  "in-krj-umur": (d) => {
    const u = I(d, "ilo").umur, sD = jumlah(u.D), sT = jumlah(u.TOTAL);
    const baris = UMUR.map((label, i) => ({ label, a: persenB(u.TOTAL[i], sT), b: persenB(u.D[i], sD) }));
    return { baris, kepA: SEKTOR.TOTAL, kepB: SEKTOR.D, ringkas: { nilai: persenB(u.D[2] + u.D[3], sD) } };
  },
  "in-krj-pendidikan": (d) => {
    const x = I(d, "ilo").didik.T;
    return { baris: DIDIK.map(([e, label]) => ({ label, v: bulat(x[e]) })).reverse(), ringkas: { nilai: persenB(x.ADV, x.TOTAL), nama: DIDIK[3][1] } };
  },
  "in-krj-didik-sektor": (d) => {
    const x = I(d, "ilo"), baris = [["D", "T", n("Listrik", "Power", "电力")], ["C", "C", n("Pabrik", "Factory", "制造业")], ["F", "K", n("Bangunan", "Building", "建筑")], ["B", "B", SEKTOR.B]].map(([, k, label]) => ({ label, ...sebagian(x, k) }));
    return { baris, seri: DIDIK.map(([k, nama]) => ({ k, nama })), ringkas: { nilai: bulat(baris[0].ADV - Math.max(baris[1].ADV, baris[2].ADV)) } };
  },
  "in-krj-upah-sektor": (d) => {
    const x = I(d, "ilo");
    return { baris: turun(perSektor(x.upah, (v) => bulat(v / 1e6, 2), ["T"])), ref: bulat(x.upah.TOTAL / 1e6, 2), ringkas: { nilai: bulat(x.upah.D / 1e6, 2), nama: tahunKe(x.tahun) } };
  },
  "in-krj-upah-naik": (d) => {
    const x = I(d, "ilo"), awal = x.upahDeret.find((r) => r.t === x.tahun - 10), akhir = x.upahDeret.at(-1);
    const naik = (k) => persenB(akhir[k] - awal[k], awal[k], 0);
    const baris = ["D", "C", "F", "B", "G", "TOTAL"].map((k) => ({ label: SEKTOR[k], v: persenB(x.upah[k] - x.upahAwal[k], x.upahAwal[k], 0) }));
    return { baris: turun(baris), ringkas: { nilai: naik("D"), nama: n(`${awal.t} ke ${akhir.t}`, `${awal.t} to ${akhir.t}`, `${awal.t}至${akhir.t}年`) } };
  },
  "in-krj-upah-gender": (d) => {
    const x = I(d, "ilo"), baris = ["D", "C", "F", "B", "TOTAL"].map((k) => ({ label: SEKTOR[k], a: bulat(x.upahM[k] / 1e6, 2), b: bulat(x.upahF[k] / 1e6, 2) }));
    return { baris, kepA: n("Laki-laki", "Men", "男性"), kepB: n("Perempuan", "Women", "女性"), ringkas: { nilai: persenB(x.upahM.D - x.upahF.D, x.upahM.D), nama: tahunKe(x.tahun) } };
  },
  "in-krj-upah-jabatan": (d) => {
    const x = I(d, "ilo"), J = [n("Manajer", "Managers", "管理人员"), n("Profesional", "Professionals", "专业人员"), n("Teknisi", "Technicians", "技术员"), n("Tata usaha", "Clerks", "办事员"), n("Jasa, penjualan", "Service, sales", "服务销售"), n("Petani terampil", "Skilled farm", "农业技术"), n("Pengrajin, tukang", "Craft, trades", "工艺技工"), n("Operator mesin", "Machine operators", "机器操作员"), n("Pekerja kasar", "Elementary", "非技术工人")];
    const baris = turun(J.map((label, i) => ({ label, v: bulat(x.upahJabatan[i + 1] / 1e6, 2) })));
    return { baris, ref: bulat(x.upahJabatan.TOTAL / 1e6, 2), ringkas: { nilai: bulat(x.upahJabatan[3] / 1e6, 2), nama: J[2] } };
  },
  "in-krj-jam": (d) => {
    const x = I(d, "ilo"), baris = turun(["B", "C", "D", "F", "G", "H", "O", "P", "TOTAL"].map((k) => ({ label: SEKTOR[k], v: x.jam[k] })));
    return { baris, ringkas: { nilai: x.jam.D, nama: tahunKe(x.tahun) } };
  },
  "in-krj-informal": (d) => {
    const x = I(d, "ilo"), baris = turun(["A", "B", "C", "D", "F", "G", "H", "O", "TOTAL"].map((k) => ({ label: SEKTOR[k], v: persenB(x.informalN[k], x.empSektor[k]) })));
    return { baris, ringkas: { nilai: persenB(x.informalN.D, x.empSektor.D), nama: SEKTOR.D } };
  },
  "in-krj-informal-jumlah": (d) => {
    const x = I(d, "ilo"), baris = turun(["B", "C", "D", "F"].map((k) => ({ label: SEKTOR[k], v: bulat(x.informalN[k], 0) })));
    return { baris, ringkas: { nilai: baris[0].v, nama: baris[0].label } };
  },
  "in-krj-status": (d) => {
    const s = I(d, "ilo").status;
    const baris = [["1", n("Karyawan", "Employees", "雇员")], ["3", n("Berusaha sendiri", "Own-account", "自营者")], ["5", n("Pekerja keluarga", "Family workers", "家庭帮工")], ["2", n("Pengusaha berkaryawan", "Employers", "雇主")]].map(([k, label]) => ({ label, v: bulat(s[k]) }));
    return { baris, ringkas: { nilai: persenB(s[1], s.TOTAL), nama: baris[0].label } };
  },
  "in-krj-tambah-sektor": (d) => {
    const x = I(d, "ilo"), a = x.empDeret.find((r) => r.t === x.tahun - 10), b = x.empDeret.at(-1);
    const baris = turun(["C", "F", "D", "B"].map((k) => ({ label: SEKTOR[k], v: bulat((b[k] - a[k]) / 1000, 2) })));
    return { baris, ringkas: { nilai: baris[0].v, nama: baris[0].label } };
  },
  "in-krj-jabatan-teknik": (d) => {
    const x = I(d, "ilo"), J = [["21", n("Ilmuwan, insinyur", "Scientists, engineers", "科学工程专业人员")], ["31", n("Teknisi sains, teknik", "Science technicians", "理工技术员")], ["71", n("Tukang bangunan", "Building trades", "建筑工匠")], ["72", n("Tukang logam, mesin", "Metal, machinery", "金属机械工")], ["74", n("Tukang listrik", "Electrical trades", "电工电子")]];
    const baris = turun(J.map(([k, label]) => ({ label, v: bulat(x.jabatan[k], 0) })));
    return { baris, ringkas: { nilai: bulat(x.jabatan["21"] + x.jabatan["31"], 0), nama: tahunKe(x.tahun) } };
  },
  "in-krj-pendidikan-tinggi": (d) => {
    const x = I(d, "ilo").tinggi;
    return { baris: thnBaris(x, (r) => ({ v: r.v })), seri: [{ k: "v", nama: n("Porsi pekerja", "Share of workers", "就业人员占比") }], ringkas: { nilai: x.at(-1).v, nama: tahunKe(x.at(-1).t) } };
  },
  "in-krj-muda": (d) => {
    const x = I(d, "ilo").muda;
    return { baris: thnBaris(x, (r) => ({ d: bulat(r.D), f: bulat(r.F) })), kolom: [{ k: "d", judul: n("Listrik, gas (ribu)", "Power, gas (thousand)", "电力燃气(千人)") }, { k: "f", judul: n("Konstruksi (ribu)", "Construction (thousand)", "建筑(千人)") }], ringkas: { nilai: bulat(x.at(-1).D), nama: tahunKe(x.at(-1).t) } };
  },
  "in-krj-industri": (d) => {
    const x = I(d, "asean").industri;
    return { baris: thnBaris(x, (r) => ({ v: r.v })), seri: [{ k: "v", nama: n("Porsi pekerja industri", "Industry share of workers", "工业就业占比") }], ringkas: { nilai: x.at(-1).v, nama: tahunKe(x.at(-1).t) } };
  },
  "in-krj-manufaktur-asean": (d) => {
    const x = I(d, "asean").manufaktur, idn = x.find((r) => r.iso === "IDN");
    return { baris: turun(x.map((r) => ({ label: n(`${r.label.id} ${r.t}`, `${r.label.en} ${r.t}`, `${r.label.zh} ${r.t}`), v: r.v }))), ringkas: { nilai: idn.v, nama: tahunKe(idn.t) } };
  },
  "in-krj-perempuan-kerja": (d) => {
    const x = I(d, "asean").perempuan, S = [["IDN", n("Indonesia", "Indonesia", "印度尼西亚")], ["VNM", n("Vietnam", "Vietnam", "越南")], ["THA", n("Thailand", "Thailand", "泰国")], ["MYS", n("Malaysia", "Malaysia", "马来西亚")], ["PHL", n("Filipina", "Philippines", "菲律宾")]];
    return { baris: thnBaris(x, (r) => Object.fromEntries(S.map(([k]) => [k, r[k] ?? null]))), seri: S.map(([k, nama]) => ({ k, nama })), ringkas: { nilai: x.at(-1).IDN, nama: tahunKe(x.at(-1).t) } };
  },
  "in-krj-upah-asean": (d) => {
    const x = I(d, "asean").upah, idn = x.find((r) => r.iso === "IDN");
    const baris = turun(x.map((r) => ({ label: n(`${r.label.id} ${r.t}`, `${r.label.en} ${r.t}`, `${r.label.zh} ${r.t}`), v: bulat(r.d / r.total, 2) })));
    return { baris, ref: 1, ringkas: { nilai: bulat(idn.d / idn.total, 2), nama: tahunKe(idn.t) } };
  },
  "in-krj-porsi-asean": (d) => {
    const x = I(d, "asean").kerja, idn = x.find((r) => r.iso === "IDN");
    const baris = turun(x.map((r) => ({ label: n(`${r.label.id} ${r.t}`, `${r.label.en} ${r.t}`, `${r.label.zh} ${r.t}`), v: persenB(r.d, r.total, 2) })));
    return { baris, ringkas: { nilai: persenB(idn.d, idn.total, 2), nama: tahunKe(idn.t) } };
  },
  /* Rekomendasi warga: data scripts/pipa/informasi/rek_warga.mjs */
  "rk26-rentan": (d) => {
    const b0 = d["informasi/rek-26-batu-bara-daerah.json"].baris;
    const b = turun(b0.filter((r) => r.jenis === "rentan").map((r) => ({ label: PROV[r.kode], v: r.nilai })));
    return { baris: b, ringkas: { nilai: b[0].v, nama: b[0].label } };
  },
  "rk26-hilang": (d) => {
    const b0 = d["informasi/rek-26-batu-bara-daerah.json"].baris;
    const b = turun(b0.filter((r) => r.jenis === "hilang").map((r) => ({ label: PROV[r.kode], v: r.nilai })));
    return { baris: b, ringkas: { nilai: b[0].v, nama: b[0].label } };
  },
};
