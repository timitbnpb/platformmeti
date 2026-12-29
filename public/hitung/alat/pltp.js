/* Alat 8: PLTP. Potensi provinsi dan harga patokan dari peluang.json; suhu dan target adalah contoh. */
import { hitung } from "../rumus/pltp.js";

const contoh = (nilai) => () => ({ nilai, sumber: null, bukti: "contoh" });
const asumsi = (kunci) => (D) => D.asumsi(kunci);
const persen = (kunci) => (D) => { const a = D.asumsi(kunci); return { ...a, nilai: a.nilai * 100, rendah: a.rendah * 100, tinggi: a.tinggi * 100 }; };
const pinjam = (m) => m.skema === "pinjaman";

export const alat = {
  id: "pltp", ikon: "panas-bumi", kelompok: "pembangkit", teknologi: "panas-bumi",
  data: ["potensi_atlas", "peluang"],
  untuk: ["pengembang", "pemda", "investor"], tujuan: ["jual-listrik", "emisi-turun"],
  batas: ["biaya_sumur", "capex"],
  isian: [
    { id: "prov", tahap: "lokasi", jenis: "provinsi", ringkas: true, asal: contoh("32") },
    { id: "suhu", tahap: "lokasi", jenis: "angka", satuan: "derajat C", min: 100, maks: 350, ringkas: true, asal: contoh(240) },
    { id: "mw_sumur", tahap: "lokasi", jenis: "angka", satuan: "MW", min: 1, maks: 20, asal: asumsi("pltp_mw_per_sumur") },
    { id: "kapasitas", tahap: "kebutuhan", jenis: "angka", satuan: "MW", min: 5, maks: 220, ringkas: true, asal: contoh(55) },
    { id: "peluang_lapangan", tahap: "rancangan", jenis: "persen", min: 10, maks: 100, asal: asumsi("pltp_peluang_lapangan") },
    { id: "sumur_eks", tahap: "rancangan", jenis: "angka", satuan: "sumur", min: 1, maks: 10, asal: asumsi("pltp_sumur_eksplorasi") },
    { id: "sukses_eks", tahap: "rancangan", jenis: "persen", min: 10, maks: 100, asal: asumsi("pltp_sukses_eksplorasi") },
    { id: "sukses_peng", tahap: "rancangan", jenis: "persen", min: 20, maks: 100, asal: asumsi("pltp_sukses_pengembangan") },
    { id: "sukses_op", tahap: "rancangan", jenis: "persen", min: 20, maks: 100, asal: asumsi("pltp_sukses_operasi") },
    { id: "rasio_injeksi", tahap: "rancangan", jenis: "angka", min: 0.1, maks: 1.5, asal: asumsi("pltp_rasio_injeksi") },
    { id: "laju_turun", tahap: "rancangan", jenis: "persen", min: 0, maks: 10, asal: asumsi("pltp_laju_turun") },
    { id: "fk", tahap: "rancangan", jenis: "persen", min: 40, maks: 95, asal: persen("pltp_faktor_kapasitas") },
    { id: "tahun_cod", tahap: "rancangan", jenis: "angka", satuan: "tahun", min: 2, maks: 15, asal: asumsi("pltp_tahun_sampai_cod") },
    { id: "biaya_sumur", tahap: "biaya", jenis: "angka", satuan: "juta USD", min: 0.5, maks: 15, ringkas: true, asal: asumsi("pltp_biaya_sumur") },
    { id: "capex", tahap: "biaya", jenis: "angka", satuan: "USD/kW", min: 1500, maks: 9000, asal: asumsi("pltp_capex") },
    { id: "bor_negara", tahap: "biaya", jenis: "saklar", asal: contoh(false) },
    { id: "tarif_mode", tahap: "uang", jenis: "pilihan", pilihan: ["patokan", "sendiri"], ringkas: true, asal: contoh("patokan") },
    { id: "tarif", tahap: "uang", jenis: "angka", satuan: "Rp/kWh", min: 200, maks: 10000, tampil: (m) => m.tarif_mode === "sendiri", asal: (D, m) => {
      const b = D.data.peluang.baris.find((x) => x.kode === m.prov);
      return { nilai: b?.bpp?.nilai_rp_kwh ?? D.asumsi("bpp_nasional").nilai, sumber: "peluang", bukti: "resmi", bpp: b?.bpp?.tahun_bpp ?? 2020 };
    } },
    { id: "skema", tahap: "uang", jenis: "pilihan", pilihan: ["tunai", "pinjaman"], ringkas: true, asal: contoh("pinjaman") },
    { id: "porsi_utang", tahap: "uang", jenis: "persen", min: 0, maks: 90, tampil: pinjam, asal: asumsi("porsi_pinjaman") },
    { id: "bunga", tahap: "uang", jenis: "persen", min: 0, maks: 30, tampil: pinjam, asal: asumsi("bunga_bank") },
    { id: "tenor", tahap: "uang", jenis: "angka", satuan: "tahun", min: 1, maks: 20, tampil: pinjam, asal: asumsi("tenor_pinjaman") },
    { id: "diskonto", tahap: "uang", jenis: "persen", min: 0, maks: 30, asal: asumsi("diskonto") },
  ],
  hitung,
  lanjut: (m, h) => [
    { alat: "pendanaan", alasan: "lanjut.pendanaan", bawa: { capex: Math.round(h.capex.total), produksi: Math.round(h.produksi.tahunan_kwh) } },
    { alat: "bauran-daerah", alasan: "lanjut.bauran", bawa: {} },
    { alat: "karbon", alasan: "lanjut.karbon", bawa: { produksi: Math.round(h.produksi.tahunan_kwh) } },
  ],
};
