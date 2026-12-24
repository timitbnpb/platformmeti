/* Alat 18: hidrogen hijau. Nilai awal dari potensi_atlas dan hitung_asumsi.json; target produksi contoh. */
import { hitung } from "../rumus/hidrogen.js";

const contoh = (nilai) => () => ({ nilai, sumber: null, bukti: "contoh" });
const asumsi = (kunci) => (D) => D.asumsi(kunci);
const pinjam = (m) => m.skema === "pinjaman";
const plts = (m) => m.sumber === "plts";

export const alat = {
  id: "hidrogen", ikon: "tek-bio", kelompok: "pakai",
  data: ["potensi_atlas"],
  untuk: ["pabrik", "pengembang", "investor", "pemda"], tujuan: ["emisi-turun"],
  batas: ["harga_jual", "harga_listrik"],
  isian: [
    { id: "prov", tahap: "lokasi", jenis: "provinsi", asal: contoh("73") },
    { id: "pvout", tahap: "lokasi", jenis: "angka", satuan: "kWh/kWp", min: 800, maks: 2200, tampil: plts, asal: (D, m) => {
      const p = D.data.potensi_atlas.baris.find((x) => x.kode === m.prov) ?? D.data.potensi_atlas.baris[0];
      return { nilai: p.pvout_kwh_per_kwp_tahun, sumber: "potensi_atlas", bukti: p.tingkat_bukti };
    } },
    { id: "target", tahap: "kebutuhan", jenis: "angka", satuan: "kg_hari", min: 10, maks: 500000, ringkas: true, asal: contoh(2000) },
    { id: "tekanan", tahap: "kebutuhan", jenis: "angka", satuan: "bar", min: 30, maks: 900, asal: contoh(200) },
    { id: "simpan_hari", tahap: "kebutuhan", jenis: "angka", satuan: "hari", min: 0, maks: 30, asal: contoh(1) },
    { id: "sumber", tahap: "rancangan", jenis: "pilihan", pilihan: ["jaringan", "kontrak", "plts"], ringkas: true, asal: contoh("kontrak") },
    { id: "jam", tahap: "rancangan", jenis: "angka", satuan: "jam_thn", min: 1000, maks: 8500, ringkas: true, tampil: (m) => !plts(m), asal: contoh(6500) },
    { id: "rasio", tahap: "rancangan", jenis: "angka", satuan: "x", min: 1, maks: 3, ringkas: true, tampil: plts, asal: contoh(1.6) },
    { id: "modul_mw", tahap: "rancangan", jenis: "angka", satuan: "MW", min: 0.1, maks: 100, asal: contoh(1) },
    { id: "efisiensi", tahap: "rancangan", jenis: "persen", min: 45, maks: 85, asal: asumsi("elektroliser_efisiensi") },
    { id: "capex_el", tahap: "biaya", jenis: "angka", satuan: "USD/kW", min: 300, maks: 5000, ringkas: true, asal: asumsi("elektroliser_capex") },
    { id: "harga_listrik", tahap: "biaya", jenis: "angka", satuan: "Rp/kWh", min: 100, maks: 3000, ringkas: true, tampil: (m) => !plts(m), asal: (D, m) =>
      m.sumber === "jaringan" ? D.asumsi("tarif_i3") : D.asumsi("hidrogen_listrik_kontrak") },
    { id: "harga_air", tahap: "biaya", jenis: "rupiah", min: 0, maks: 200000, asal: asumsi("air_harga") },
    { id: "harga_gas", tahap: "biaya", jenis: "angka", satuan: "USD/MMBTU", min: 1, maks: 40, asal: asumsi("harga_gas_industri") },
    { id: "harga_jual", tahap: "uang", jenis: "rupiah", min: 5000, maks: 500000, asal: asumsi("hidrogen_harga_jual") },
    { id: "harga_karbon", tahap: "uang", jenis: "rupiah", min: 0, maks: 5000000, asal: contoh(0) },
    { id: "skema", tahap: "uang", jenis: "pilihan", pilihan: ["tunai", "pinjaman"], asal: contoh("tunai") },
    { id: "bunga", tahap: "uang", jenis: "persen", min: 0, maks: 30, tampil: pinjam, asal: asumsi("bunga_bank") },
    { id: "tenor", tahap: "uang", jenis: "angka", satuan: "tahun", min: 1, maks: 20, tampil: pinjam, asal: contoh(10) },
    { id: "diskonto", tahap: "uang", jenis: "persen", min: 0, maks: 30, asal: asumsi("diskonto") },
  ],
  hitung,
  lanjut: (m, h) => [
    { alat: "pendanaan", alasan: "lanjut.pendanaan", bawa: { capex: Math.round(h.capex.total) } },
    { alat: "plts-darat", alasan: "lanjut.plts", bawa: {} },
    { alat: "karbon", alasan: "lanjut.karbon", bawa: {} },
  ],
};
