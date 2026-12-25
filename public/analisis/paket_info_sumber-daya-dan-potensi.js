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

const GSA = "informasi/sumber-daya-dan-potensi-gsa.json";
const HARIAN = "informasi/sumber-daya-dan-potensi-harian.json", JAM = "informasi/sumber-daya-dan-potensi-jam.json", TITIK = "informasi/sumber-daya-dan-potensi-titik.json";
const RUEN2 = "informasi/sumber-daya-dan-potensi-ruen2.json", EMBER = "informasi/sumber-daya-dan-potensi-ember.json";
const HARI = [31, 28.25, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
const gabungNama = (a, b) => n(`${a.id}, ${b.id}`, `${a.en}, ${b.en}`, `${a.zh} ${b.zh}`);
const perHari = (x) => x.pvout.map((v, i) => v / HARI[i]);
const anggota = (a, p) => a.filter((x) => p.re.test(x.kode));
const panasBulan = (baris, k = 1) => baris.flatMap((x) => x.v.map((v, i) => ({ label: x.label, kolom: BULAN[i], v: b1(v, k) })));
const tepi = (baris, f = (a, b) => b.v > a.v) => baris.reduce((a, b) => (f(a, b) ? b : a));
const petaProv = (baris) => turun(baris.map((r) => ({ kode: r.kode, label: PROV[r.kode], v: r.v })));
const jamAwal = (a, b) => `${String(a).padStart(2, "0")}-${String(b).padStart(2, "0")}`;
/* Baris panas jam x bulan: rata-rata beberapa jam berurutan supaya muat delapan baris. */
const jamBulan = (m, mulai, sampai, lebar) => Array.from({ length: (sampai - mulai) / lebar }, (_, i) => mulai + i * lebar).flatMap((j) => m.map((hari, i) => ({ label: jamAwal(j, j + lebar), kolom: BULAN[i], v: b1(rata(hari.slice(j, j + lebar))) })));
const NEGARA = { IDN: n("Indonesia", "Indonesia", "印度尼西亚"), MYS: n("Malaysia", "Malaysia", "马来西亚"), THA: n("Thailand", "Thailand", "泰国"), VNM: n("Vietnam", "Vietnam", "越南"), PHL: n("Filipina", "Philippines", "菲律宾"), LAO: n("Laos", "Laos", "老挝"), KHM: n("Kamboja", "Cambodia", "柬埔寨"), MMR: n("Myanmar", "Myanmar", "缅甸"), SGP: n("Singapura", "Singapore", "新加坡") };
const KOTA = { jakarta: n("Jakarta", "Jakarta", "雅加达"), hochiminh: n("Ho Chi Minh", "Ho Chi Minh City", "胡志明市"), delhi: n("Delhi", "Delhi", "德里"), sydney: n("Sydney", "Sydney", "悉尼"), berlin: n("Berlin", "Berlin", "柏林") };
const LAUT = { jawa: [n("Laut Jawa", "Java Sea", "爪哇海"), "Semarang"], arafura: [n("Laut Arafura", "Arafura Sea", "阿拉弗拉海"), "Merauke"], makassar: [n("Selat Makassar", "Makassar Strait", "望加锡海峡"), "Mamuju"] };
const SST = { "bali-utara": n("Utara Bali", "North of Bali", "巴厘以北"), banda: n("Laut Banda", "Banda Sea", "班达海"), "laut-sulawesi": n("Laut Sulawesi", "Celebes Sea", "苏拉威西海") };
const WILAYAH_LAUT = { ntb: n("Nusa Tenggara Barat", "West Nusa Tenggara", "西努沙登加拉"), kepri: n("Kepulauan Riau", "Riau Islands", "廖内群岛"), "jabar-lampung": n("Jawa Barat, Lampung", "West Java, Lampung", "西爪哇、楠榜"), "papua-barat": n("Papua Barat", "West Papua", "西巴布亚"), ntt: n("Nusa Tenggara Timur", "East Nusa Tenggara", "东努沙登加拉"), bali: n("Bali", "Bali", "巴厘") };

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
  "sd-plts-bulan-terburuk": (d) => {
    const baris = turun(d[GSA].prov.map((x) => ({ label: PROV[x.kode], v: b1((1 - Math.min(...perHari(x)) / Math.max(...perHari(x))) * 100) })));
    return { baris, ringkas: { nilai: median(baris.map((r) => r.v)) } };
  },
  "sd-panel-miring": (d) => {
    const p = PULAU.map((q) => ({ label: q.nama, v: BULAN.map((_b, i) => median(anggota(d[GSA].prov, q).map((x) => (x.gti[i] / x.ghi[i] - 1) * 100))) }));
    const baris = panasBulan(p), u = tepi(baris);
    return { baris, ringkas: { nilai: u.v, nama: gabungNama(u.label, u.kolom) } };
  },
  "sd-dni-kemarau": (d) => {
    const baris = petaProv(d[GSA].prov.map((x) => ({ kode: x.kode, v: Math.round(jumlah(x.dni.slice(5, 9))) })));
    return { baris, ringkas: { nilai: baris[0].v, nama: baris[0].label } };
  },
  "sd-atap-100kwh": (d) => {
    const baris = turun(d[GSA].prov.map((x) => ({ label: PROV[x.kode], v: b1(100 / (Math.min(...perHari(x)) * (365.25 / 12)), 2) })));
    return { baris, ringkas: { nilai: median(baris.map((r) => r.v)) } };
  },
  "sd-plts-musim": (d) => {
    const hujan = new Map(d[IKLIM].prov.map((x) => [x.kode, x.hujan]));
    const hasil = (x, f) => { const i = [...HARI.keys()].filter((j) => f(hujan.get(x.kode)[j])); return i.length ? jumlah(i, (j) => x.pvout[j]) / jumlah(i, (j) => HARI[j]) : null; };
    const ada = d[GSA].prov.map((x) => ({ kode: x.kode, a: hasil(x, (v) => v < 100), b: hasil(x, (v) => v >= 100) })).filter((x) => x.a !== null && x.b !== null);
    const baris = PULAU.map((q) => {
      const x = anggota(ada, q), semua = anggota(d[GSA].prov, q).length;
      return { label: n(`${q.nama.id} (${x.length}/${semua})`, `${q.nama.en} (${x.length}/${semua})`, `${q.nama.zh}（${x.length}/${semua}省）`), a: b1(median(x.map((r) => r.a)), 2), b: b1(median(x.map((r) => r.b)), 2) };
    });
    return { baris, kepA: n("Bulan kering", "Dry months", "旱月"), kepB: n("Bulan basah", "Wet months", "湿月"), ringkas: { nilai: median(ada.map((x) => (x.a / x.b - 1) * 100)) } };
  },
  "sd-surya-per-jam": (d) => {
    const p = d[JAM].pulau.profil, jam = Array.from({ length: 14 }, (_, i) => i + 5);
    const puncak = tepi(PULAU.map((q) => ({ q, v: Math.max(...p[q.k]) })));
    return { baris: jam.map((j) => ({ label: String(j).padStart(2, "0"), ...Object.fromEntries(PULAU.map((q) => [q.k, p[q.k][j]])) })), seri: PULAU.map((q) => ({ k: q.k, nama: q.nama })), ringkas: { nilai: puncak.v, nama: puncak.q.nama } };
  },
  "sd-surya-jam-kuat": (d) => {
    const baris = petaProv(d[JAM].prov.map((x) => ({ kode: x.kode, v: x.jam200 })));
    return { baris, ringkas: { nilai: median(baris.map((r) => r.v)) } };
  },
  "sd-angin-jam-ambang": (d) => {
    const baris = turun(d[JAM].prov.map((x) => ({ label: PROV[x.kode], v: x.angin3 })));
    return { baris, ringkas: { nilai: median(baris.map((r) => r.v)) } };
  },
  "sd-lemah-bersama": (d) => {
    const baris = PULAU.map((q) => ({ label: q.nama, v: Math.round(d[JAM].pulau.lemah[q.k]) })), u = tepi(baris);
    return { baris, ringkas: { nilai: u.v, nama: u.label } };
  },
  "sd-pagi-sore": (d) => {
    const baris = turun(PULAU.map((q) => ({ label: q.nama, v: d[JAM].pulau.pagi[q.k] })));
    return { baris, ref: 50, ringkas: { nilai: baris[0].v, nama: baris[0].label } };
  },
  "sd-surya-jam-jawa": (d) => {
    const baris = jamBulan(d[JAM].surabaya, 6, 18, 2).map((r) => ({ ...r, v: Math.round(r.v) })), u = tepi(baris);
    return { baris, ringkas: { nilai: u.v, nama: n(`pukul ${u.label}, ${u.kolom.id}`, `${u.label} h, ${u.kolom.en}`, `${u.kolom.zh} ${u.label}时`) } };
  },
  "sd-angin-jam-jeneponto": (d) => {
    const baris = jamBulan(d[JAM].jeneponto, 0, 24, 3), u = tepi(baris);
    return { baris, ringkas: { nilai: u.v, nama: n(`pukul ${u.label}, ${u.kolom.id}`, `${u.label} h, ${u.kolom.en}`, `${u.kolom.zh} ${u.label}时`) } };
  },
  "sd-surya-rentetan": (d) => {
    const baris = PULAU.map((q) => ({ label: q.nama, v: d[HARIAN].pulau.lama[q.k] })), u = tepi(baris);
    return { baris, ringkas: { nilai: u.v, nama: u.label } };
  },
  "sd-surya-mendung": (d) => {
    const baris = turun(d[HARIAN].prov.map((x) => ({ label: PROV[x.kode], v: x.mendung })));
    return { baris, ringkas: { nilai: baris[0].v, nama: baris[0].label } };
  },
  "sd-surya-sebaran": (d) => {
    const h = d[HARIAN].pulau, seri = [["a", n("Di bawah 3", "Below 3", "低于3")], ["b", n("3 sampai 4", "3 to 4", "3至4")], ["c", n("4 sampai 5", "4 to 5", "4至5")], ["d", n("5 sampai 6", "5 to 6", "5至6")], ["e", n("6 ke atas", "6 and above", "6及以上")]];
    const baris = PULAU.map((q) => ({ label: q.nama, ...Object.fromEntries(seri.map(([k], i) => [k, h.sebar[q.k][i]])) }));
    const cerah = bagi(jumlah(PULAU, (q) => (h.sebar[q.k][3] + h.sebar[q.k][4]) * h.n[q.k]), jumlah(PULAU, (q) => h.n[q.k]));
    return { baris, seri: seri.map(([k, nama]) => ({ k, nama })), ringkas: { nilai: cerah } };
  },
  "sd-surya-korelasi": (d) => {
    const k = d[HARIAN].korelasi, baris = PULAU.flatMap((a) => PULAU.map((b) => ({ label: a.nama, kolom: b.nama, v: k[a.k][b.k] })));
    return { baris, ringkas: { nilai: rata(PULAU.flatMap((a) => PULAU.filter((b) => b.k !== a.k).map((b) => k[a.k][b.k]))) } };
  },
  "sd-hujan-beruntun": (d) => {
    const h = d[HARIAN].pulau.kering, awal = d[HARIAN].tahun;
    const u = turun(PULAU.map((q) => ({ q, v: rata(h[q.k]) })))[0];
    return { baris: h.jaw.map((_v, i) => ({ label: String(awal + i), ...Object.fromEntries(PULAU.map((q) => [q.k, h[q.k][i]])) })), seri: PULAU.map((q) => ({ k: q.k, nama: q.nama })), ringkas: { nilai: u.v, nama: u.q.nama } };
  },
  "sd-hujan-sepuluh-hari": (d) => {
    const baris = turun(d[HARIAN].prov.map((x) => ({ label: PROV[x.kode], v: x.basah })));
    return { baris, ringkas: { nilai: median(baris.map((r) => r.v)) } };
  },
  "sd-surya-tak-tentu": (d) => {
    const baris = panasBulan(PULAU.map((q) => ({ label: q.nama, v: d[HARIAN].pulau.cvRad[q.k] }))), u = tepi(baris);
    return { baris, ringkas: { nilai: u.v, nama: gabungNama(u.label, u.kolom) } };
  },
  "sd-hujan-tak-tentu": (d) => {
    const baris = panasBulan(PULAU.map((q) => ({ label: q.nama, v: d[HARIAN].pulau.cvHujan[q.k] })), 0), u = tepi(baris);
    return { baris, ringkas: { nilai: u.v, nama: gabungNama(u.label, u.kolom) } };
  },
  "sd-angin-rasio-musim": (d) => {
    const baris = turun(d[IKLIM].prov.map((x) => ({ label: PROV[x.kode], v: b1(Math.max(...x.a50) / Math.min(...x.a50), 2) })));
    return { baris, ringkas: { nilai: baris[0].v, nama: baris[0].label } };
  },
  "sd-hujan-bulan-pulau": (d) => {
    const baris = panasBulan(pulau(d, (x) => x.hujan).map((x) => ({ label: x.nama, v: x.v })), 0), u = tepi(baris, (a, b) => b.v < a.v);
    return { baris, ringkas: { nilai: u.v, nama: gabungNama(u.label, u.kolom) } };
  },
  "sd-hujan-surya": (d) => {
    const h = pulau(d, (x) => x.hujan), r = pulau(d, (x) => x.rad);
    const baris = h.flatMap((x, j) => x.v.map((v, i) => ({ label: gabungNama(x.nama, BULAN[i]), x: Math.round(v), y: b1(r[j].v[i], 2) })));
    const mx = rata(baris.map((p) => p.x)), my = rata(baris.map((p) => p.y));
    const korel = bagi(jumlah(baris, (p) => (p.x - mx) * (p.y - my)), Math.sqrt(jumlah(baris, (p) => (p.x - mx) ** 2) * jumlah(baris, (p) => (p.y - my) ** 2)));
    return { baris, median: true, sumbu: { x: n("Hujan (mm per bulan)", "Rain (mm a month)", "降雨（毫米/月）"), y: n("Radiasi (kWh/m2/hari)", "Radiation (kWh/m2/day)", "辐射（kWh/m2/日）") }, ringkas: { nilai: korel } };
  },
  "sd-surya-kota-dunia": (d) => {
    const k = d[TITIK].kota;
    return { baris: BULAN.map((b, i) => ({ label: b, ...Object.fromEntries(k.map((x) => [x.k, x.v[i]])) })), seri: k.map((x) => ({ k: x.k, nama: KOTA[x.k] })), ringkas: { nilai: bagi(jumlah(k[0].v.map((v, i) => v * HARI[i])), 365.25), nama: KOTA.jakarta } };
  },
  "sd-angin-laut-darat": (d) => {
    const l = d[TITIK].laut, seri = l.flatMap((x) => [{ k: `${x.k}l`, nama: LAUT[x.k][0], v: x.laut }, { k: `${x.k}d`, nama: n(LAUT[x.k][1], LAUT[x.k][1], LAUT[x.k][1]), v: x.darat }]);
    const rasio = l.map((x) => ({ k: x.k, v: jumlah(x.laut) / jumlah(x.darat) }));
    return { baris: BULAN.map((b, i) => ({ label: b, ...Object.fromEntries(seri.map((s) => [s.k, s.v[i]])) })), seri: seri.map(({ k, nama }) => ({ k, nama })), ringkas: { nilai: median(rasio.map((r) => r.v)) } };
  },
  "sd-suhu-laut": (d) => {
    const s = d[TITIK].sst, baris = panasBulan(s.map((x) => ({ label: SST[x.k], v: x.v })));
    const u = turun(s.map((x) => ({ k: x.k, v: Math.max(...x.v) - Math.min(...x.v) })))[0];
    return { baris, ringkas: { nilai: u.v, nama: SST[u.k] } };
  },
  "sd-suhu-maksimum": (d) => {
    const baris = petaProv(d[TITIK].suhuMaks);
    return { baris, ringkas: { nilai: baris[0].v, nama: baris[0].label } };
  },
  "sd-awan-provinsi": (d) => {
    const baris = petaProv(d[IKLIM].prov.map((x) => ({ kode: x.kode, v: b1(jumlah(x.cerah.map((v, i) => (v - x.rad[i]) * HARI[i])) / 365.25, 2) })));
    return { baris, ringkas: { nilai: baris[0].v, nama: baris[0].label } };
  },
  "sd-surya-rencana-ruen": (d) => {
    const p = d[RUEN2].prov, nas = persen(jumlah(p, (x) => x.rencana), jumlah(p, (x) => x.surya));
    const baris = turun([...p.map((x) => ({ label: PROV[x.kode], v: b1(persen(x.rencana, x.surya)) })), { label: NEGARA.IDN, v: b1(nas) }]);
    return { baris, ref: b1(nas), ringkas: { nilai: nas, nama: NEGARA.IDN } };
  },
  "sd-hidro-jawa": (d) => {
    const r = d[RUEN2], besar = (j) => jumlah(r.air.filter((x) => x.jawa === j), (x) => x.mw), mini = (j) => jumlah(r.prov.filter((x) => /^3/.test(x.kode) === Boolean(j)), (x) => x.mini);
    const jawa = { label: n("Jawa", "Java", "爪哇"), besar: besar(1), mini: mini(1) }, luar = { label: n("Luar Jawa", "Outside Java", "爪哇以外"), besar: besar(0), mini: mini(0) };
    const total = { label: NEGARA.IDN, besar: jawa.besar + luar.besar, mini: jawa.mini + luar.mini };
    return { baris: [jawa, luar, total], seri: [{ k: "besar", nama: n("Tenaga air besar", "Large hydro", "大型水电") }, { k: "mini", nama: n("Mini, mikrohidro", "Mini and micro hydro", "小微水电") }], ringkas: { nilai: persen(luar.besar + luar.mini, total.besar + total.mini) } };
  },
  "sd-panasbumi-belum-pasti": (d) => {
    const a = d[RUEN].panasbumi.map((r) => ({ label: PROV[r.kode], x: r.v[0] + r.v[1], y: r.v[2] + r.v[3] + r.v[4] })), atas = turun(a, (r) => r.x - r.y);
    return { baris: a, sorot: atas.slice(0, 3).map((r) => r.label), sumbu: { x: n("Sumber daya (MW)", "Resources (MW)", "资源量（兆瓦）"), y: n("Cadangan (MW)", "Reserves (MW)", "储量（兆瓦）") }, ringkas: { nilai: atas[0].x - atas[0].y, nama: atas[0].label } };
  },
  "sd-laut-saring": (d) => {
    const s = (k) => jumlah(d[RUEN2].laut, (x) => x[k]), t = s("teori"), p = s("praktis"), gw = (v) => b1(v / 1000);
    const baris = [{ label: n("Teoretis", "Theoretical", "理论"), v: gw(t), total: true }, { label: n("Gugur saringan teknis", "Lost to technical limits", "技术限制扣减"), v: b1(gw(s("teknis")) - gw(t)) }, { label: n("Gugur saringan praktis", "Lost to practical limits", "实际限制扣减"), v: b1(gw(p) - gw(s("teknis"))) }, { label: n("Praktis", "Practical", "实际可用"), v: gw(p), total: true }];
    return { baris, ringkas: { nilai: persen(p, t) } };
  },
  "sd-laut-wilayah": (d) => {
    const baris = turun(d[RUEN2].laut.map((x) => ({ label: WILAYAH_LAUT[x.k], v: x.praktis })));
    return { baris, ringkas: { nilai: persen(baris[0].v, jumlah(baris, (r) => r.v)), nama: baris[0].label } };
  },
  "sd-fk-asean": (d) => {
    const tek = [["Hydro", n("Air", "Hydro", "水电")], ["Solar", n("Surya", "Solar", "太阳能")], ["Wind", n("Angin", "Wind", "风电")]];
    const baris = d[EMBER].fk.flatMap((r) => tek.filter(([k]) => r[k] !== null).map(([k, nama]) => ({ label: NEGARA[r.iso], kolom: nama, v: r[k] })));
    return { baris, ringkas: { nilai: d[EMBER].fk.find((r) => r.iso === "IDN").Solar, nama: NEGARA.IDN } };
  },
};

