/* Alat 3: PLTS darat. Sumber daya dari Global Solar Atlas, harga patokan dari Perpres 112/2022 (peluang.json). */
import { hitung, faktorLokasi, hargaPatokan } from "../rumus/plts-darat.js";

const contoh = (nilai) => () => ({ nilai, sumber: null, bukti: "contoh" });
const asumsi = (kunci) => (D) => D.asumsi(kunci);
const pinjam = (m) => m.skema === "pinjaman";
const prov = (D, m) => D.data.potensi_atlas.baris.find((x) => x.kode === m.prov) ?? D.data.potensi_atlas.baris[0];
const atlas = (kolom) => (D, m) => ({ nilai: prov(D, m)[kolom], sumber: "potensi_atlas", bukti: prov(D, m).tingkat_bukti });
const perpres = (D, nilai) => ({ nilai, sumber: "peluang", url: D.data.peluang.sumber.find((s) => s.id === "perpres112")?.url, bukti: "resmi" });

/** Isian lokasi dan penjualan listrik yang sama untuk PLTS darat dan terapung. */
export const isianLokasi = [
  { id: "prov", tahap: "lokasi", jenis: "provinsi", ringkas: true, asal: contoh("32") },
  { id: "gti", tahap: "lokasi", jenis: "angka", satuan: "kWh/m2", min: 1000, maks: 2500, asal: atlas("gti_optimal_kwh_per_m2_tahun") },
  { id: "suhu", tahap: "lokasi", jenis: "angka", satuan: "C", min: 10, maks: 40, asal: atlas("suhu_udara_c") },
];
export const isianUang = (mwac) => [
  { id: "kurs", tahap: "uang", jenis: "angka", satuan: "Rp/USD", min: 10000, maks: 30000, asal: asumsi("kurs_rp_usd") },
  { id: "faktor", tahap: "uang", jenis: "angka", satuan: "x", min: 0.8, maks: 1.6, asal: (D, m) => perpres(D, faktorLokasi(m.prov)) },
  { id: "harga1", tahap: "uang", jenis: "angka", satuan: "sen USD/kWh", min: 2, maks: 30, asal: (D, m) => perpres(D, hargaPatokan(D.data.peluang, mwac(m, D)) ?? 6.95) },
  { id: "harga2", tahap: "uang", jenis: "angka", satuan: "sen USD/kWh", min: 1, maks: 30, asal: (D, m) => perpres(D, hargaPatokan(D.data.peluang, mwac(m, D), "tahun_11_dst") ?? 4.17) },
  { id: "skema", tahap: "uang", jenis: "pilihan", pilihan: ["tunai", "pinjaman"], ringkas: true, asal: contoh("pinjaman") },
  { id: "porsi_utang", tahap: "uang", jenis: "persen", min: 0, maks: 90, tampil: pinjam, asal: asumsi("porsi_pinjaman") },
  { id: "bunga", tahap: "uang", jenis: "persen", min: 0, maks: 30, tampil: pinjam, asal: asumsi("bunga_bank") },
  { id: "tenor", tahap: "uang", jenis: "angka", satuan: "tahun", min: 1, maks: 20, tampil: pinjam, asal: asumsi("tenor_pinjaman") },
  { id: "pajak", tahap: "uang", jenis: "persen", min: 0, maks: 35, asal: asumsi("pajak_badan") },
  { id: "diskonto", tahap: "uang", jenis: "persen", min: 0, maks: 30, asal: asumsi("diskonto") },
];

export const alat = {
  id: "plts-darat", ikon: "tek-surya", kelompok: "pembangkit", teknologi: "surya",
  data: ["potensi_atlas", "peluang"],
  untuk: ["pengembang", "investor", "pemda"], tujuan: ["jual-listrik", "emisi-turun"],
  batas: ["harga1", "harga_usd"],
  isian: [
    ...isianLokasi,
    { id: "mwac", tahap: "kebutuhan", jenis: "angka", satuan: "MW", min: 0.1, maks: 500, ringkas: true, asal: contoh(10) },
    { id: "lahan", tahap: "kebutuhan", jenis: "angka", satuan: "ha", min: 0.5, maks: 2000, ringkas: true, asal: contoh(15) },
    { id: "rasio", tahap: "rancangan", jenis: "angka", satuan: "x", min: 1, maks: 1.8, asal: asumsi("plts_rasio_dc_ac") },
    { id: "modul_wp", tahap: "rancangan", jenis: "angka", satuan: "Wp", min: 300, maks: 750, asal: asumsi("plts_modul_wp") },
    { id: "inverter_mw", tahap: "rancangan", jenis: "angka", satuan: "MW", min: 0.05, maks: 5, asal: contoh(0.25) },
    { id: "kotor", tahap: "rancangan", jenis: "persen", min: 0, maks: 20, asal: asumsi("plts_rugi_kotor") },
    { id: "bayangan", tahap: "rancangan", jenis: "persen", min: 0, maks: 30, asal: contoh(1) },
    { id: "jarak", tahap: "rancangan", jenis: "angka", satuan: "km", min: 0, maks: 100, ringkas: true, asal: contoh(5) },
    { id: "harga_usd", tahap: "biaya", jenis: "angka", satuan: "USD/kWp", min: 300, maks: 2500, asal: asumsi("plts_darat_capex") },
    { id: "harga_lahan", tahap: "biaya", jenis: "rupiah", min: 0, maks: 5000000, asal: asumsi("plts_harga_lahan") },
    { id: "om_usd", tahap: "biaya", jenis: "angka", satuan: "USD/MW", min: 0, maks: 50000, asal: asumsi("plts_darat_opex") },
    ...isianUang((m) => m.mwac),
  ],
  hitung,
  lanjut: (m, h) => {
    const bawa = { capex: Math.round(h.capex.total), produksi: Math.round(h.produksi.tahunan_kwh) };
    return [
      { alat: "pendanaan", alasan: "lanjut.pendanaan", bawa },
      { alat: "plts-terapung", alasan: "lanjut.terapung", bawa: {} },
      { alat: "karbon", alasan: "lanjut.karbon", bawa: { produksi: bawa.produksi } },
    ];
  },
};
