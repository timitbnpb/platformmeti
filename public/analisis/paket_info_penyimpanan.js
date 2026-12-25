/* Kartu info tema penyimpanan. Panduan: docs/perencanaan/RUANG-ANALISIS.md. */
import { n, tahunKe, PROV, median, jumlah, bagi, persen, turun } from "./alat.js";

const ATB = "informasi/penyimpanan-atb.json", EIA = "informasi/penyimpanan-eia.json", IRENA = "informasi/penyimpanan-irena.json";
/* Asumsi hitungan sendiri; disebut di metode tiap kartu. */
const DOD = 0.9, EFISIENSI = 0.9, PORSI_MALAM = 0.5, JAM_PS = 6;
const jam = (j) => n(`${j} jam`, `${j} hours`, `${j}小时`);
const NEG = { AUS: n("Australia", "Australia", "澳大利亚"), CHL: n("Chile", "Chile", "智利"), CHN: n("Tiongkok", "China", "中国"), DEU: n("Jerman", "Germany", "德国"), GRC: n("Yunani", "Greece", "希腊"), IND: n("India", "India", "印度"), ITA: n("Italia", "Italy", "意大利"), JPN: n("Jepang", "Japan", "日本"), PHL: n("Filipina", "Philippines", "菲律宾"), ZAF: n("Afrika Selatan", "South Africa", "南非"), ESP: n("Spanyol", "Spain", "西班牙"), THA: n("Thailand", "Thailand", "泰国"), USA: n("Amerika Serikat", "United States", "美国") };
const b1 = (x, k = 1) => +x.toFixed(k);
const simpanan = (d) => d["ruptl.json"].baris.filter((x) => x.teknologi === "penyimpanan");
const mwSemua = (a) => jumlah(a, (x) => x.kapasitas_mw);
const pompaAda = (d) => d[IRENA].negara.filter((x) => x.t2025.pompa > 0);

