/* Alat 1: PLTS atap rumah. Nilai awal dari data repo (PVOUT, tarif) dan hitung_asumsi.json; sisanya contoh. */
import { hitung, faktorArah } from "../rumus/plts-rumah.js";
import { bentukSurya } from "../rumus/plts-usaha.js";
import { kwhMinimum } from "../../inti/plts_atap_rumus.js";
import { anuitas } from "../../inti/model_keuangan_rumus.js";

const contoh = (nilai) => () => ({ nilai, sumber: null, bukti: "contoh" });
const asumsi = (kunci) => (D) => D.asumsi(kunci);
const pinjam = (m) => m.skema === "pinjaman";
/** Kunci asumsi tarif nonsubsidi menurut daya tersambung (VA): R-1 900, R-1 1.300/2.200, R-2 3.500-5.500, R-3 6.600 ke atas. */
export const tarifDaya = (va) => (va >= 6600 ? "tarif_r3" : va >= 3500 ? "tarif_r2" : va < 1300 ? "tarif_r1_900" : "tarif_r1_rumah");

export const alat = {
  id: "plts-rumah", ikon: "tek-surya", kelompok: "atap", teknologi: "surya",
  data: ["potensi_atlas", "plts_atap"],
  untuk: ["rumah"], tujuan: ["tagihan-turun"],
  batas: ["tarif", "harga_kwp"],
  /* CSV pemakaian: total jadi tagihan. Data per jam: ukuran terbaik dicari per jam, lalu "siang" diisi bagian pemakaian yang dipenuhi panel dan
     "porsi" bagian produksi yang terpakai, sehingga rumus alat memberi kWp dan energi terpakai yang sama. */
  profil: (r, m, D, { ukuranTerbaik }) => {
    const pajak = 1 + (m.ppj || 0) / 100, isi = { tagihan: Math.round((r.tahunan / 12) * m.tarif * pajak) };
    if (!r.jam) return { isi };
    const A = (k) => D.asumsi(k).nilai, skala = r.tahunan / ((r.jam.reduce((a, b) => a + b, 0) / r.jam.length) * 8760);
    const titik = D.data.potensi_atlas.baris.find((p) => p.kode === m.prov)?.titik;
    const perKwp = m.pvout * faktorArah(m.arah, m.miring, titik?.lat ?? -6, { timurBarat: A("plts_rugi_arah_timur_barat"), belakang: A("plts_rugi_arah_belakang") }) * (1 - m.bayangan / 100);
    const u = ukuranTerbaik({
      jam: r.jam.map((x) => x * skala), bentuk: bentukSurya(), perKwp, nilaiKwh: m.tarif * pajak,
      biayaKwp: anuitas(m.harga_kwp, m.diskonto / 100, A("plts_umur")) + (m.harga_kwp * m.om) / 100,
      batasKwp: m.luas / A("plts_luas_per_kwp"), maksKwh: m.prabayar ? Infinity : Math.max(0, r.tahunan - kwhMinimum(m.daya) * 12),
    });
    if (!u || !(u.terpakai > 0)) return { isi };
    const persen = (x) => Math.min(100, Math.max(10, Math.round(x * 1000) / 10));
    return { isi: { ...isi, siang: persen(u.terpakai / r.tahunan), porsi: persen(u.terpakai / u.produksi) } };
  },
  isian: [
    { id: "prov", tahap: "lokasi", jenis: "provinsi", ringkas: true, asal: contoh("32") },
    { id: "pvout", tahap: "lokasi", jenis: "angka", satuan: "kWh/kWp", min: 800, maks: 2200, asal: (D, m) => {
      const p = D.data.potensi_atlas.baris.find((x) => x.kode === m.prov) ?? D.data.potensi_atlas.baris[0];
      return { nilai: p.pvout_kwh_per_kwp_tahun, sumber: "potensi_atlas", bukti: p.tingkat_bukti };
    } },
    { id: "tagihan", tahap: "kebutuhan", jenis: "rupiah", min: 50000, maks: 100000000, ringkas: true, asal: contoh(1000000) },
    { id: "daya", tahap: "kebutuhan", jenis: "angka", satuan: "VA", min: 900, maks: 200000, ringkas: true, asal: contoh(3500) },
    { id: "tarif", tahap: "kebutuhan", jenis: "angka", satuan: "Rp/kWh", min: 400, maks: 4000, asal: (D, m) => D.asumsi(tarifDaya(m.daya)) },
    { id: "prabayar", tahap: "kebutuhan", jenis: "saklar", ringkas: true, asal: contoh(false) },
    { id: "ppj", tahap: "kebutuhan", jenis: "persen", min: 0, maks: 20, asal: contoh(0) },
    { id: "luas", tahap: "rancangan", jenis: "angka", satuan: "m2", min: 3, maks: 2000, ringkas: true, asal: contoh(40) },
    { id: "arah", tahap: "rancangan", jenis: "pilihan", pilihan: ["utara", "timur", "barat", "selatan"], ringkas: true, asal: contoh("utara") },
    { id: "miring", tahap: "rancangan", jenis: "angka", satuan: "derajat", min: 0, maks: 45, asal: contoh(15) },
    { id: "bayangan", tahap: "rancangan", jenis: "persen", min: 0, maks: 60, asal: contoh(5) },
    { id: "modul_wp", tahap: "rancangan", jenis: "angka", satuan: "Wp", min: 300, maks: 750, asal: contoh(550) },
    { id: "siang", tahap: "kebutuhan", jenis: "persen", min: 10, maks: 100, ringkas: true, asal: asumsi("plts_rumah_porsi_siang") },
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
