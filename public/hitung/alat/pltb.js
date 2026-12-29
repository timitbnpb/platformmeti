/* Alat 7: PLTB darat. Belum ada data angin per provinsi di repo, jadi kecepatan angin adalah contoh. */
import { hitung } from "../rumus/pltb.js";

const contoh = (nilai) => () => ({ nilai, sumber: null, bukti: "contoh" });
const asumsi = (kunci) => (D) => D.asumsi(kunci);
// Isian rancangan tanpa rendah/tinggi: pilihan perancang, tidak digeser sendiri-sendiri di uji kepekaan dan skenario.
const rancangan = (kunci) => (D) => { const { rendah, tinggi, ...a } = D.asumsi(kunci); return a; };
const pinjam = (m) => m.skema === "pinjaman";

export const alat = {
  id: "pltb", ikon: "angin", kelompok: "pembangkit", teknologi: "bayu",
  data: ["potensi_atlas", "peluang"],
  untuk: ["pengembang", "pemda", "investor"], tujuan: ["jual-listrik", "emisi-turun"],
  batas: ["angin", "capex"],
  isian: [
    { id: "prov", tahap: "lokasi", jenis: "provinsi", ringkas: true, asal: contoh("73") },
    { id: "angin", tahap: "lokasi", jenis: "angka", satuan: "m/s", min: 2, maks: 12, ringkas: true, asal: contoh(6.5) },
    { id: "tinggi_ukur", tahap: "lokasi", jenis: "angka", satuan: "m", min: 10, maks: 150, asal: contoh(50) },
    { id: "geser", tahap: "lokasi", jenis: "angka", min: 0.05, maks: 0.4, asal: asumsi("pltb_geser_angin") },
    { id: "weibull_k", tahap: "lokasi", jenis: "angka", min: 1.2, maks: 3.5, asal: asumsi("pltb_weibull_k") },
    { id: "elevasi", tahap: "lokasi", jenis: "angka", satuan: "m", min: 0, maks: 3000, asal: contoh(100) },
    { id: "kapasitas", tahap: "kebutuhan", jenis: "angka", satuan: "MW", min: 1, maks: 500, ringkas: true, asal: contoh(30) },
    { id: "lahan", tahap: "kebutuhan", jenis: "angka", satuan: "ha", min: 20, maks: 30000, ringkas: true, asal: contoh(1000) },
    { id: "turbin_mw", tahap: "rancangan", jenis: "angka", satuan: "MW", min: 0.1, maks: 8, asal: rancangan("pltb_turbin_mw") },
    { id: "rotor", tahap: "rancangan", jenis: "angka", satuan: "m", min: 20, maks: 200, asal: rancangan("pltb_rotor") },
    { id: "hub", tahap: "rancangan", jenis: "angka", satuan: "m", min: 30, maks: 180, asal: rancangan("pltb_hub") },
    { id: "jarak", tahap: "rancangan", jenis: "angka", satuan: "D", min: 3, maks: 12, asal: rancangan("pltb_jarak") },
    { id: "rugi_wake", tahap: "rancangan", jenis: "persen", min: 0, maks: 30, asal: asumsi("pltb_rugi_wake") },
    { id: "ketersediaan", tahap: "rancangan", jenis: "persen", min: 70, maks: 100, asal: asumsi("pltb_ketersediaan") },
    { id: "rugi_listrik", tahap: "rancangan", jenis: "persen", min: 0, maks: 15, asal: asumsi("pltb_rugi_listrik") },
    { id: "capex", tahap: "biaya", jenis: "angka", satuan: "USD/kW", min: 600, maks: 5000, ringkas: true, asal: asumsi("pltb_capex") },
    { id: "opex", tahap: "biaya", jenis: "angka", satuan: "USD/MW/tahun", min: 5000, maks: 200000, asal: asumsi("pltb_opex") },
    { id: "jalur", tahap: "biaya", jenis: "angka", satuan: "km", min: 0, maks: 200, asal: contoh(5) },
    { id: "harga_transmisi", tahap: "biaya", jenis: "angka", satuan: "miliar Rp/km", min: 1, maks: 60, asal: asumsi("transmisi_biaya") },
    { id: "tarif_mode", tahap: "uang", jenis: "pilihan", pilihan: ["patokan", "sendiri"], ringkas: true, asal: contoh("patokan") },
    { id: "tarif", tahap: "uang", jenis: "angka", satuan: "Rp/kWh", min: 200, maks: 10000, tampil: (m) => m.tarif_mode === "sendiri", asal: (D, m) => {
      const b = D.data.peluang.baris.find((x) => x.kode === m.prov);
      return { nilai: b?.bpp?.nilai_rp_kwh ?? D.asumsi("bpp_nasional").nilai, sumber: "peluang", bukti: "resmi", bpp: b?.bpp?.tahun_bpp ?? 2020 };
    } },
    { id: "skema", tahap: "uang", jenis: "pilihan", pilihan: ["tunai", "pinjaman"], asal: contoh("pinjaman") },
    { id: "porsi_utang", tahap: "uang", jenis: "persen", min: 0, maks: 90, tampil: pinjam, asal: asumsi("porsi_pinjaman") },
    { id: "bunga", tahap: "uang", jenis: "persen", min: 0, maks: 30, tampil: pinjam, asal: asumsi("bunga_bank") },
    { id: "tenor", tahap: "uang", jenis: "angka", satuan: "tahun", min: 1, maks: 20, tampil: pinjam, asal: asumsi("tenor_pinjaman") },
    { id: "diskonto", tahap: "uang", jenis: "persen", min: 0, maks: 30, asal: asumsi("diskonto") },
  ],
  hitung,
  lanjut: (m, h) => [
    { alat: "pendanaan", alasan: "lanjut.pendanaan", bawa: { capex: Math.round(h.capex.total), produksi: Math.round(h.produksi.tahunan_kwh) } },
    { alat: "baterai", alasan: "lanjut.baterai", bawa: { produksi: Math.round(h.produksi.tahunan_kwh) } },
    { alat: "karbon", alasan: "lanjut.karbon", bawa: { produksi: Math.round(h.produksi.tahunan_kwh) } },
  ],
};
