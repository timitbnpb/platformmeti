/* Alat 13: baterai (BESS). Nilai awal dari hitung_asumsi.json; contoh dan hipotesis ditandai. */
import { hitung } from "../rumus/baterai.js";

const contoh = (nilai) => () => ({ nilai, sumber: null, bukti: "contoh" });
const hipotesis = (nilai, rendah, tinggi) => () => ({ nilai, rendah, tinggi, sumber: null, bukti: "hipotesis" });
const asumsi = (kunci) => (D) => D.asumsi(kunci);
const cadang = (m) => m.fungsi === "cadangan";
const bukanCadang = (m) => m.fungsi !== "cadangan";
const utang = (m) => m.porsi_utang > 0;

export const alat = {
  id: "baterai", ikon: "tek-surya", kelompok: "sistem",
  data: [],
  untuk: ["usaha", "pabrik", "pengembang", "investor"], tujuan: ["tagihan-turun", "tanpa-pln"],
  batas: ["harga_energi", "tarif"],
  isian: [
    { id: "prov", tahap: "lokasi", jenis: "provinsi", asal: contoh("32") },
    { id: "fungsi", tahap: "kebutuhan", jenis: "pilihan", pilihan: ["geser", "puncak", "cadangan"], ringkas: true, asal: contoh("geser") },
    { id: "daya", tahap: "kebutuhan", jenis: "angka", satuan: "kW", min: 1, maks: 100000, ringkas: true, asal: contoh(500) },
    { id: "jam", tahap: "kebutuhan", jenis: "angka", satuan: "jam", min: 0.5, maks: 12, ringkas: true, asal: contoh(4) },
    { id: "tarif", tahap: "kebutuhan", jenis: "angka", satuan: "Rp/kWh", min: 300, maks: 5000, ringkas: true, asal: asumsi("tarif_i3") },
    { id: "faktor_k", tahap: "kebutuhan", jenis: "angka", satuan: "x", min: 1, maks: 3, ringkas: true, tampil: bukanCadang, asal: hipotesis(1.5, 1.4, 2) },
    { id: "biaya_puncak", tahap: "kebutuhan", jenis: "rupiah", min: 0, maks: 1000000, tampil: (m) => m.fungsi === "puncak", asal: hipotesis(0) },
    { id: "padam_jam", tahap: "kebutuhan", jenis: "angka", satuan: "jam/tahun", min: 0, maks: 2000, tampil: cadang, asal: hipotesis(24, 6, 100) },
    { id: "kejadian", tahap: "kebutuhan", jenis: "angka", satuan: "kali/tahun", min: 0, maks: 1000, tampil: cadang, asal: hipotesis(8, 3, 30) },
    { id: "nilai_padam", tahap: "kebutuhan", jenis: "rupiah", min: 0, maks: 1000000, tampil: cadang, asal: (D) => {
      const s = D.asumsi("harga_solar_industri"), k = D.asumsi("pltd_sfc");
      return { nilai: Math.round(s.nilai * k.nilai), rendah: Math.round(s.rendah * k.rendah), tinggi: Math.round(s.tinggi * k.tinggi), sumber: s.sumber, bukti: "turunan" };
    } },
    { id: "dod", tahap: "rancangan", jenis: "persen", min: 50, maks: 100, asal: asumsi("baterai_dod") },
    { id: "eff", tahap: "rancangan", jenis: "persen", min: 60, maks: 98, asal: asumsi("baterai_efisiensi") },
    { id: "eol", tahap: "rancangan", jenis: "persen", min: 60, maks: 100, asal: hipotesis(80) },
    { id: "hari", tahap: "rancangan", jenis: "angka", satuan: "hari/tahun", min: 1, maks: 365, tampil: bukanCadang, asal: contoh(300) },
    { id: "unit_kwh", tahap: "rancangan", jenis: "angka", satuan: "kWh", min: 2, maks: 6000, asal: hipotesis(215) },
    { id: "unit_kw", tahap: "rancangan", jenis: "angka", satuan: "kW", min: 1, maks: 5000, asal: hipotesis(100) },
    { id: "harga_energi", tahap: "biaya", jenis: "angka", satuan: "USD/kWh", min: 50, maks: 1500, asal: asumsi("bess_energi") },
    { id: "harga_daya", tahap: "biaya", jenis: "angka", satuan: "USD/kW", min: 30, maks: 1500, asal: asumsi("bess_daya") },
    { id: "harga_lain", tahap: "biaya", jenis: "angka", satuan: "USD/kWh", min: 0, maks: 300, asal: asumsi("bess_proyek_lain") },
    { id: "porsi_utang", tahap: "uang", jenis: "persen", min: 0, maks: 90, asal: contoh(0) },
    { id: "bunga", tahap: "uang", jenis: "persen", min: 0, maks: 30, tampil: utang, asal: asumsi("bunga_bank") },
    { id: "tenor", tahap: "uang", jenis: "angka", satuan: "tahun", min: 1, maks: 15, tampil: utang, asal: contoh(7) },
    { id: "naik", tahap: "uang", jenis: "persen", min: -5, maks: 15, asal: asumsi("kenaikan_tarif") },
    { id: "diskonto", tahap: "uang", jenis: "persen", min: 0, maks: 30, asal: asumsi("diskonto") },
  ],
  hitung,
  lanjut: (m, h) => [
    { alat: "pendanaan", alasan: "lanjut.pendanaan", bawa: { capex: Math.round(h.capex.total) } },
    { alat: "plts-usaha", alasan: "lanjut.plts", bawa: {} },
    { alat: "desa-mandiri", alasan: "lanjut.desa", bawa: {} },
  ],
};