export const hitung = {
  "simpan-ruptl-pengembang": (d) => {
    const s = simpanan(d), nama = { PLN: "PLN", "SH-PLN": n("Anak usaha PLN", "PLN subsidiary", "PLN子公司"), IPP: n("Swasta (IPP)", "Private (IPP)", "民营（IPP）") };
    const baris = [["IPP", nama.IPP], ["PLN", nama.PLN], ["SH-PLN", nama["SH-PLN"]], [null, n("Tak dinyatakan", "Not stated", "未注明")]]
      .map(([k, label]) => ({ label, v: b1(mwSemua(s.filter((x) => (x.pengembang_status ?? null) === k))) })).filter((r) => r.v > 0);
    return { baris, ringkas: { nilai: persen(baris[0].v, mwSemua(s)) } };
  },
  "simpan-vs-beban": (d) => {
    const baris = turun(d["sistem_pln.json"].baris.filter((x) => x.riset?.penyimpanan_ruptl_mw > 0 && x.beban_puncak_mw?.length)
      .map((x) => ({ label: x.singkat, v: b1(persen(x.riset.penyimpanan_ruptl_mw, x.beban_puncak_mw.at(-1))) })));
    return { baris, ringkas: { nilai: baris[0].v, nama: baris[0].label } };
  },
  "simpan-pompa-energi": (d) => {
    const p = d["jaringan_modul.json"].penyimpanan.ps_ruptl_mw;
    let mw = 0;
    const baris = Object.entries(p.tahun).map(([t, v]) => { mw += v; return { label: t, v: b1((mw * JAM_PS) / 1000, 2) }; });
    return { baris, ringkas: { nilai: (mw * JAM_PS) / 1000 } };
  },
  "simpan-atap-malam": (d) => {
    const p = d["plts_atap_hitung.json"], sisa = 1 - p.asumsi.rumah.pakai_sendiri_persen.nilai / 100;
    const baris = turun(p.provinsi.filter((x) => x.pvout_kwh_per_kwp_tahun > 0).map((x) => ({ label: PROV[x.kode], v: b1(((x.pvout_kwh_per_kwp_tahun / 365) * sisa) / DOD, 2) })));
    return { baris, ringkas: { nilai: median(baris.map((r) => r.v)) } };
  },
  "simpan-ganti-pltd": (d) => {
    const semua = d["dedieselisasi.json"].baris.filter((x) => x.pltd_gwh > 0).map((x) => ({ label: PROV[x.kode], v: Math.round((x.pltd_gwh * 1000 * PORSI_MALAM) / 365 / DOD / EFISIENSI) }));
    return { baris: turun(semua).slice(0, 12), ringkas: { nilai: jumlah(semua, (r) => r.v) / 1000 } };
  },
  "simpan-pak-ke-sistem": (d) => {
    const titik = (id) => d["harga_komponen.json"].deret.find((x) => x.id === id).titik.find((t) => t.x === 2024).y;
    const pak = titik("pack"), sistem = titik("sistem-baterai");
    return { baris: [{ label: n("Paket baterai", "Battery pack", "电池包"), v: pak, total: true }, { label: n("Di luar paket", "Beyond the pack", "电池包以外"), v: sistem - pak }, { label: n("Proyek terpasang", "Installed project", "并网项目"), v: sistem, total: true }], ringkas: { nilai: persen(sistem - pak, sistem) } };
  },
  "simpan-biaya-durasi": (d) => {
    const baris = d[ATB].jaringan.map((x) => ({ label: jam(x.jam), v: Math.round(x.capex / x.jam) }));
    return { baris, ringkas: { nilai: persen(baris[0].v - baris.at(-1).v, baris[0].v) } };
  },
  "simpan-lintasan-biaya": (d) => {
    const l = d[ATB].lintasan, t2030 = l.find((x) => x.th === 2030);
    return { baris: l.map((x) => ({ label: String(x.th), cepat: x.cepat, sedang: x.sedang, lambat: x.lambat })), seri: [{ k: "cepat", nama: n("Turun cepat", "Fast decline", "快速下降") }, { k: "sedang", nama: n("Sedang", "Moderate", "中等") }, { k: "lambat", nama: n("Lambat", "Slow", "缓慢") }], ringkas: { nilai: persen(l[0].sedang - t2030.sedang, l[0].sedang) } };
  },
  "simpan-biaya-skala": (d) => {
    const s = d[ATB].skala;
    return { baris: [{ label: n("Rumah", "Home", "户用"), v: s.rumah }, { label: n("Gedung usaha", "Commercial building", "工商业"), v: s.gedung }, { label: n("Jaringan", "Grid scale", "电网级"), v: s.jaringan }], ringkas: { nilai: s.rumah / s.jaringan } };
  },
  "simpan-perawatan": (d) => {
    const x = d[ATB].jaringan;
    return { baris: x.map((r) => ({ label: jam(r.jam), v: r.om })), ringkas: { nilai: x.find((r) => r.jam === 4).om } };
  },
  "simpan-porsi-sambungan": (d) => {
    const baris = d[ATB].jaringan.map((r) => ({ label: jam(r.jam), v: b1(persen(r.sambung, r.capex)) }));
    return { baris, ringkas: { nilai: baris[1].v } };
  },
  "simpan-pompa-kelas": (d) => {
    const p = d[ATB].psh;
    return { baris: p.map((r) => ({ label: String(r.kelas), v: r.capex })), ringkas: { nilai: p.at(-1).capex / p[0].capex } };
  },
  "simpan-pompa-vs-baterai": (d) => {
    const p = d[ATB].psh, bat = d[ATB].jaringan.find((r) => r.jam === 10).capex;
    return { baris: [{ label: n("Baterai 10 jam", "10-hour battery", "10小时电池"), v: bat }, { label: n("Dua waduk baru, kelas termahal", "Two new reservoirs, priciest class", "两座新水库最贵等级"), v: p.at(-1).capex }, { label: n("Dua waduk baru, kelas tengah", "Two new reservoirs, middle class", "两座新水库中间等级"), v: p[7].capex }, { label: n("Dua waduk baru, kelas termurah", "Two new reservoirs, cheapest class", "两座新水库最便宜等级"), v: p[0].capex }], ringkas: { nilai: bat - p[0].capex } };
  },
  "simpan-as-pemilik": (d) => {
    const m = d[EIA].milik, total = jumlah(Object.values(m));
    return { baris: [{ label: n("Produsen listrik swasta", "Independent producers", "独立发电商"), v: m.swasta }, { label: n("Utilitas", "Utilities", "公用事业公司"), v: m.utilitas }, { label: n("Komersial, industri", "Commercial and industrial", "工商业用户"), v: b1(m.komersial + m.industri) }], ringkas: { nilai: persen(m.swasta, total) } };
  },
  "simpan-as-durasi": (d) => {
    const baris = d[EIA].durasi.map((r) => ({ label: r.sampai === null ? `≥${r.dari} MW` : r.dari === 0 ? `<${r.sampai} MW` : `${r.dari}-${r.sampai} MW`, a: r.p10, b: r.p90, t: r.med }));
    return { baris, tengahNama: n("Median", "Median", "中位数"), ringkas: { nilai: baris.at(-1).t } };
  },
  "simpan-as-tempel": (d) => {
    const t = d[EIA].tempel, nama = { sendiri: n("Berdiri sendiri", "Stand-alone", "独立储能"), surya: n("Bersama surya", "With solar", "配太阳能"), gas: n("Bersama gas", "With gas", "配燃气"), angin: n("Bersama angin", "With wind", "配风电"), campuran: n("Bersama beberapa sumber", "With several sources", "配多种电源"), lain: n("Bersama sumber lain", "With another source", "配其他电源") };
    const baris = turun(Object.entries(t).map(([k, v]) => ({ label: nama[k], v })));
    return { baris, ringkas: { nilai: persen(t.surya, jumlah(Object.values(t))) } };
  },
  "simpan-as-antrean": (d) => {
    const t = d[EIA].tahap, urut = [["P", n("Pra-pengajuan izin", "No permit filed yet", "尚未申请许可")], ["L", n("Menunggu izin", "Permits pending", "许可待批")], ["T", n("Izin terbit, pra-konstruksi", "Approved, not started", "已获批未开工")], ["U", n("Konstruksi di bawah separuh", "Under half built", "在建不足一半")], ["V", n("Konstruksi di atas separuh", "More than half built", "在建过半")], ["TS", n("Selesai, menunggu operasi", "Built, not yet operating", "建成待投运")]];
    return { baris: urut.map(([k, label]) => ({ label, v: t[k] ?? 0 })), ringkas: { nilai: jumlah(Object.values(t)) / d[EIA].total.mw } };
  },
  "simpan-as-jadwal": (d) => {
    const baris = Object.entries(d[EIA].jadwal).map(([t, v]) => ({ label: t, v }));
    return { baris, ringkas: { nilai: jumlah(baris.filter((r) => r.label <= "2027"), (r) => r.v) } };
  },
  "simpan-pompa-negara": (d) => {
    const ada = pompaAda(d).filter((x) => x.t2015.pompa > 0), c = ada.find((x) => x.kode === "CHN");
    return { baris: turun(ada, (x) => x.t2025.pompa).map((x) => ({ label: NEG[x.kode], a: x.t2015.pompa / 1000, b: x.t2025.pompa / 1000 })), kepA: "2015", kepB: "2025", ringkas: { nilai: c.t2025.pompa / c.t2015.pompa, nama: NEG.CHN } };
  },
  "simpan-pompa-dan-surya": (d) => {
    const baris = turun(pompaAda(d).map((x) => { const t = x.t2025, total = t.fosil + t.terbarukan; return { label: NEG[x.kode], a: b1(persen(t.surya, total)), b: b1(persen(t.pompa, total)) }; }), (r) => r.a);
    return { baris, kepA: n("Porsi surya", "Solar share", "太阳能占比"), kepB: n("Porsi pumped storage murni", "Pure pumped storage share", "纯抽水蓄能占比"), ringkas: { nilai: median(baris.map((r) => r.b)) } };
  },
};

