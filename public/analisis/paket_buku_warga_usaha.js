/* Figur /pengetahuan buku rumah-tangga dan usaha. Fungsi hitung murni dari public/data; bentuk hasil seperti paket_investor. */
import { n, jumlah, median, turun } from "./alat.js";
import { lcoe } from "../inti/kelayakan_rumus.js";

const TARIF = (d) => d["pasar_listrik.json"].tarif;
const kiniTarif = (d) => TARIF(d).triwulan.at(-1);
/* B-3 dan I-3 siang hari: tarif LWBP (bahan sosialisasi Permen ESDM 7/2024, dikutip di pengetahuan/usaha.json); 1.114,74 di deret tarif adalah biaya kVArh. */
const LWBP_B3 = 1035.78;
const HIT = (d) => d["plts_atap_hitung.json"];
const nilai = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v.nilai]));
const asumsi = (d, jenis) => ({ ...nilai(HIT(d).asumsi.umum), ...nilai(HIT(d).asumsi[jenis]) });
const pvoutTengah = (d) => median(HIT(d).provinsi.map((x) => x.pvout_kwh_per_kwp_tahun));
const RT = [["r1m-900", n("R-1M 900 VA", "R-1M 900 VA", "R-1M 900 VA")], ["r1-b2-pju", n("R-1 1.300-2.200 VA", "R-1 1,300-2,200 VA", "R-1 1300-2200 VA")], ["r2-r3-p1-p3", { k: "gbk.r_2_dan_r_3_3_500_va_ke_atas" }]];

/** Uang kumulatif 1 kWp per tahun ke-0 sampai `lama`: hemat tagihan lawan biaya pasang, rawat, dan ganti inverter. */
export function arusKas(a, pvout, tarif, pakai = a.pakai_sendiri_persen, lama = a.umur_tahun) {
  const capex = a.harga_per_kwp_idr;
  let hemat = 0, biaya = capex;
  const hasil = [{ tahun: 0, hemat, biaya }];
  for (let t = 1; t <= lama; t++) {
    hemat += pvout * (1 - a.degradasi_persen_per_tahun / 100) ** (t - 1) * (pakai / 100) * tarif * (1 + a.kenaikan_tarif_persen_per_tahun / 100) ** (t - 1);
    biaya += (capex * a.om_persen_per_tahun) / 100 + (t === a.ganti_inverter_tahun ? (capex * a.ganti_inverter_persen_capex) / 100 : 0);
    hasil.push({ tahun: t, hemat, biaya });
  }
  return hasil;
}
/** Tahun (pecahan) saat hemat kumulatif menyamai biaya; null bila tidak tercapai dalam 40 tahun. */
export function balikModal(a, pvout, tarif, pakai) {
  const k = arusKas(a, pvout, tarif, pakai, 40), i = k.findIndex((x) => x.hemat >= x.biaya);
  if (i < 1) return null;
  const s0 = k[i - 1].biaya - k[i - 1].hemat, s1 = k[i].hemat - k[i].biaya;
  return i - 1 + s0 / (s0 + s1);
}

