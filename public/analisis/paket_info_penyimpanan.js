/* Kartu info tema penyimpanan. Panduan: docs/perencanaan/RUANG-ANALISIS.md. */
import { n, PROV, median, jumlah, bagi, persen, turun } from "./alat.js";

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
