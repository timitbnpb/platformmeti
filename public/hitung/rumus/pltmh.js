/* PLTMH. Murni. Satuan: debit m3/s, head dan panjang m, diameter m, tebal mm, daya kW, energi kWh, uang Rp.
   Debit rancang = debit yang terlampaui `andalan` persen dari 12 bulan (kurva durasi) dikurangi aliran lingkungan.
   Rugi gesek pipa pesat Hazen-Williams: hf = 10,67 L Q^1,852 / (C^1,852 D^4,87). Daya P = 9,81 Q (H - hf) efisiensi.
   Diameter otomatis = ukuran standar dengan (biaya pipa x faktor pemulihan modal + nilai energi hilang) paling kecil. */
import { arusKas } from "../uang.js";
import { kunciEmisi } from "./kendaraan.js";
import { HARI_BULAN, crf, tabelDariData } from "../../inti/kelayakan_rumus.js";

export const DIAMETER = [0.1, 0.15, 0.2, 0.25, 0.3, 0.35, 0.4, 0.45, 0.5, 0.6, 0.7, 0.8, 0.9, 1, 1.2, 1.4, 1.6, 1.8, 2, 2.2, 2.5, 3, 3.5, 4, 4.5];
const KERAPATAN = { baja: 7850, hdpe: 955 }; // kg/m3

/** Debit yang terlampaui p persen waktu dari 12 nilai bulanan (interpolasi pada urutan turun). */
export function debitAndalan(bulanan, p) {
  const u = [...bulanan].sort((a, b) => b - a), x = (p / 100) * (u.length - 1), i = Math.floor(x);
  return i >= u.length - 1 ? u[u.length - 1] : u[i] + (u[i + 1] - u[i]) * (x - i);
}

export const rugiGesek = (q, d, panjang, c) => (10.67 * panjang * q ** 1.852) / (c ** 1.852 * d ** 4.87);

/** Tebal pipa mm: tekanan rancang (dengan pukulan air) atau tebal minimum penanganan, mana yang lebih besar. */
export function tebalPipa({ jenis, d, head, hentak, tegangan, karat }) {
  const tekan = (1000 * 9.81 * head * hentak) / 1e6, dmm = d * 1000; // MPa, mm
  const tekanan = (tekan * dmm) / (2 * tegangan);
  return jenis === "baja" ? Math.max(tekanan + karat, (dmm + 508) / 400) : Math.max(tekanan, dmm / 26);
}

export const massaPipa = (jenis, d, t, panjang) => Math.PI * (d + t / 1000) * (t / 1000) * panjang * KERAPATAN[jenis];

/* ponytail: batas head dan debit per unit (m3/s) sebagai ganti kecepatan spesifik; pabrikan yang memastikan. */
export function pilihTurbin(head, qUnit, kwUnit) {
  if (head >= 300 || (head >= 100 && qUnit < 1) || (head >= 50 && qUnit < 0.3)) return "pelton";
  if (head >= 100) return "francis";
  if (head < 10) return qUnit >= 0.5 ? "kaplan" : "crossflow";
  return kwUnit > 1000 || qUnit > 3 ? "francis" : "crossflow";
}

/** Harga patokan Perpres 112/2022 (peluang.json) dalam Rp/kWh menurut tahun operasi; tahun 1-10 dikali faktor lokasi F. */
export function tarifPatokan(D, jenis, mw, prov) {
  const tingkat = D.data.peluang.harga_patokan.teknologi[jenis].tingkat;
  const t = tingkat[tabelDariData(tingkat).findIndex(([batas]) => mw <= batas)];
  const F = D.data.peluang.baris.find((b) => b.kode === prov)?.faktor_lokasi?.F ?? 1;
  const kurs = D.asumsi("kurs_rp_usd").nilai;
  return (tahun) => (tahun <= 10 ? t.koef_1_10 * F : t.tahun_11_dst) * kurs / 100;
}

