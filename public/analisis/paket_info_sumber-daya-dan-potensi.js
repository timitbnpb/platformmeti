/* Kartu info tema sumber-daya-dan-potensi. Panduan: docs/perencanaan/RUANG-ANALISIS.md. */
import { n, PROV, median, jumlah, bagi, persen, turun, kelompok } from "./alat.js";

const ATLAS = "global/potensi_atlas.json", IKLIM = "informasi/sumber-daya-dan-potensi-iklim.json", RUEN = "informasi/sumber-daya-dan-potensi-ruen.json";
const BULAN = [n("Jan", "Jan", "1月"), n("Feb", "Feb", "2月"), n("Mar", "Mar", "3月"), n("Apr", "Apr", "4月"), n("Mei", "May", "5月"), n("Jun", "Jun", "6月"), n("Jul", "Jul", "7月"), n("Agu", "Aug", "8月"), n("Sep", "Sep", "9月"), n("Okt", "Oct", "10月"), n("Nov", "Nov", "11月"), n("Des", "Dec", "12月")];
const PULAU = [
  { k: "sum", re: /^[12]/, nama: n("Sumatera", "Sumatra", "苏门答腊") },
  { k: "jaw", re: /^3/, nama: n("Jawa", "Java", "爪哇") },
  { k: "bns", re: /^5/, nama: n("Bali, Nusa Tenggara", "Bali and Nusa Tenggara", "巴厘与努沙登加拉") },
  { k: "kal", re: /^6/, nama: n("Kalimantan", "Kalimantan", "加里曼丹") },
  { k: "sul", re: /^7/, nama: n("Sulawesi", "Sulawesi", "苏拉威西") },
  { k: "mp", re: /^[89]/, nama: n("Maluku, Papua", "Maluku and Papua", "马鲁古与巴布亚") },
];
const rata = (a) => bagi(jumlah(a), a.length);
/* Rata-rata beberapa deret yang sama panjang, per posisi. */
const gabung = (deret) => deret[0].map((_, i) => rata(deret.map((d) => d[i])));
const pulau = (d, f) => PULAU.map((p) => ({ ...p, v: gabung(d[IKLIM].prov.filter((x) => p.re.test(x.kode)).map(f)) }));
const nasional = (d, f) => gabung(d[IKLIM].prov.map(f));
const b1 = (x, k = 1) => +x.toFixed(k);
const kab = (d) => d[ATLAS].baris;
const pvout = (a) => a.surya?.pvout_kwh_per_kwp_tahun, angin = (a) => a.angin?.kecepatan_100m_ms;
const pendek = (s) => { const x = s.replace(/^Kabupaten /, "Kab. "); return n(x, x, x); }; /* nama wilayah, sama di tiga bahasa */
const kelas = (nilai, batas, label) => label.map((l, i) => ({ label: l, v: nilai.filter((x) => x >= (batas[i - 1] ?? -Infinity) && x < (batas[i] ?? Infinity)).length }));
const terbesar = (baris) => turun(baris)[0];
const kuantil = (a, q) => { const s = a.toSorted((x, y) => x - y), i = (s.length - 1) * q, l = Math.floor(i); return s[l] + (s[Math.ceil(i)] - s[l]) * (i - l); };
const tahunan = (d, medan) => nasional(d, (x) => x[medan]);

