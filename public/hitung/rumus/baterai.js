/* Baterai (BESS): geser beban, potong puncak, cadangan. Murni. Satuan: daya kW, energi kWh, uang Rp; "persen" 0..100.
   Ukuran: energi per pengosongan = daya x jam; kapasitas terpasang = energi / (kedalaman pakai x akar efisiensi x sisa kapasitas akhir umur),
   dibulatkan ke jumlah kabinet, dan tidak boleh kurang dari daya (batas laju 1C). Inverter (PCS) dibulatkan ke modul.
   Geser dan potong puncak: satu pengosongan per hari, hanya jam WBP (5 jam, 17.00-22.00) yang dibayar dengan faktor K;
   isi ulang pada tarif LWBP. Cadangan: tiap kejadian padam paling lama dilayani selama `jam`. Tanpa pajak penghasilan. */
import { arusKas } from "../uang.js";
import { sisaKapasitas } from "../../inti/baterai_rumus.js";

export const JAM_WBP = 5;

export function ukuran({ daya, jam, dod, eff, eol, unit_kwh, unit_kw }) {
  const energi = daya * jam, butuh = energi / ((dod / 100) * Math.sqrt(eff / 100) * (eol / 100));
  const kabinet = Math.max(Math.ceil(butuh / unit_kwh - 1e-9), Math.ceil(daya / unit_kwh - 1e-9));
  const modul = Math.ceil(daya / unit_kw - 1e-9);
  return { energi, butuh, kabinet, kwh: kabinet * unit_kwh, modul, kw: modul * unit_kw };
}

