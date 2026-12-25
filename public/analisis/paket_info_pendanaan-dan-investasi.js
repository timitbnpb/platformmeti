/* Kartu info tema pendanaan-dan-investasi. Panduan: docs/perencanaan/RUANG-ANALISIS.md. */
import { PROV, TEK, n, tahunKe, jumlah, turun, kelompok, persen, median, multinegara } from "./alat.js";
import { KURS_USD_IDR } from "../inti/kurs.js";

const G = (d) => d["informasi/pendanaan-dan-investasi-gcf.json"];
const R = (d) => d["informasi/pendanaan-dan-investasi-irena.json"];
const W = (d) => d["informasi/pendanaan-dan-investasi-bankdunia.json"];
const PPI = (d) => d["global/pembiayaan_luar.json"].baris.filter((x) => x.sumber_data === "ppi");
const AID = (d) => d["global/pembiayaan_luar.json"].baris.filter((x) => x.sumber_data === "aiddata");
const bulat = (x, k = 1) => +x.toFixed(k);
const akhir = (a) => a.at(-1);
const cari = (a) => a.find((r) => r.ri);
const INDO = n("Indonesia", "Indonesia", "印度尼西亚");
const SEKTOR = { Public: n("Sektor publik", "Public sector", "公共部门"), Private: n("Sektor swasta", "Private sector", "私营部门"), Semua: n("Semua proyek", "All projects", "全部项目") };
const PINJAM = {
  "Senior Loans": n("Pinjaman utama", "Senior loans", "优先贷款"), Equity: n("Ekuitas", "Equity", "股权"), Grants: n("Hibah", "Grants", "赠款"),
  "Reimbursable Grants": n("Hibah kembali", "Reimbursable grants", "可偿还赠款"), "Subordinated Loans": n("Pinjaman subordinasi", "Subordinated loans", "次级贷款"), Guarantees: n("Jaminan", "Guarantees", "担保"),
};
const TEMA_GCF = { Mitigation: n("mitigasi", "mitigation", "减缓"), Adaptation: n("adaptasi", "adaptation", "适应"), "Cross-cutting": n("lintas tema", "cross-cutting", "跨领域") };
const PPI_TEK = { gas: n("Gas", "Gas", "燃气"), batubara: n("Batu bara", "Coal", "煤电"), "panas-bumi": TEK["panas-bumi"], air: TEK.hidro, hidro: TEK.hidro, bayu: TEK.bayu, angin: TEK.bayu, surya: TEK.surya, bioenergi: TEK.bioenergi };
const TEKG = { surya: TEK.surya, bayu: TEK.bayu, hidro: TEK.hidro, "panas-bumi": TEK["panas-bumi"], bioenergi: TEK.bioenergi, gabungan: n("Gabungan teknologi", "Multiple technologies", "多种技术") };
const PSN = {
  "psn-200": n("Lapangan gas Abadi Masela", "Abadi Masela gas field", "Abadi Masela气田"),
  "psn-201": n("Gas laut dalam (IDD)", "Deepwater gas (IDD)", "深水天然气(IDD)"),
  "psn-202": n("LNG Tangguh Train 3", "Tangguh LNG Train 3", "Tangguh LNG三号线"),
  "psn-203": n("Gas Jambaran-Tiung Biru", "Jambaran-Tiung Biru gas", "Jambaran-Tiung Biru气田"),
  "psn-204": n("Ubadari, CCUS", "Ubadari and CCUS", "Ubadari与CCUS"),
  "psn-206": n("Kilang Tuban", "Tuban refinery", "图班炼厂"),
  "psn-207": n("Peningkatan kilang (RDMP)", "Refinery upgrades (RDMP)", "炼厂升级(RDMP)"),
  "psn-210": n("Tangki penyimpanan LPG", "LPG storage tanks", "LPG储罐"),
  "psn-212": n("Pipa gas Cirebon-Semarang", "Cirebon-Semarang gas line", "井里汶-三宝垄天然气管道"),
  "psn-213": n("Bahan bakar hijau", "Green fuels refinery", "绿色燃料炼厂"),
  "psn-214": n("Biofuel Bojonegoro", "Bojonegoro biofuel", "Bojonegoro生物燃料"),
  "psn-215": n("Gasifikasi batu bara Tanjung Enim", "Tanjung Enim coal gasification", "Tanjung Enim煤气化"),
  "psn-216": n("Gasifikasi batu bara Kutai Timur", "East Kutai coal gasification", "东库台煤气化"),
  "psn-221": n("Bensin sawit katalis lokal", "Palm petrol with local catalyst", "本土催化剂棕榈汽油"),
  "psn-p01c": n("PLTS besar Kepulauan Riau", "Riau Islands large solar", "廖内群岛大型光伏"),
  "psn-p01d": n("PLTA Sungai Mentarang", "Mentarang River hydro", "Mentarang河水电"),
  "psn-p22": n("Pengelolaan sampah terpadu", "Integrated waste management", "垃圾综合处理"),
};
const gabung = (a, b) => n(`${a.id}, ${b.id}`, `${a.en}, ${b.en}`, `${a.zh}，${b.zh}`);
const terbesar = (d) => { const baris = turun(d); return { baris, ringkas: { nilai: baris[0].v, nama: baris[0].label } }; };
const sorotRi = (a) => { const r = cari(a); return { baris: a, ringkas: { nilai: r.v, nama: r.label } }; };
/* Donat jadi wafel: bagian dari seratus. */
const bagian = (a) => { const s = jumlah(a, (r) => r.v); return a.map((r) => ({ label: r.label, v: bulat(persen(r.v, s)) })).filter((r) => r.v > 0); };
const tahunNegara = (r) => ({ ...r, label: n(`${r.label.id} (${r.t})`, `${r.label.en} (${r.t})`, `${r.label.zh}（${r.t}）`) });
const TUNGGU = (a) => ({ baris: a.map((r) => ({ label: SEKTOR[r.s], a: r.bawah, t: r.tengah, b: r.atas })), tengahNama: n("median", "median", "中位数"), ringkas: { nilai: akhir(a).tengah, nama: SEKTOR.Semua } });

