/* Paket "strategi_pasar": biaya listrik lawan BPP, tambahan RUPTL, biaya penurunan emisi, kepekaan LCOE dan IRR, aliran dana, harga dunia, patokan tarif.
   Fungsi hitung murni; aturan bentuk hasil di docs/perencanaan/RUANG-ANALISIS.md. Rumus LCOE dan PJBL memakai mesin Kotak alat. */
import { n, kunci, TEK, num, jumlah, bagi, persen, turun, kelompok, multinegara } from "./alat.js";
import { lcoeCepat, barisPatokan } from "../inti/alat_rumus.js";
import { pjbl } from "../inti/alat_rumus_buku.js";

const K = (s) => kunci(`ra.st_pasar.${s}`);
const WACC = 8;
const LABEL = { "surya-utilitas": K("surya_utilitas"), plta: n("PLTA", "Large hydro", "大型水电"), pltm: n("PLTM", "Small hydro", "小水电"), bayu: TEK.bayu, "panas-bumi": TEK["panas-bumi"] };
const BPP_NAMA = n("BPP nasional", "National generation cost", "全国发电成本");
/* BPP pembangkitan Kepmen tahun terakhir */
const bppAkhir = (d) => d["biaya_listrik.json"].bpp_nasional.reduce((a, b) => (b.tahun > a.tahun ? b : a));
const model = (d, id) => d["investasi.json"].baris.find((x) => x.model?.id === id && x.model.lcoe > 0)?.model;
const capex = (d, id) => d["biaya_bangun.json"].skala.find((x) => x.id === id).capex_usd_kw;
const lcoeRp = (m, x = {}) => lcoeCepat({ capex: m.capex_usd_kw, opex: m.opex_usd_kw_thn, fk: m.fk, umur: m.umur, wacc: WACC, kurs: m.kurs, ...x }).rp;
const SKALA = { "surya-utilitas": "plts-utilitas-dunia", plta: "plta-dunia", pltm: "pltm-asia-lain", bayu: "pltb-dunia", "panas-bumi": "pltp-indonesia" };

/* Tambahan RUPTL 2025-2034 (RE Base, baris Total) untuk jenis yang biaya listriknya ada. PLTS+BESS tidak dipasangkan dengan LCOE tanpa baterai. */
const RUPTL = [["PLTS", "surya-utilitas"], ["PLTA", "plta"], ["PLTM", "pltm"], ["PLTB", "bayu"], ["PLTP", "panas-bumi"]];
function ruptl(d) {
  const t = d["dokumen/ruptl-2025-2034.json"].tabel.find((x) => x.id === "tambahan-re-base").baris.filter((x) => x.kelompok === "Total");
  return RUPTL.map(([jenis, id]) => ({ id, label: LABEL[id], mw: num(t.find((x) => x.jenis === jenis)?.jumlah), m: model(d, id) })).filter((x) => x.mw > 0 && x.m);
}

/** Tornado: tiap anggapan diuji di dua nilai, urut dari rentang terlebar. */
function tornado(dasar, uji, hasil) {
  const baris = turun(uji.map(([label, lo, hi, na, nb]) => ({ label, a: hasil({ ...dasar, ...lo }), b: hasil({ ...dasar, ...hi }), na, nb })), (r) => Math.abs(r.b - r.a));
  return { baris, ref: hasil(dasar), refNama: K("dasar"), ringkas: { nilai: Math.abs(baris[0].b - baris[0].a), nama: baris[0].label } };
}
const th = (x) => n(`${x} tahun`, `${x} years`, `${x}年`);
const usd = (x) => n(`USD ${x}/kW`, `USD ${x}/kW`, `${x}美元/千瓦`);
const pc = (x) => n(`${x}%`, `${x}%`, `${x}%`);

