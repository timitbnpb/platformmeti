/* Alat 2: PLTS atap usaha dan pabrik. */
import { hitung, ukuranSistem, SKEMA } from "../rumus/plts-usaha.js";

const contoh = (nilai) => () => ({ nilai, sumber: null, bukti: "contoh" });
const asumsi = (kunci) => (D) => D.asumsi(kunci);
const pinjam = (m) => m.skema === "pinjaman";
const pihak3 = (m) => m.skema === "sewa" || m.skema === "ppa";
const prov = (D, m) => D.data.potensi_atlas.baris.find((x) => x.kode === m.prov) ?? D.data.potensi_atlas.baris[0];

/** Ukuran pasar terkecil yang menampung sisi AC sistem, paling besar 100 kW per unit.
    Asumsi dibaca lewat D.berkas supaya tidak tercatat sebagai peubah isian di uji kepekaan. */
function inverterAwal(D, m) {
  const a = D.berkas.asumsi, { modul } = ukuranSistem(m, a.plts_luas_per_kwp.nilai);
  const kwAc = (modul * m.modul_wp) / 1000 / a.plts_rasio_dc_ac.nilai;
  return [5, 10, 15, 20, 25, 30, 40, 50, 60, 80, 100].find((x) => x >= kwAc) ?? 100;
}

export const alat = {
  id: "plts-usaha", ikon: "tek-surya", kelompok: "atap", teknologi: "surya",
  data: ["potensi_atlas", "plts_atap"],
  untuk: ["usaha", "pabrik"], tujuan: ["tagihan-turun", "emisi-turun"],
  batas: ["tarif", "harga_kwp"],
  /* CSV pemakaian: total jadi pemakaian per bulan; data per jam juga mengisi porsi siang jam 07 sampai 16 */
  profil: (r, m, D, { porsiJam }) => ({
    isi: { pakai_bulan: Math.round(r.tahunan / 12), ...(r.jam ? { siang: Math.min(95, Math.max(10, Math.round(porsiJam(r.jam, 7, 17) * 1000) / 10)) } : {}) },
  }),
  isian: [
    { id: "prov", tahap: "lokasi", jenis: "provinsi", ringkas: true, asal: contoh("32") },
    { id: "pvout", tahap: "lokasi", jenis: "angka", satuan: "kWh/kWp", min: 800, maks: 2200, asal: (D, m) => ({ nilai: prov(D, m).pvout_kwh_per_kwp_tahun, sumber: "potensi_atlas", bukti: prov(D, m).tingkat_bukti }) },
    { id: "golongan", tahap: "kebutuhan", jenis: "pilihan", pilihan: ["b2", "b3", "i3", "i4"], ringkas: true, asal: contoh("b3") },
    { id: "tarif", tahap: "kebutuhan", jenis: "angka", satuan: "Rp/kWh", min: 400, maks: 4000, asal: (D, m) => D.asumsi("tarif_" + (["b2", "b3", "i3", "i4"].includes(m.golongan) ? m.golongan : "b3")) },
    { id: "pakai_bulan", tahap: "kebutuhan", jenis: "angka", satuan: "kWh", min: 500, maks: 20000000, ringkas: true, asal: contoh(100000) },
    { id: "daya", tahap: "kebutuhan", jenis: "angka", satuan: "kVA", min: 6, maks: 60000, ringkas: true, asal: contoh(865) },
    { id: "siang", tahap: "kebutuhan", jenis: "persen", min: 10, maks: 95, asal: contoh(60) },
    { id: "hari", tahap: "kebutuhan", jenis: "angka", satuan: "hari", min: 1, maks: 7, asal: contoh(6) },
    { id: "libur", tahap: "kebutuhan", jenis: "persen", min: 0, maks: 100, asal: contoh(30) },
    { id: "luas", tahap: "rancangan", jenis: "angka", satuan: "m2", min: 20, maks: 500000, ringkas: true, asal: contoh(3000) },
    { id: "target", tahap: "rancangan", jenis: "persen", min: 30, maks: 160, asal: contoh(100) },
    { id: "modul_wp", tahap: "rancangan", jenis: "angka", satuan: "Wp", min: 300, maks: 750, asal: asumsi("plts_modul_wp") },
    { id: "bayangan", tahap: "rancangan", jenis: "persen", min: 0, maks: 60, asal: asumsi("plts_rugi_bayangan") },
    { id: "inverter_kw", tahap: "rancangan", jenis: "angka", satuan: "kW", min: 5, maks: 350, asal: (D, m) => ({ nilai: inverterAwal(D, m), sumber: null, bukti: "contoh" }) },
    { id: "harga_kwp", tahap: "biaya", jenis: "rupiah", min: 4000000, maks: 40000000, asal: asumsi("plts_usaha_capex") },
    { id: "om", tahap: "biaya", jenis: "persen", min: 0, maks: 10, asal: asumsi("plts_usaha_om_persen") },
    { id: "skema", tahap: "uang", jenis: "pilihan", pilihan: SKEMA, ringkas: true, asal: contoh("tunai") },
    { id: "porsi_utang", tahap: "uang", jenis: "persen", min: 0, maks: 90, tampil: pinjam, asal: asumsi("porsi_pinjaman") },
    { id: "bunga", tahap: "uang", jenis: "persen", min: 0, maks: 30, tampil: pinjam, asal: asumsi("bunga_bank") },
    { id: "tenor", tahap: "uang", jenis: "angka", satuan: "tahun", min: 1, maks: 20, tampil: pinjam, asal: contoh(7) },
    { id: "kontrak", tahap: "uang", jenis: "angka", satuan: "tahun", min: 3, maks: 25, tampil: pihak3, asal: contoh(15) },
    { id: "margin_sewa", tahap: "uang", jenis: "persen", min: 0, maks: 35, tampil: (m) => m.skema === "sewa", asal: asumsi("margin_sewa") },
    { id: "diskon_ppa", tahap: "uang", jenis: "persen", min: 0, maks: 50, tampil: (m) => m.skema === "ppa", asal: asumsi("diskon_ppa") },
    { id: "pajak", tahap: "uang", jenis: "persen", min: 0, maks: 35, asal: asumsi("pajak_badan") },
    { id: "naik", tahap: "uang", jenis: "persen", min: -5, maks: 15, asal: asumsi("kenaikan_tarif") },
    { id: "diskonto", tahap: "uang", jenis: "persen", min: 0, maks: 30, asal: asumsi("diskonto") },
  ],
  hitung,
  lanjut: (m, h) => {
    const produksi = Math.round(h.produksi.tahunan_kwh);
    return [
      { alat: "pendanaan", alasan: "lanjut.pendanaan", bawa: { capex: Math.round(h.nilaiSistem), produksi } },
      { alat: "baterai", alasan: "lanjut.baterai", bawa: { produksi } },
      { alat: "karbon", alasan: "lanjut.karbon", bawa: { produksi } },
    ];
  },
};
