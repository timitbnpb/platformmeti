/* Alat 21: SROI. Jumlah dampak diisi pengguna (atau dibawa Berkas Proyek), harga pengganti dan potongan dari hitung_asumsi.json (sroi_*). */
import { hitung } from "../rumus/sroi.js";

const contoh = (nilai) => () => ({ nilai, sumber: null, bukti: "contoh" }), asumsi = (kunci) => (D) => D.asumsi(kunci);
const jml = (id, satuan, maks, nilai, ringkas = false) => ({ id, tahap: "kebutuhan", jenis: "angka", satuan, min: 0, maks, ringkas, asal: contoh(nilai) });
const harga = (id, kunci, maks, tampil) => ({ id, tahap: "rancangan", jenis: "rupiah", min: 0, maks, tampil, asal: asumsi(kunci) });
const persen = (id, tahap, maks, kunci, tampil, ringkas = false) => ({ id, tahap, jenis: "persen", min: 0, maks, tampil, ringkas, asal: asumsi(kunci) });

export const alat = {
  id: "sroi", ikon: "suka", kelompok: "uang",
  data: [],
  untuk: ["desa", "pemda", "investor", "pengembang", "usaha"], tujuan: ["tanpa-pln", "olah-limbah", "rencana-daerah", "emisi-turun"],
  batas: ["capex", "bbm"],
  isian: [
    { id: "prov", tahap: "lokasi", jenis: "provinsi", ringkas: true, asal: contoh("53") },
    jml("penerima", "rumah", 5e6, 100, true),
    jml("bbm", "liter", 1e10, 20000, true),
    jml("usaha", "unit", 1e6, 5, true),
    jml("kerja", "orang", 1e6, 2, true),
    jml("waktu", "jam", 3000, 50),
    jml("sakit", "kasus", 1e7, 0),
    { id: "emisi", tahap: "kebutuhan", jenis: "angka", satuan: "tCO2", min: 0, maks: 1e9, ringkas: true, asal: (D, m) => ({ nilai: Math.round((m.bbm * D.asumsi("faktor_emisi_solar").nilai) / 100) / 10, sumber: "s-epa", bukti: "turunan" }) },
    jml("sampah", "ton", 1e7, 0),
    jml("lahan", "ha", 1e5, 0),
    harga("harga_bbm", "harga_solar_nonsubsidi", 200000, (m) => m.bbm > 0),
    harga("laba_usaha", "sroi_laba_usaha", 1e10, (m) => m.usaha > 0),
    harga("upah_bulan", "sroi_upah_bulan", 1e8, (m) => m.kerja > 0),
    persen("porsi_kerja", "rancangan", 100, "sroi_porsi_kerja", (m) => m.kerja > 0),
    harga("upah_jam", "sroi_upah_jam", 1e6, (m) => m.waktu > 0),
    persen("porsi_waktu", "rancangan", 100, "sroi_porsi_waktu", (m) => m.waktu > 0),
    harga("biaya_sakit", "sroi_biaya_sakit", 1e9, (m) => m.sakit > 0),
    harga("harga_emisi", "sroi_karbon_sosial", 1e8, (m) => m.emisi > 0),
    harga("biaya_sampah", "sroi_biaya_sampah", 1e7, (m) => m.sampah > 0),
    harga("hasil_lahan", "sroi_hasil_lahan", 1e9, (m) => m.lahan > 0),
    { id: "capex", tahap: "biaya", jenis: "rupiah", min: 0, maks: 1e15, ringkas: true, asal: contoh(1500000000) },
    { id: "opex", tahap: "biaya", jenis: "rupiah", min: 0, maks: 1e14, ringkas: true, asal: contoh(50000000) },
    { id: "ganti", tahap: "biaya", jenis: "rupiah", min: 0, maks: 1e14, asal: contoh(0) },
    { id: "ganti_tahun", tahap: "biaya", jenis: "angka", satuan: "tahun", min: 1, maks: 50, tampil: (m) => m.ganti > 0, asal: contoh(10) },
    { id: "umur", tahap: "uang", jenis: "angka", satuan: "tahun", min: 1, maks: 50, ringkas: true, asal: contoh(10) },
    persen("diskonto", "uang", 30, "sroi_diskonto", undefined, true),
    persen("tanpa_ekonomi", "uang", 100, "sroi_tanpa_ekonomi"),
    persen("tanpa_sosial", "uang", 100, "sroi_tanpa_sosial"),
    persen("tanpa_lingkungan", "uang", 100, "sroi_tanpa_lingkungan"),
    persen("pindah", "uang", 100, "sroi_pindah", (m) => m.usaha > 0 || m.kerja > 0),
    persen("andil_lain", "uang", 100, "sroi_andil_lain"),
    persen("pudar", "uang", 100, "sroi_pudar"),
  ],
  hitung,
  lanjut: (m) => [
    { alat: "pendanaan", alasan: "lanjut.pendanaan", bawa: { capex: m.capex } },
    { alat: "karbon", alasan: "lanjut.karbon", bawa: {} },
  ],
};