/* Judul proyek IATI tidak punya kolom teknologi: dibaca dari kata di judul. "hydrogen" bukan hidro. */
const KATA = [["panas-bumi", /geothermal|panas bumi/i], ["hidro", /hydro(?!gen)|hidro(?!gen)/i], ["surya", /solar|surya|photovoltaic|\bpv\b/i], ["bayu", /\bwind\b|bayu/i], ["bioenergi", /bio[- ]?(energy|mass|gas|fuel)/i], ["jaringan", /transmission|\bgrid\b|distribution|jaringan/i]];
const tekJudul = (s) => { const k = KATA.filter(([, re]) => re.test(s)).map(([k]) => k); return k.length > 1 ? "campur" : k[0] ?? "tanpa"; };
const NAMA_TEK = { ...TEK, jaringan: n("Jaringan", "Grid", "电网"), campur: K("tek_campur"), tanpa: K("tek_tanpa") };
/* 231 kebijakan, 232 pembangkit terbarukan, 236 distribusi, 230 energi umum (kode sektor OECD DAC) */
const bidang = (kode = []) => (kode.length > 1 ? K("bid_campur") : { 231: K("bid_kebijakan"), 232: K("bid_pembangkit"), 236: K("bid_distribusi") }[kode[0]] ?? K("bid_umum"));
const rapiPemberi = (s = "") => s.replace("Commonwealth and Development", "Commonwealth Development");