export function hitung(m, D) {
  const A = (k) => D.asumsi(k).nilai;
  const kurs = A("kurs_rp_usd"), baja = m.jenis_pipa === "baja";
  const andalan = debitAndalan(m.debit, m.andalan);
  const lingkungan = andalan * (m.lingkungan / 100), qd = andalan - lingkungan;
  if (!(qd > 0)) return { tolak: [{ isian: "debit", kunci: "tolak.debit" }] };
  const unit = Math.round(m.unit), eta = m.efisiensi / 100, sedia = A("pltmh_ketersediaan") / 100;
  const c = A(baja ? "pltmh_hazen_baja" : "pltmh_hazen_hdpe"), vMaks = A("pltmh_kecepatan_maks");
  const hargaKg = A(baja ? "pltmh_harga_pipa_baja" : "pltmh_harga_pipa_hdpe");
  const tegangan = A(baja ? "pltmh_tegangan_baja" : "pltmh_tegangan_hdpe"), karat = A("pltmh_cadangan_karat"), hentak = A("pltmh_faktor_hentak");
  const aliran = m.debit.map((q) => Math.min(Math.max(q - lingkungan, 0), qd));
  const pipa = (d) => {
    const t = tebalPipa({ jenis: m.jenis_pipa, d, head: m.head, hentak, tegangan, karat });
    return { d, t, biaya: massaPipa(m.jenis_pipa, d, t, m.panjang) * hargaKg, v: qd / (Math.PI * d * d / 4), hf: rugiGesek(qd, d, m.panjang, c) };
  };
  const umurTeknis = A("pltmh_umur"), pln = m.penjualan === "pln", umur = pln ? Math.min(30, umurTeknis) : umurTeknis;
  // nilai listrik yang hilang dipakai untuk memilih diameter: patokan kelas 1 MW ke bawah, atau tarif setempat
  const nilaiKwh = pln ? tarifPatokan(D, "hidro", 1, m.prov)(1) : m.tarif;
  const faktor = crf(m.diskonto / 100, umur);
  const hilang = (d) => aliran.reduce((s, q, i) => s + 9.81 * q * rugiGesek(q, d, m.panjang, c) * eta * HARI_BULAN[i] * 24 * sedia, 0);
  const kandidat = DIAMETER.map(pipa).filter((p) => p.v <= vMaks && p.hf < m.head * 0.5)
    .map((p) => ({ ...p, pipaTahun: p.biaya * faktor, rugiTahun: hilang(p.d) * nilaiKwh }));
  let pakai;
  if (m.diameter_mode === "manual") pakai = pipa(m.diameter);
  else pakai = kandidat.reduce((a, b) => (!a || b.pipaTahun + b.rugiTahun < a.pipaTahun + a.rugiTahun ? b : a), null);
  if (!pakai || pakai.hf >= m.head) return { tolak: [{ isian: m.diameter_mode === "manual" ? "diameter" : "panjang", kunci: "tolak.gesek" }] };

  const hBersih = m.head - pakai.hf, daya = 9.81 * qd * hBersih * eta;
  const jenisTurbin = pilihTurbin(m.head, qd / unit, daya / unit);
  const qMin = A("pltmh_debit_min_" + jenisTurbin) * (qd / unit);
  const bulanan = aliran.map((q, i) => (q < qMin || q <= 0 ? 0 : 9.81 * q * (m.head - rugiGesek(q, pakai.d, m.panjang, c)) * eta * HARI_BULAN[i] * 24 * sedia));
  const produksi = bulanan.reduce((a, b) => a + b, 0);
  if (!(produksi > 0)) return { tolak: [{ isian: "debit", kunci: "tolak.debit" }] };

  const pltm = daya > 1000, skala = pltm ? A("pltm_capex") / A("pltmh_capex") : 1;
  const usd = (k) => A(k) * daya * kurs * skala;
  const baris = [
    { id: "sipil", nilai: usd("pltmh_sipil"), asumsi: "pltmh_sipil" },
    { id: "pipa", nilai: pakai.biaya, asumsi: baja ? "pltmh_harga_pipa_baja" : "pltmh_harga_pipa_hdpe" },
    { id: "turbin", nilai: usd("pltmh_turbin"), asumsi: "pltmh_turbin" },
    { id: "elektromekanik", nilai: usd("pltmh_elektromekanik"), asumsi: "pltmh_elektromekanik" },
    { id: "jaringan", nilai: m.jalur * m.harga_jaringan, asumsi: "pltmh_jaringan" },
  ];
  baris.push({ id: "cadangan", nilai: baris.reduce((s, b) => s + b.nilai, 0) * (m.cadangan / 100) });
  const capex = baris.reduce((s, b) => s + b.nilai, 0);
  const om = A(pltm ? "pltm_opex" : "pltmh_opex") * (daya / 1000) * kurs, variabel = A("pltmh_opex_variabel") * (produksi / 1000) * kurs;

  const terjual = produksi * (pln ? 1 : m.porsi / 100);
  const tarif = pln ? tarifPatokan(D, "hidro", daya / 1000, m.prov) : (y) => m.tarif * (1 + m.naik / 100) ** (y - 1);
  const pinjam = m.skema === "pinjaman";
  const { arus, ukuran } = arusKas({
    capex, opexTahun: om + variabel, manfaatTahun: (y) => terjual * tarif(y), umur,
    ganti: [{ tahun: A("pltmh_ganti_tahun"), nilai: baris[3].nilai }],
    skema: { hibah: m.hibah / 100, ...(pinjam ? { utang: m.porsi_utang / 100, bunga: m.bunga / 100, tenor: m.tenor } : {}) },
    pajak: pln ? { tarif: m.pajak / 100 } : null, diskonto: m.diskonto / 100, kwh: terjual,
  });
  const fk = produksi / (daya * 8766);
  const peringatan = [{ kunci: "ingat.ukur", nilai: {} }];
  if (pln) peringatan.push({ kunci: "ingat.patokan", nilai: {} });
  if (pltm) peringatan.push({ kunci: "ingat.pltm", nilai: {} });
  if (pakai.hf / m.head > 0.1) peringatan.push({ kunci: "ingat.gesek", nilai: { persen: (pakai.hf / m.head) * 100 } });
  if (pakai.v > vMaks) peringatan.push({ kunci: "ingat.cepat", nilai: { v: pakai.v } });
  if (fk < 0.4) peringatan.push({ kunci: "ingat.fk", nilai: { fk: fk * 100 } });

  const urut = [...m.debit].sort((a, b) => b - a);
  const grafik = [
    { id: "durasi", bentuk: "garis", x: urut.map((_, i) => Math.round((i / 11) * 100) + "%"), seri: [{ id: "debit", y: urut }, { id: "rancang", y: urut.map((q) => Math.min(qd, Math.max(0, q - lingkungan))) }], satuan: "m3/s" },
    { id: "capex", bentuk: "donat", x: baris.map((b) => "biaya." + b.id), seri: [{ id: "biaya", y: baris.map((b) => b.nilai) }], satuan: "Rp" },
  ];
  if (kandidat.length > 1) {
    const i = Math.max(0, kandidat.findIndex((p) => p.d >= pakai.d) - 3), potong = kandidat.slice(i, i + 8);
    grafik.splice(1, 0, { id: "pipa", bentuk: "garis", x: potong.map((p) => p.d + " m"), seri: [{ id: "pipa_biaya", y: potong.map((p) => p.pipaTahun) }, { id: "pipa_rugi", y: potong.map((p) => p.rugiTahun) }, { id: "pipa_total", y: potong.map((p) => p.pipaTahun + p.rugiTahun) }], satuan: "Rp" });
  }
  const emisi = kunciEmisi(m.prov);
  return {
    tolak: [],
    utama: [
      { id: "daya", nilai: daya, satuan: "kW" },
      { id: "produksi", nilai: produksi, satuan: "kWh" },
      { id: "capex", nilai: capex, satuan: "Rp" },
      { id: "balik", nilai: ukuran.balik, satuan: "tahun" },
    ],
    rancangan: [
      { id: "debit", jumlah: qd, satuan: "m3/s", nilai: null, ket: "ket.debit" },
      { id: "turbin", jumlah: unit, satuan: "unit", nilai: "turbin." + jenisTurbin, ket: "ket.turbin" },
      { id: "generator", jumlah: unit, satuan: "unit", nilai: `${Math.ceil(daya / unit / 0.8)} kVA`, ket: "ket.generator" },
      { id: "pipa", jumlah: m.panjang, satuan: "m", nilai: "pilihan.jenis_pipa." + m.jenis_pipa },
      { id: "diameter", jumlah: pakai.d, satuan: "m", nilai: null, ket: "ket.diameter" },
      { id: "tebal", jumlah: pakai.t, satuan: "mm", nilai: null, ket: "ket.tebal" },
      { id: "head_bersih", jumlah: hBersih, satuan: "m", nilai: null, ket: "ket.head_bersih" },
      { id: "jaringan", jumlah: m.jalur, satuan: "km", nilai: null },
    ],
    produksi: { tahunan_kwh: produksi, bulanan_kwh: bulanan },
    capex: { total: capex, baris },
    opex: { total: om + variabel, baris: [{ id: "om", nilai: om, asumsi: pltm ? "pltm_opex" : "pltmh_opex" }, { id: "variabel", nilai: variabel, asumsi: "pltmh_opex_variabel" }] },
    arus,
    ukuran,
    emisi: { ton_per_tahun: (terjual * A(emisi)) / 1000, asumsi: emisi },
    grafik,
    peringatan,
  };
}
