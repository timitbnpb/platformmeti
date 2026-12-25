/* Alat 5: pompa air surya. */
import { hitung } from "../rumus/pompa-surya.js";

const contoh = (nilai) => () => ({ nilai, sumber: null, bukti: "contoh" });
const asumsi = (kunci) => (D) => D.asumsi(kunci);
const pinjam = (m) => m.skema === "pinjaman";
const rumah = (m) => m.pakai === "rumah";
const irigasi = (m) => m.pakai === "irigasi";
const prov = (D, m) => D.data.potensi_atlas.baris.find((x) => x.kode === m.prov) ?? D.data.potensi_atlas.baris[0];

export const alat = {
  id: "pompa-surya", ikon: "tek-surya", kelompok: "pakai", teknologi: "surya",
  data: ["potensi_atlas"],
  untuk: ["desa", "pemda", "usaha"], tujuan: ["tanpa-pln", "tagihan-turun"],
  batas: ["harga_solar", "harga_kwp"],
  isian: [
    { id: "prov", tahap: "lokasi", jenis: "provinsi", ringkas: true, asal: contoh("53") },
    { id: "gti", tahap: "lokasi", jenis: "angka", satuan: "kWh/m2", min: 1000, maks: 2500, asal: (D, m) => ({ nilai: prov(D, m).gti_optimal_kwh_per_m2_tahun, sumber: "potensi_atlas", bukti: prov(D, m).tingkat_bukti }) },
    { id: "debit_sumur", tahap: "lokasi", jenis: "angka", satuan: "l/s", min: 0.1, maks: 500, asal: contoh(5) },
    { id: "pakai", tahap: "kebutuhan", jenis: "pilihan", pilihan: ["rumah", "irigasi"], ringkas: true, asal: contoh("rumah") },
    { id: "orang", tahap: "kebutuhan", jenis: "angka", satuan: "orang", min: 5, maks: 5000, ringkas: true, tampil: rumah, asal: contoh(300) },
    { id: "liter", tahap: "kebutuhan", jenis: "angka", satuan: "l/orang", min: 20, maks: 200, tampil: rumah, asal: asumsi("pompa_air_orang") },
    { id: "hektar", tahap: "kebutuhan", jenis: "angka", satuan: "ha", min: 0.1, maks: 100, ringkas: true, tampil: irigasi, asal: contoh(1) },
    { id: "air_ha", tahap: "kebutuhan", jenis: "angka", satuan: "m3/ha", min: 5, maks: 150, tampil: irigasi, asal: asumsi("pompa_air_irigasi") },
    { id: "statis", tahap: "rancangan", jenis: "angka", satuan: "m", min: 1, maks: 200, ringkas: true, asal: contoh(20) },
    { id: "surutan", tahap: "rancangan", jenis: "angka", satuan: "m", min: 0, maks: 50, asal: contoh(3) },
    { id: "tandon_tinggi", tahap: "rancangan", jenis: "angka", satuan: "m", min: 0, maks: 50, asal: contoh(5) },
    { id: "pipa", tahap: "rancangan", jenis: "angka", satuan: "m", min: 1, maks: 5000, ringkas: true, asal: contoh(200) },
    { id: "cadangan", tahap: "rancangan", jenis: "angka", satuan: "hari", min: 0.25, maks: 5, asal: contoh(1) },
    { id: "modul_wp", tahap: "rancangan", jenis: "angka", satuan: "Wp", min: 100, maks: 750, asal: asumsi("plts_modul_wp") },
    { id: "harga_kwp", tahap: "biaya", jenis: "rupiah", min: 5000000, maks: 60000000, asal: asumsi("pompa_surya_capex") },
    { id: "harga_tandon", tahap: "biaya", jenis: "rupiah", min: 300000, maks: 6000000, asal: asumsi("pompa_tandon_biaya") },
    { id: "om", tahap: "biaya", jenis: "persen", min: 0, maks: 10, asal: asumsi("pompa_surya_opex") },
    { id: "jenis_solar", tahap: "uang", jenis: "pilihan", pilihan: ["nonsubsidi", "subsidi"], ringkas: true, asal: contoh("nonsubsidi") },
    { id: "harga_solar", tahap: "uang", jenis: "angka", satuan: "Rp/liter", min: 3000, maks: 60000, asal: (D, m) => D.asumsi(m.jenis_solar === "subsidi" ? "harga_solar_subsidi" : "harga_solar_nonsubsidi") },
    { id: "naik", tahap: "uang", jenis: "persen", min: -5, maks: 15, asal: asumsi("inflasi") },
    { id: "skema", tahap: "uang", jenis: "pilihan", pilihan: ["tunai", "pinjaman", "hibah"], asal: contoh("tunai") },
    { id: "hibah", tahap: "uang", jenis: "persen", min: 0, maks: 100, tampil: (m) => m.skema === "hibah", asal: asumsi("hibah_porsi") },
    { id: "porsi_utang", tahap: "uang", jenis: "persen", min: 0, maks: 90, tampil: pinjam, asal: asumsi("porsi_pinjaman") },
    { id: "bunga", tahap: "uang", jenis: "persen", min: 0, maks: 30, tampil: pinjam, asal: asumsi("bunga_kur") },
    { id: "tenor", tahap: "uang", jenis: "angka", satuan: "tahun", min: 1, maks: 20, tampil: pinjam, asal: contoh(5) },
    { id: "diskonto", tahap: "uang", jenis: "persen", min: 0, maks: 30, asal: asumsi("diskonto") },
  ],
  hitung,
  lanjut: (m, h) => [
    { alat: "pendanaan", alasan: "lanjut.pendanaan", bawa: { capex: Math.round(h.capex.total), produksi: Math.round(h.produksi.tahunan_kwh) } },
    { alat: "desa-mandiri", alasan: "lanjut.desa", bawa: {} },
    { alat: "karbon", alasan: "lanjut.karbon", bawa: { produksi: Math.round(h.produksi.tahunan_kwh) } },
  ],
};