export const hitung = {
  "st-lcoe-bpp": (d) => {
    const baris = Object.entries(SKALA).flatMap(([id, skala]) => {
      const m = model(d, id), c = capex(d, skala);
      return m ? [{ label: LABEL[id], a: lcoeRp(m, { capex: c.rendah }), b: lcoeRp(m, { capex: c.tinggi }), t: lcoeRp(m, { capex: c.tengah }) }] : [];
    });
    const ref = bppAkhir(d).rp_kwh;
    return { baris: baris.toSorted((x, y) => x.t - y.t), ref, refNama: BPP_NAMA, tengahNama: K("garis_tengah"), ringkas: { nilai: baris.filter((x) => x.t < ref).length } };
  },
  "st-ruptl-biaya": (d) => {
    const ref = bppAkhir(d).rp_kwh, r = ruptl(d);
    const baris = r.map((x) => ({ label: x.label, lebar: x.mw, v: x.m.lcoe }));
    return { baris, sumbu: { x: n("Tambahan MW", "Added MW", "新增兆瓦"), y: n("Biaya listrik, Rp/kWh", "Cost of power, Rp/kWh", "度电成本，印尼盾/千瓦时") }, ref, refNama: BPP_NAMA,
      ringkas: { nilai: persen(jumlah(baris.filter((x) => x.v <= ref), (x) => x.lebar), jumlah(baris, (x) => x.lebar)) } };
  },
  "st-bpp-sistem": (d) => {
    const bpp = bppAkhir(d), y = String(bpp.tahun);
    const plts = barisPatokan(d["keuangan.json"].baris, "PLTS", "standar", 1000);
    const ref = (plts.thn_1_10_dasar / 100) * bpp.kurs_rp_usd;
    const baris = d["sistem_pln.json"].baris.flatMap((s) => {
      const v = s.bpp.map((x) => x.rp_kwh?.[y]).filter((x) => x > 0);
      return v.length && s.produksi_gwh?.total > 0 ? [{ label: s.singkat, lebar: s.produksi_gwh.total, v: bagi(jumlah(v), v.length) }] : [];
    });
    return { baris, sumbu: { x: n("Produksi, GWh", "Output, GWh", "发电量，吉瓦时"), y: n("BPP, Rp/kWh", "Generation cost, Rp/kWh", "发电成本，印尼盾/千瓦时") }, ref, refNama: K("patokan_plts"),
      ringkas: { nilai: persen(jumlah(baris.filter((x) => x.v > ref), (x) => x.lebar), jumlah(baris, (x) => x.lebar)) } };
  },
  "st-biaya-emisi": (d) => {
    const bpp = bppAkhir(d).rp_kwh, fe = d["karbon_pasar.json"].faktor_emisi.grid_est.find((x) => x.id === "jawa-bali").intensitas_t_per_mwh;
    /* lebar juta tCO2e per tahun; tinggi (Rp/kWh) / (tCO2e/MWh) = ribu Rp per tCO2e */
    const baris = ruptl(d).map((x) => ({ label: x.label, lebar: (x.mw * 8760 * (x.m.fk / 100) * fe) / 1e6, v: (x.m.lcoe - bpp) / fe }));
    return { baris, sumbu: { x: n("Juta tCO2e per tahun", "Mt CO2e per year", "百万吨二氧化碳当量/年"), y: n("Ribu Rp per tCO2e", "Rp thousand per tCO2e", "千印尼盾/吨") },
      ringkas: { nilai: persen(jumlah(baris.filter((x) => x.v < 0), (x) => x.lebar), jumlah(baris, (x) => x.lebar)) } };
  },
  "st-tornado-lcoe": (d) => {
    const m = model(d, "surya-utilitas"), c = capex(d, SKALA["surya-utilitas"]);
    const dasar = { capex: c.tengah, opex: m.opex_usd_kw_thn, fk: m.fk, umur: m.umur, wacc: WACC, kurs: m.kurs };
    return tornado(dasar, [
      [K("modal"), { capex: c.rendah }, { capex: c.tinggi }, usd(c.rendah), usd(c.tinggi)],
      [K("bunga"), { wacc: 6 }, { wacc: 12 }, pc(6), pc(12)],
      [K("fk"), { fk: 14 }, { fk: 20 }, pc(14), pc(20)],
      [K("umur"), { umur: 20 }, { umur: 30 }, th(20), th(30)],
      [K("om"), { opex: m.opex_usd_kw_thn * 0.5 }, { opex: m.opex_usd_kw_thn * 1.5 }, pc(-50), pc("+50")],
    ], (x) => lcoeCepat(x).rp);
  },
  "st-tornado-irr": (d) => {
    const m = model(d, "surya-utilitas"), c = capex(d, SKALA["surya-utilitas"]), p = barisPatokan(d["keuangan.json"].baris, "PLTS", "standar", 10);
    const F = d["peluang.json"].harga_patokan.faktor_lokasi.map((x) => x.F), fMin = Math.min(...F), fMax = Math.max(...F);
    /* IRR proyek tidak dipengaruhi utang; isian utang hanya melengkapi rumus */
    const dasar = { mw: 10, fk: m.fk, awal: p.thn_1_10_dasar * fMin, lanjut: p.thn_11_dst, capex: c.tengah, opex: m.opex_usd_kw_thn, kontrak: m.umur, utang: 70, bunga: 10, tenor: 10, kurs: m.kurs };
    const nF = (f) => n(`F ${f}`, `F ${f}`, `F ${f}`);
    return tornado(dasar, [
      [K("modal"), { capex: c.rendah }, { capex: c.tinggi }, usd(c.rendah), usd(c.tinggi)],
      [K("lokasi"), { awal: p.thn_1_10_dasar * fMin }, { awal: p.thn_1_10_dasar * fMax }, nF(fMin), nF(fMax)],
      [K("fk"), { fk: 14 }, { fk: 20 }, pc(14), pc(20)],
      [K("kontrak"), { kontrak: 20 }, { kontrak: 30 }, th(20), th(30)],
      [K("om"), { opex: m.opex_usd_kw_thn * 0.5 }, { opex: m.opex_usd_kw_thn * 1.5 }, pc(-50), pc("+50")],
    ], (x) => pjbl(x).irr);
  },
  "st-aliran-dana": (d) => {
    const b = d["pendanaan_internasional.json"].baris.filter((x) => !multinegara(x.nama, x.pemberi))
      .map((x) => ({ pemberi: rapiPemberi(x.pemberi), bid: bidang(x.sektor_dac), tek: tekJudul(x.nama), v: (num(x.nilai_usd) * num(x.porsi_energi_persen)) / 100 / 1e9 })).filter((x) => x.v > 0);
    const urut = turun([...kelompok(b, (x) => x.pemberi)].map(([k, r]) => [k, jumlah(r, (x) => x.v)]), (x) => x[1]);
    const besar = new Set(urut.slice(0, 7).map(([k]) => k));
    const pihak = (x) => (besar.has(x.pemberi) ? x.pemberi : K("pemberi_lain"));
    const pita = (dari, ke, lapis) => [...kelompok(b, (x) => JSON.stringify([dari(x), ke(x)]))].map(([k, r]) => { const [a, z] = JSON.parse(k); return { label: a, dari: a, ke: z, v: jumlah(r, (x) => x.v), lapis }; });
    return { baris: [...pita(pihak, (x) => x.bid, 0), ...pita((x) => x.bid, (x) => NAMA_TEK[x.tek], 1)], kepala: [n("Pemberi", "Funder", "出资方"), n("Bidang", "Area", "领域"), n("Teknologi", "Technology", "技术")],
      ringkas: { nilai: persen(urut[0]?.[1] ?? 0, jumlah(b, (x) => x.v)), nama: urut[0]?.[0] } };
  },
  "st-harga-dunia": (d) => {
    const deret = (id) => new Map(d["harga_komponen.json"].deret.find((x) => x.id === id).titik.map((t) => [t.x, t.y]));
    const lc = (tek) => new Map(d["biaya_listrik.json"].lcoe.filter((x) => x.negara === "Dunia" && x.teknologi === tek).map((x) => [x.tahun, x.sen_usd_kwh]));
    const s = [["modul", deret("modul"), n("Modul surya, USD/W", "Solar module, USD/W", "光伏组件，美元/瓦")], ["pak", deret("pack"), n("Pak baterai, USD/kWh", "Battery pack, USD/kWh", "电池包，美元/千瓦时")],
      ["surya", lc("surya"), n("LCOE surya, sen/kWh", "Solar LCOE, US cents/kWh", "光伏度电成本，美分")], ["bayu", lc("bayu-darat"), n("LCOE bayu darat, sen/kWh", "Onshore wind LCOE, US cents/kWh", "陆上风电度电成本，美分")]];
    const tahun = [...new Set(s.flatMap(([, m]) => [...m.keys()]))].filter((y) => y >= 2010).sort((a, b) => a - b);
    const baris = tahun.map((y) => ({ label: String(y), ...Object.fromEntries(s.map(([k, m]) => [k, m.get(y) ?? null])) }));
    const modul = baris.filter((x) => x.modul != null);
    return { baris, seri: s.map(([k, , nama]) => ({ k, nama })), skalaSendiri: true, ringkas: { nilai: (1 - modul.at(-1).modul / modul[0].modul) * 100 } };
  },
  "st-patokan": (d) => {
    const F = d["peluang.json"].harga_patokan.faktor_lokasi.map((x) => x.F);
    const baris = [["PLTA", TEK.hidro], ["PLTS", TEK.surya], ["PLTB", TEK.bayu], ["PLTP", TEK["panas-bumi"]], ["PLTBm", n("Biomassa", "Biomass", "生物质")], ["PLTBg", n("Biogas", "Biogas", "沼气")]].map(([t, label]) => {
      const r = d["keuangan.json"].baris.filter((x) => x.kelompok === "tarif" && x.teknologi === t && x.pakai_faktor_f && x.pengali === 1 && !/uap/.test(x.varian)).map((x) => x.thn_1_10_dasar);
      return { label, a: Math.min(...r) * Math.min(...F), b: Math.max(...r) * Math.max(...F) };
    });
    const urut = turun(baris, (x) => x.b), bpp = bppAkhir(d);
    return { baris: urut, ref: bpp.sen_usd_kwh, refNama: BPP_NAMA, ringkas: { nilai: urut[0].b, nama: urut[0].label } };
  },
};