export const hitung = {
  "wu-tarif-keekonomian": (d) => {
    const t = TARIF(d), i = t.tahun.length - 1;
    const baris = t.golongan.filter((g) => g.kode.startsWith("R")).map((g) => ({ label: g.kode, a: g.tarif_rp_kwh[i], b: g.keekonomian_rp_kwh[i] }));
    const r = baris[0];
    return { baris, kepA: n(`Tarif dibayar ${t.tahun[i]}`, `Tariff paid ${t.tahun[i]}`, `${t.tahun[i]}年实付电价`), kepB: n("Tarif keekonomian", "Cost-reflective tariff", "经济电价"), ringkas: { nilai: (r.a / r.b) * 100 } };
  },
  "wu-plts-hemat-provinsi": (d) => {
    const a = asumsi(d, "rumah"), tarif = kiniTarif(d).nilai_rp_kwh["r1-b2-pju"];
    const baris = turun(HIT(d).provinsi.map((p) => ({ kode: p.kode, label: p.provinsi, v: (p.pvout_kwh_per_kwp_tahun * (a.pakai_sendiri_persen / 100) * tarif) / 1000 })));
    return { baris, ringkas: { nilai: median(baris.map((x) => x.v)) } };
  },
  "wu-plts-arus-kas": (d) => {
    const a = asumsi(d, "rumah"), tarif = kiniTarif(d).nilai_rp_kwh["r1-b2-pju"];
    const p = turun(HIT(d).provinsi, (x) => x.pvout_kwh_per_kwp_tahun), atas = arusKas(a, p[0].pvout_kwh_per_kwp_tahun, tarif), bawah = arusKas(a, p.at(-1).pvout_kwh_per_kwp_tahun, tarif);
    const baris = atas.map((x, i) => ({ label: String(x.tahun), atas: x.hemat / 1e6, bawah: bawah[i].hemat / 1e6, biaya: x.biaya / 1e6 }));
    const seri = [{ k: "atas", nama: n(`Hemat, matahari tertinggi (${p[0].provinsi})`, `Savings, sunniest (${p[0].provinsi})`, `节省额，日照最高（${p[0].provinsi}）`) }, { k: "bawah", nama: n(`Hemat, matahari terendah (${p.at(-1).provinsi})`, `Savings, least sunny (${p.at(-1).provinsi})`, `节省额，日照最低（${p.at(-1).provinsi}）`) }, { k: "biaya", nama: { k: "gbk.biaya_pasang_dan_rawat" } }];
    return { baris, seri, ringkas: { nilai: balikModal(a, pvoutTengah(d), tarif) } };
  },
  "wu-plts-pakai-sendiri": (d) => {
    const a = asumsi(d, "rumah"), pv = pvoutTengah(d), t = kiniTarif(d).nilai_rp_kwh, porsi = [40, 55, 70, 85, 100];
    const baris = RT.flatMap(([k, label]) => porsi.map((s) => ({ label, kolom: `${s}%`, v: balikModal(a, pv, t[k], s) })));
    return { baris, ringkas: { nilai: balikModal(a, pv, t["r1-b2-pju"], 100) } };
  },
  "wu-kuota-plts": (d) => {
    const q = d["plts_atap.json"], seri = q.regional.map((r) => ({ k: r.kode, nama: r.nama }));
    const baris = Object.keys(q.total.per_tahun).map((th) => ({ label: th, ...Object.fromEntries(q.baris.filter((x) => x.tahun === +th).map((x) => [x.regional, x.kuota_mw])) }));
    return { baris, seri, ringkas: { nilai: q.total.jumlah_mw } };
  },
  "wu-harga-baterai": (d) => {
    const t = d["harga_komponen.json"].deret.find((x) => x.id === "pack").titik;
    return { baris: t.map((x) => ({ label: String(x.x), v: x.y })), ringkas: { nilai: (1 - t.at(-1).y / t[0].y) * 100 } };
  },
  "wu-tarif-triwulan": (d) => {
    const t = TARIF(d), kunci = ["r1m-900", "r1-b2-pju", "r2-r3-p1-p3", "b3-i3", "p2", "i4"];
    const nama = [n("R-1M 900 VA", "R-1M 900 VA", "R-1M 900 VA"), { k: "gbk.r_1_1_300_2_200_va_dan_b_2" }, n("R-2, R-3, P-1, P-3", "R-2, R-3, P-1, P-3", "R-2、R-3、P-1、P-3"), { k: "gbk.b_3_dan_i_3" }, n("P-2", "P-2", "P-2"), n("I-4", "I-4", "I-4")];
    const baris = t.triwulan.map((x) => ({ label: x.periode, ...x.nilai_rp_kwh }));
    const [a, b] = [t.triwulan[0], t.triwulan.at(-1)].map((x) => x.nilai_rp_kwh["r2-r3-p1-p3"]);
    return { baris, seri: kunci.map((k, i) => ({ k, nama: nama[i] })), ringkas: { nilai: (b / a - 1) * 100 } };
  },
  "wu-usaha-plts-200": (d) => {
    const a = asumsi(d, "industri"), pv = pvoutTengah(d), t = { ...kiniTarif(d).nilai_rp_kwh, "b3-i3": LWBP_B3 }, kwp = 200;
    const baris = [["r1-b2-pju", "B-2"], ["b3-i3", "B-3, I-3"], ["i4", "I-4"]].map(([k, label]) => ({ label, tarif: t[k], hemat: (kwp * pv * (a.pakai_sendiri_persen / 100) * t[k]) / 1e6, modal: balikModal(a, pv, t[k]) }));
    return { baris, kolom: [{ k: "hemat", judul: n("Hemat tahun pertama (Rp juta)", "First-year savings (Rp million)", "首年节省（百万印尼盾）") }, { k: "tarif", judul: n("Tarif (Rp/kWh)", "Tariff (Rp/kWh)", "电价（印尼盾/千瓦时）") }, { k: "modal", judul: n("Balik modal (tahun)", "Payback (years)", "回本年数"), d: 1 }], ringkas: { nilai: baris[1].modal } };
  },
  "wu-usaha-lcoe-atap": (d) => {
    const a = asumsi(d, "industri"), tarif = LWBP_B3, capex = a.harga_per_kwp_idr;
    /* ganti inverter diratakan ke biaya rawat tahunan */
    const opex = (capex * (a.om_persen_per_tahun + a.ganti_inverter_persen_capex / a.umur_tahun)) / 100;
    const baris = turun(HIT(d).provinsi.map((p) => ({ label: p.provinsi, v: lcoe({ capex, opex, umur: a.umur_tahun, wacc: a.diskonto_persen / 100, kwhPerKw: p.pvout_kwh_per_kwp_tahun * (a.pakai_sendiri_persen / 100) }) / 100 })));
    return { baris, ref: tarif, ringkas: { nilai: median(baris.map((x) => x.v)) } };
  },
  "wu-emisi-jaringan": (d) => {
    const f = d["karbon_pasar.json"].faktor_emisi;
    const baris = turun(f.grid_est.map((g) => ({ label: g.nama, v: g.intensitas_t_per_mwh })));
    return { baris, ref: f.pltu_batubara_t_per_mwh, ringkas: { nilai: baris.find((x) => x.label === "Jawa-Bali").v } };
  },
  "wu-harga-karbon": (d) => {
    const k = d["karbon_pasar.json"], a = d["alat_asumsi.json"].asumsi, b = k.idxcarbon.bulanan.slice(-12);
    const baris = [
      { label: { k: "gbk.pajak_karbon_tarif_minimum_belum_berlaku" }, v: k.pajak_karbon.tarif_minimum_rp_per_ton },
      { label: n("IDXCarbon, rata-rata 12 bulan", "IDXCarbon, 12-month average", "IDXCarbon近12个月均价"), v: jumlah(b, (x) => x.nilai_idr) / jumlah(b, (x) => x.volume) },
      { label: n("Sertifikat CBAM, triwulan III 2026", "CBAM certificate, Q3 2026", "CBAM证书，2026年第三季度"), v: a.harga_cbam.nilai * a.kurs_eur.nilai },
    ];
    return { baris, ringkas: { nilai: baris[2].v / baris[1].v } };
  },
  "wu-idxcarbon": (d) => {
    const b = d["karbon_pasar.json"].idxcarbon.bulanan;
    return { baris: b.map((x) => ({ label: x.periode, v: x.harga_rata })), ringkas: { nilai: b.at(-1).harga_rata } };
  },
};