/* Kartu rekomendasi 38 dan 49 (data dari scripts/pipa/informasi/rek_teknologi.mjs). */
const rk38 = (d) => d["informasi/rek-38-biomassa.json"].baris;
hitung["rk38-pasokan-biomassa"] = (d) => {
  const a = rk38(d), v = (nama, periode) => a.find((r) => r.nama === nama && r.periode.startsWith(periode)).nilai;
  const baris = [
    { label: n("2025 pasokan", "2025 supply", "2025年供应"), v: v("Pasokan biomassa PLN Group", "2025") },
    { label: n("2026 serapan", "2026 uptake", "2026年消纳"), v: v("Biomassa terpakai", "2026") },
    { label: n("2027 target", "2027 target", "2027年目标"), v: v("Target pasokan", "2027") },
    { label: n("Jangka panjang, minimal", "Long term, at least", "长期目标下限"), v: v("Target jangka panjang (bawah)", "tanpa") },
  ];
  return { baris, ringkas: { nilai: baris[2].v } };
};
hitung["rk38-aturan-pemasok"] = (d) => {
  const k = rk38(d).find((r) => r.jenis === "harga").nilai;
  const baris = [
    [2, n("Bahan: pelet, serbuk, serpihan kayu, cangkang, sekam, limbah kehutanan, pertanian, jumputan padat", "Feedstock: pellets, sawdust, wood chips, shells, husks, forestry and farm residues, refuse-derived fuel", "原料：颗粒、锯末、木片、果壳、稻壳、林业和农业废弃物、垃圾衍生燃料")],
    [3, n("Keberlanjutan: ikuti aturan pertanian, lingkungan, kehutanan", "Sustainability: follow agriculture, environment and forestry rules", "可持续性：遵守农业、环境和林业法规")],
    [4, n("Mutu: berpedoman pada SNI; bila SNI kosong, standar Ditjen EBTKE", "Quality: follow the national standard (SNI), or the directorate general's standard if none", "质量：遵循国家标准SNI，无则采用总司标准")],
    [15, n("Cara masuk: pengadaan oleh pelaksana cofiring, lalu kontrak penyediaan", "Entry: procurement by the co-firing operator, then a supply contract", "进入方式：混燃实施方采购，再签供应合同")],
    [19, n("Harga patokan tertinggi: harga batu bara x koefisien x koreksi nilai kalor", "Ceiling price: coal price x coefficient x calorific correction", "最高限价：煤价乘系数乘热值修正")],
    [24, n("Kemitraan bersama BUMDes, BUMD, UMKM, koperasi masuk kriteria penghargaan", "Partnering with village or regional enterprises, small firms or cooperatives counts toward an award", "与村企、地方国企、小微企业或合作社合作可计入表彰条件")],
  ].map(([pasal, label]) => ({ label, pasal }));
  return { baris, kolom: [{ k: "pasal", judul: n("Pasal", "Article", "条款"), mini: false }], ringkas: { nilai: k } };
};
const rk49 = (d, jenis) => d["informasi/rek-49-potensi.json"].baris.filter((r) => r.jenis === jenis);
const RK49_KODE = Object.fromEntries(Object.entries(PROV).map(([k, v]) => [v, k]));
RK49_KODE["Daerah Istimewa Yogyakarta"] = "34";
hitung["rk49-angin-provinsi"] = (d) => {
  const baris = turun(rk49(d, "angin_darat_provinsi").map((r) => ({ kode: RK49_KODE[r.provinsi], label: r.provinsi, v: r.teknis_twh })));
  return { baris, ringkas: { nilai: baris[0].v, nama: baris[0].label } };
};
hitung["rk49-angin-lahan-terbuka"] = (d) => {
  const NAMA = { Sumatera: n("Sumatera", "Sumatra", "苏门答腊"), "Jawa + Bali": n("Jawa, Bali", "Java and Bali", "爪哇和巴厘"), Kalimantan: n("Kalimantan", "Kalimantan", "加里曼丹"), Sulawesi: n("Sulawesi", "Sulawesi", "苏拉威西"), "Nusa Tenggara, Maluku, Papua": n("Nusa Tenggara, Maluku, Papua", "Nusa Tenggara, Maluku, Papua", "努沙登加拉、马鲁古、巴布亚") };
  const a = rk49(d, "angin_darat_pulau");
  const baris = turun(a.filter((r) => NAMA[r.wilayah]).map((r) => ({ label: NAMA[r.wilayah], a: r.semua_lahan_twh, b: r.hanya_lahan_terbuka_twh })), (r) => r.a);
  return { baris, kepA: n("Semua lahan", "All land", "全部土地"), kepB: n("Hanya lahan terbuka", "Open land only", "仅空地"), ringkas: { nilai: a.find((r) => r.wilayah === "Indonesia").hanya_lahan_terbuka_twh } };
};
const RK49_SKENARIO = [
  n("Tanpa hutan alam, lindung", "No natural forest or protected areas", "排除天然林与保护区"),
  n("Juga tanpa kebun kayu, tani", "Also no plantations or farmland", "再排除人工林与农地"),
  n("Skenario 2, tanpa permukiman", "Scenario 2 without settlements", "情景2再排除居住区"),
  n("Skenario 2, tanpa semak kering", "Scenario 2 without dry shrub", "情景2再排除干灌丛"),
];
hitung["rk49-surya-pengecualian"] = (d) => {
  const baris = rk49(d, "surya_nasional_iesr").map((r) => ({ label: RK49_SKENARIO[r.skenario - 1], v: r.gwp }));
  return { baris, ringkas: { nilai: Math.min(...baris.map((r) => r.v)) } };
};
const rk7 = (d, jenis, sistem = "jawa-bali") => d["informasi/rek-7-profil-jam.json"].baris.find((r) => r.jenis === jenis && r.sistem === sistem).jam;
const RK7_JAM = Array.from({ length: 24 }, (_, h) => String(h).padStart(2, "0"));
hitung["rk7-beban-surya-angin"] = (d) => {
  const bagian = (a) => { const m = Math.max(...a); return a.map((x) => persen(x, m)); };
  const beban = bagian(rk7(d, "beban")), surya = bagian(rk7(d, "surya")), angin = bagian(rk7(d, "angin"));
  return { baris: RK7_JAM.map((label, h) => ({ label, beban: beban[h], surya: surya[h], angin: angin[h] })),
    seri: [{ k: "beban", nama: n("Beban listrik", "Electricity demand", "用电负荷") }, { k: "surya", nama: n("Sinar matahari", "Sunlight", "日照") }, { k: "angin", nama: n("Kecepatan angin", "Wind speed", "风速") }],
    ringkas: { nilai: RK7_JAM.filter((_, h) => beban[h] >= 95 && surya[h] < 5).length } };
};
/* daya surya (GW) = radiasi / 1.000 W/m2 x kapasitas GWp x rasio kinerja 0,8 */
hitung["rk7-beban-sisa"] = (d) => {
  const beban = rk7(d, "beban"), surya = rk7(d, "surya"), sisa = (gwp) => beban.map((b, h) => b1(b / 1000 - surya[h] / 1000 * gwp * 0.8));
  const a = sisa(0), b = sisa(10), c = sisa(25);
  return { baris: RK7_JAM.map((label, h) => ({ label, a: a[h], b: b[h], c: c[h] })),
    seri: [{ k: "a", nama: n("Tanpa tambahan surya", "No added solar", "不新增光伏") }, { k: "b", nama: n("Surya 10 GWp", "10 GWp solar", "光伏10吉瓦峰值") }, { k: "c", nama: n("Surya 25 GWp", "25 GWp solar", "光伏25吉瓦峰值") }],
    ringkas: { nilai: b1(Math.max(...c.slice(12)) - Math.min(...c.slice(6, 18))) } };
};
const RK7_SISTEM = { "jawa-bali": n("Jawa-Bali", "Java-Bali", "爪哇-巴厘"), sumatera: n("Sumatera", "Sumatra", "苏门答腊"), kalbar: n("Kalimantan Barat", "West Kalimantan", "西加里曼丹"), kalseltengtim: n("Kalimantan Selatan", "South Kalimantan", "南加里曼丹"), sulsel: n("Sulawesi Selatan", "South Sulawesi", "南苏拉威西"), ntt: n("Timor", "Timor", "帝汶"), papua: n("Jayapura", "Jayapura", "查亚普拉") };
hitung["rk7-angin-siang-malam"] = (d) => {
  const baris = turun(Object.entries(RK7_SISTEM).map(([k, label]) => { const j = rk7(d, "angin", k); return { label, a: rata(j.slice(6, 18)), b: rata([...j.slice(0, 6), ...j.slice(18)]) }; }), (r) => r.b);
  return { baris, kepA: n("Siang, 06.00-18.00", "Day, 06:00-18:00", "白天6时至18时"), kepB: n("Malam, 18.00-06.00", "Night, 18:00-06:00", "夜间18时至6时"), ringkas: { nilai: baris.filter((r) => r.b > r.a * 1.05).length } };
};