/* Angka besar = dana Indonesia; urutannya ditulis di sebelahnya. */
const urutan = (r) => ({ baris: r.baris, ringkas: { nilai: r.idn, nama: n(`urutan ke-${r.pos} di dunia`, `ranked ${r.pos} in the world`, `全球第${r.pos}名`) } });

export const hitung = {
  "in-dn-gcf-pendamping": (d) => { const a = G(d).pendamping; return { baris: a, ringkas: { nilai: median(a.map((r) => r.v)) } }; },
  "in-dn-gcf-instrumen": (d) => { const baris = bagian(G(d).instrumen.map((r) => ({ label: PINJAM[r.k], v: r.v }))); return { baris, ringkas: { nilai: baris[0].v, nama: baris[0].label } }; },
  "in-dn-gcf-cair": (d) => { const a = G(d).tunggal; return { baris: a, kepA: n("Disetujui", "Approved", "批准"), kepB: n("Dicairkan", "Disbursed", "已拨付"), ringkas: { nilai: persen(jumlah(a, (r) => r.b), jumlah(a, (r) => r.a)) } }; },
  "in-dn-gcf-mulai": (d) => TUNGGU(G(d).setuju),
  "in-dn-gcf-uang-pertama": (d) => TUNGGU(G(d).cair),
  "in-dn-gcf-perantara": (d) => terbesar(G(d).entitas),
  "in-dn-gcf-akses": (d) => {
    const a = G(d).akses;
    const baris = bagian([{ label: n("Lembaga internasional", "International bodies", "国际机构"), v: a.int }, { label: n("Lembaga regional", "Regional bodies", "区域机构"), v: a.Regional }, { label: n("Lembaga nasional", "National bodies", "国家机构"), v: a.National }]);
    return { baris, ringkas: { nilai: baris[2].v, nama: baris[2].label } };
  },
  "in-dn-gcf-ukuran": (d) => {
    const nama = { Micro: n("Mikro", "Micro", "微型"), Small: n("Kecil", "Small", "小型"), Medium: n("Menengah", "Medium", "中型"), Large: n("Besar", "Large", "大型") };
    const baris = G(d).ukuran.map((r) => ({ label: nama[r.k], v: r.v })), top = turun(baris)[0];
    return { baris, ringkas: { nilai: top.v, nama: top.label } };
  },
  "in-dn-gcf-sektor": (d) => { const g = G(d); return { baris: turun(g.sektor.map((r) => ({ label: gabung(SEKTOR[r.s], TEMA_GCF[r.t]), v: r.v }))), ringkas: { nilai: g.rSektor.Private, nama: SEKTOR.Private } }; },
  "in-dn-gcf-co2": (d) => { const c = G(d).biayaCo2; return { baris: c.kelas, ringkas: { nilai: c.median } }; },
  "in-dn-gcf-tahunan": (d) => { const a = G(d).tahunan; return { baris: a, ringkas: { nilai: akhir(a).v, nama: tahunKe(akhir(a).label) } }; },
  "in-dn-gcf-asean": (d) => sorotRi(G(d).asean),
  "in-dn-gcf-durasi": (d) => {
    const nama = { mitigasi: n("Mitigasi", "Mitigation", "减缓"), adaptasi: n("Adaptasi", "Adaptation", "适应"), lintas: n("Lintas tema", "Cross-cutting", "跨领域"), energi: n("Proyek energi", "Energy projects", "能源项目") };
    const a = G(d).durasi, e = a.find((r) => r.k === "energi");
    return { baris: a.map((r) => ({ label: nama[r.k], v: r.v })), ringkas: { nilai: e.v, nama: nama.energi } };
  },

  "in-dn-irena-asean": (d) => sorotRi(R(d).reAsean),
  "in-dn-irena-surya": (d) => urutan(R(d).surya),
  "in-dn-irena-bayu": (d) => sorotRi(R(d).bayu),
  "in-dn-irena-panas": (d) => sorotRi(R(d).panas.baris),
  "in-dn-irena-hidro": (d) => {
    const a = R(d).hidro, s = (k) => jumlah(a, (r) => r[k]);
    return { baris: a, kepA: n("2005-2014", "2005-2014", "2005-2014年"), kepB: n("2015-2024", "2015-2024", "2015-2024年"), ringkas: { nilai: persen(s("b") - s("a"), s("a")) } };
  },
  "in-dn-irena-bio": (d) => urutan(R(d).bio),
  "in-dn-irena-pusat": (d) => { const a = R(d).pusat; return { baris: a.map((r) => ({ label: r.label, v: r.v })), seri: [{ k: "v", nama: n("Sepuluh penerima teratas", "Top ten recipients", "前十大接收国") }], ringkas: { nilai: akhir(a).v, nama: tahunKe(akhir(a).label) } }; },
  "in-dn-irena-porsi-ri": (d) => { const a = R(d).porsiRi; return { baris: a, ringkas: { nilai: akhir(a).v, nama: akhir(a).label } }; },
  "in-dn-irena-tekno": (d) => {
    const a = R(d).tek.map((r) => ({ label: TEKG[r.k], a: r.a, b: r.b, k: r.k })), top = turun(a, (r) => r.b - r.a)[0];
    return { baris: a, kepA: n("2000-2009", "2000-2009", "2000-2009年"), kepB: n("2015-2024", "2015-2024", "2015-2024年"), ringkas: { nilai: bulat(top.b - top.a), nama: top.label } };
  },

  "in-dn-wb-bunga": (d) => { const a = W(d).bunga, r = cari(a); return { baris: a.map(tahunNegara).map((x) => ({ label: x.label, a: x.a, b: x.b })), kepA: n("Bunga pinjaman", "Lending rate", "贷款利率"), kepB: n("Sesudah inflasi", "After inflation", "扣除通胀后"), ringkas: { nilai: r.a, nama: INDO } }; },
  "in-dn-wb-selisih": (d) => { const a = W(d).selisih, baris = a.map(tahunNegara).map((x) => ({ label: x.label, v: x.v })); return { baris, ringkas: { nilai: cari(a).v, nama: baris[a.findIndex((r) => r.ri)].label } }; },
  "in-dn-wb-kurs": (d) => { const a = W(d).kurs; return { baris: a, ringkas: { nilai: ((akhir(a).v / a[0].v) ** (1 / (akhir(a).label - a[0].label)) - 1) * 100 } }; },
  "in-dn-wb-kredit": (d) => { const a = W(d).kredit, baris = a.map(tahunNegara).map((x) => ({ label: x.label, v: x.v })); return { baris, ringkas: { nilai: cari(a).v, nama: baris[a.findIndex((r) => r.ri)].label } }; },
  "in-dn-wb-fdi": (d) => {
    const a = W(d).fdi, rata = (c, dari, ke) => { const v = a.filter((r) => r.label >= dari && r.label <= ke && r[c] !== null).map((r) => r[c]); return bulat(jumlah(v) / v.length, 2); };
    const nama = { IDN: INDO, VNM: n("Vietnam", "Vietnam", "越南"), THA: n("Thailand", "Thailand", "泰国"), MYS: n("Malaysia", "Malaysia", "马来西亚"), PHL: n("Filipina", "Philippines", "菲律宾") };
    const baris = Object.entries(nama).map(([c, label]) => ({ label, a: rata(c, "2005", "2014"), b: rata(c, "2015", "2025") }));
    return { baris, kepA: n("2005-2014", "2005-2014", "2005-2014年"), kepB: n("Sejak 2015", "Since 2015", "2015年以来"), ringkas: { nilai: baris[0].b, nama: INDO } };
  },
  "in-dn-wb-ppi-orang": (d) => { const a = W(d).perOrang; return { baris: a.map((r) => ({ label: r.label, v: r.v })), ringkas: { nilai: cari(a).v, nama: cari(a).label } }; },

  "in-dn-ppi-utang": (d) => {
    const a = PPI(d).filter((x) => x.utang_total_usd_juta != null && x.ekuitas_usd_juta != null), utang = (x) => jumlah(x, (r) => r.utang_total_usd_juta), modal = (x) => jumlah(x, (r) => r.ekuitas_usd_juta);
    const baris = turun([...kelompok(a, (x) => x.teknologi)].map(([k, v]) => ({ label: PPI_TEK[k], t: utang(v) + modal(v), utang: bulat(persen(utang(v), utang(v) + modal(v))), modal: bulat(persen(modal(v), utang(v) + modal(v))) })), (r) => r.t).map(({ t, ...r }) => r);
    return { baris, seri: [{ k: "utang", nama: n("Utang", "Debt", "债务") }, { k: "modal", nama: n("Ekuitas", "Equity", "股本") }], ringkas: { nilai: persen(utang(a), utang(a) + modal(a)) } };
  },
  "in-dn-ppi-pemberi-utang": (d) => {
    const a = PPI(d).filter((x) => x.utang_komersial_usd_juta != null || x.utang_bilateral_usd_juta != null || x.utang_multilateral_usd_juta != null);
    const s = (k) => jumlah(a, (r) => r[k]), kom = s("utang_komersial_usd_juta"), bil = s("utang_bilateral_usd_juta"), mul = s("utang_multilateral_usd_juta");
    const baris = bagian([{ label: n("Lembaga bilateral", "Bilateral lenders", "双边机构"), v: bil }, { label: n("Bank komersial", "Commercial banks", "商业银行"), v: kom }, { label: n("Multilateral", "Multilateral lenders", "多边机构"), v: mul }, { label: n("Tak dirinci", "Not itemised", "未细分"), v: Math.max(0, s("utang_total_usd_juta") - kom - bil - mul) }]);
    return { baris, ringkas: { nilai: baris[0].v, nama: baris[0].label } };
  },
  "in-dn-ppi-ebt-fosil": (d) => {
    const a = PPI(d).filter((x) => x.nilai_usd_juta != null), lima = (x) => Math.floor(x.tahun_penutupan_keuangan / 5) * 5;
    const baris = [...kelompok(a, lima)].toSorted((x, y) => x[0] - y[0]).map(([t, v]) => { const s = (f) => bulat(jumlah(v.filter(f), (r) => r.nilai_usd_juta), 0); return { label: `${t}-${String(t + 4).slice(2)}`, ebt: s((r) => r.ebt === true), fosil: s((r) => r.ebt === false), lain: s((r) => r.ebt == null) }; });
    return { baris, seri: [{ k: "ebt", nama: n("Terbarukan", "Renewable", "可再生") }, { k: "fosil", nama: n("Fosil", "Fossil", "化石") }, { k: "lain", nama: n("Tak tergolong", "Unclassified", "未分类") }], ringkas: { nilai: persen(jumlah(a.filter((r) => r.ebt === true), (r) => r.nilai_usd_juta), jumlah(a, (r) => r.nilai_usd_juta)) } };
  },
  "in-dn-tiongkok-jenis": (d) => {
    const a = AID(d).filter((x) => x.nilai_usd_juta != null), janji = (r) => String(r.status).startsWith("Pipeline"), s = (k) => jumlah(a.filter((r) => !janji(r) && r.kelas_aliran === k), (r) => r.nilai_usd_juta);
    const baris = bagian([{ label: n("Mendekati komersial", "Near-commercial", "接近商业条件"), v: s("OOF-like") }, { label: n("Lunak seperti bantuan", "Concessional, aid-like", "优惠类援助"), v: s("ODA-like") }, { label: n("Tak jelas", "Unclear", "性质不明"), v: s("Vague (Official Finance)") }, { label: n("Masih janji", "Pledged or planned, not yet lent", "仅承诺,尚未放贷"), v: jumlah(a.filter(janji), (r) => r.nilai_usd_juta) }]);
    return { baris, ringkas: { nilai: baris[0].v, nama: baris[0].label } };
  },
  "in-dn-tiongkok-provinsi": (d) => {
    const kode = new Map(Object.entries(PROV).map(([k, v]) => [v, k])), a = AID(d).filter((x) => x.nilai_usd_juta != null && kode.has(x.provinsi));
    const baris = turun([...kelompok(a, (x) => x.provinsi)].map(([p, v]) => ({ kode: kode.get(p), label: p, v: bulat(jumlah(v, (r) => r.nilai_usd_juta), 0) })));
    return { baris, ringkas: { nilai: baris[0].v, nama: baris[0].label } };
  },
  "in-dn-bantuan-lama": (d) => {
    const lama = (x) => (Date.parse(x.tanggal_selesai) - Date.parse(x.tanggal_mulai)) / (365.25 * 864e5), a = d["pendanaan_internasional.json"].baris.filter((x) => x.tanggal_mulai && x.tanggal_selesai && lama(x) >= 0);
    /* satu pemberi bisa dilaporkan dengan dua ejaan: dikelompokkan menurut kode IATI, diberi nama ejaan terbanyak */
    const nama = (v) => [...kelompok(v, (x) => x.pemberi)].toSorted((x, y) => y[1].length - x[1].length)[0][0];
    const baris = turun([...kelompok(a, (x) => x.pemberi_ref || x.pemberi)].filter(([, v]) => v.length >= 5).map(([, v]) => ({ label: nama(v), v: bulat(median(v.map(lama))) })));
    return { baris, ringkas: { nilai: median(a.map(lama)) } };
  },
  "in-dn-bantuan-berakhir": (d, p) => {
    const tahun = +p.kini.slice(0, 4), a = d["pendanaan_internasional.json"].baris.filter((x) => x.nilai_usd && x.tanggal_selesai >= p.kini && !multinegara(x.nama, x.pemberi));
    const UJUNG = tahun + 7;
    const baris = [...kelompok(a, (x) => Math.min(+x.tanggal_selesai.slice(0, 4), UJUNG))].toSorted((x, y) => x[0] - y[0]).map(([t, v]) => ({ label: t === UJUNG ? `${t}+` : String(t), v: bulat(jumlah(v, (r) => r.nilai_usd) / 1e6, 0) }));
    return { baris, ringkas: { nilai: jumlah(a, (r) => r.nilai_usd) / 1e6 } };
  },
  "in-dn-transaksi-nilai": (d) => {
    const a = d["transaksi.json"].baris, nama = (k) => TEK[k] ?? n("Lainnya", "Other", "其他");
    const baris = turun([...kelompok(a, (x) => (TEK[x.teknologi] ? x.teknologi : "lain"))].map(([k, v]) => ({ label: nama(k), ada: v.filter((r) => r.nilai != null).length, tanpa: v.filter((r) => r.nilai == null).length })), (r) => r.ada + r.tanpa);
    return { baris, seri: [{ k: "ada", nama: n("Nilai dibuka", "Value stated", "披露金额") }, { k: "tanpa", nama: n("Nilai tertutup", "No value stated", "未披露金额") }], ringkas: { nilai: persen(a.filter((r) => r.nilai == null).length, a.length) } };
  },
  "in-dn-obligasi-kupon": (d) => {
    const a = d["obligasi_hijau.json"].baris.filter((x) => x.satuan_nilai === "IDR miliar" && x.tenor_tahun && x.kupon_persen != null);
    const baris = a.map((x) => ({ label: `${x.penerbit_pemerintah ? "SBSN" : "SMI"} ${x.tahun}`, x: x.tenor_tahun, y: x.kupon_persen }));
    return { baris, sumbu: { x: n("Tenor (tahun)", "Tenor (years)", "期限(年)"), y: n("Kupon (%)", "Coupon (%)", "票面利率(%)") }, ringkas: { nilai: median(a.map((r) => r.kupon_persen)) } };
  },
  "in-dn-obligasi-tempo": (d, p) => {
    const a = d["obligasi_hijau.json"].baris.filter((x) => x.tenor_tahun && x.tahun && x.nilai).map((x) => ({ t: Math.floor(x.tahun + x.tenor_tahun), v: x.satuan_nilai === "USD juta" ? x.nilai : (x.nilai * 1e3) / KURS_USD_IDR })).filter((x) => x.t >= +p.kini.slice(0, 4));
    const baris = [...kelompok(a, (x) => x.t)].toSorted((x, y) => x[0] - y[0]).map(([t, v]) => ({ label: String(t), v: bulat(jumlah(v, (r) => r.v), 0) }));
    return { baris, ringkas: { nilai: jumlah(a, (r) => r.v) } };
  },
  "in-dn-psn-besar": (d) => {
    /* psn-p01b: angkanya perkiraan seluruh program PLTS 100 GWp dan kaitannya dengan butir PSN belum dikonfirmasi */
    const a = d["psn.json"].baris.filter((x) => x.energi === "inti" && x.investasi && x.id !== "psn-p01b");
    return terbesar(a.map((x) => ({ label: PSN[x.id] ?? x.nama, v: bulat(x.investasi.usd_miliar ?? (x.investasi.rp_triliun * 1e3) / KURS_USD_IDR) })));
  },
};
