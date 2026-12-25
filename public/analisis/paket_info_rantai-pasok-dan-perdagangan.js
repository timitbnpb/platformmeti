/* Kartu info tema rantai-pasok-dan-perdagangan. Panduan: docs/perencanaan/RUANG-ANALISIS.md. */
import { n, tahunKe, jumlah, turun, kelompok, persen } from "./alat.js";

const I = (d, nama) => d["informasi/rantai-pasok-dan-perdagangan-" + nama + ".json"];
const DN = ["id", "en", "zh"].map((b) => new Intl.DisplayNames(b, { type: "region" }));
const KHUSUS = {
  XX: n("Asia lain, tak dirinci", "Other Asia, unspecified", "亚洲其他(未列明)"), HK: n("Hong Kong", "Hong Kong", "香港"), MM: n("Myanmar", "Myanmar", "缅甸"),
  CD: n("Kongo (Kinshasa)", "DR Congo", "刚果(金)"), CI: n("Pantai Gading", "Ivory Coast", "科特迪瓦"),
};
const NEG = (k) => KHUSUS[k] ?? n(...DN.map((x) => x.of(k)));
const ASAL = (k) => (k === "ID" ? n("Indonesia (diimpor kembali)", "Indonesia (re-imported)", "印度尼西亚(复进口)") : NEG(k));
const LAIN = n("Lainnya", "Others", "其他");
const bulat = (x, k = 1) => +x.toFixed(k);

/* Bagian terbesar (paling banyak lima) dan sisanya; sisa di bawah setengah persen tidak digambar. */
function bagian(pasangan, total, nama = NEG) {
  const atas = turun(pasangan, (x) => x[1]).filter((x) => x[1] >= total / 200).slice(0, 5), sisa = total - jumlah(atas, (x) => x[1]);
  const baris = atas.map(([k, v]) => ({ label: nama(k), v }));
  if (sisa >= total / 200) baris.push({ label: LAIN, v: bulat(sisa, 3) });
  return { baris, ringkas: { nilai: bulat(persen(atas[0][1], total)), nama: baris[0].label } };
}

/* UN Comtrade */
const C = (d, k) => I(d, "comtrade").data[k];
const mitra = (x, medan = "usd") => x.mitra.map((m) => [m.k, m[medan]]);
const hargaKg = (x) => (x.usd * 1000) / x.t; // juta USD dan ton menjadi USD per kg
function hargaAsal(x, { usd = 0, t = 0 }) {
  const baris = turun(x.mitra.filter((m) => m.usd >= usd && m.t >= t && m.t > 0).map((m) => ({ k: m.k, label: ASAL(m.k), v: bulat(hargaKg(m), 2) })));
  const c = baris.find((r) => r.k === "CN"), atas = baris.slice(0, 8); // delapan = yang muat di kartu ringkas
  if (!atas.includes(c)) atas[7] = c;
  return { baris: atas.map(({ label, v }) => ({ label, v })), ringkas: { nilai: c.v, nama: c.label } };
}
const NIKEL = {
  7202: n("Paduan besi, termasuk feronikel", "Ferro-alloys incl. ferronickel", "铁合金(含镍铁)"), 7501: n("Matte, produk antara", "Matte and intermediates", "镍锍及中间品"),
  7502: n("Nikel logam", "Unwrought nickel", "未锻轧镍"), 283324: n("Nikel sulfat", "Nickel sulphate", "硫酸镍"), 282540: n("Nikel oksida, hidroksida", "Nickel oxide, hydroxide", "镍氧化物和氢氧化物"),
};

/* Ember */
const ASEAN = ["BN", "KH", "ID", "LA", "MY", "MM", "PH", "SG", "TH", "TL", "VN"];
const KATEGORI = {
  surya: n("Surya", "Solar", "光伏"), baterai: n("Baterai", "Batteries", "电池"), ev: n("Kendaraan listrik", "Electric vehicles", "电动汽车"),
  jaringan: n("Peralatan jaringan", "Grid equipment", "电网设备"), angin: n("Turbin angin", "Wind", "风电"), termal: n("Pemanas, pendingin", "Heating, cooling", "供暖制冷"),
};
const KAWASAN = {
  Africa: n("Afrika", "Africa", "非洲"), Asia: n("Asia", "Asia", "亚洲"), Europe: n("Eropa", "Europe", "欧洲"), LatAm: n("Amerika Latin", "Latin America", "拉丁美洲"),
  MiddleEast: n("Timur Tengah", "Middle East", "中东"), NorthAmerica: n("Amerika Utara", "North America", "北美"), Oceania: n("Oseania", "Oceania", "大洋洲"),
};
const E = (d) => I(d, "ember");
const akhirE = (e) => e.tahun.length - 1;

