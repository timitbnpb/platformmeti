/* Hemat energi bangunan. Murni. Satuan: energi kWh per tahun, daya W atau kW, uang Rp.
   Pemakaian AC, lampu, dan motor diperkirakan dari jumlah x daya x jam (AC dan motor dikali faktor beban); sisanya "lain". Bila perkiraan melebihi tagihan,
   ketiganya diperkecil sebanding supaya penghematan tidak melampaui listrik yang benar-benar dibeli.
   Tindakan berurutan fisik (setelan lalu AC baru, motor IE3 lalu penggerak kecepatan) supaya hemat tidak terhitung dua kali,
   lalu diurutkan dari biaya per kWh dihemat yang paling murah: capex x faktor pemulihan modal / kWh per tahun.
   Dipilih: biaya per kWh di bawah tarif dan jumlah capex masih di dalam anggaran (0 = tanpa batas).
   IKE = kWh per bulan / luas, dibanding batas Permen ESDM 13/2012. */
import { arusKas } from "../uang.js";
import { kunciEmisi } from "./kendaraan.js";
import { crf } from "../../inti/kelayakan_rumus.js";

/** Kategori IKE: sangat_efisien, efisien, cukup, boros. */
export function kategoriIke(ike, { sangat, efisien, boros }) {
  return ike < sangat ? "sangat_efisien" : ike <= efisien ? "efisien" : ike < boros ? "cukup" : "boros";
}

/** Pemakaian per pengguna akhir (kWh/tahun) yang tidak melebihi total. */
export function pemakaian(total, { ac, lampu, motor }) {
  const jumlah = ac + lampu + motor, s = jumlah > total ? total / jumlah : 1;
  return { ac: ac * s, lampu: lampu * s, motor: motor * s, lain: Math.max(0, total - jumlah * s), skala: s };
}

