/* Alat 6: PLTMH. Nilai awal dari hitung_asumsi.json dan peluang.json; debit, head, dan jarak adalah contoh. */
import { hitung } from "../rumus/pltmh.js";

const contoh = (nilai) => () => ({ nilai, sumber: null, bukti: "contoh" });
const asumsi = (kunci) => (D) => D.asumsi(kunci);
const persen = (kunci) => (D) => { const a = D.asumsi(kunci); return { ...a, nilai: a.nilai * 100, rendah: a.rendah * 100, tinggi: a.tinggi * 100 }; };
const pinjam = (m) => m.skema === "pinjaman", lokal = (m) => m.penjualan === "lokal";

export const alat = {
  id: "pltmh", ikon: "hidro", kelompok: "pembangkit", teknologi: "hidro",
  data: ["potensi_atlas", "peluang"],
  untuk: ["desa", "pengembang", "pemda"], tujuan: ["tanpa-pln", "jual-listrik"],
  batas: ["cadangan", "head"],
  isian: [
    { id: "prov", tahap: "lokasi", jenis: "provinsi", ringkas: true, asal: contoh("13") },
    { id: "debit", tahap: "lokasi", jenis: "bulanan", satuan: "m3/s", min: 0, maks: 50, ringkas: true, asal: contoh([1.2, 1.3, 1.4, 1.3, 1, 0.8, 0.6, 0.5, 0.5, 0.7, 1, 1.2]) },
    { id: "head", tahap: "lokasi", jenis: "angka", satuan: "m", min: 2, maks: 500, ringkas: true, asal: contoh(30) },
    { id: "panjang", tahap: "lokasi", jenis: "angka", satuan: "m", min: 5, maks: 5000, ringkas: true, asal: contoh(120) },
    { id: "penjualan", tahap: "kebutuhan", jenis: "pilihan", pilihan: ["pln", "lokal"], ringkas: true, asal: contoh("pln") },
    { id: "tarif", tahap: "kebutuhan", jenis: "angka", satuan: "Rp/kWh", min: 200, maks: 10000, tampil: lokal, asal: (D, m) => {
      const b = D.data.peluang.baris.find((x) => x.kode === m.prov);
      return { nilai: b?.bpp?.nilai_rp_kwh ?? D.asumsi("bpp_nasional").nilai, sumber: "peluang", bukti: "resmi", bpp: b?.bpp?.tahun_bpp ?? 2020 };
    } },
    { id: "porsi", tahap: "kebutuhan", jenis: "persen", min: 10, maks: 100, tampil: lokal, asal: contoh(70) },
    { id: "andalan", tahap: "rancangan", jenis: "persen", min: 20, maks: 95, asal: contoh(50) },
    { id: "lingkungan", tahap: "rancangan", jenis: "persen", min: 0, maks: 40, asal: asumsi("pltmh_debit_lingkungan") },
    { id: "unit", tahap: "rancangan", jenis: "angka", satuan: "unit", min: 1, maks: 4, asal: contoh(1) },
    { id: "efisiensi", tahap: "rancangan", jenis: "persen", min: 40, maks: 92, asal: persen("pltmh_efisiensi") },
    { id: "jenis_pipa", tahap: "rancangan", jenis: "pilihan", pilihan: ["baja", "hdpe"], asal: contoh("baja") },
    { id: "diameter_mode", tahap: "rancangan", jenis: "pilihan", pilihan: ["otomatis", "manual"], asal: contoh("otomatis") },
    { id: "diameter", tahap: "rancangan", jenis: "angka", satuan: "m", min: 0.1, maks: 4.5, tampil: (m) => m.diameter_mode === "manual", asal: contoh(0.8) },
    { id: "jalur", tahap: "biaya", jenis: "angka", satuan: "km", min: 0, maks: 100, ringkas: true, asal: contoh(1) },
    { id: "harga_jaringan", tahap: "biaya", jenis: "rupiah", min: 50000000, maks: 2000000000, asal: asumsi("pltmh_jaringan") },
    { id: "cadangan", tahap: "biaya", jenis: "persen", min: 0, maks: 50, asal: contoh(10) },
    { id: "skema", tahap: "uang", jenis: "pilihan", pilihan: ["tunai", "pinjaman"], asal: contoh("pinjaman") },
    { id: "porsi_utang", tahap: "uang", jenis: "persen", min: 0, maks: 90, tampil: pinjam, asal: asumsi("porsi_pinjaman") },
    { id: "bunga", tahap: "uang", jenis: "persen", min: 0, maks: 30, tampil: pinjam, asal: asumsi("bunga_bank") },
    { id: "tenor", tahap: "uang", jenis: "angka", satuan: "tahun", min: 1, maks: 20, tampil: pinjam, asal: asumsi("tenor_pinjaman") },
    { id: "hibah", tahap: "uang", jenis: "persen", min: 0, maks: 100, asal: contoh(0) },
    { id: "naik", tahap: "uang", jenis: "persen", min: -5, maks: 15, tampil: lokal, asal: asumsi("kenaikan_tarif") },
    { id: "pajak", tahap: "uang", jenis: "persen", min: 0, maks: 35, tampil: (m) => m.penjualan === "pln", asal: asumsi("pajak_badan") },
    { id: "diskonto", tahap: "uang", jenis: "persen", min: 0, maks: 30, asal: asumsi("diskonto") },
  ],
  hitung,
  lanjut: (m, h) => [
    { alat: "pendanaan", alasan: "lanjut.pendanaan", bawa: { capex: Math.round(h.capex.total), produksi: Math.round(h.produksi.tahunan_kwh) } },
    ...(m.penjualan === "lokal" ? [{ alat: "desa-mandiri", alasan: "lanjut.desa", bawa: {} }] : []),
    { alat: "karbon", alasan: "lanjut.karbon", bawa: { produksi: Math.round(h.produksi.tahunan_kwh) } },
  ],
};
