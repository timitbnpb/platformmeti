/* Hidrogen hijau. Murni. Satuan: hidrogen kg, energi kWh, daya kW, uang Rp, air m3.
   Elektroliser: kWh/kg = 33,33 / efisiensi (nilai kalor bawah); daya = energi setahun / jam beban penuh.
   PLTS khusus: hari cerah rata-rata berbentuk sinus 12 jam dengan energi = pvout/365; keluaran di atas daya beban terpotong.
   Kompresor: kerja isotermal gas ideal 298 K, 0,341 x ln(p2/p1) / efisiensi kWh/kg.
   LCOH = (capex + nilai kini opex dan ganti) / nilai kini kg, dipecah per komponen sehingga jumlahnya sama.
   Pembanding: hidrogen dari gas bumi (reformasi uap) tanpa penangkapan karbon, diserahkan pada tekanan dan cadangan simpan yang sama. */
import { arusKas } from "../uang.js";
import { kunciEmisi } from "./kendaraan.js";
import { crf } from "../../inti/kelayakan_rumus.js";

const LHV = 33.33, KWH_PER_MMBTU = 293.071;

export const kompresi = (tekanan, awal, efisiensi) => (tekanan > awal ? (0.341 * Math.log(tekanan / awal)) / efisiensi : 0);

/** Jam beban penuh setahun untuk beban 1 kW yang dipasok PLTS `rasio` kWp. */
export function jamPlts(pvout, rasio) {
  const puncak = ((pvout / 365) * Math.PI) / 24; // kW per kWp pada tengah hari
  const n = 240;
  let e = 0;
  for (let i = 0; i < n; i++) e += Math.min(1, rasio * puncak * Math.sin((Math.PI * (i + 0.5)) / n)) * (12 / n);
  return e * 365;
}

