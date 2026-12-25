/* Alat 19: banding skema pendanaan. Proyek diisi pengguna atau dibawa dari alat lain (capex, produksi). */
import { hitung, SKEMA } from "../rumus/pendanaan.js";

const contoh = (nilai) => () => ({ nilai, sumber: null, bukti: "contoh" });
const hipotesis = (nilai) => () => ({ nilai, sumber: null, bukti: "hipotesis" });
const asumsi = (kunci) => (D) => D.asumsi(kunci);
const utang = (m) => ["bank", "lunak", "obligasi"].includes(m.pilih);

export const alat = {
  id: "pendanaan", ikon: "kartu", kelompok: "uang",
  data: [],
  untuk: ["investor", "pengembang", "pemda", "pabrik", "usaha"], tujuan: ["jual-listrik", "tagihan-turun"],
  batas: ["tarif", "capex"],
  isian: [
    { id: "prov", tahap: "lokasi", jenis: "provinsi", asal: contoh("32") },
    { id: "capex", tahap: "kebutuhan", jenis: "rupiah", min: 1000000, maks: 1e15, ringkas: true, asal: contoh(1000000000) },
    { id: "produksi", tahap: "kebutuhan", jenis: "angka", satuan: "kWh", min: 100, maks: 1e12, ringkas: true, asal: contoh(125000) },
    { id: "tarif", tahap: "kebutuhan", jenis: "angka", satuan: "Rp/kWh", min: 100, maks: 5000, ringkas: true, asal: asumsi("tarif_b2") },
    { id: "umur", tahap: "rancangan", jenis: "angka", satuan: "tahun", min: 5, maks: 40, asal: asumsi("plts_umur") },
    { id: "degradasi", tahap: "rancangan", jenis: "persen", min: 0, maks: 5, asal: asumsi("plts_degradasi") },
    { id: "pilih", tahap: "rancangan", jenis: "pilihan", pilihan: SKEMA, ringkas: true, asal: contoh("bank") },
    { id: "om", tahap: "biaya", jenis: "persen", min: 0, maks: 15, asal: asumsi("plts_usaha_om_persen") },
    { id: "ganti_tahun", tahap: "biaya", jenis: "angka", satuan: "tahun", min: 1, maks: 40, asal: asumsi("plts_inverter_ganti_tahun") },
    { id: "ganti_persen", tahap: "biaya", jenis: "persen", min: 0, maks: 60, asal: asumsi("plts_inverter_ganti_persen") },
    { id: "porsi", tahap: "uang", jenis: "persen", min: 0, maks: 90, ringkas: true, tampil: utang, asal: asumsi("porsi_pinjaman") },
    { id: "tenor", tahap: "uang", jenis: "angka", satuan: "tahun", min: 1, maks: 25, asal: asumsi("tenor_pinjaman") },
    { id: "bunga_bank", tahap: "uang", jenis: "persen", min: 0, maks: 30, asal: asumsi("bunga_bank") },
    { id: "provisi", tahap: "uang", jenis: "persen", min: 0, maks: 5, asal: asumsi("provisi_bank") },
    { id: "bunga_lunak", tahap: "uang", jenis: "persen", min: 0, maks: 20, asal: asumsi("bunga_lunak") },
    { id: "margin", tahap: "uang", jenis: "persen", min: 0, maks: 40, asal: asumsi("margin_sewa") },
    { id: "diskon_ppa", tahap: "uang", jenis: "persen", min: 0, maks: 60, asal: asumsi("diskon_ppa") },
    { id: "kontrak", tahap: "uang", jenis: "angka", satuan: "tahun", min: 1, maks: 30, asal: hipotesis(10) },
    { id: "hibah_porsi", tahap: "uang", jenis: "persen", min: 0, maks: 100, asal: asumsi("hibah_porsi") },
    { id: "kupon", tahap: "uang", jenis: "persen", min: 0, maks: 25, asal: asumsi("obligasi_hijau_kupon") },
    { id: "biaya_terbit", tahap: "uang", jenis: "persen", min: 0, maks: 10, asal: asumsi("obligasi_biaya_terbit") },
    { id: "naik", tahap: "uang", jenis: "persen", min: -5, maks: 15, asal: asumsi("kenaikan_tarif") },
    { id: "pajak", tahap: "uang", jenis: "persen", min: 0, maks: 30, asal: asumsi("pajak_badan") },
    { id: "susut", tahap: "uang", jenis: "angka", satuan: "tahun", min: 1, maks: 30, asal: hipotesis(8) },
    { id: "diskonto", tahap: "uang", jenis: "persen", min: 0, maks: 30, asal: asumsi("diskonto") },
  ],
  hitung,
  lanjut: (m) => [
    { alat: "karbon", alasan: "lanjut.karbon", bawa: { prov: m.prov, produksi: Math.round(m.produksi) } },
    { alat: "plts-usaha", alasan: "lanjut.plts-usaha", bawa: { prov: m.prov } },
  ],
};