/* USGS */
const U = (d, k) => I(d, "usgs").data[k];
const pangsa = (x, k) => persen(x.n[k], x.total);
const wafelUsgs = (d, k) => { const x = U(d, k); return bagian(Object.entries(x.n), x.total); };
const atasNegara = (x, ubah = (v) => v, maks = 8) => turun(Object.entries(x.n), (e) => e[1]).slice(0, maks).map(([k, v]) => ({ k, label: NEG(k), v: ubah(v) }));
const bersih = (baris) => baris.map(({ label, v }) => ({ label, v }));

const KONTROL = [
  [/^Export ban/, n("Larangan ekspor", "Export ban", "出口禁令")], [/^Temporary/, n("Larangan sementara", "Temporary ban", "临时禁令")],
  [/licensing/, n("Izin ekspor", "Export licence", "出口许可")], [/quota/, n("Kuota ekspor", "Export quota", "出口配额")],
];
const HARGA = {
  germanium: n("Germanium", "Germanium", "锗"), galium: n("Galium", "Gallium", "镓"), indium: n("Indium", "Indium", "铟"), telurium: n("Telurium", "Tellurium", "碲"), perak: n("Perak", "Silver", "银"),
  tembaga: n("Tembaga", "Copper", "铜"), bauksit: n("Bauksit", "Bauxite", "铝土矿"),
};

/* Bank Dunia */
const NEG3 = { IDN: "ID", VNM: "VN", THA: "TH", MYS: "MY", PHL: "PH", SGP: "SG", CHN: "CN", IND: "IN", KOR: "KR", JPN: "JP", USA: "US" };
const LPI = [
  ["CUST", n("Bea cukai", "Customs", "海关")], ["INFR", n("Infrastruktur", "Infrastructure", "基础设施")], ["ITRN", n("Pengiriman antarnegara", "Int'l shipments", "国际运输")],
  ["LOGS", n("Mutu jasa", "Service quality", "服务质量")], ["TRAC", n("Pelacakan", "Tracking", "货物追踪")], ["TIME", n("Ketepatan waktu", "Timeliness", "时效")],
];
const B = (d) => I(d, "bankdunia");

/* TKDN: ejaan pabrikan disatukan (PT, CV, Tbk, titik, dan huruf besar kecil diabaikan). */
const pabrik = (s) => s.toUpperCase().replace(/\b(PT|CV|TBK|UD)\b/g, "").replace(/[^A-Z0-9]/g, "");
const aktif = (d) => d["tkdn_produk.json"].baris.filter((r) => r.aktif);
const TKDN = {
  baterai: n("Baterai", "Batteries", "电池"), inverter: n("Inverter", "Inverters", "逆变器"), kabel: n("Kabel, perlengkapan", "Cables and fittings", "电缆及配件"),
  modul: n("Modul surya", "Solar modules", "光伏组件"), struktur: n("Struktur, tiang", "Structures, poles", "结构件与杆塔"), trafo: n("Trafo", "Transformers", "变压器"),
};