export function hitung(m, D) {
  const A = (k) => D.asumsi(k).nilai;
  const kurs = A("kurs_rp_usd"), diskonto = m.diskonto / 100, umur = A("hidrogen_umur");
  const plts = m.sumber === "plts";
  const kwhEl = LHV / (m.efisiensi / 100), kwhKomp = kompresi(m.tekanan, A("elektroliser_tekanan"), A("kompresor_efisiensi"));
  const kwhKg = kwhEl + kwhKomp, kg = m.target * 365;
  const jam = plts ? jamPlts(m.pvout, m.rasio) : m.jam;
  const beban = (kg * kwhKg) / jam, dayaEl = (beban * kwhEl) / kwhKg, modul = Math.ceil(dayaEl / (m.modul_mw * 1000) - 1e-9);
  const terpasang = modul * m.modul_mw * 1000;
  const kwp = plts ? beban * m.rasio : 0;

  const capexEl = terpasang * m.capex_el * kurs;
  const capexKomp = kwhKomp ? (kg / jam) * A("kompresor_capex") * kurs : 0;
  const capexTangki = m.target * m.simpan_hari * A("tangki_h2_capex") * kurs;
  const capexPlts = kwp * A("plts_darat_capex") * kurs;
  const listrik = plts ? 0 : kg * kwhKg * m.harga_listrik;
  const air = (kg * A("hidrogen_air")) / 1000; // m3
  const biayaAir = air * m.harga_air;
  const omEl = (capexEl + capexKomp + capexTangki) * (A("elektroliser_opex") / 100);
  const omPlts = (kwp / 1000) * A("plts_darat_opex") * kurs;
  const emisiKey = kunciEmisi(m.prov);
  const emisiHijau = m.sumber === "jaringan" ? (kg * kwhKg * A(emisiKey)) / 1000 : 0; // ton CO2
  const karbon = emisiHijau * m.harga_karbon;

  const umurStack = A("elektroliser_umur_stack") / jam;
  const ganti = [];
  for (let y = umurStack; y < umur - 1e-9; y += umurStack) ganti.push({ tahun: Math.floor(y) + 1, nilai: capexEl * (A("elektroliser_ganti_stack") / 100) });

  const baris = [
    { id: "elektroliser", nilai: capexEl, asumsi: "elektroliser_capex" },
    ...(capexKomp ? [{ id: "kompresor", nilai: capexKomp, asumsi: "kompresor_capex" }] : []),
    { id: "tangki", nilai: capexTangki, asumsi: "tangki_h2_capex" },
    ...(plts ? [{ id: "plts", nilai: capexPlts, asumsi: "plts_darat_capex" }] : []),
  ];
  const opexBaris = [
    ...(listrik ? [{ id: "listrik", nilai: listrik }] : []),
    { id: "air", nilai: biayaAir, asumsi: "air_harga" },
    { id: "om", nilai: omEl, asumsi: "elektroliser_opex" },
    ...(plts ? [{ id: "om_plts", nilai: omPlts, asumsi: "plts_darat_opex" }] : []),
    ...(karbon ? [{ id: "karbon", nilai: karbon }] : []),
  ];
  const capex = baris.reduce((s, b) => s + b.nilai, 0), opex = opexBaris.reduce((s, b) => s + b.nilai, 0);
  const pinjam = m.skema === "pinjaman";
  const { arus, ukuran } = arusKas({
    capex, opexTahun: opex, manfaatTahun: kg * m.harga_jual, umur, ganti, diskonto, kwh: kg,
    skema: pinjam ? { utang: A("porsi_pinjaman") / 100, bunga: m.bunga / 100, tenor: m.tenor } : {},
    pajak: { tarif: A("pajak_badan") / 100 },
  });
  const lcoh = ukuran.lcoe;

  /* pecahan LCOH: anuitas = jumlah faktor diskonto selama umur */
  const anuitas = 1 / crf(diskonto, umur);
  const stack = ganti.reduce((s, g) => s + g.nilai / (1 + diskonto) ** g.tahun, 0);
  const perKg = (tahunan) => tahunan / kg, modalKg = (x) => x / (anuitas * kg);
  const komponen = [
    ["listrik", perKg(listrik) + modalKg(capexPlts) + perKg(omPlts)],
    ["elektroliser", modalKg(capexEl + stack)],
    ["kompresi", modalKg(capexKomp + capexTangki)],
    ["rawat", perKg(omEl)],
    ["air", perKg(biayaAir)],
    ...(karbon ? [["karbon", perKg(karbon)]] : []),
  ];

  /* gas bumi: bahan bakar, modal pabrik, rawat, dan karbon per kg */
  const mmbtuKg = LHV / (A("smr_efisiensi") / 100) / KWH_PER_MMBTU;
  // ton CO2 per kg H2; dengan listrik jaringan, kompresor pembanding ikut beremisi
  const emisiGas = (mmbtuKg * KWH_PER_MMBTU * 0.0036 * A("faktor_emisi_gas")) / 1000 + (m.sumber === "jaringan" ? (kwhKomp * A(emisiKey)) / 1000 : 0);
  const modalSmr = ((LHV * A("smr_capex")) / A("smr_jam")) * kurs; // Rp per (kg per tahun)
  /* serah setara: kompresor (ukuran menurut jam reformasi), tangki, perawatan, dan listrik kompresi; PLTS khusus memakai tarif industri */
  const listrikGas = plts ? A("tarif_i3") : m.harga_listrik;
  const kompGas = kwhKomp ? (kg / A("smr_jam")) * A("kompresor_capex") * kurs : 0;
  const serahGas = ((kompGas + capexTangki) * (crf(diskonto, umur) + A("elektroliser_opex") / 100)) / kg + kwhKomp * listrikGas;
  const lcohGas = mmbtuKg * m.harga_gas * kurs + modalSmr * (crf(diskonto, umur) + A("smr_opex") / 100) + serahGas + emisiGas * m.harga_karbon;

  const garis = plts
    ? (() => {
        const x = [1, 1.3, 1.6, 1.9, 2.2, 2.5];
        const y = x.map((r) => hitungRasio(r));
        return { id: "rasio", bentuk: "garis", x: x.map(String), seri: [{ id: "hijau", y }, { id: "gas", y: x.map(() => lcohGas) }], satuan: "Rp" };
      })()
    : (() => {
        const x = [200, 400, 600, 800, 1000, 1200, 1400];
        return { id: "harga_listrik", bentuk: "garis", x: x.map(String), seri: [{ id: "hijau", y: x.map((h) => lcoh + kwhKg * (h - m.harga_listrik)) }, { id: "gas", y: x.map((h) => lcohGas + kwhKomp * (h - m.harga_listrik)) }], satuan: "Rp" };
      })();

  /** LCOH bila rasio PLTS terhadap beban diganti (elektroliser ikut berubah daya). */
  function hitungRasio(r) {
    const j = jamPlts(m.pvout, r), bb = (kg * kwhKg) / j, el = Math.ceil((bb * kwhEl) / kwhKg / (m.modul_mw * 1000) - 1e-9) * m.modul_mw * 1000 * m.capex_el * kurs;
    const komp = kwhKomp ? (kg / j) * A("kompresor_capex") * kurs : 0, kp = bb * r;
    const modal = el + komp + capexTangki + kp * A("plts_darat_capex") * kurs;
    const tahun = biayaAir + (el + komp + capexTangki) * (A("elektroliser_opex") / 100) + (kp / 1000) * A("plts_darat_opex") * kurs;
    let pv = 0;
    for (let y = A("elektroliser_umur_stack") / j; y < umur - 1e-9; y += A("elektroliser_umur_stack") / j) pv += (el * (A("elektroliser_ganti_stack") / 100)) / (1 + diskonto) ** (Math.floor(y) + 1);
    return (modal + pv) / (anuitas * kg) + tahun / kg;
  }

  const emisiBersih = kg * emisiGas - emisiHijau;
  const peringatan = [{ kunci: "ingat.awal", nilai: {} }];
  if (m.sumber === "jaringan") peringatan.push({ kunci: "ingat.jaringan", nilai: { kg_co2: (emisiHijau * 1000) / kg } });
  if (lcoh > lcohGas) peringatan.push({ kunci: "ingat.mahal", nilai: { selisih: Math.round(lcoh - lcohGas) } });
  if (modul * m.modul_mw * 1000 > dayaEl * 1.5) peringatan.push({ kunci: "ingat.modul", nilai: {} });

  return {
    tolak: [],
    utama: [
      { id: "lcoh", nilai: lcoh, satuan: "Rp/kg" },
      { id: "lcoh_gas", nilai: lcohGas, satuan: "Rp/kg" },
      { id: "capex", nilai: capex, satuan: "Rp" },
      { id: "daya", nilai: terpasang / 1000, satuan: "MW" },
    ],
    rancangan: [
      { id: "elektroliser", jumlah: modul, satuan: "unit", nilai: `${m.modul_mw} MW`, ket: "ket.elektroliser" },
      { id: "jam", jumlah: jam, satuan: "jam_thn", nilai: null, ket: "ket.jam" },
      ...(plts ? [{ id: "plts", jumlah: kwp / 1000, satuan: "MWp", nilai: null, ket: "ket.plts" }] : [{ id: "sambungan", jumlah: beban / 1000, satuan: "MW", nilai: null, ket: "ket.sambungan" }]),
      { id: "listrik", jumlah: (kg * kwhKg) / 1000, satuan: "MWh", nilai: null, ket: "ket.listrik" },
      { id: "air", jumlah: (m.target * A("hidrogen_air")) / 1000, satuan: "m3_hari", nilai: null, ket: "ket.air" },
      ...(capexKomp ? [{ id: "kompresor", jumlah: kg / jam, satuan: "kg_jam", nilai: `${m.tekanan} bar`, ket: "ket.kompresor" }] : []),
      { id: "tangki", jumlah: m.target * m.simpan_hari, satuan: "kg", nilai: null, ket: "ket.tangki" },
      { id: "stack", jumlah: ganti.length, satuan: "x", nilai: null, ket: "ket.stack" },
      { id: "oksigen", jumlah: (kg * 8) / 1000, satuan: "ton_thn", nilai: null, ket: "ket.oksigen" },
    ],
    produksi: { tahunan_kwh: kg * LHV, bulanan_kwh: [] },
    capex: { total: capex, baris },
    opex: { total: opex, baris: opexBaris },
    arus,
    ukuran: { ...ukuran, lcoe: null },
    emisi: { ton_per_tahun: emisiBersih, asumsi: m.sumber === "jaringan" ? emisiKey : "faktor_emisi_gas" },
    grafik: [
      { id: "komponen", bentuk: "batang", x: komponen.map(([k]) => "komponen." + k), seri: [{ id: "lcoh", y: komponen.map(([, v]) => v) }], satuan: "Rp" },
      garis,
    ],
    peringatan,
  };
}
