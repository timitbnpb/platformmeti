/* PLTS terapung di waduk. Murni. Satuan: luas waduk ha, daya MWp dan MWac, kedalaman dan panjang m, energi kWh, uang Rp.
   Ukuran dari luas genangan yang ditutup. Produksi = rantai rugi PLTS darat x (PR terapung / PR darat) karena modul lebih dingin.
   Harga jual memakai harga patokan surya (Perpres 112/2022), sama dengan PLTS darat. */
import { arusKas } from "../uang.js";
import { rantaiRugi, jualListrik } from "./plts-darat.js";
import { kunciEmisi } from "./kendaraan.js";

export const mwpDariLuas = (luasHa, genangan, m2PerMwp) => (luasHa * 1e4 * (genangan / 100)) / m2PerMwp;
/** Pengali biaya pelampung dan tambatan: naik per meter di atas 20 m. */
export const faktorDalam = (kedalaman, persenPerM) => 1 + (Math.max(0, kedalaman - 20) * persenPerM) / 100;

export function hitung(m, D) {
  const A = (k) => D.asumsi(k).nilai;
  const m2PerMwp = A("plts_luas_terapung");
  const mwp = mwpDariLuas(m.luas, m.genangan, m2PerMwp);
  if (mwp < 0.1) return { tolak: [{ isian: "luas", kunci: "tolak.kecil" }] };
  const kwp = mwp * 1000, mwac = mwp / m.rasio;

  const darat = rantaiRugi(m, A).pr, dingin = A("plts_terapung_pr") / A("plts_pr");
  const produksi = kwp * m.gti * darat * dingin;

  const acuan = A("plts_terapung_capex"), dalam = faktorDalam(m.kedalaman, A("plts_biaya_dalam"));
  const skala = (kwp * m.harga_usd * m.kurs) / acuan;
  const modulInverter = A("plts_modul_inverter") * 1000, pelampungUsd = A("plts_terapung_pelampung") * 1000;
  const capexModul = skala * modulInverter, capexPelampung = skala * pelampungUsd * dalam, capexPasang = skala * Math.max(0, acuan - modulInverter - pelampungUsd);
  const sirkuit = Math.ceil(mwac / 10);
  const kabelAir = m.jarak_darat * sirkuit * A("plts_kabel_air");
  const tegangan = mwac <= 10 ? 20 : 150;
  const jaringan = m.jarak * (tegangan === 20 ? A("pltmh_jaringan") : A("plts_jaringan_150kv"));
  const capex = capexModul + capexPelampung + capexPasang + kabelAir + jaringan, om = m.om_usd * mwac * m.kurs;
  const u = jualListrik(m, D, { capex, capexAlat: capexModul, om, kwhTahun1: produksi });

  // pembanding di darat pada kapasitas yang sama: tanpa pelampung dan kabel air, ditambah lahan
  const capexDarat = kwp * A("plts_darat_capex") * m.kurs + mwp * A("plts_luas_darat") * A("plts_harga_lahan") + jaringan;
  const lcoeDarat = arusKas({ capex: capexDarat, opexTahun: A("plts_darat_opex") * mwac * m.kurs, umur: A("plts_umur"), diskonto: m.diskonto / 100, kwh: kwp * m.gti * darat }).ukuran.lcoe;
  const lcoeAir = arusKas({ capex, opexTahun: om, umur: A("plts_umur"), diskonto: m.diskonto / 100, kwh: produksi }).ukuran.lcoe;

  const modul = Math.ceil((kwp * 1000) / m.modul_wp), anker = Math.ceil(mwp * A("plts_anker_per_mwp"));
  const air = mwp * m2PerMwp * A("evaporasi_waduk") * (A("evaporasi_hemat") / 100);
  const peringatan = [{ kunci: "ingat.izin", nilai: {} }];
  if (m.genangan > 20) peringatan.unshift({ kunci: "ingat.genangan", nilai: {} });
  if (m.fluktuasi > m.kedalaman / 2) peringatan.push({ kunci: "ingat.fluktuasi", nilai: {} });
  if (u.ukuran.dscr != null && u.ukuran.dscr < 1.3) peringatan.push({ kunci: "ingat.dscr", nilai: { dscr: u.ukuran.dscr } });

  const emisi = kunciEmisi(m.prov);

  return {
    tolak: [],
    utama: [
      { id: "mwp", nilai: mwp, satuan: "MWp" },
      { id: "produksi", nilai: produksi / 1000, satuan: "MWh" },
      { id: "capex", nilai: capex, satuan: "Rp" },
      { id: "irr", nilai: u.ukuran.irr == null ? null : u.ukuran.irr * 100, satuan: "%" },
      { id: "air", nilai: air, satuan: "m3" },
    ],
    rancangan: [
      { id: "modul", jumlah: modul, satuan: "unit", nilai: `${Math.round(m.modul_wp)} Wp` },
      { id: "pelampung", jumlah: Math.ceil(modul * 1.3), satuan: "unit", nilai: null, ket: "ket.pelampung" },
      { id: "anker", jumlah: anker, satuan: "unit", nilai: null, ket: "ket.anker" },
      { id: "tali", jumlah: anker * m.kedalaman * A("plts_tali_faktor"), satuan: "m", nilai: null, ket: "ket.tali" },
      { id: "kabel_air", jumlah: sirkuit, satuan: "sirkuit", nilai: `${Math.round(m.jarak_darat)} m`, ket: "ket.kabel_air" },
      { id: "inverter", jumlah: Math.ceil(mwac / m.inverter_mw - 1e-9), satuan: "unit", nilai: `${m.inverter_mw} MW`, ket: "ket.inverter" },
      { id: "genangan", jumlah: (mwp * m2PerMwp) / 1e4, satuan: "ha", nilai: null, ket: "ket.genangan" },
    ],
    produksi: { tahunan_kwh: produksi, bulanan_kwh: [] },
    capex: {
      total: capex,
      baris: [
        { id: "modul_inverter", nilai: capexModul, asumsi: "plts_modul_inverter" },
        { id: "pelampung", nilai: capexPelampung, asumsi: "plts_terapung_pelampung" },
        { id: "pemasangan", nilai: capexPasang, asumsi: "plts_terapung_capex" },
        { id: "kabel_air", nilai: kabelAir, asumsi: "plts_kabel_air" },
        { id: "jaringan", nilai: jaringan, asumsi: tegangan === 20 ? "pltmh_jaringan" : "plts_jaringan_150kv" },
      ],
    },
    opex: { total: om, baris: [{ id: "om", nilai: om, asumsi: "plts_terapung_opex" }] },
    arus: u.arus,
    ukuran: u.ukuran,
    emisi: { ton_per_tahun: (produksi * A(emisi)) / 1000, asumsi: emisi },
    grafik: [
      { id: "banding", bentuk: "batang", x: ["banding.terapung", "banding.darat"], seri: [{ id: "lcoe", y: [lcoeAir, lcoeDarat] }], satuan: "Rp/kWh" },
      u.grafik,
    ],
    peringatan,
  };
}
