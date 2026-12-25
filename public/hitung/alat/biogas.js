/* Alat 9: biogas. Nilai awal dari hitung_asumsi.json; jumlah ternak, pabrik, dan pemakaian LPG adalah contoh. */
import { hitung } from "../rumus/biogas.js";

export const contoh = (nilai) => () => ({ nilai, sumber: null, bukti: "contoh" });
export const asumsi = (kunci) => (D) => D.asumsi(kunci);
const pinjam = (m) => m.skema === "pinjaman";
/** Isian pembayaran yang dipakai juga oleh biomassa dan sampah. */
export const isianUang = [
  { id: "skema", tahap: "uang", jenis: "pilihan", pilihan: ["tunai", "pinjaman"], asal: contoh("tunai") },
  { id: "porsi_utang", tahap: "uang", jenis: "persen", min: 0, maks: 90, tampil: pinjam, asal: asumsi("porsi_pinjaman") },
  { id: "bunga", tahap: "uang", jenis: "persen", min: 0, maks: 30, tampil: pinjam, asal: asumsi("bunga_bank") },
  { id: "tenor", tahap: "uang", jenis: "angka", satuan: "tahun", min: 1, maks: 20, tampil: pinjam, asal: asumsi("tenor_pinjaman") },
  { id: "diskonto", tahap: "uang", jenis: "persen", min: 0, maks: 30, asal: asumsi("diskonto") },
];

const sapi = (m) => m.bahan === "sapi", pome = (m) => m.bahan === "pome", limbah = (m) => m.bahan === "limbah";
const listrik = (m) => m.pakai === "listrik", masak = (m) => m.pakai === "masak", sendiri = (m) => listrik(m) && m.jual === "sendiri";

export const alat = {
  id: "biogas", ikon: "bioenergi", kelompok: "bio", teknologi: "bioenergi",
  data: ["potensi_atlas", "peluang"],
  untuk: ["desa", "usaha", "pabrik"], tujuan: ["olah-limbah", "tagihan-turun"],
  batas: ["diskonto"],
  isian: [
    { id: "prov", tahap: "lokasi", jenis: "provinsi", asal: contoh("35") },
    { id: "bahan", tahap: "kebutuhan", jenis: "pilihan", pilihan: ["sapi", "pome", "limbah"], ringkas: true, asal: contoh("sapi") },
    { id: "ekor", tahap: "kebutuhan", jenis: "angka", satuan: "ekor", min: 1, maks: 20000, ringkas: true, tampil: sapi, asal: contoh(4) },
    { id: "tbs_jam", tahap: "kebutuhan", jenis: "angka", satuan: "ton TBS/jam", min: 5, maks: 120, ringkas: true, tampil: pome, asal: contoh(45) },
    { id: "jam_olah", tahap: "kebutuhan", jenis: "angka", satuan: "jam/hari", min: 4, maks: 24, tampil: pome, asal: contoh(20) },
    { id: "limbah_ton", tahap: "kebutuhan", jenis: "angka", satuan: "ton/hari", min: 1, maks: 20000, ringkas: true, tampil: limbah, asal: contoh(100) },
    { id: "hasil_limbah", tahap: "kebutuhan", jenis: "angka", satuan: "m3 CH4/ton", min: 1, maks: 150, tampil: limbah, asal: asumsi("biogas_metana_limbah_industri") },
    { id: "hari", tahap: "kebutuhan", jenis: "angka", satuan: "hari/tahun", min: 100, maks: 365, asal: (D, m) => contoh(sapi(m) ? 365 : 300)() },
    { id: "pakai", tahap: "rancangan", jenis: "pilihan", pilihan: ["masak", "listrik"], ringkas: true, asal: contoh("masak") },
    { id: "lpg_bulan", tahap: "kebutuhan", jenis: "angka", satuan: "kg/bulan", min: 1, maks: 100000, ringkas: true, tampil: masak, asal: contoh(30) },
    { id: "tabung", tahap: "uang", jenis: "pilihan", pilihan: ["3kg", "12kg"], ringkas: true, tampil: masak, asal: (D, m) => contoh(sapi(m) ? "3kg" : "12kg")() },
    { id: "harga_lpg", tahap: "uang", jenis: "rupiah", min: 4000, maks: 40000, ringkas: true, tampil: masak, asal: (D, m) => {
      const kg = m.tabung === "3kg" ? 3 : 12, a = D.asumsi(`harga_lpg_${kg}kg`);
      return { ...a, nilai: a.nilai / kg, rendah: a.rendah / kg, tinggi: a.tinggi / kg };
    } },
    { id: "jual", tahap: "uang", jenis: "pilihan", pilihan: ["sendiri", "pln"], ringkas: true, tampil: listrik, asal: contoh("sendiri") },
    { id: "tarif", tahap: "uang", jenis: "angka", satuan: "Rp/kWh", min: 300, maks: 10000, tampil: sendiri, asal: asumsi("tarif_b2") },
    { id: "porsi", tahap: "uang", jenis: "persen", min: 10, maks: 100, tampil: sendiri, asal: contoh(80) },
    { id: "jam_genset", tahap: "rancangan", jenis: "angka", satuan: "jam/hari", min: 2, maks: 24, tampil: listrik, asal: (D, m) => contoh(sapi(m) ? 8 : 22)() },
    { id: "retensi", tahap: "rancangan", jenis: "angka", satuan: "hari", min: 10, maks: 90, asal: (D, m) => D.asumsi("biogas_hrt_" + (["pome", "limbah"].includes(m.bahan) ? m.bahan : "sapi")) },
    { id: "pupuk", tahap: "rancangan", jenis: "saklar", asal: contoh(false) },
    { id: "harga_digester", tahap: "biaya", jenis: "rupiah", min: 100000, maks: 5000000, tampil: (m) => sapi(m) || masak(m), asal: (D, m) => D.asumsi(sapi(m) ? "digester_rumah_capex" : "laguna_capex") },
    { id: "jalur", tahap: "biaya", jenis: "angka", satuan: "km", min: 0, maks: 50, tampil: (m) => listrik(m) && m.jual === "pln", asal: contoh(1) },
    ...isianUang,
  ],
  hitung,
  lanjut: (m, h) => [
    { alat: "pendanaan", alasan: "lanjut.pendanaan", bawa: { capex: Math.round(h.capex.total) } },
    { alat: "karbon", alasan: "lanjut.karbon", bawa: h.produksi.tahunan_kwh ? { produksi: Math.round(h.produksi.tahunan_kwh) } : {} },
    ...(m.bahan === "pome" ? [{ alat: "biomassa", alasan: "lanjut.biomassa", bawa: {} }] : []),
  ],
};