/* ---------- gelombang lanjutan ---------- */
const LE = "informasi/penyimpanan-lanjutan-eia.json", LA = "informasi/penyimpanan-lanjutan-atb.json";
const NB = {
  AZ: n("Arizona", "Arizona", "亚利桑那"), CA: n("California", "California", "加利福尼亚"), CO: n("Colorado", "Colorado", "科罗拉多"), FL: n("Florida", "Florida", "佛罗里达"), GA: n("Georgia", "Georgia", "佐治亚"), HI: n("Hawaii", "Hawaii", "夏威夷"),
  IL: n("Illinois", "Illinois", "伊利诺伊"), IN: n("Indiana", "Indiana", "印第安纳"), MA: n("Massachusetts", "Massachusetts", "马萨诸塞"), NC: n("North Carolina", "North Carolina", "北卡罗来纳"), NM: n("New Mexico", "New Mexico", "新墨西哥"),
  NV: n("Nevada", "Nevada", "内华达"), NY: n("New York", "New York", "纽约"), OH: n("Ohio", "Ohio", "俄亥俄"), OR: n("Oregon", "Oregon", "俄勒冈"), TX: n("Texas", "Texas", "得克萨斯"), UT: n("Utah", "Utah", "犹他"), VA: n("Virginia", "Virginia", "弗吉尼亚"), WA: n("Washington", "Washington", "华盛顿州"), WI: n("Wisconsin", "Wisconsin", "威斯康星"),
};
const teratas = (baris) => ({ baris, ringkas: { nilai: baris[0].v, nama: baris[0].label } });
const tahunan = (a, f) => a.map((r) => ({ label: String(r.t), ...f(r) }));
const BUKAN = {
  "Hydroelectric Pumped Storage": n("Pumped storage", "Pumped storage", "抽水蓄能"), "Solar Thermal with Energy Storage": n("Surya termal simpan panas", "Solar thermal with storage", "带储热的光热"),
  "Natural Gas with Compressed Air Storage": n("Udara bertekanan (dibantu gas)", "Compressed air with gas", "燃气辅助压缩空气"), Flywheels: n("Roda gila", "Flywheels", "飞轮"),
};
const KIMIA = { litium: n("Litium-ion", "Lithium-ion", "锂离子"), natrium: n("Natrium", "Sodium", "钠基"), nikel: n("Nikel", "Nickel", "镍基"), timbal: n("Timbal-asam", "Lead-acid", "铅酸"), aliran: n("Baterai alir", "Flow battery", "液流电池"), lain: n("Lainnya", "Other", "其他") };