export const hitung = {
  "in-rp-silikon-asal": (d) => { const x = C(d, "M-280461-2025"); return bagian(mitra(x), x.usd); },
  "in-rp-wafer-asal": (d) => { const x = C(d, "M-381800-2025"); return bagian(mitra(x), x.usd); },
  "in-rp-kaca-asal": (d) => {
    const x = C(d, "M-700719-2025"), baris = turun(x.mitra.slice(0, 6).map((m) => ({ label: ASAL(m.k), v: bulat(m.usd) })));
    return { baris, ringkas: { nilai: bulat(persen(x.mitra[0].usd, x.usd)), nama: baris[0].label } };
  },
  "in-rp-sel-harga": (d) => hargaAsal(C(d, "M-854142-2025"), { usd: 1 }),
  "in-rp-modul-harga": (d) => hargaAsal(C(d, "M-854143-2025"), { t: 100 }),
  "in-rp-modul-porsi": (d) => {
    const lama = C(d, "M-854143-2024"), baru = C(d, "M-854143-2025"), cari = (x, k) => persen(x.mitra.find((m) => m.k === k)?.usd ?? 0, x.usd);
    const kode = [...new Set([...baru.mitra.slice(0, 5), ...lama.mitra.slice(0, 3)].map((m) => m.k))];
    const baris = turun(kode.map((k) => ({ label: ASAL(k), a: bulat(cari(lama, k)), b: bulat(cari(baru, k)) })), (r) => r.b);
    return { baris, kepA: tahunKe(2024), kepB: tahunKe(2025), ringkas: { nilai: bulat(cari(baru, "CN")), nama: NEG("CN") } };
  },
  "in-rp-menara-asal": (d) => { const x = C(d, "M-730820-2025"); return bagian(mitra(x), x.usd, ASAL); },
  "in-rp-trafo-asal": (d) => {
    const a = C(d, "M-850422-2025"), b = C(d, "M-850423-2025"), m = kelompok([...a.mitra, ...b.mitra], (r) => r.k);
    return bagian([...m].map(([k, v]) => [k, bulat(jumlah(v, (r) => r.usd), 4)]), a.usd + b.usd, ASAL);
  },
  "in-rp-baterai-harga": (d) => hargaAsal(C(d, "M-850760-2025"), { usd: 1 }),
  "in-rp-ekspor-impor-harga": (d) => {
    const baris = [["854142", n("Sel surya", "Solar cells", "太阳能电池片")], ["854143", n("Modul surya", "Solar modules", "光伏组件")], ["850760", n("Baterai litium-ion", "Lithium-ion batteries", "锂离子电池")], ["850440", n("Pengubah daya", "Power converters", "静止变流器")]]
      .map(([hs, label]) => ({ label, a: bulat(hargaKg(C(d, `M-${hs}-2025`)), 2), b: bulat(hargaKg(C(d, `X-${hs}-2025`)), 2) }));
    return { baris, kepA: n("Impor", "Imports", "进口"), kepB: n("Ekspor", "Exports", "出口"), ringkas: { nilai: baris[1].b, nama: baris[1].label } };
  },
  "in-rp-nikel-nilai-ton": (d) => {
    const baris = turun(Object.entries(NIKEL).map(([hs, label]) => { const x = C(d, `X-${hs}-2025`); return { label, v: Math.round((x.usd * 1e6) / x.t) }; }));
    const fe = baris.find((r) => r.label === NIKEL[7202]);
    return { baris, ringkas: { nilai: fe.v, nama: fe.label } };
  },
  "in-rp-nikel-tahap": (d) => {
    const hs = ["7202", "7501", "7502", "283324"];
    const baris = turun(hs.map((k) => ({ label: NIKEL[k], a: bulat(C(d, `X-${k}-2024`).usd / 1000, 2), b: bulat(C(d, `X-${k}-2025`).usd / 1000, 2) })), (r) => r.b);
    return { baris, kepA: tahunKe(2024), kepB: tahunKe(2025), ringkas: { nilai: bulat(jumlah(hs, (k) => C(d, `X-${k}-2025`).usd) / 1000, 2) } };
  },
  "in-rp-nikel-tujuan": (d) => {
    const semua = Object.keys(NIKEL).map((k) => C(d, `X-${k}-2025`)), m = kelompok(semua.flatMap((x) => x.mitra), (r) => r.k);
    return bagian([...m].map(([k, v]) => [k, bulat(jumlah(v, (r) => r.usd), 3)]), jumlah(semua, (x) => x.usd));
  },
  "in-rp-modul-tujuan": (d) => { const x = C(d, "X-854143-2025"); return bagian(mitra(x), x.usd); },
  "in-rp-baterai-tujuan": (d) => { const x = C(d, "X-850760-2025"); return bagian(mitra(x), x.usd); },

  "in-rp-cn-ri-tahun": (d) => { const e = E(d), v = e.area.ID.semua; return { baris: e.tahun.map((t, i) => ({ label: String(t), v: Math.round(v[i]) })), ringkas: { nilai: Math.round(v.at(-1)), nama: tahunKe(e.tahun.at(-1)) } }; },
  "in-rp-cn-ri-teknologi": (d) => {
    const e = E(d), i = akhirE(e), baris = turun(Object.entries(KATEGORI).map(([k, label]) => ({ label, v: bulat(e.area.ID[k][i]) })));
    return { baris, ringkas: { nilai: baris[0].v, nama: baris[0].label } };
  },
  "in-rp-asean-surya": (d) => {
    const e = E(d), i = akhirE(e), baris = turun(ASEAN.map((k) => ({ label: NEG(k), v: bulat(e.area[k].surya[i]) })));
    return { baris, ringkas: { nilai: baris[0].v, nama: baris[0].label } };
  },
  "in-rp-asean-jaringan": (d) => {
    const e = E(d), i = akhirE(e), atas = turun(ASEAN, (k) => e.area[k].jaringan[i]).slice(0, 5);
    return { baris: e.tahun.map((t, j) => ({ label: String(t), ...Object.fromEntries(atas.map((k) => [k, Math.round(e.area[k].jaringan[j])])) })), seri: atas.map((k) => ({ k, nama: NEG(k) })), ringkas: { nilai: Math.round(jumlah(ASEAN, (k) => e.area[k].jaringan[i])), nama: tahunKe(e.tahun[i]) } };
  },
  "in-rp-kawasan-baterai": (d) => {
    const e = E(d), i = akhirE(e), awal = e.tahun.indexOf(2021);
    const baris = turun(Object.entries(KAWASAN).map(([k, label]) => ({ label, v: bulat(e.area[k].baterai[i] / e.area[k].baterai[awal]) })));
    return { baris, ringkas: { nilai: baris[0].v, nama: baris[0].label } };
  },
  "in-rp-porsi-asean": (d) => {
    const e = E(d), seri = ["surya", "baterai", "ev", "jaringan"];
    const baris = e.tahun.map((t, i) => ({ label: String(t), ...Object.fromEntries(seri.map((k) => [k, bulat(persen(e.area.ID[k][i], jumlah(ASEAN, (a) => e.area[a][k][i])))])) }));
    return { baris, seri: seri.map((k) => ({ k, nama: KATEGORI[k] })), ringkas: { nilai: baris.at(-1).surya, nama: KATEGORI.surya } };
  },

  "in-rp-lpi-komponen": (d) => {
    const L = B(d).lpi, negara = ["IDN", "VNM", "THA", "MYS", "PHL", "SGP"];
    const selisih = LPI.map(([k, nama]) => ({ nama, v: jumlah(["VNM", "THA", "MYS"], (c) => L[k][c][2022]) / 3 - L[k].IDN[2022] }));
    const jauh = turun(selisih)[0];
    return { baris: negara.map((c) => ({ label: NEG(NEG3[c]), ...Object.fromEntries(LPI.map(([k]) => [k, L[k][c][2022]])) })), kolom: LPI.map(([k, judul]) => ({ k, judul, d: 1 })), ringkas: { nilai: bulat(jauh.v, 2), nama: jauh.nama } };
  },
  "in-rp-lpi-tren": (d) => {
    const L = B(d).lpi.OVRL, negara = ["IDN", "VNM", "THA", "MYS", "PHL"];
    const baris = Object.keys(L.IDN).toSorted().map((t) => ({ label: t, ...Object.fromEntries(negara.map((c) => [c, L[c][t] ?? null])) }));
    return { baris, seri: negara.map((c) => ({ k: c, nama: NEG(NEG3[c]) })), ringkas: { nilai: baris.at(-1).IDN, nama: tahunKe(+baris.at(-1).label) } };
  },
  "in-rp-tarif": (d) => {
    const T = B(d).tarif, t = Object.keys(T.IDN).toSorted().at(-1);
    const baris = turun(Object.entries(T).filter(([, v]) => v[t] !== undefined).map(([c, v]) => ({ label: NEG(NEG3[c]), v: v[t] })));
    return { baris, ringkas: { nilai: T.IDN[t], nama: NEG("ID") } };
  },

  "in-rp-nikel-umur": (d) => {
    const c = U(d, "nikel_cad"), p = U(d, "nikel"), baris = turun(Object.keys(p.n).filter((k) => c.n[k]).map((k) => ({ label: NEG(k), v: bulat(c.n[k] / p.n[k]) })));
    return { baris, ringkas: { nilai: bulat(c.n.ID / p.n.ID), nama: NEG("ID") } };
  },
  "in-rp-kobalt": (d) => {
    const x = U(d, "kobalt"), urut = turun(Object.keys(x.n), (k) => x.n[k]);
    return { baris: bersih(atasNegara(x)), ringkas: { nilai: urut.indexOf("ID") + 1, nama: NEG("ID") } };
  },
  "in-rp-tembaga": (d) => {
    const a = U(d, "tembaga"), b = U(d, "tembaga_murni");
    const baris = ["CL", "CD", "PE", "CN", "RU", "ZM", "ID", "US"].map((k) => ({ label: NEG(k), a: a.n[k], b: b.n[k] }));
    return { baris, kepA: n("Tambang", "Mine", "矿山"), kepB: n("Kilang", "Refinery", "精炼"), ringkas: { nilai: bulat(persen(b.n.ID, a.n.ID)), nama: NEG("ID") } };
  },
  "in-rp-bauksit": (d) => {
    const c = U(d, "bauksit_cad"), a = U(d, "alumina"), kode = turun(Object.keys(c.n).filter((k) => a.n[k]), (k) => c.n[k]).slice(0, 8);
    return { baris: kode.map((k) => ({ label: NEG(k), a: bulat(pangsa(c, k)), b: bulat(pangsa(a, k)) })), kepA: n("Cadangan bauksit", "Bauxite reserves", "铝土矿储量"), kepB: n("Produksi alumina", "Alumina output", "氧化铝产量"), ringkas: { nilai: bulat(pangsa(a, "ID")), nama: NEG("ID") } };
  },
  "in-rp-silikon-logam": (d) => wafelUsgs(d, "silikon"),
  "in-rp-grafit": (d) => wafelUsgs(d, "grafit"),
  "in-rp-litium": (d) => {
    const p = U(d, "litium"), c = U(d, "litium_cad"), baris = turun(Object.keys(p.n).filter((k) => c.n[k]).map((k) => ({ label: NEG(k), a: bulat(pangsa(p, k)), b: bulat(pangsa(c, k)) })), (r) => r.a).slice(0, 7);
    return { baris, kepA: n("Produksi", "Production", "产量"), kepB: n("Cadangan", "Reserves", "储量"), ringkas: { nilai: baris[0].a, nama: baris[0].label } };
  },
  "in-rp-tanah-jarang": (d) => wafelUsgs(d, "tanah_jarang"),
  "in-rp-perak": (d) => { const baris = atasNegara(U(d, "perak")); return { baris: bersih(baris), ringkas: { nilai: bulat(pangsa(U(d, "perak"), baris[0].k)), nama: baris[0].label } }; },
  "in-rp-galium": (d) => ({ ...wafelUsgs(d, "galium"), ringkas: { nilai: bulat(100 - pangsa(U(d, "galium"), "CN")) } }),
  "in-rp-mangan": (d) => { const x = U(d, "mangan"), baris = atasNegara(x); return { baris: bersih(baris), ringkas: { nilai: bulat(pangsa(x, baris[0].k)), nama: baris[0].label } }; },
  "in-rp-timah": (d) => { const x = U(d, "timah"), h = bagian(Object.entries(x.n), x.total); return { ...h, ringkas: { nilai: bulat(pangsa(x, "ID")), nama: NEG("ID") } }; },
  "in-rp-larangan": (d) => {
    const L = I(d, "usgs").larangan, baris = turun(KONTROL.map(([re, label]) => ({ label, v: L.filter(([, j]) => re.test(j)).length })));
    return { baris, ringkas: { nilai: new Set(L.map(([negara]) => negara)).size } };
  },
  "in-rp-harga-mineral": (d) => {
    const baris = turun(I(d, "usgs").harga.filter((r) => r.per_tahun > 0 && HARGA[r.k]).map((r) => ({ label: HARGA[r.k], v: r.per_tahun })));
    return { baris, ringkas: { nilai: baris[0].v, nama: baris[0].label } };
  },

  "in-rp-tkdn-pusat": (d) => {
    const baris = turun([...kelompok(aktif(d), (r) => r.kategori)].flatMap(([k, a]) => {
      const m = kelompok(a, (r) => pabrik(r.pabrikan));
      return m.size < 5 ? [] : [{ label: TKDN[k], v: bulat(persen(jumlah(turun([...m.values()], (v) => v.length).slice(0, 3), (v) => v.length), a.length)) }];
    }));
    return { baris, ringkas: { nilai: baris[0].v, nama: baris[0].label } };
  },
  "in-rp-tkdn-provinsi": (d) => {
    const m = kelompok(aktif(d), (r) => r.provinsi), kat = ["modul", "baterai", "inverter", "trafo", "kabel"];
    const baris = turun([...m], ([, a]) => a.length).slice(0, 10).map(([p, a]) => ({ label: p, jml: a.length, ...Object.fromEntries(kat.map((k) => { const v = a.filter((r) => r.kategori === k).map((r) => r.tkdn_persen).filter(Number.isFinite); return [k, v.length ? Math.max(...v) : null]; })) }));
    return { baris, kolom: [{ k: "jml", judul: n("Sertifikat aktif", "Active certificates", "有效认证") }, ...kat.map((k) => ({ k, judul: TKDN[k], d: 1 }))], ringkas: { nilai: m.size } };
  },
};

