/* Alat 1: PLTS atap rumah. Nilai awal dari data repo (PVOUT, tarif) dan hitung_asumsi.json; sisanya contoh. */
import { hitung } from "../rumus/plts-rumah.js";

const contoh = (nilai) => () => ({ nilai, sumber: null, bukti: "contoh" });
const asumsi = (kunci) => (D) => D.asumsi(kunci);
const pinjam = (m) => m.skema === "pinjaman";

export const alat = {
  id: "plts-rumah", ikon: "tek-surya", kelompok: "atap", teknologi: "surya",
  data: ["potensi_atlas", "plts_atap_hitung"],
  untuk: ["rumah"], tujuan: ["tagihan-turun"],
  batas: ["tarif", "harga_kwp"],
  isian: [
    { id: "prov", tahap: "lokasi", jenis: "provinsi", ringkas: true, asal: contoh("32") },
    { id: "pvout", tahap: "lokasi", jenis: "angka", satuan: "kWh/kWp", min: 800, maks: 2200, asal: (D, m) => {
      const p = D.data.potensi_atlas.baris.find((x) => x.kode === m.prov) ?? D.data.potensi_atlas.baris[0];
      return { nilai: p.pvout_kwh_per_kwp_tahun, sumber: "potensi_atlas", bukti: p.tingkat_bukti };
    } },
    { id: "tagihan", tahap: "kebutuhan", jenis: "rupiah", min: 50000, maks: 100000000, ringkas: true, asal: contoh(1000000) },
    { id: "daya", tahap: "kebutuhan", jenis: "angka", satuan: "VA", min: 900, maks: 200000, ringkas: true, asal: contoh(3500) },
    { id: "tarif", tahap: "kebutuhan", jenis: "angka", satuan: "Rp/kWh", min: 400, maks: 4000, asal: (D, m) => {
      // ponytail: data tarif repo hanya golongan rumah tangga 3.500 VA ke atas; di bawahnya pakai asumsi R-1
      if (m.daya < 3500) return D.asumsi("tarif_r1_rumah");
      const t = D.data.plts_atap_hitung.tarif.find((x) => x.kelompok === "rumah tangga");
      return { nilai: t.tarif_idr_per_kwh, sumber: "plts_atap_hitung", url: t.sumber_url, bukti: "resmi", tanggal: t.berlaku_sejak };
    } },
    { id: "luas", tahap: "rancangan", jenis: "angka", satuan: "m2", min: 3, maks: 2000, ringkas: true, asal: contoh(40) },
    { id: "arah", tahap: "rancangan", jenis: "pilihan", pilihan: ["utara", "timur", "barat", "selatan"], ringkas: true, asal: contoh("utara") },
    { id: "miring", tahap: "rancangan", jenis: "angka", satuan: "derajat", min: 0, maks: 45, asal: contoh(15) },
    { id: "bayangan", tahap: "rancangan", jenis: "persen", min: 0, maks: 60, asal: contoh(5) },
    { id: "modul_wp", tahap: "rancangan", jenis: "angka", satuan: "Wp", min: 300, maks: 750, asal: contoh(550) },
    { id: "porsi", tahap: "rancangan", jenis: "persen", min: 10, maks: 100, asal: asumsi("plts_rumah_pakai_sendiri") },
    { id: "baterai", tahap: "rancangan", jenis: "saklar", ringkas: true, asal: contoh(false) },
    { id: "baterai_kwh", tahap: "rancangan", jenis: "angka", satuan: "kWh", min: 1, maks: 100, ringkas: true, tampil: (m) => m.baterai, asal: contoh(5) },
    { id: "harga_kwp", tahap: "biaya", jenis: "rupiah", min: 5000000, maks: 40000000, ringkas: true, asal: asumsi("plts_rumah_harga_kwp") },
    { id: "harga_baterai", tahap: "biaya", jenis: "rupiah", min: 1000000, maks: 30000000, tampil: (m) => m.baterai, asal: asumsi("baterai_harga_kwh") },
    { id: "om", tahap: "biaya", jenis: "persen", min: 0, maks: 10, asal: asumsi("plts_rumah_om_persen") },
    { id: "skema", tahap: "uang", jenis: "pilihan", pilihan: ["tunai", "pinjaman"], ringkas: true, asal: contoh("tunai") },
    { id: "porsi_utang", tahap: "uang", jenis: "persen", min: 0, maks: 90, tampil: pinjam, asal: contoh(70) },
    { id: "bunga", tahap: "uang", jenis: "persen", min: 0, maks: 30, tampil: pinjam, asal: asumsi("bunga_bank") },
    { id: "tenor", tahap: "uang", jenis: "angka", satuan: "tahun", min: 1, maks: 20, tampil: pinjam, asal: contoh(5) },
    { id: "naik", tahap: "uang", jenis: "persen", min: -5, maks: 15, asal: asumsi("kenaikan_tarif") },
    { id: "diskonto", tahap: "uang", jenis: "persen", min: 0, maks: 30, asal: asumsi("diskonto_rumah") },
  ],
  hitung,
  lanjut: (m, h) => [
    { alat: "pendanaan", alasan: "lanjut.pendanaan", bawa: { capex: Math.round(h.capex.total), produksi: Math.round(h.produksi.tahunan_kwh) } },
    { alat: "baterai", alasan: "lanjut.baterai", bawa: { produksi: Math.round(h.produksi.tahunan_kwh) } },
    { alat: "karbon", alasan: "lanjut.karbon", bawa: { produksi: Math.round(h.produksi.tahunan_kwh) } },
  ],
};
