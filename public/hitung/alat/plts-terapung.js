/* Alat 4: PLTS terapung. */
import { hitung, mwpDariLuas } from "../rumus/plts-terapung.js";
import { isianLokasi, isianUang } from "./plts-darat.js";

const contoh = (nilai) => () => ({ nilai, sumber: null, bukti: "contoh" });
const asumsi = (kunci) => (D) => D.asumsi(kunci);

export const alat = {
  id: "plts-terapung", ikon: "tek-surya", kelompok: "pembangkit", teknologi: "surya",
  data: ["potensi_atlas", "peluang"],
  untuk: ["pengembang", "investor", "pemda"], tujuan: ["jual-listrik", "rencana-daerah"],
  batas: ["harga1", "harga_usd"],
  isian: [
    ...isianLokasi,
    { id: "luas", tahap: "kebutuhan", jenis: "angka", satuan: "ha", min: 1, maks: 20000, ringkas: true, asal: contoh(500) },
    { id: "genangan", tahap: "kebutuhan", jenis: "persen", min: 0.5, maks: 40, ringkas: true, asal: asumsi("plts_terapung_genangan") },
    { id: "kedalaman", tahap: "kebutuhan", jenis: "angka", satuan: "m", min: 2, maks: 150, ringkas: true, asal: contoh(30) },
    { id: "fluktuasi", tahap: "kebutuhan", jenis: "angka", satuan: "m", min: 0, maks: 50, asal: contoh(8) },
    { id: "rasio", tahap: "rancangan", jenis: "angka", satuan: "x", min: 1, maks: 1.8, asal: asumsi("plts_rasio_dc_ac") },
    { id: "modul_wp", tahap: "rancangan", jenis: "angka", satuan: "Wp", min: 300, maks: 750, asal: asumsi("plts_modul_wp") },
    { id: "inverter_mw", tahap: "rancangan", jenis: "angka", satuan: "MW", min: 0.05, maks: 5, asal: contoh(0.25) },
    { id: "kotor", tahap: "rancangan", jenis: "persen", min: 0, maks: 20, asal: asumsi("plts_rugi_kotor") },
    { id: "bayangan", tahap: "rancangan", jenis: "persen", min: 0, maks: 30, asal: contoh(1) },
    { id: "jarak_darat", tahap: "rancangan", jenis: "angka", satuan: "m", min: 0, maks: 5000, asal: contoh(500) },
    { id: "jarak", tahap: "rancangan", jenis: "angka", satuan: "km", min: 0, maks: 100, asal: contoh(5) },
    { id: "harga_usd", tahap: "biaya", jenis: "angka", satuan: "USD/kWp", min: 300, maks: 3000, asal: asumsi("plts_terapung_capex") },
    { id: "om_usd", tahap: "biaya", jenis: "angka", satuan: "USD/MW", min: 0, maks: 60000, asal: asumsi("plts_terapung_opex") },
    ...isianUang((m, D) => mwpDariLuas(m.luas, m.genangan, D.asumsi("plts_luas_terapung").nilai) / m.rasio),
  ],
  hitung,
  lanjut: (m, h) => {
    const produksi = Math.round(h.produksi.tahunan_kwh);
    return [
      { alat: "pendanaan", alasan: "lanjut.pendanaan", bawa: { capex: Math.round(h.capex.total), produksi } },
      { alat: "plts-darat", alasan: "lanjut.darat", bawa: {} },
      { alat: "karbon", alasan: "lanjut.karbon", bawa: { produksi } },
    ];
  },
};