export function hitung(m, D) {
  const A = (k) => D.asumsi(k).nilai;
  const kurs = A("kurs_rp_usd"), eff = m.eff / 100;
  const u = ukuran(m), cadangan = m.fungsi === "cadangan";
  // kWh keluar setahun yang bernilai
  const tertutup = Math.min(m.padam_jam, m.kejadian * m.jam);
  const keluar = cadangan ? m.daya * tertutup : m.daya * Math.min(m.jam, JAM_WBP) * m.hari;
  const masuk = keluar / eff;
  const siklus = keluar / u.energi;
  const umur = Math.max(1, Math.round(A("baterai_umur")));
  // degradasi linear: umur pakai = yang lebih dulu tercapai, kalender atau jumlah siklus
  const umurBat = Math.max(1, Math.floor(Math.min(umur, siklus ? A("bess_siklus") / siklus : Infinity)));
  const capexBaris = [
    { id: "modul", nilai: u.kwh * m.harga_energi * kurs, asumsi: "bess_energi" },
    { id: "pcs", nilai: u.kw * m.harga_daya * kurs, asumsi: "bess_daya" },
    { id: "lain", nilai: u.kwh * m.harga_lain * kurs, asumsi: "bess_proyek_lain" },
  ];
  const capex = capexBaris.reduce((s, b) => s + b.nilai, 0);
  const ganti = [];
  for (let y = umurBat + 1; y <= umur; y += umurBat) ganti.push({ tahun: y, nilai: capexBaris[0].nilai });
  const om = (u.kw / 1000) * A("bess_opex") * kurs, isi = masuk * m.tarif;
  const nilaiKeluar = keluar * (cadangan ? m.nilai_padam : m.tarif * m.faktor_k);
  const puncak = m.fungsi === "puncak" ? m.daya * m.biaya_puncak * 12 : 0;
  const naik = m.naik / 100, faktor = (y) => (1 + naik) ** (y - 1);
  const { arus, ukuran: uk } = arusKas({
    capex, umur, ganti, diskonto: m.diskonto / 100, kwh: keluar,
    opexTahun: (y) => om + isi * faktor(y),
    manfaatTahun: (y) => (nilaiKeluar + puncak) * faktor(y),
    skema: m.porsi_utang > 0 ? { utang: m.porsi_utang / 100, bunga: m.bunga / 100, tenor: m.tenor } : {},
  });
  const hemat = nilaiKeluar + puncak - isi - om;

  // jadwal harian: lepas mulai 17.00, isi mulai 22.00 dengan daya inverter
  const lepasJam = cadangan ? m.jam : Math.min(m.jam, JAM_WBP);
  const sebar = (mulai, kwh, kw) => {
    const y = Array(24).fill(0);
    for (let i = 0, sisa = kwh; i < 24 && sisa > 1e-9; i++) { const p = Math.min(kw, sisa); y[(mulai + i) % 24] += p; sisa -= p; }
    return y;
  };
  const lepas = sebar(17, m.daya * lepasJam, m.daya), terisi = sebar(22, (m.daya * lepasJam) / eff, u.kw);

  const peringatan = [{ kunci: "ingat.pajak", nilai: {} }];
  if (cadangan && tertutup < m.padam_jam) peringatan.push({ kunci: "ingat.tertutup", nilai: { jam: Math.round(tertutup), total: Math.round(m.padam_jam) } });
  if (!cadangan && m.jam > JAM_WBP) peringatan.push({ kunci: "ingat.wbp", nilai: {} });
  if (m.fungsi === "puncak" && !m.biaya_puncak) peringatan.push({ kunci: "ingat.puncak", nilai: {} });
  if (umurBat < umur) peringatan.push({ kunci: "ingat.siklus", nilai: { tahun: umurBat } });
  if (u.kwh > u.butuh * 1.25) peringatan.push({ kunci: "ingat.bulat", nilai: {} });
  peringatan.push({ kunci: "ingat.sisa", nilai: { sisa: m.eol, turun: Math.round(((100 - 100 * sisaKapasitas((100 - m.eol) / umur, umur + 1)) / umur) * 100) / 100 } });

  return {
    tolak: [],
    utama: [
      { id: "hemat", nilai: hemat, satuan: "Rp" },
      { id: "kwh", nilai: u.kwh, satuan: "kWh" },
      { id: "capex", nilai: capex, satuan: "Rp" },
      { id: "lcos", nilai: uk.lcoe, satuan: "Rp/kWh" },
      { id: "balik", nilai: uk.balik, satuan: "tahun" },
    ],
    rancangan: [
      { id: "kabinet", jumlah: u.kabinet, satuan: "unit", nilai: `LFP ${m.unit_kwh} kWh`, ket: "ket.kabinet" },
      { id: "pcs", jumlah: u.modul, satuan: "unit", nilai: `${m.unit_kw} kW`, ket: "ket.pcs" },
      { id: "laju", jumlah: m.daya / u.kwh, satuan: "C", nilai: null, ket: "ket.laju" },
      { id: "ems", jumlah: 1, satuan: "set", nilai: null, ket: "ket.ems" },
      { id: "proteksi", jumlah: 1, satuan: "set", nilai: null, ket: "ket.proteksi" },
      { id: "trafo", jumlah: Math.ceil(u.kw / 0.9), satuan: "kVA", nilai: null, ket: "ket.trafo" },
    ],
    produksi: { tahunan_kwh: keluar, bulanan_kwh: [] },
    capex: { total: capex, baris: capexBaris },
    opex: { total: om + isi, baris: [{ id: "om", nilai: om, asumsi: "bess_opex" }, { id: "isi", nilai: isi }] },
    arus,
    ukuran: uk,
    emisi: null,
    grafik: [
      { id: "harian", bentuk: "tumpuk", x: Array.from({ length: 24 }, (_, h) => String(h)), satuan: "kW", seri: [{ id: "lepas", y: lepas }, { id: "isi", y: terisi }] },
      { id: "per_kwh", bentuk: "batang", x: ["banding.baterai", "banding.lwbp", "banding.wbp", "banding.padam"], satuan: "Rp/kWh", seri: [{ id: "harga", y: [uk.lcoe ?? 0, m.tarif, m.tarif * m.faktor_k, m.nilai_padam] }] },
    ],
    peringatan,
  };
}
