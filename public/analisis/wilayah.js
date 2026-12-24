import { n, kunci, PROV, num, jumlah, bagi, persen, median, turun, kelompok, pipeline } from "./alat.js";

/* PLTA besar tidak ikut: RUEN memberinya per kelompok provinsi untuk sebagian provinsi. Tanpa data surya = potensi belum dipecah, bukan 0. */
const potensi = (x) => jumlah(Object.entries(x.potensi).filter(([k]) => k !== "hidro"), ([, p]) => p?.mw);

export const hitung = {
  "kaya-miskin-proyek": (d) => {
    const pr = kelompok(pipeline(d["proyek_terpadu.json"].baris), (x) => x.prov_kode);
    const baris = d["peluang.json"].baris.filter((x) => Number.isFinite(x.potensi?.surya?.mw)).map((x) => ({ label: x.nama, x: potensi(x) / 1000, y: jumlah(pr.get(x.kode) ?? [], (p) => p.mw) }));
    const mx = median(baris.map((x) => x.x)), my = median(baris.map((x) => x.y));
    const sepi = turun(baris.filter((b) => b.x > mx && b.y < my), (b) => b.x);
    return { baris, median: true, sorot: sepi.map((b) => b.label), sumbu: { x: n("Potensi (GW)", "Potential (GW)", "潜力（GW）"), y: kunci("ra.l.pipeline_mw") },
      ringkas: { nilai: sepi.length, nama: sepi.slice(0, 3).map((b) => b.label).join(", ") } };
  },
  "bpp-lcoe-surya": (d, p = {}) => {
    const r = num(Number(p.diskonto)) / 100 || 0.1, umur = 25, crf = r / (1 - (1 + r) ** -umur);
    const skala = d["biaya_bangun.json"].skala.find((x) => x.id === "plts-utilitas-dunia");
    const capex = skala.capex_rp_juta_kw.tengah * 1e6, om = (num(skala.opex?.persen_capex_per_tahun?.nilai) || 1) / 100;
    const sistem = d["biaya_listrik.json"].bpp_sistem;
    const baris = d["potensi_atlas.json"].baris.map((a) => {
      const s = sistem.find((x) => x.provinsi.includes(a.kode));
      const tahun = s && Object.keys(s.rp_kwh).sort().at(-1);
      return s && { label: a.provinsi, a: (capex * (crf + om)) / a.pvout_kwh_per_kwp_tahun, b: s.rp_kwh[tahun] };
    }).filter(Boolean);
    return { baris: turun(baris, (x) => x.b - x.a), kepA: n("LCOE surya perkiraan", "Estimated solar LCOE", "估算光伏度电成本"), kepB: n("BPP sistem", "System supply cost", "系统供电成本"),
      ringkas: { nilai: baris.filter((x) => x.a < x.b).length, nama: `${baris.length}` } };
  },
  "proyek-per-penduduk": (d) => {
    const baris = d["paket_pemda.json"].provinsi.map((x) => ({ kode: x.kode, label: x.nama, v: num(x.proyek?.mw_per_100rb) }));
    return { baris: turun(baris), ringkas: { nilai: median(baris.map((x) => x.v)) } };
  },
  "desa-belum-listrik": (d) => {
    const baris = turun(d["desa_akses.json"].provinsi.filter((x) => x.non_pln > 0).map((x) => ({ label: x.nama, v: x.non_pln, belum: x.belum, pvout: x.pvout ?? null, hidro: x.hidro_kecil_n ? x.hidro_kecil_mw ?? null : null })));
    return { baris,
      kolom: [{ k: "v", judul: n("Desa tanpa PLN", "Villages off PLN", "无国网村庄") }, { k: "belum", judul: kunci("ra.l.tanpa_listrik") }, { k: "pvout", judul: n("Surya (kWh/kWp)", "Solar (kWh/kWp)", "光照（kWh/kWp）") }, { k: "hidro", judul: n("Hidro kecil terdata (MW)", "Recorded small hydro (MW)", "已登记小水电（MW）"), d: 1 }],
      ringkas: { nilai: jumlah(baris, (x) => x.v) } };
  },
  "pltd-pangsa": (d) => {
    const b = d["dedieselisasi.json"].baris;
    const baris = turun(b.filter((x) => x.pltd_mw > 0).map((x) => ({ label: x.provinsi, v: num(x.pangsa_pltd), mw: x.pltd_mw, bpp: x.bpp_maks_terisolasi ?? null })));
    return { baris,
      kolom: [{ k: "v", judul: kunci("ra.l.porsi_diesel"), d: 1 }, { k: "mw", judul: n("PLTD (MW)", "Diesel (MW)", "柴油机组（MW）") }, { k: "bpp", judul: n("BPP terisolasi tertinggi (Rp/kWh)", "Highest isolated cost (Rp/kWh)", "孤网最高成本（盾/kWh）") }],
      ringkas: { nilai: persen(jumlah(b, (x) => x.pltd_gwh), jumlah(b, (x) => x.total_gwh)) } };
  },
  "siap-vs-proyek": (d) => {
    const baris = d["paket_pemda.json"].provinsi.filter((x) => Number.isFinite(x.indeks?.skor)).map((x) => ({ label: x.nama, x: x.indeks.skor * 100, y: num(x.proyek?.mw) }));
    const mx = median(baris.map((x) => x.x)), my = median(baris.map((x) => x.y));
    const siap = turun(baris.filter((b) => b.x >= mx && b.y < my), (b) => b.x);
    return { baris, median: true, sorot: siap.map((b) => b.label), sumbu: { x: n("Skor kesiapan pemda", "Regional readiness score", "地方政府准备度"), y: n("Proyek (MW)", "Projects (MW)", "项目（MW）") },
      ringkas: { nilai: siap.length, nama: siap.slice(0, 3).map((b) => b.label).join(", ") } };
  },
};