Object.assign(hitung, {
  "simpan-as-wilayah": (d) => {
    const baris = turun(d[LE].bagian, (r) => r.mwh).slice(0, 8).map((r) => ({ label: NB[r.k], gwh: b1(r.mwh / 1000), gw: b1(r.mw / 1000) }));
    return { baris, kolom: [{ k: "gwh", judul: n("Energi (GWh)", "Energy (GWh)", "能量(GWh)"), d: 1 }, { k: "gw", judul: n("Daya (GW)", "Power (GW)", "功率(GW)"), d: 1 }], ringkas: { nilai: baris[0].gwh, nama: baris[0].label } };
  },
  "simpan-as-antre-banding": (d) => teratas(turun(d[LE].bagian.filter((r) => r.mw >= 200).map((r) => ({ label: NB[r.k], v: b1(r.antre / r.mw) })))),
  "simpan-as-per-surya": (d) => teratas(turun(d[LE].bagian.filter((r) => r.surya >= 2000).map((r) => ({ label: NB[r.k], v: Math.round((r.mw * 1000) / r.surya) }))).slice(0, 12)),
  "simpan-as-bukan-baterai": (d) => {
    const baris = turun(d[LE].lain.map((r) => ({ label: BUKAN[r.k] ?? r.k, v: r.mw })));
    return { baris, ringkas: { nilai: persen(baris[0].v, jumlah(baris, (r) => r.v)) } };
  },
  "simpan-as-kimia": (d) => {
    const k = d[LE].kimia, baris = turun(k.map((r) => ({ label: KIMIA[r.k], v: r.mw })));
    return { baris, ringkas: { nilai: persen(baris[0].v, jumlah(k, (r) => r.mw)) } };
  },
  "simpan-as-banyak-tugas": (d) => {
    const a = d[LE].banyak, total = jumlah(a, (r) => r.mw);
    const label = (k) => (k === "4+" ? n("4 tugas ke atas", "4 services or more", "4项及以上") : n(`${k} tugas`, `${k} services`, `${k}项`));
    return { baris: a.map((r) => ({ label: label(r.k), v: b1(r.mw / 1000, 2) })), ringkas: { nilai: persen(jumlah(a.filter((r) => !["0", "1"].includes(r.k)), (r) => r.mw), total) } };
  },
  "simpan-as-tugas-tahun": (d) => {
    const a = d[LE].tahun;
    return { baris: tahunan(a, (r) => ({ f: r.frekuensi, j: r.arbitrase })), seri: [{ k: "f", nama: n("Pengaturan frekuensi", "Frequency regulation", "调频") }, { k: "j", nama: n("Jual beli energi (arbitrase)", "Energy arbitrage", "能量套利") }], ringkas: { nilai: a.at(-1).frekuensi } };
  },
  "simpan-as-sambung": (d) => {
    const s = d[LE].sambung;
    const baris = [["ac", n("Sisi AC", "AC coupled", "交流耦合")], ["dc", n("Sisi DC", "DC coupled", "直流耦合")], ["dcketat", n("DC erat", "DC tightly coupled", "紧密直流耦合")], ["mandiri", n("Mandiri", "Independent", "独立")]].map(([k, label]) => ({ label, v: s[k] }));
    return { baris, ringkas: { nilai: persen(s.ac, jumlah(Object.values(s))) } };
  },
  "simpan-as-rasio-surya": (d) => {
    const a = d[LE].rasio;
    return { baris: tahunan(a, (r) => ({ v: r.median })), ringkas: { nilai: a.at(-1).median } };
  },
  "simpan-as-wadah": (d) => {
    const w = d[LE].wadah, nama = { CS: n("Kontainer tetap", "Stationary container", "固定式集装箱"), CT: n("Kontainer portabel", "Transportable container", "移动式集装箱"), BL: n("Di dalam gedung", "Inside a building", "建筑物内"), OT: n("Lainnya", "Other", "其他") };
    const isi = Object.entries(w).filter(([k]) => nama[k]);
    return { baris: turun(isi.map(([k, v]) => ({ label: nama[k], v }))), ringkas: { nilai: persen(w.CS, jumlah(isi, (x) => x[1])) } };
  },
  "simpan-as-besar": (d) => {
    const a = d[LE].besar;
    return { baris: tahunan(a, (r) => ({ v: r.median })), ringkas: { nilai: a.at(-1).median } };
  },
  "simpan-vs-turbin-gas": (d) => {
    const g = d[LA].gas;
    return { baris: tahunan(g, (r) => ({ baterai: r.baterai, turbin: r.turbin })), seri: [{ k: "baterai", nama: n("Baterai 4 jam", "4-hour battery", "4小时电池") }, { k: "turbin", nama: n("Turbin gas pemuncak", "Gas peaker", "燃气调峰机组") }], ringkas: { nilai: g[0].baterai - g[0].turbin, nama: tahunKe(g[0].t) } };
  },
  "simpan-hidro-jenis": (d) => {
    const baris = turun(d[IRENA].negara.filter((x) => x.t2025.pompa > 0 || x.t2025.campuran > 0).map((x) => {
      const t = x.t2025, biasa = t.hidro - (t.campuran ?? 0), total = t.hidro + (t.pompa ?? 0), p = (v) => (v == null ? null : b1(persen(v, total)));
      return { label: NEG[x.kode], m: p(t.pompa), c: p(t.campuran), h: p(biasa) };
    }), (r) => (r.m ?? 0) + (r.c ?? 0));
    const th = baris.find((r) => r.label === NEG.THA);
    return { baris, seri: [{ k: "m", nama: n("Pumped storage murni", "Pure pumped storage", "纯抽水蓄能") }, { k: "c", nama: n("PLTA campuran", "Mixed hydro", "混合式水电") }, { k: "h", nama: n("Hidro biasa", "Conventional hydro", "常规水电") }], ringkas: { nilai: b1(th.m + th.c), nama: NEG.THA } };
  },
});