/* Kartu rekomendasi 50 (data dari scripts/pipa/informasi/rek_teknologi.mjs). Hanya total nasional dan tiga provinsi teratas. */
const rk50 = (d, jenis) => d["informasi/rek-50-neraca-mineral.json"].baris.filter((r) => r.jenis === jenis);
const RK50 = { Nikel: n("Nikel", "Nickel", "镍"), Tembaga: n("Tembaga", "Copper", "铜"), Kobal: n("Kobal", "Cobalt", "钴"), Bauksit: n("Bauksit (alumina)", "Bauxite (alumina)", "铝土矿（氧化铝）"), Timah: n("Timah", "Tin", "锡"), "Logam tanah jarang": n("Logam tanah jarang", "Rare earths", "稀土") };
hitung["rk50-neraca-mineral"] = (d) => {
  const a = rk50(d, "nasional"), juta = (t) => (t === null ? null : t / 1e6);
  const baris = turun(a.map((r) => ({ label: RK50[r.komoditas], sd: juta(r.sumber_daya_t), cad: juta(r.cadangan_t) })), (r) => r.sd);
  return { baris, kolom: [{ k: "sd", judul: n("Sumber daya, juta ton", "Resources, million tonnes", "资源量（百万吨）"), d: 2 }, { k: "cad", judul: n("Cadangan, juta ton", "Reserves, million tonnes", "储量（百万吨）"), d: 2 }], ringkas: { nilai: juta(a.find((r) => r.komoditas === "Nikel").cadangan_t), nama: RK50.Nikel } };
};
const rk50Porsi = (d, mineral, ukuran) => {
  const total = rk50(d, "nasional").find((r) => r.komoditas === mineral)[ukuran + "_t"];
  return rk50(d, "provinsi_teratas").filter((r) => r.komoditas === mineral && r.ukuran === ukuran).map((r) => ({ label: r.provinsi, v: (r.nilai_t / total) * 100 }));
};
hitung["rk50-provinsi-teratas"] = (d, p) => {
  const mineral = RK50[p.mineral] ? p.mineral : "Nikel", baris = rk50Porsi(d, mineral, "sumber_daya");
  return { baris, ringkas: { nilai: jumlah(baris, (r) => r.v), nama: RK50[mineral] } };
};
hitung["rk50-cadangan-terpusat"] = (d) => {
  const baris = turun(Object.keys(RK50).flatMap((m) => rk50Porsi(d, m, "cadangan").slice(0, 1).map((r) => ({ label: n(`${RK50[m].id}: ${r.label}`, `${RK50[m].en}: ${r.label}`, `${RK50[m].zh}：${r.label}`), v: r.v }))));
  return { baris, ringkas: { nilai: baris[0].v, nama: baris[0].label } };
};
