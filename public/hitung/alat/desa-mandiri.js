/* Alat 12: listrik desa hibrida. Nilai awal dari hitung_asumsi.json dan potensi_atlas; hipotesis dan contoh ditandai. */
import { hitung, puncakBeban } from "../rumus/desa-mandiri.js";

const contoh = (nilai) => () => ({ nilai, sumber: null, bukti: "contoh" });
const hipotesis = (nilai, rendah, tinggi) => () => ({ nilai, rendah, tinggi, sumber: null, bukti: "hipotesis" });
const asumsi = (kunci) => (D) => D.asumsi(kunci);
const utang = (m) => m.porsi_utang > 0;

export const alat = {
  id: "desa-mandiri", ikon: "tek-surya", kelompok: "sistem", teknologi: "surya",
  data: ["potensi_atlas"],
  untuk: ["desa", "pemda", "pengembang"], tujuan: ["tanpa-pln", "emisi-turun"],
  batas: ["harga_plts", "harga_solar"],
  isian: [
    { id: "prov", tahap: "lokasi", jenis: "provinsi", ringkas: true, asal: contoh("53") },
    { id: "pvout", tahap: "lokasi", jenis: "angka", satuan: "kWh/kWp", min: 800, maks: 2200, asal: (D, m) => {
      const p = D.data.potensi_atlas.baris.find((x) => x.kode === m.prov) ?? D.data.potensi_atlas.baris[0];
      return { nilai: p.pvout_kwh_per_kwp_tahun, sumber: "potensi_atlas", bukti: p.tingkat_bukti };
    } },
    // pola musim kemarau dan hujan, rata-rata setahun 100
    { id: "surya_bulan", tahap: "lokasi", jenis: "bulanan", satuan: "%", min: 20, maks: 180, asal: hipotesis([85, 87, 95, 98, 100, 98, 105, 115, 120, 115, 98, 84]) },
    { id: "rumah", tahap: "kebutuhan", jenis: "angka", satuan: "rumah", min: 10, maks: 5000, ringkas: true, asal: contoh(100) },
    { id: "beban_rumah", tahap: "kebutuhan", jenis: "angka", satuan: "kWh/hari", min: 0.2, maks: 20, ringkas: true, asal: asumsi("desa_beban_rumah") },
    { id: "puncak_rumah", tahap: "kebutuhan", jenis: "angka", satuan: "kW", min: 0.05, maks: 3, asal: asumsi("desa_beban_puncak") },
    { id: "produktif", tahap: "kebutuhan", jenis: "angka", satuan: "kWh/hari", min: 0, maks: 5000, asal: contoh(20) },
    { id: "profil", tahap: "kebutuhan", jenis: "pilihan", pilihan: ["malam", "merata"], asal: contoh("malam") },
    { id: "ukuran_surya", tahap: "rancangan", jenis: "persen", min: 10, maks: 300, ringkas: true, asal: hipotesis(120, 80, 160) },
    { id: "baterai_jam", tahap: "rancangan", jenis: "angka", satuan: "jam", min: 0, maks: 72, ringkas: true, asal: hipotesis(14) },
    { id: "diesel_kw", tahap: "rancangan", jenis: "angka", satuan: "kW", min: 0, maks: 10000, asal: (D, m) => ({ nilai: Math.min(10000, Math.ceil(puncakBeban(m) - 1e-9)), sumber: null, bukti: "contoh" }) },
    { id: "diesel_ada", tahap: "rancangan", jenis: "saklar", asal: contoh(true) },
    { id: "jaringan_km", tahap: "rancangan", jenis: "angka", satuan: "km", min: 0, maks: 100, asal: contoh(3) },
    { id: "harga_plts", tahap: "biaya", jenis: "rupiah", min: 5000000, maks: 60000000, asal: asumsi("plts_rumah_harga_kwp") },
    { id: "harga_baterai", tahap: "biaya", jenis: "rupiah", min: 1000000, maks: 30000000, asal: asumsi("baterai_harga_kwh") },
    { id: "harga_solar", tahap: "biaya", jenis: "rupiah", min: 5000, maks: 80000, asal: asumsi("harga_solar_nonsubsidi") },
    { id: "operator", tahap: "biaya", jenis: "rupiah", min: 0, maks: 100000000, asal: hipotesis(3000000, 1500000, 6000000) },
    { id: "dasar", tahap: "uang", jenis: "pilihan", pilihan: ["hemat", "iuran"], asal: contoh("iuran") },
    { id: "iuran", tahap: "uang", jenis: "rupiah", min: 0, maks: 2000000, ringkas: true, asal: asumsi("desa_iuran_mampu") },
    { id: "hibah", tahap: "uang", jenis: "persen", min: 0, maks: 100, asal: asumsi("hibah_porsi") },
    { id: "porsi_utang", tahap: "uang", jenis: "persen", min: 0, maks: 90, asal: contoh(0) },
    { id: "bunga", tahap: "uang", jenis: "persen", min: 0, maks: 30, tampil: utang, asal: asumsi("bunga_lunak") },
    { id: "tenor", tahap: "uang", jenis: "angka", satuan: "tahun", min: 1, maks: 20, tampil: utang, asal: asumsi("tenor_pinjaman") },
    { id: "naik_bbm", tahap: "uang", jenis: "persen", min: -5, maks: 20, asal: asumsi("inflasi") },
    { id: "diskonto", tahap: "uang", jenis: "persen", min: 0, maks: 30, asal: asumsi("diskonto") },
  ],
  hitung,
  lanjut: (m, h) => {
    const bawa = { capex: Math.round(h.capex.total), produksi: Math.round(h.produksi.tahunan_kwh) };
    return [
      { alat: "pendanaan", alasan: "lanjut.pendanaan", bawa },
      { alat: "pompa-surya", alasan: "lanjut.pompa", bawa: {} },
      { alat: "karbon", alasan: "lanjut.karbon", bawa: { produksi: bawa.produksi } },
    ];
  },
};