/* Potensi pumped hydro di luar sungai (rekomendasi 45). Data: scripts/pipa/informasi/rek_sistem.mjs. */
const R45 = "informasi/rek-45-pompa.json";
const WIL45 = { Sumatera: n("Sumatera", "Sumatra", "苏门答腊"), Jawa: n("Jawa", "Java", "爪哇"), "Bali Nusa Tenggara": n("Bali, Nusa Tenggara", "Bali, Nusa Tenggara", "巴厘与努沙登加拉"), Kalimantan: n("Kalimantan", "Kalimantan", "加里曼丹"), Sulawesi: n("Sulawesi", "Sulawesi", "苏拉威西"), Maluku: n("Maluku", "Maluku", "马鲁古"), "Maluku Papua": n("Maluku, Papua", "Maluku, Papua", "马鲁古与巴布亚"), Papua: n("Papua", "Papua", "巴布亚"), Indonesia: n("Indonesia", "Indonesia", "印度尼西亚") };

Object.assign(hitung, {
  "rk45-cukup": (d) => {
    const w = d[R45].baris.filter((r) => r.jenis === "wilayah_vs_2050"), id = w.find((r) => r.wilayah === "Indonesia");
    return { baris: w.filter((r) => r !== id).map((r) => ({ label: WIL45[r.wilayah], a: r.kebutuhan_2050_twh, b: r.tersedia_ab_twh })), kepA: n("Kebutuhan 2050 (batas atas)", "2050 need (upper bound)", "2050需求(上限)"), kepB: n("Potensi kelas A, B", "Class A and B potential", "A、B级潜力"), ringkas: { nilai: id.rasio } };
  },
  "rk45-provinsi": (d) => {
    const baris = d[R45].baris.filter((r) => r.jenis === "provinsi").map((r) => ({ label: r.wilayah, v: r.tersedia_ab_twh }));
    const u = baris.toSorted((a, z) => z.v - a.v);
    return { baris: u, ringkas: { nilai: u[0].v, nama: u[0].label } };
  },
  "rk45-ukuran": (d) => {
    const s = d[R45].baris.filter((r) => r.jenis === "situs_per_ukuran"), ukuran = [5, 15, 50, 150];
    const kolom = ukuran.map((u) => ({ k: `u${u}`, judul: n(`Situs ${u} GWh`, `${u} GWh sites`, `${u} GWh 站点`), d: 0 }));
    const baris = [...new Set(s.map((r) => r.wilayah))].filter((w) => w !== "Indonesia").map((w) => ({ label: WIL45[w], ...Object.fromEntries(ukuran.map((u) => [`u${u}`, s.find((r) => r.wilayah === w && r.ukuran_gwh === u).jumlah_situs_ab])) }));
    return { baris: baris.toSorted((a, z) => z.u150 - a.u150), kolom, ringkas: { nilai: jumlah(s.filter((r) => r.wilayah === "Indonesia"), (r) => r.jumlah_situs_ab) } };
  },
});
