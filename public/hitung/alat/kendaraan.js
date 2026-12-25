/* Alat 15: kendaraan listrik dan SPKLU. Nilai awal dari hitung_asumsi.json; contoh dan hipotesis ditandai. */
import { hitung } from "../rumus/kendaraan.js";

const contoh = (nilai) => () => ({ nilai, sumber: null, bukti: "contoh" });
const hipotesis = (nilai, rendah, tinggi) => () => ({ nilai, rendah, tinggi, sumber: null, bukti: "hipotesis" });
const asumsi = (kunci) => (D) => D.asumsi(kunci);
const armada = (m) => m.mode === "armada";
const spklu = (m) => m.mode === "spklu";
const utang = (m) => m.porsi_utang > 0;
const motor = (m) => m.kendaraan === "motor";
const HARGA_PENGISI = { 22: "spklu_capex_lambat", 50: "spklu_capex_sedang", 150: "spklu_capex_ultrafast" };

export const alat = {
  id: "kendaraan", ikon: "tek-surya", kelompok: "pakai",
  data: [],
  untuk: ["usaha", "pabrik", "pemda", "investor"], tujuan: ["tagihan-turun", "emisi-turun"],
  batas: ["harga_pengisi"],
  isian: [
    { id: "prov", tahap: "lokasi", jenis: "provinsi", asal: contoh("31") },
    { id: "mode", tahap: "kebutuhan", jenis: "pilihan", pilihan: ["armada", "spklu"], ringkas: true, asal: contoh("armada") },
    { id: "kendaraan", tahap: "kebutuhan", jenis: "pilihan", pilihan: ["mobil", "motor"], ringkas: true, tampil: armada, asal: contoh("mobil") },
    { id: "jumlah", tahap: "kebutuhan", jenis: "angka", satuan: "unit", min: 1, maks: 10000, ringkas: true, tampil: armada, asal: contoh(20) },
    { id: "km_hari", tahap: "kebutuhan", jenis: "angka", satuan: "km", min: 1, maks: 600, ringkas: true, tampil: armada, asal: contoh(80) },
    { id: "hari", tahap: "kebutuhan", jenis: "angka", satuan: "hari/tahun", min: 1, maks: 365, tampil: armada, asal: contoh(300) },
    { id: "konsumsi_ev", tahap: "kebutuhan", jenis: "angka", satuan: "kWh/km", min: 0.01, maks: 2, tampil: armada, asal: (D, m) => D.asumsi(motor(m) ? "ev_motor_konsumsi" : "ev_mobil_konsumsi") },
    { id: "konsumsi_bbm", tahap: "kebutuhan", jenis: "angka", satuan: "km/liter", min: 2, maks: 80, tampil: armada, asal: (D, m) => D.asumsi(motor(m) ? "bensin_motor_konsumsi" : "bensin_mobil_konsumsi") },
    { id: "pengisi", tahap: "kebutuhan", jenis: "angka", satuan: "unit", min: 1, maks: 200, ringkas: true, tampil: spklu, asal: contoh(2) },
    { id: "sesi_hari", tahap: "kebutuhan", jenis: "angka", satuan: "sesi/hari", min: 0.1, maks: 60, ringkas: true, tampil: spklu, asal: hipotesis(8, 3, 14) },
    { id: "kwh_sesi", tahap: "kebutuhan", jenis: "angka", satuan: "kWh", min: 1, maks: 200, tampil: spklu, asal: hipotesis(25, 15, 35) },
    { id: "daya_pengisi", tahap: "rancangan", jenis: "pilihan", pilihan: ["1", "7", "22", "50", "150"], asal: (D, m) => ({ nilai: spklu(m) ? "50" : motor(m) ? "1" : "7", sumber: null, bukti: "contoh" }) },
    { id: "jam_isi", tahap: "rancangan", jenis: "angka", satuan: "jam", min: 1, maks: 24, tampil: armada, asal: contoh(8) },
    { id: "umur", tahap: "rancangan", jenis: "angka", satuan: "tahun", min: 3, maks: 15, asal: hipotesis(8) },
    { id: "ganti_tahun", tahap: "rancangan", jenis: "angka", satuan: "tahun", min: 3, maks: 15, tampil: armada, asal: hipotesis(8, 6, 10) },
    { id: "harga_selisih", tahap: "biaya", jenis: "rupiah", min: 0, maks: 2000000000, tampil: armada, asal: (D, m) => (motor(m) ? hipotesis(8000000, 4000000, 15000000) : hipotesis(100000000, 50000000, 200000000))() },
    { id: "harga_ganti", tahap: "biaya", jenis: "rupiah", min: 0, maks: 1000000000, tampil: armada, asal: (D, m) => (motor(m) ? hipotesis(6000000, 3000000, 9000000) : hipotesis(90000000, 50000000, 150000000))() },
    { id: "harga_pengisi", tahap: "biaya", jenis: "rupiah", min: 500000, maks: 3000000000, asal: (D, m) => {
      if (HARGA_PENGISI[m.daya_pengisi]) return D.asumsi(HARGA_PENGISI[m.daya_pengisi]);
      return (m.daya_pengisi === "1" ? hipotesis(1500000, 1000000, 3000000) : hipotesis(20000000, 12000000, 35000000))();
    } },
    { id: "harga_bbm", tahap: "biaya", jenis: "rupiah", min: 5000, maks: 40000, tampil: armada, asal: asumsi("harga_bensin") },
    { id: "rawat_bbm", tahap: "biaya", jenis: "rupiah", min: 0, maks: 5000, tampil: armada, asal: (D, m) => (motor(m) ? hipotesis(100, 60, 180) : hipotesis(400, 250, 700))() },
    { id: "tarif_beli", tahap: "uang", jenis: "angka", satuan: "Rp/kWh", min: 400, maks: 4000, asal: asumsi("tarif_b2") },
    { id: "tarif_jual", tahap: "uang", jenis: "angka", satuan: "Rp/kWh", min: 500, maks: 5000, tampil: spklu, asal: asumsi("spklu_tarif") },
    { id: "porsi_utang", tahap: "uang", jenis: "persen", min: 0, maks: 90, asal: contoh(0) },
    { id: "bunga", tahap: "uang", jenis: "persen", min: 0, maks: 30, tampil: utang, asal: asumsi("bunga_bank") },
    { id: "tenor", tahap: "uang", jenis: "angka", satuan: "tahun", min: 1, maks: 10, tampil: utang, asal: contoh(5) },
    { id: "naik", tahap: "uang", jenis: "persen", min: -5, maks: 15, asal: asumsi("inflasi") },
    { id: "diskonto", tahap: "uang", jenis: "persen", min: 0, maks: 30, asal: asumsi("diskonto") },
  ],
  hitung,
  lanjut: (m, h) => [
    { alat: "pendanaan", alasan: "lanjut.pendanaan", bawa: { capex: Math.round(h.capex.total) } },
    { alat: "plts-usaha", alasan: "lanjut.plts", bawa: {} },
    { alat: "karbon", alasan: "lanjut.karbon", bawa: {} },
  ],
};
