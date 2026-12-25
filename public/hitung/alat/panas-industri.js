/* Alat 16: panas industri. Nilai awal dari potensi_atlas dan hitung_asumsi.json; beban pabrik contoh. */
import { hitung } from "../rumus/panas-industri.js";

const contoh = (nilai) => () => ({ nilai, sumber: null, bukti: "contoh" });
const asumsi = (kunci) => (D) => D.asumsi(kunci);
const pinjam = (m) => m.skema === "pinjaman";
const tek = (t) => (m) => m.tek === t;

export const alat = {
  id: "panas-industri", ikon: "tek-bio", kelompok: "pakai",
  data: ["potensi_atlas"],
  untuk: ["pabrik", "usaha", "investor"], tujuan: ["tagihan-turun", "emisi-turun"],
  batas: ["harga_gas", "harga_batubara"],
  isian: [
    { id: "prov", tahap: "lokasi", jenis: "provinsi", asal: contoh("32") },
    { id: "ghi", tahap: "lokasi", jenis: "angka", satuan: "kWh/m2", min: 1000, maks: 2500, tampil: tek("surya"), asal: (D, m) => {
      const p = D.data.potensi_atlas.baris.find((x) => x.kode === m.prov) ?? D.data.potensi_atlas.baris[0];
      return { nilai: p.ghi_kwh_per_m2_tahun, sumber: "potensi_atlas", bukti: p.tingkat_bukti };
    } },
    { id: "jenis", tahap: "kebutuhan", jenis: "pilihan", pilihan: ["air", "uap"], ringkas: true, asal: contoh("air") },
    { id: "air_m3", tahap: "kebutuhan", jenis: "angka", satuan: "m3_hari", min: 0.5, maks: 20000, ringkas: true, tampil: (m) => m.jenis === "air", asal: contoh(100) },
    { id: "uap_ton", tahap: "kebutuhan", jenis: "angka", satuan: "ton_jam", min: 0.1, maks: 200, ringkas: true, tampil: (m) => m.jenis === "uap", asal: contoh(2) },
    { id: "suhu_pakai", tahap: "kebutuhan", jenis: "angka", satuan: "°C", min: 40, maks: 200, ringkas: true, asal: (D, m) => ({ nilai: m.jenis === "uap" ? 150 : 80, sumber: null, bukti: "contoh" }) },
    { id: "suhu_masuk", tahap: "kebutuhan", jenis: "angka", satuan: "°C", min: 10, maks: 95, asal: contoh(30) },
    { id: "jam_hari", tahap: "kebutuhan", jenis: "angka", satuan: "jam", min: 1, maks: 24, asal: contoh(16) },
    { id: "hari", tahap: "kebutuhan", jenis: "angka", satuan: "hari_thn", min: 30, maks: 365, asal: contoh(300) },
    { id: "lama", tahap: "kebutuhan", jenis: "pilihan", pilihan: ["gas", "batubara"], ringkas: true, asal: contoh("gas") },
    { id: "tek", tahap: "rancangan", jenis: "pilihan", pilihan: ["pompa", "surya", "biomassa"], ringkas: true, asal: contoh("biomassa") },
    { id: "rugi", tahap: "rancangan", jenis: "persen", min: 0, maks: 40, asal: contoh(8) },
    { id: "suhu_sumber", tahap: "rancangan", jenis: "angka", satuan: "°C", min: 10, maks: 90, tampil: tek("pompa"), asal: contoh(30) },
    { id: "porsi_surya", tahap: "rancangan", jenis: "persen", min: 5, maks: 70, tampil: tek("surya"), asal: contoh(40) },
    { id: "bahan", tahap: "rancangan", jenis: "pilihan", pilihan: ["cangkang_sawit", "sekam_padi", "tongkol_jagung", "kayu"], tampil: tek("biomassa"), asal: contoh("cangkang_sawit") },
    { id: "jarak", tahap: "rancangan", jenis: "angka", satuan: "km", min: 0, maks: 500, tampil: tek("biomassa"), asal: contoh(50) },
    { id: "harga_gas", tahap: "biaya", jenis: "angka", satuan: "USD/MMBTU", min: 1, maks: 40, tampil: (m) => m.lama === "gas", asal: asumsi("harga_gas_industri") },
    { id: "harga_batubara", tahap: "biaya", jenis: "angka", satuan: "USD/ton", min: 20, maks: 400, tampil: (m) => m.lama === "batubara", asal: asumsi("harga_batubara_industri") },
    { id: "harga_biomassa", tahap: "biaya", jenis: "rupiah", min: 100000, maks: 4000000, tampil: tek("biomassa"), asal: asumsi("harga_biomassa") },
    { id: "harga_listrik", tahap: "biaya", jenis: "angka", satuan: "Rp/kWh", min: 300, maks: 4000, tampil: tek("pompa"), asal: asumsi("tarif_i3") },
    { id: "skema", tahap: "uang", jenis: "pilihan", pilihan: ["tunai", "pinjaman"], asal: contoh("tunai") },
    { id: "bunga", tahap: "uang", jenis: "persen", min: 0, maks: 30, tampil: pinjam, asal: asumsi("bunga_bank") },
    { id: "tenor", tahap: "uang", jenis: "angka", satuan: "tahun", min: 1, maks: 20, tampil: pinjam, asal: contoh(7) },
    { id: "naik", tahap: "uang", jenis: "persen", min: -5, maks: 15, asal: contoh(0) },
    { id: "diskonto", tahap: "uang", jenis: "persen", min: 0, maks: 30, asal: asumsi("diskonto") },
  ],
  hitung,
  lanjut: (m, h) => [
    { alat: "pendanaan", alasan: "lanjut.pendanaan", bawa: { capex: Math.round(h.capex.total) } },
    { alat: "hemat-energi", alasan: "lanjut.hemat", bawa: {} },
    { alat: "karbon", alasan: "lanjut.karbon", bawa: {} },
  ],
};
