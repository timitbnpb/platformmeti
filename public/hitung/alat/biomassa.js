/* Alat 10: PLTBm dan co-firing. Nilai awal dari hitung_asumsi.json; daya, pasokan, dan jarak adalah contoh. */
import { hitung } from "../rumus/biomassa.js";
import { contoh, asumsi, isianUang } from "./biogas.js";

const BAHAN = ["cangkang_sawit", "tandan_kosong", "sabut_sawit", "sekam_padi", "jerami", "tongkol_jagung", "ampas_tebu", "tempurung_kelapa", "kayu"];
const tenaga = (m) => m.mode === "pltbm", co = (m) => m.mode === "cofiring";
const persen = (kunci) => (D) => { const a = D.asumsi(kunci); return { ...a, nilai: a.nilai * 100, rendah: a.rendah * 100, tinggi: a.tinggi * 100 }; };

export const alat = {
  id: "biomassa", ikon: "tek-bio", kelompok: "bio", teknologi: "bioenergi",
  data: ["potensi_atlas", "peluang"],
  untuk: ["pabrik", "pengembang"], tujuan: ["jual-listrik", "olah-limbah"],
  batas: ["harga_bahan", "jarak"],
  isian: [
    { id: "prov", tahap: "lokasi", jenis: "provinsi", asal: contoh("14") },
    { id: "bahan", tahap: "lokasi", jenis: "pilihan", pilihan: BAHAN, ringkas: true, asal: contoh("cangkang_sawit") },
    { id: "pasokan", tahap: "lokasi", jenis: "angka", satuan: "ton/tahun", min: 500, maks: 5000000, ringkas: true, asal: contoh(40000) },
    { id: "jarak", tahap: "lokasi", jenis: "angka", satuan: "km", min: 0, maks: 500, ringkas: true, asal: contoh(50) },
    { id: "mode", tahap: "kebutuhan", jenis: "pilihan", pilihan: ["pltbm", "cofiring"], ringkas: true, asal: contoh("pltbm") },
    { id: "daya_mw", tahap: "kebutuhan", jenis: "angka", satuan: "MW", min: 0.5, maks: 100, ringkas: true, tampil: tenaga, asal: contoh(5) },
    { id: "pltu_mw", tahap: "kebutuhan", jenis: "angka", satuan: "MW", min: 7, maks: 1000, ringkas: true, tampil: co, asal: contoh(100) },
    { id: "porsi_cofiring", tahap: "kebutuhan", jenis: "persen", min: 1, maks: 30, ringkas: true, tampil: co, asal: contoh(5) },
    { id: "sisa_umur", tahap: "kebutuhan", jenis: "angka", satuan: "tahun", min: 1, maks: 30, tampil: co, asal: contoh(15) },
    { id: "fk", tahap: "rancangan", jenis: "persen", min: 20, maks: 92, asal: contoh(75) },
    { id: "efisiensi", tahap: "rancangan", jenis: "persen", min: 10, maks: 45, asal: (D, m) => persen(co(m) ? "pltu_efisiensi" : "pltbm_efisiensi")(D) },
    { id: "kadar_air", tahap: "rancangan", jenis: "persen", min: 5, maks: 65, asal: (D, m) => D.asumsi("kadar_air_" + (BAHAN.includes(m.bahan) ? m.bahan : BAHAN[0])) },
    { id: "stok_hari", tahap: "rancangan", jenis: "angka", satuan: "hari", min: 3, maks: 120, asal: contoh(21) },
    { id: "harga_bahan", tahap: "biaya", jenis: "rupiah", min: 0, maks: 3000000, asal: (D, m) => D.asumsi("harga_biomassa_" + (BAHAN.includes(m.bahan) ? m.bahan : BAHAN[0])) },
    { id: "angkut", tahap: "biaya", jenis: "rupiah", min: 0, maks: 20000, asal: asumsi("angkut_biomassa") },
    { id: "jalur", tahap: "biaya", jenis: "angka", satuan: "km", min: 0, maks: 100, tampil: tenaga, asal: contoh(5) },
    { id: "cadangan", tahap: "biaya", jenis: "persen", min: 0, maks: 50, asal: contoh(10) },
    { id: "harga_batubara", tahap: "uang", jenis: "angka", satuan: "USD/ton", min: 30, maks: 300, tampil: co, asal: asumsi("harga_batubara_pltu") },
    { id: "karbon", tahap: "uang", jenis: "saklar", tampil: co, asal: contoh(false) },
    { id: "pajak", tahap: "uang", jenis: "persen", min: 0, maks: 35, asal: asumsi("pajak_badan") },
    ...isianUang,
  ],
  hitung,
  lanjut: (m, h) => [
    { alat: "pendanaan", alasan: "lanjut.pendanaan", bawa: { capex: Math.round(h.capex.total), produksi: Math.round(h.produksi.tahunan_kwh) } },
    { alat: "karbon", alasan: "lanjut.karbon", bawa: { produksi: Math.round(h.produksi.tahunan_kwh) } },
  ],
};