export const hitung = {
  "sd-kab-selisih-surya": (d) => {
    const baris = [...kelompok(kab(d).filter(pvout), (a) => a.kode_provinsi)].filter(([, v]) => v.length >= 4)
      .map(([k, v]) => { const x = v.map(pvout); return { label: PROV[k], a: Math.min(...x), b: Math.max(...x), t: median(x) }; });
    const atas = turun(baris, (r) => r.b - r.a).slice(0, 12);
    return { baris: atas, tengahNama: n("median", "median", "中位数"), ringkas: { nilai: atas[0].b - atas[0].a, nama: atas[0].label } };
  },
  "sd-kab-kelas-plts": (d) => {
    const baris = kelas(kab(d).map(pvout).filter(Number.isFinite), [1100, 1200, 1300, 1400, 1500], ["<1.100", "1.100-1.199", "1.200-1.299", "1.300-1.399", "1.400-1.499", "≥1.500"]);
    const u = terbesar(baris);
    return { baris, ringkas: { nilai: u.v, nama: u.label } };
  },
  "sd-kab-kelas-angin": (d) => {
    const x = kab(d).map(angin).filter(Number.isFinite), baris = kelas(x, [3, 4, 5, 6], ["<3 m/s", "3-4 m/s", "4-5 m/s", "5-6 m/s", "≥6 m/s"]);
    return { baris, ringkas: { nilai: persen(baris[0].v + baris[1].v, x.length) } };
  },
  "sd-kab-surya-angin": (d) => {
    const ada = kab(d).filter((a) => Number.isFinite(pvout(a)) && Number.isFinite(angin(a)));
    const q = (f) => kuantil(ada.map(f), 0.75), qs = q(pvout), qa = q(angin), top = ada.filter((a) => pvout(a) >= qs);
    return { baris: ada.map((a) => ({ label: pendek(a.nama), x: pvout(a), y: angin(a) })), median: true, sumbu: { x: n("Hasil PLTS (kWh/kWp/tahun)", "Solar yield (kWh/kWp/year)", "光伏发电量（kWh/kWp/年）"), y: n("Angin 100 m (m/s)", "Wind at 100 m (m/s)", "100米风速（m/s）") }, ringkas: { nilai: persen(top.filter((a) => angin(a) >= qa).length, top.length) } };
  },
  "sd-kab-ketinggian": (d) => {
    const ada = kab(d).filter((a) => Number.isFinite(pvout(a)) && Number.isFinite(a.surya.elevasi_m));
    const batas = [100, 500, 1000], label = ["<100", "100-499", "500-999", "≥1.000"]; // meter; satuannya di pertanyaan kartu
    const baris = label.map((l, i) => ({ label: l, v: median(ada.filter((a) => a.surya.elevasi_m >= (batas[i - 1] ?? -Infinity) && a.surya.elevasi_m < (batas[i] ?? Infinity)).map(pvout)) }));
    return { baris, ringkas: { nilai: baris.at(-1).v - baris[0].v } };
  },
  "sd-kab-angin-puncak": (d) => {
    const ada = kab(d).filter((a) => angin(a) > 0 && Number.isFinite(a.angin.maks_jendela_ms));
    const rasio = (a) => a.angin.maks_jendela_ms / angin(a), urut = turun(ada, rasio);
    const baris = urut.slice(0, 12).map((a) => ({ label: pendek(a.nama), a: angin(a), b: a.angin.maks_jendela_ms }));
    return { baris, kepA: n("Rata-rata jendela", "Window average", "窗口均值"), kepB: n("Titik terkencang", "Windiest pixel", "最大像元"), ringkas: { nilai: rasio(urut[0]), nama: pendek(urut[0].nama) } };
  },
  "sd-surya-bulan-pulau": (d) => {
    const p = pulau(d, (x) => x.rad), baris = p.flatMap((x) => x.v.map((v, i) => ({ label: x.nama, kolom: BULAN[i], v: b1(v) })));
    const min = baris.reduce((a, b) => (b.v < a.v ? b : a));
    return { baris, ringkas: { nilai: min.v, nama: n(`${min.label.id}, ${min.kolom.id}`, `${min.label.en}, ${min.kolom.en}`, `${min.label.zh} ${min.kolom.zh}`) } };
  },
  "sd-awan-hilang": (d) => {
    const hilang = (x) => x.rad.map((v, i) => (1 - v / x.cerah[i]) * 100), p = pulau(d, hilang);
    return { baris: BULAN.map((b, i) => ({ label: b, ...Object.fromEntries(p.map((x) => [x.k, b1(x.v[i])])) })), seri: p.map((x) => ({ k: x.k, nama: x.nama })), ringkas: { nilai: rata(nasional(d, hilang)) } };
  },
  "sd-cahaya-hambur": (d) => {
    const h = nasional(d, (x) => x.rad.map((v, i) => (x.hambur[i] / v) * 100));
    return { baris: BULAN.map((b, i) => ({ label: b, v: b1(h[i]) })), ringkas: { nilai: rata(h) } };
  },
  "sd-angin-bulan-pulau": (d) => {
    const p = pulau(d, (x) => x.a50);
    const u = p.flatMap((x) => x.v.map((v, i) => ({ v, x, i }))).reduce((a, b) => (b.v > a.v ? b : a));
    return { baris: BULAN.map((b, i) => ({ label: b, ...Object.fromEntries(p.map((x) => [x.k, b1(x.v[i], 2)])) })), seri: p.map((x) => ({ k: x.k, nama: x.nama })), ringkas: { nilai: u.v, nama: n(`${u.x.nama.id}, ${BULAN[u.i].id}`, `${u.x.nama.en}, ${BULAN[u.i].en}`, `${u.x.nama.zh} ${BULAN[u.i].zh}`) } };
  },
  "sd-angin-ketinggian": (d) => {
    const semua = d[IKLIM].prov.map((x) => ({ label: PROV[x.kode], a: b1(rata(x.a10), 2), b: b1(rata(x.a50), 2) }));
    return { baris: turun(semua, (r) => r.b).slice(0, 15), kepA: "10 m", kepB: "50 m", ringkas: { nilai: median(semua.map((r) => r.b / r.a)) } };
  },
  "sd-bulan-kering": (d) => {
    const semua = d[IKLIM].prov.map((x) => ({ label: PROV[x.kode], v: x.hujan.filter((v) => v < 100).length }));
    const baris = turun(semua.filter((r) => r.v > 0));
    return { baris, ringkas: { nilai: baris[0].v, nama: baris[0].label } };
  },
  "sd-angin-saat-surya-lemah": (d) => {
    const a = pulau(d, (x) => x.a50), r = pulau(d, (x) => x.rad);
    const baris = a.map((x, i) => { const lemah = r[i].v.indexOf(Math.min(...r[i].v)); return { label: x.nama, a: b1(rata(x.v), 2), b: b1(x.v[lemah], 2) }; });
    return { baris, kepA: n("Rata-rata setahun", "Annual average", "全年平均"), kepB: n("Bulan surya terlemah", "Weakest solar month", "太阳能最弱月"), ringkas: { nilai: baris.filter((x) => x.b > x.a * 1.05).length } };
  },
  "sd-radiasi-tahun-buruk": (d) => {
    const semua = d[IKLIM].prov.map((x) => ({ label: PROV[x.kode], a: b1(median(x.radTahun), 2), b: b1(kuantil(x.radTahun, 0.1), 2) }));
    return { baris: turun(semua, (r) => r.a - r.b).slice(0, 15), kepA: n("Tahun median", "Median year", "中位年份"), kepB: n("Tahun buruk (P90)", "Poor year (P90)", "偏差年份（P90）"), ringkas: { nilai: median(semua.map((r) => persen(r.a - r.b, r.a))) } };
  },
  "sd-radiasi-tren": (d) => {
    const t = tahunan(d, "radTahun"), awal = d[IKLIM].tahun.rad;
    return { baris: t.map((v, i) => ({ label: String(awal + i), v: b1(v, 3) })), seri: [{ k: "v", nama: n("Rata-rata 38 titik", "Average of 38 points", "38个点平均") }], ringkas: { nilai: persen(rata(t.slice(-5)) - rata(t.slice(0, 5)), rata(t.slice(0, 5))) } };
  },
  "sd-hujan-antartahun": (d) => {
    const baris = pulau(d, (x) => x.hujanTahun).map((x) => ({ label: x.nama, a: Math.round(Math.min(...x.v)), b: Math.round(Math.max(...x.v)), t: Math.round(median(x.v)) }));
    const u = turun(baris, (r) => (r.b - r.a) / r.t)[0];
    return { baris, tengahNama: n("median", "median", "中位数"), ringkas: { nilai: persen(u.b - u.a, u.t), nama: u.label } };
  },
  "sd-kemarau-tren": (d) => {
    const t = tahunan(d, "keringTahun"), awal = d[IKLIM].tahun.hujan;
    return { baris: t.map((v, i) => ({ label: String(awal + i), v: b1(v, 2) })), seri: [{ k: "v", nama: n("Rata-rata 38 titik", "Average of 38 points", "38个点平均") }], ringkas: { nilai: rata(t.slice(-10)) - rata(t.slice(0, 10)) } };
  },
  "sd-panasbumi-keyakinan": (d) => {
    const s = (i) => jumlah(d[RUEN].panasbumi, (r) => r.v[i]);
    const nama = [n("Sumber daya spekulatif", "Speculative resource", "推测资源量"), n("Sumber daya hipotetis", "Hypothetical resource", "假定资源量"), n("Cadangan terduga", "Possible reserve", "可能储量"), n("Cadangan mungkin", "Probable reserve", "概略储量"), n("Cadangan terbukti", "Proven reserve", "探明储量")];
    const baris = nama.map((label, i) => ({ label, v: s(i) }));
    return { baris, ringkas: { nilai: persen(baris[4].v, jumlah(baris, (r) => r.v)) } };
  },
  "sd-panasbumi-terbukti": (d) => {
    const baris = turun(d[RUEN].panasbumi.filter((r) => r.v[4] > 0).map((r) => ({ label: PROV[r.kode], v: b1(persen(r.v[4], jumlah(r.v))) })));
    return { baris, ringkas: { nilai: baris[0].v, nama: baris[0].label } };
  },
  "sd-bioenergi-terpusat": (d) => {
    const s = d[RUEN].bio.map((r) => r.a + r.g).toSorted((a, b) => b - a), total = jumlah(s);
    const kel = [[n("Lima teratas", "Top five", "前五"), s.slice(0, 5)], [n("Lima berikutnya", "Next five", "次五"), s.slice(5, 10)], [n("Sisanya", "The rest", "其余"), s.slice(10)]];
    const baris = kel.map(([label, v]) => ({ label, a: persen(v.length, s.length), b: persen(jumlah(v), total) }));
    return { baris, kepA: n("Jumlah provinsi", "Provinces", "省份数"), kepB: n("Potensi", "Potential", "潜力"), ringkas: { nilai: baris[0].b } };
  },
  "sd-bioenergi-biogas": (d) => {
    const r = d[RUEN].bio;
    const baris = turun(r.map((x) => ({ label: PROV[x.kode], v: b1(persen(x.g, x.a + x.g)) }))).slice(0, 12);
    return { baris, ringkas: { nilai: persen(jumlah(r, (x) => x.g), jumlah(r, (x) => x.a + x.g)) } };
  },
};
