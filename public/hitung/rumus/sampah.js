/* Sampah jadi energi: insinerasi (PLTSa), RDF, atau gas TPA. Murni. Satuan: sampah ton basah per hari, komposisi persen berat basah,
   nilai kalor GJ/ton basah, daya MW, energi kWh per tahun, uang Rp.
   Nilai kalor = jumlah (porsi x (1 - kadar air) x nilai kalor kering) - 2,44 x kadar air campuran. */
import { arusKas } from "../uang.js";
import { UAP_AIR, lhvBasah } from "./biomassa.js";
import { tarifBio, skemaDari, jumlahBaris } from "./biogas.js";

export const FRAKSI = ["makanan", "plastik", "kertas", "kayu", "tekstil", "karet", "logam", "lain"];
const DAPAT_BAKAR = ["plastik", "kertas", "kayu", "tekstil", "karet"];
const KUNCI_KALOR = { makanan: "kalor_sampah_sisa_makanan", plastik: "kalor_sampah_plastik", kertas: "kalor_sampah_kertas", kayu: "kalor_sampah_kayu", tekstil: "kalor_sampah_tekstil", karet: "kalor_sampah_karet", logam: "kalor_sampah_logam", lain: "kalor_sampah_lain" };

/** porsi {fraksi: pecahan} -> {lhv, air} campuran basah. */
export function kalorCampuran(porsi, kalorKering, air) {
  let bakar = 0, w = 0;
  for (const f of Object.keys(porsi)) { bakar += porsi[f] * (1 - air[f]) * kalorKering[f]; w += porsi[f] * air[f]; }
  return { lhv: bakar - UAP_AIR * w, air: w };
}