export function hitung(m, D) {
  const tolak = [];
  if (m.ac_unit > 0 && m.setelan_baru < m.setelan) tolak.push({ isian: "setelan_baru", kunci: "tolak.setelan" });
  if (m.lampu_unit > 0 && m.led_watt > m.lampu_watt) tolak.push({ isian: "led_watt", kunci: "tolak.led" });
  if (tolak.length) return { tolak };
  const A = (k) => D.asumsi(k).nilai;
  const total = (m.tagihan / m.tarif) * 12, diskonto = m.diskonto / 100, horizon = A("hemat_umur_analisis");
  const acKw = (m.ac_unit * m.ac_pk * A("ac_daya_1pk")) / 1000;
  const p = pemakaian(total, {
    ac: acKw * (m.ac_beban / 100) * m.ac_jam * m.hari,
    lampu: (m.lampu_unit * m.lampu_watt * m.lampu_jam * m.hari) / 1000,
    motor: m.motor_kw * (m.motor_beban / 100) * m.motor_jam * m.hari,
  });

  /* tindakan: kwh = hemat per tahun, capex Rp, umur tahun, unit untuk daftar alat */
  const setelan = 1 - (1 - A("ac_setelan_hemat") / 100) ** Math.max(0, m.setelan_baru - m.setelan);
  const hSetelan = p.ac * setelan;
  const hLed = m.lampu_watt > m.led_watt ? p.lampu * (1 - m.led_watt / m.lampu_watt) : 0;
  const hInverter = (p.ac - hSetelan) * (A("ac_inverter_hemat") / 100);
  const hIe3 = p.motor * (A("motor_ie3_hemat") / 100);
  const hVsd = (p.motor - hIe3) * (A("vsd_hemat") / 100);
  const umurLed = Math.max(0.5, A("lampu_led_umur") / Math.max(1, m.lampu_jam * m.hari));
  const semua = [
    { id: "setelan", kwh: hSetelan, capex: 0, umur: horizon, jumlah: m.ac_unit, satuan: "unit", ket: "ket.setelan" },
    { id: "led", kwh: hLed, capex: m.lampu_unit * A("lampu_led_harga"), umur: umurLed, jumlah: m.lampu_unit, satuan: "unit", ket: "ket.led" },
    { id: "inverter", kwh: hInverter, capex: m.ac_unit * m.ac_pk * m.ac_harga, umur: A("ac_umur"), jumlah: m.ac_unit, satuan: "unit", ket: "ket.inverter" },
    { id: "motor", kwh: hIe3, capex: m.motor_kw * A("motor_ie3_harga"), umur: A("motor_umur"), jumlah: m.motor_kw, satuan: "kW", ket: "ket.motor" },
    { id: "vsd", kwh: hVsd, capex: m.motor_kw * A("vsd_harga"), umur: A("vsd_umur"), jumlah: m.motor_kw, satuan: "kW", ket: "ket.vsd" },
  ].filter((t) => t.kwh > 0)
    .map((t) => ({ ...t, perKwh: (t.capex * crf(diskonto, Math.min(t.umur, horizon))) / t.kwh }))
    .sort((a, b) => a.perKwh - b.perKwh);
  let sisa = m.anggaran > 0 ? m.anggaran : Infinity;
  for (const t of semua) {
    t.pilih = t.perKwh < m.tarif && t.capex <= sisa;
    if (t.pilih) sisa -= t.capex;
  }
  const dipilih = semua.filter((t) => t.pilih);
  const hemat = dipilih.reduce((s, t) => s + t.kwh, 0), capex = dipilih.reduce((s, t) => s + t.capex, 0);
  const ganti = [];
  for (const t of dipilih) if (t.capex) for (let y = t.umur; y < horizon - 1e-9; y += t.umur) ganti.push({ tahun: Math.floor(y) + 1, nilai: t.capex });
  const naik = m.naik / 100;
  const { arus, ukuran } = arusKas({
    capex, umur: horizon, ganti, diskonto, kwh: hemat,
    manfaatTahun: (y) => hemat * m.tarif * (1 + naik) ** (y - 1),
  });

  const kunciIke = m.ber_ac ? "ac" : "nonac";
  const batas = { sangat: A(`ike_${kunciIke}_sangat_efisien`), efisien: A(`ike_${kunciIke}_efisien`), boros: A(`ike_${kunciIke}_boros`) };
  const ike = total / 12 / m.luas, ikeBaru = (total - hemat) / 12 / m.luas, emisi = kunciEmisi(m.prov);
  const peringatan = [{ kunci: "ingat.audit", nilai: {} }];
  peringatan.push({ kunci: "ingat.ike_" + kategoriIke(ike, batas), nilai: { ike } });
  if (p.skala < 1) peringatan.push({ kunci: "ingat.skala", nilai: {} });
  if (semua.some((t) => !t.pilih && t.perKwh >= m.tarif)) peringatan.push({ kunci: "ingat.mahal", nilai: {} });
  if (semua.some((t) => !t.pilih && t.perKwh < m.tarif)) peringatan.push({ kunci: "ingat.anggaran", nilai: {} });

  return {
    tolak: [],
    utama: [
      { id: "hemat", nilai: (hemat * m.tarif) / 12, satuan: "Rp" },
      { id: "hemat_kwh", nilai: hemat, satuan: "kWh" },
      { id: "capex", nilai: capex, satuan: "Rp" },
      { id: "balik", nilai: capex > 0 ? ukuran.balik : null, satuan: "tahun" },
      { id: "ike", nilai: ikeBaru, satuan: "kWh/m2" },
    ],
    rancangan: semua.map((t) => ({ id: t.id + (t.pilih ? "" : "_tunda"), jumlah: t.jumlah, satuan: t.satuan, nilai: t.perKwh, ket: t.ket })),
    produksi: { tahunan_kwh: hemat, bulanan_kwh: [] },
    capex: { total: capex, baris: dipilih.filter((t) => t.capex).map((t) => ({ id: t.id, nilai: t.capex, asumsi: { led: "lampu_led_harga", inverter: "ac_inverter_harga", motor: "motor_ie3_harga", vsd: "vsd_harga" }[t.id] })) },
    opex: null,
    arus,
    ukuran: { ...ukuran, lcoe: capex > 0 ? ukuran.lcoe : null },
    emisi: { ton_per_tahun: (hemat * A(emisi)) / 1000, asumsi: emisi },
    grafik: [
      { id: "turun", bentuk: "air-terjun", x: ["tindakan.sekarang", ...dipilih.map((t) => "tindakan." + t.id)], seri: [{ id: "listrik", y: [total, ...dipilih.map((t) => -t.kwh)] }], satuan: "kWh" },
      { id: "urutan", bentuk: "batang", x: [...semua.map((t) => "tindakan." + t.id), "tindakan.tarif"], seri: [{ id: "per_kwh", y: [...semua.map((t) => t.perKwh), m.tarif] }], satuan: "Rp/kWh" },
      { id: "guna", bentuk: "donat", x: ["guna.ac", "guna.lampu", "guna.motor", "guna.lain"], seri: [{ id: "listrik", y: [p.ac, p.lampu, p.motor, p.lain] }], satuan: "kWh" },
    ],
    peringatan,
  };
}
