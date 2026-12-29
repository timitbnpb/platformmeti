/* Alat 11: sampah jadi energi. Nilai awal dari hitung_asumsi.json; timbulan dan komposisi adalah contoh. */
import { hitung } from "../rumus/sampah.js";
import { contoh, asumsi, isianUang } from "./biogas.js";

const listrik = (m) => m.jalur === "insinerasi";
const komposisi = (id, maks, nilai) => ({ id, tahap: "kebutuhan", jenis: "persen", min: 0, maks, asal: contoh(nilai) });

/** Alat karbon menerima faktor bersih (tCO2/MWh); di bawah batas isiannya (0,05) tidak ada yang bisa dijual. */
function karbon(h) {
  const kwh = h.produksi.tahunan_kwh, faktor = kwh ? (h.emisi.ton_per_tahun * 1000) / kwh : null;
  if (h.emisi.ton_per_tahun <= 0 || (kwh && faktor < 0.05)) return [];
  return [{ alat: "karbon", alasan: "lanjut.karbon", bawa: kwh ? { produksi: Math.round(kwh), faktor: Math.min(1.6, Math.round(faktor * 1000) / 1000) } : {} }];
}

export const alat = {
  id: "sampah", ikon: "sampah-energi", kelompok: "bio", teknologi: "bioenergi",
  data: ["potensi_atlas", "peluang"],
  untuk: ["pemda", "pengembang", "investor"], tujuan: ["olah-limbah", "jual-listrik"],
  batas: ["tipping"],
  isian: [
    { id: "prov", tahap: "lokasi", jenis: "provinsi", ringkas: true, asal: contoh("32") },
    { id: "ton_hari", tahap: "kebutuhan", jenis: "angka", satuan: "ton/hari", min: 10, maks: 10000, ringkas: true, asal: contoh(1000) },
    komposisi("k_makanan", 80, 40),
    komposisi("k_plastik", 35, 19),
    komposisi("k_kertas", 30, 11),
    komposisi("k_kayu", 30, 13),
    komposisi("k_tekstil", 12, 3),
    komposisi("k_karet", 8, 3),
    komposisi("k_logam", 8, 5),
    { id: "jalur", tahap: "rancangan", jenis: "pilihan", pilihan: ["insinerasi", "rdf", "tpa"], ringkas: true, asal: contoh("insinerasi") },
    { id: "cadangan", tahap: "biaya", jenis: "persen", min: 0, maks: 50, asal: contoh(10) },
    { id: "tipping", tahap: "uang", jenis: "rupiah", min: 0, maks: 2000000, ringkas: true, asal: asumsi("tipping_fee") },
    { id: "tarif", tahap: "uang", jenis: "angka", satuan: "Rp/kWh", min: 300, maks: 6000, ringkas: true, tampil: listrik, asal: (D, m) => {
      // Perpres 109/2025 hanya untuk 1.000 ton per hari ke atas; di bawahnya dipakai biaya pokok nasional
      if (m.ton_hari < 1000) return { ...D.asumsi("bpp_nasional"), bpp: 2020 };
      const a = D.asumsi("tarif_psel"), k = D.asumsi("kurs_rp_usd").nilai / 100;
      return { ...a, nilai: a.nilai * k, rendah: a.rendah * k, tinggi: a.tinggi * k };
    } },
    { id: "harga_rdf", tahap: "uang", jenis: "rupiah", min: 0, maks: 2000000, ringkas: true, tampil: (m) => m.jalur === "rdf", asal: asumsi("rdf_harga") },
    { id: "hibah", tahap: "uang", jenis: "persen", min: 0, maks: 100, asal: contoh(0) },
    { id: "pajak", tahap: "uang", jenis: "persen", min: 0, maks: 35, asal: asumsi("pajak_badan") },
    ...isianUang,
  ],
  hitung,
  lanjut: (m, h) => [
    { alat: "pendanaan", alasan: "lanjut.pendanaan", bawa: { capex: Math.round(h.capex.total) } },
    ...karbon(h),
  ],
};