export function hitung(m, D) {
  const A = (k) => D.asumsi(k).nilai;
  const kurs = A("kurs_rp_usd");
  const porsi = {};
  for (const f of FRAKSI.slice(0, -1)) porsi[f] = m["k_" + f] / 100;
  porsi.lain = 1 - Object.values(porsi).reduce((a, b) => a + b, 0);
  if (porsi.lain < -1e-9) return { tolak: [{ isian: "k_makanan", kunci: "tolak.komposisi" }] };
  porsi.lain = Math.max(0, porsi.lain);
  const kering = Object.fromEntries(FRAKSI.map((f) => [f, A(KUNCI_KALOR[f])]));
  const air = Object.fromEntries(FRAKSI.map((f) => [f, A("air_sampah_" + f) / 100]));
  const { lhv, air: w } = kalorCampuran(porsi, kering, air);
  const ton = m.ton_hari * 365;
  // CO2 fosil (plastik, serat dan karet sintetis) yang keluar saat dibakar, mengurangi emisi yang dihindari
  const co2Fosil = ton * ["plastik", "tekstil", "karet"].reduce((s, f) => s + porsi[f] * (1 - air[f]) * A("co2_fosil_" + f), 0);
  const cukupKalor = lhv >= A("sampah_kalor_min");

  // RDF: fraksi yang bisa dibakar dipungut lalu dikeringkan
  const wRdf = A("rdf_kadar_air") / 100;
  const keringRdf = DAPAT_BAKAR.reduce((s, f) => s + porsi[f] * (1 - air[f]), 0);
  const rdfTon = (ton * keringRdf * (A("rdf_pungut") / 100)) / (1 - wRdf);
  const lhvKeringRdf = keringRdf > 0 ? DAPAT_BAKAR.reduce((s, f) => s + porsi[f] * (1 - air[f]) * kering[f], 0) / keringRdf : 0;
  const lhvRdf = lhvKeringRdf ? lhvBasah(lhvKeringRdf, 0, wRdf) : 0;

  const jalur = {
    insinerasi: () => {
      const kwhTon = Math.max(0, lhv * 1000 / 3.6) * A("pltsa_efisiensi") * (1 - A("pltsa_parasit") / 100);
      const kwh = kwhTon * ton, mw = kwh / 1000 / (8760 * A("pltsa_ketersediaan"));
      const baris = [{ id: "pltsa", nilai: mw * 1000 * A("pltsa_capex") * kurs, asumsi: "pltsa_capex" }];
      const opex = [{ id: "om", nilai: mw * A("pltsa_opex") * kurs, asumsi: "pltsa_opex" }, { id: "variabel", nilai: (kwh / 1000) * A("pltsa_opex_variabel") * kurs, asumsi: "pltsa_opex_variabel" }];
      return { kwh, mw, kwhTon, baris, opex, umur: A("pltsa_umur"), jualan: () => kwh * m.tarif, emisi: ["faktor_emisi_grid", (kwh * A("faktor_emisi_grid")) / 1000 - co2Fosil] };
    },
    rdf: () => {
      const baris = [{ id: "rdf", nilai: m.ton_hari * A("rdf_capex"), asumsi: "rdf_capex" }];
      const opex = [{ id: "om", nilai: baris[0].nilai * (A("rdf_om") / 100), asumsi: "rdf_om" }, { id: "listrik", nilai: ton * A("rdf_listrik") * A("tarif_i3"), asumsi: "rdf_listrik" }];
      return { kwh: 0, mw: 0, baris, opex, umur: A("rdf_umur"), jualan: () => rdfTon * m.harga_rdf, emisi: ["faktor_emisi_batubara", (rdfTon * lhvRdf * A("faktor_emisi_batubara")) / 1000 - co2Fosil * (A("rdf_pungut") / 100)] };
    },
    tpa: () => {
      const kwh = ton * A("tpa_gas_kwh_per_ton"), mw = kwh / 1000 / (8760 * A("tpa_gas_ketersediaan"));
      const baris = [{ id: "tpa", nilai: mw * 1000 * A("tpa_gas_capex") * kurs, asumsi: "tpa_gas_capex" }];
      const opex = [{ id: "om", nilai: mw * A("tpa_gas_opex") * kurs, asumsi: "tpa_gas_opex" }, { id: "variabel", nilai: (kwh / 1000) * A("tpa_gas_opex_variabel") * kurs, asumsi: "tpa_gas_opex_variabel" }];
      const tarif = tarifBio(D, "PLTBg", mw, m.prov), umur = Math.min(A("pltsa_umur"), D.data.peluang.harga_patokan.teknologi.bioenergi.tahun_maks.PLTBg);
      return { kwh, mw, baris, opex, umur, jualan: (y) => kwh * tarif(y), emisi: ["faktor_emisi_grid", (kwh * A("faktor_emisi_grid")) / 1000] };
    },
  };
  const olah = Object.fromEntries(Object.entries(jalur).map(([k, f]) => [k, f()]));
  const p = olah[m.jalur];
  if (m.jalur === "insinerasi" && !cukupKalor) return { tolak: [{ isian: "k_makanan", kunci: "tolak.basah", param: { lhv: Math.round(lhv * 10) / 10, min: A("sampah_kalor_min") } }] };
  if (m.jalur === "rdf" && !(rdfTon > 0 && lhvRdf > 0)) return { tolak: [{ isian: "k_plastik", kunci: "tolak.rdf" }] };

  const baris = [...p.baris, { id: "cadangan", nilai: (jumlahBaris(p.baris) * m.cadangan) / 100 }];
  const capex = jumlahBaris(baris), opex = jumlahBaris(p.opex);
  const tipping = ton * m.tipping;
  const { arus, ukuran } = arusKas({
    capex, opexTahun: opex, manfaatTahun: (y) => p.jualan(y) + tipping, umur: p.umur, skema: skemaDari(m),
    pajak: { tarif: m.pajak / 100 }, diskonto: m.diskonto / 100, kwh: p.kwh || null,
  });

  const peringatan = [{ kunci: "ingat.komposisi", nilai: {} }];
  if (m.jalur === "insinerasi" && m.ton_hari < 1000) peringatan.push({ kunci: "ingat.psel", nilai: {} });
  if (m.jalur === "tpa") peringatan.push({ kunci: "ingat.tpa", nilai: {} });
  if (m.jalur === "rdf") peringatan.push({ kunci: "ingat.rdf", nilai: {} });
  if (p.jualan(1) + tipping < opex) peringatan.push({ kunci: "ingat.rugi", nilai: {} });
  if (p.emisi[1] < 0) peringatan.push({ kunci: "ingat.emisi_naik", nilai: {} });

  const nama = ["insinerasi", "rdf", "tpa"].filter((k) => k !== "insinerasi" || cukupKalor), x = nama.map((k) => "pilihan.jalur." + k);
  return {
    tolak: [],
    utama: [
      m.jalur === "rdf" ? { id: "rdf", nilai: rdfTon / 365, satuan: "ton/hari" } : { id: "daya", nilai: p.mw, satuan: "MW" },
      { id: "kalor", nilai: lhv, satuan: "GJ/ton" },
      { id: "capex", nilai: capex, satuan: "Rp" },
      { id: "balik", nilai: ukuran.balik, satuan: "tahun" },
    ],
    rancangan: [
      { id: "masuk", jumlah: m.ton_hari, satuan: "ton/hari", nilai: null },
      { id: "air", jumlah: w * 100, satuan: "%", nilai: null, ket: "ket.air" },
      ...(m.jalur === "insinerasi" ? [
        { id: "tungku", jumlah: Math.ceil(m.ton_hari / 600), satuan: "unit", nilai: `${Math.round(m.ton_hari / Math.ceil(m.ton_hari / 600))} ton/hari`, ket: "ket.tungku" },
        { id: "turbin", jumlah: 1, satuan: "unit", nilai: `${Math.round(p.mw * 100) / 100} MW`, ket: "ket.turbin" },
        { id: "gasbuang", jumlah: 1, satuan: "set", nilai: null, ket: "ket.gasbuang" },
        { id: "abu", jumlah: (m.ton_hari * A("sampah_abu")) / 100, satuan: "ton/hari", nilai: null, ket: "ket.abu" },
      ] : m.jalur === "rdf" ? [
        { id: "pilah", jumlah: 1, satuan: "set", nilai: null, ket: "ket.pilah" },
        { id: "produk", jumlah: rdfTon / 365, satuan: "ton/hari", nilai: `${Math.round(lhvRdf * 10) / 10} GJ/ton`, ket: "ket.produk" },
        { id: "sisa", jumlah: m.ton_hari - rdfTon / 365, satuan: "ton/hari", nilai: null, ket: "ket.sisa" },
      ] : [
        { id: "sumur", jumlah: 1, satuan: "set", nilai: null, ket: "ket.sumur" },
        { id: "mesin", jumlah: 1, satuan: "unit", nilai: `${Math.round(p.mw * 100) / 100} MW`, ket: "ket.mesin" },
      ]),
    ],
    produksi: { tahunan_kwh: p.kwh || null, bulanan_kwh: [] },
    capex: { total: capex, baris },
    opex: { total: opex, baris: p.opex },
    arus,
    ukuran,
    emisi: { ton_per_tahun: p.emisi[1], asumsi: p.emisi[0] },
    grafik: [
      { id: "komposisi", bentuk: "batang", x: FRAKSI.map((f) => "fraksi." + f), seri: [{ id: "porsi", y: FRAKSI.map((f) => porsi[f] * 100) }], satuan: "%" },
      { id: "banding_jual", bentuk: "kolom", x, seri: [{ id: "rupiah", y: nama.map((k) => olah[k].jualan(1) + tipping - jumlahBaris(olah[k].opex)) }], satuan: "Rp" },
      { id: "banding_capex", bentuk: "kolom", x, seri: [{ id: "rupiah", y: nama.map((k) => jumlahBaris(olah[k].baris) * (1 + m.cadangan / 100)) }], satuan: "Rp" },
    ],
    peringatan,
  };
}
