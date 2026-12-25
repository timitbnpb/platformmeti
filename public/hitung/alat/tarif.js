/* Alat 22: harga patokan pembangkit hibrida dan faktor lokasi, Kepmen ESDM 264.K/EK.01/MEM.E/2026 (tarif_kepmen264.json). */
import { hitung } from "../rumus/tarif.js";

const contoh = (nilai) => () => ({ nilai, sumber: null, bukti: "contoh" });
const aturan = (nilai) => () => ({ nilai, sumber: "tarif_kepmen264", bukti: "resmi" });
const JENIS = ["pv_bess", "air_pv", "pv_h2_bess", "pv_bio", "bio_pv_bess", "bayu_pv_bess", "pv_bess_diesel_70", "pv_bess_diesel_50", "pv_bess_diesel_30", "diesel_h2_bess"];
const WILAYAH = ["jamali", "jamali_pulau", "sumatera", "kepri", "mentawai", "babel", "sumatera_pulau", "kalimantan", "kalimantan_pulau", "sulawesi", "sulawesi_pulau", "nusra", "nusra_pulau", "malut", "malut_pulau", "maluku", "maluku_pulau", "papua"];
const hidrogen = (m) => m.jenis === "pv_h2_bess" || m.jenis === "diesel_h2_bess";

export const alat = {
  id: "tarif", ikon: "palu", kelompok: "uang",
  data: ["tarif_kepmen264"],
  untuk: ["pengembang", "investor", "pemda"], tujuan: ["jual-listrik"],
  isian: [
    { id: "wilayah", tahap: "lokasi", jenis: "pilihan", pilihan: WILAYAH, ringkas: true, asal: aturan("nusra") },
    { id: "jenis", tahap: "kebutuhan", jenis: "pilihan", pilihan: JENIS, ringkas: true, asal: aturan("pv_bess") },
    { id: "kapasitas", tahap: "kebutuhan", jenis: "angka", satuan: "MW", min: 0.01, maks: 1000, ringkas: true, tampil: (m) => !hidrogen(m), asal: contoh(1) },
    { id: "bpp", tahap: "kebutuhan", jenis: "angka", satuan: "sen USD/kWh", min: 1, maks: 200, ringkas: true, tampil: hidrogen, asal: contoh(null) },
    { id: "kurs", tahap: "uang", jenis: "angka", satuan: "Rp/USD", min: 10000, maks: 30000, ringkas: true, asal: (D) => D.asumsi("kurs_rp_usd") },
  ],
  hitung,
  lanjut: () => [{ alat: "desa-mandiri", alasan: "lanjut.desa-mandiri", bawa: {} }, { alat: "pendanaan", alasan: "lanjut.pendanaan", bawa: {} }],
};
