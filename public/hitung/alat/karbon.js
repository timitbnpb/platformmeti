/* Alat 20: karbon dan sertifikat energi. Faktor emisi, biaya Gold Standard, dan harga IDXCarbon dari hitung_asumsi.json. */
import { hitung, SISTEM, sistemProv } from "../rumus/karbon.js";

const contoh = (nilai) => () => ({ nilai, sumber: null, bukti: "contoh" });
const hipotesis = (nilai) => () => ({ nilai, sumber: null, bukti: "hipotesis" });
const asumsi = (kunci) => (D) => D.asumsi(kunci);
const kredit = (m) => m.skema === "kredit", rec = (m) => m.skema === "rec";

export const alat = {
  id: "karbon", ikon: "karbon", kelompok: "uang",
  data: [],
  untuk: ["pengembang", "investor", "pabrik", "pemda"], tujuan: ["emisi-turun"],
  batas: ["harga_karbon", "produksi"],
  isian: [
    { id: "prov", tahap: "lokasi", jenis: "provinsi", ringkas: true, asal: contoh("32") },
    { id: "sistem", tahap: "lokasi", jenis: "pilihan", pilihan: SISTEM, asal: (D, m) => ({ nilai: sistemProv(m.prov), sumber: null, bukti: "contoh" }) },
    { id: "produksi", tahap: "kebutuhan", jenis: "angka", satuan: "kWh", min: 1000, maks: 1e12, ringkas: true, asal: contoh(5000000) },
    { id: "degradasi", tahap: "kebutuhan", jenis: "persen", min: 0, maks: 5, asal: asumsi("plts_degradasi") },
    { id: "dasar", tahap: "kebutuhan", jenis: "pilihan", pilihan: ["jaringan", "diesel"], ringkas: true, asal: contoh("jaringan") },
    { id: "faktor", tahap: "kebutuhan", jenis: "angka", satuan: "tCO2/MWh", min: 0.05, maks: 1.6, tampil: (m) => m.dasar === "jaringan", asal: (D, m) => D.asumsi("faktor_emisi_grid_" + (SISTEM.includes(m.sistem) ? m.sistem : "jawa_bali")) },
    { id: "skema", tahap: "rancangan", jenis: "pilihan", pilihan: ["kredit", "rec"], ringkas: true, asal: contoh("kredit") },
    { id: "periode", tahap: "rancangan", jenis: "angka", satuan: "tahun", min: 1, maks: 21, ringkas: true, asal: hipotesis(10) },
    { id: "verifikasi", tahap: "rancangan", jenis: "angka", satuan: "tahun", min: 1, maks: 5, tampil: kredit, asal: asumsi("karbon_periode_verifikasi") },
    { id: "buffer", tahap: "rancangan", jenis: "persen", min: 0, maks: 40, tampil: kredit, asal: asumsi("karbon_buffer") },
    { id: "dokumen", tahap: "biaya", jenis: "angka", satuan: "USD", min: 0, maks: 500000, tampil: kredit, asal: asumsi("karbon_biaya_dokumen") },
    { id: "tinjau", tahap: "biaya", jenis: "angka", satuan: "USD", min: 0, maks: 50000, tampil: kredit, asal: asumsi("karbon_biaya_tinjau_awal") },
    { id: "registrasi", tahap: "biaya", jenis: "angka", satuan: "USD", min: 0, maks: 50000, tampil: kredit, asal: asumsi("karbon_biaya_registrasi") },
    { id: "akun", tahap: "biaya", jenis: "angka", satuan: "USD", min: 0, maks: 20000, tampil: kredit, asal: asumsi("karbon_biaya_akun") },
    { id: "verifikator", tahap: "biaya", jenis: "angka", satuan: "USD", min: 0, maks: 200000, tampil: kredit, asal: asumsi("karbon_biaya_verifikator") },
    { id: "kinerja", tahap: "biaya", jenis: "angka", satuan: "USD", min: 0, maks: 20000, tampil: kredit, asal: asumsi("karbon_biaya_kinerja") },
    { id: "terbit", tahap: "biaya", jenis: "angka", satuan: "USD", min: 0, maks: 5, tampil: kredit, asal: asumsi("karbon_biaya_terbit") },
    { id: "rec_daftar", tahap: "biaya", jenis: "angka", satuan: "USD", min: 0, maks: 50000, tampil: rec, asal: hipotesis(2000) },
    { id: "rec_terbit", tahap: "biaya", jenis: "rupiah", min: 0, maks: 50000, tampil: rec, asal: hipotesis(2000) },
    { id: "harga_karbon", tahap: "uang", jenis: "rupiah", min: 1000, maks: 2000000, ringkas: true, asal: asumsi("harga_karbon_idx") },
    { id: "harga_rec", tahap: "uang", jenis: "rupiah", min: 1000, maks: 500000, asal: asumsi("rec_harga") },
    { id: "naik", tahap: "uang", jenis: "persen", min: -10, maks: 20, asal: hipotesis(0) },
    { id: "kurs", tahap: "uang", jenis: "angka", satuan: "Rp/USD", min: 10000, maks: 30000, asal: asumsi("kurs_rp_usd") },
    { id: "pajak", tahap: "uang", jenis: "persen", min: 0, maks: 30, asal: asumsi("pajak_badan") },
    { id: "diskonto", tahap: "uang", jenis: "persen", min: 0, maks: 30, asal: asumsi("diskonto") },
  ],
  hitung,
  lanjut: (m) => [
    { alat: "plts-darat", alasan: "lanjut.plts-darat", bawa: { prov: m.prov } },
    { alat: "bauran-daerah", alasan: "lanjut.bauran-daerah", bawa: { prov: m.prov } },
  ],
};
