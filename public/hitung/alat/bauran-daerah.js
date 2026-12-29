/* Alat 14: rencana energi daerah. Beban, porsi EBT awal, dan campuran awal diisi dari data ESDM dan RUPTL di repo. */
import { hitung, bebanDasar, ebtAwal, ruptlMw, TEK } from "../rumus/bauran-daerah.js";

const contoh = (nilai) => () => ({ nilai, sumber: null, bukti: "contoh" });
const hipotesis = (nilai) => () => ({ nilai, sumber: null, bukti: "hipotesis" });
const asumsi = (kunci) => (D) => D.asumsi(kunci);
const kali100 = (kunci) => (D) => {
  const a = D.asumsi(kunci);
  return { ...a, nilai: a.nilai * 100, rendah: a.rendah * 100, tinggi: a.tinggi * 100 };
};
const kodeSah = (D, m) => (D.data.potensi_atlas.baris.some((p) => p.kode === m.prov) ? m.prov : D.data.potensi_atlas.baris[0].kode);
const prov = (D, m) => D.data.potensi_atlas.baris.find((p) => p.kode === kodeSah(D, m));

/** Campuran awal: energi (MW x faktor kapasitas) proyek RUPTL di provinsi itu; tanpa proyek = surya. */
const campuran = (t) => (D, m) => {
  const mw = ruptlMw(prov(D, m).provinsi, D.data);
  const cf = { surya: prov(D, m).pvout_kwh_per_kwp_tahun / 8760, hidro: 0.51, bumi: 0.8, bayu: 0.27, bio: 0.65 };
  const total = TEK.reduce((s, k) => s + mw[k] * cf[k], 0);
  if (!total) return { nilai: t === "surya" ? 100 : 0, sumber: null, bukti: "contoh" };
  return { nilai: Math.round((mw[t] * cf[t] * 1000) / total) / 10, sumber: "ruptl", bukti: "turunan" };
};

export const alat = {
  id: "bauran-daerah", ikon: "wilayah", kelompok: "sistem",
  data: ["kelistrikan", "statistik_pln", "banding_provinsi", "ruptl"],
  untuk: ["pemda"], tujuan: ["rencana-daerah", "emisi-turun"],
  batas: ["nilai_listrik", "diskonto"],
  isian: [
    { id: "prov", tahap: "lokasi", jenis: "provinsi", ringkas: true, asal: contoh("32") },
    { id: "beban", tahap: "kebutuhan", jenis: "angka", satuan: "GWh", min: 100, maks: 300000, ringkas: true, asal: (D, m) => {
      const b = bebanDasar(kodeSah(D, m), D.data);
      return { nilai: Math.round(b.gwh), sumber: "kelistrikan", bukti: b.dibagi ? "turunan" : "resmi" };
    } },
    { id: "tumbuh", tahap: "kebutuhan", jenis: "persen", min: 0, maks: 15, ringkas: true, asal: asumsi("beban_tumbuh") },
    { id: "hemat", tahap: "kebutuhan", jenis: "persen", min: 0, maks: 40, asal: contoh(0) },
    { id: "rugi", tahap: "kebutuhan", jenis: "persen", min: 0, maks: 30, asal: asumsi("rugi_jaringan") },
    { id: "faktor_beban", tahap: "kebutuhan", jenis: "persen", min: 30, maks: 95, asal: hipotesis(70) },
    { id: "tahun_akhir", tahap: "kebutuhan", jenis: "angka", satuan: "tahun", min: 2030, maks: 2050, asal: contoh(2035) },
    { id: "ebt_awal", tahap: "rancangan", jenis: "persen", min: 0, maks: 100, asal: (D, m) => ({ nilai: Math.round(ebtAwal(kodeSah(D, m), D.data) * 10) / 10, sumber: "statistik_pln", bukti: "turunan" }) },
    { id: "target", tahap: "rancangan", jenis: "persen", min: 1, maks: 100, ringkas: true, asal: (D, m) => ({ nilai: Math.min(100, Math.round(m.ebt_awal) + 20), sumber: null, bukti: "contoh" }) },
    { id: "porsi_surya", tahap: "rancangan", jenis: "persen", min: 0, maks: 100, ringkas: true, asal: campuran("surya") },
    { id: "porsi_hidro", tahap: "rancangan", jenis: "persen", min: 0, maks: 100, asal: campuran("hidro") },
    { id: "porsi_bumi", tahap: "rancangan", jenis: "persen", min: 0, maks: 100, asal: campuran("bumi") },
    { id: "porsi_bayu", tahap: "rancangan", jenis: "persen", min: 0, maks: 100, asal: campuran("bayu") },
    { id: "porsi_bio", tahap: "rancangan", jenis: "persen", min: 0, maks: 100, asal: campuran("bio") },
    { id: "cf_surya", tahap: "rancangan", jenis: "persen", min: 8, maks: 25, asal: (D, m) => ({ nilai: Math.round((prov(D, m).pvout_kwh_per_kwp_tahun / 87.6) * 10) / 10, sumber: "potensi_atlas", bukti: "turunan" }) },
    { id: "cf_bayu", tahap: "rancangan", jenis: "persen", min: 8, maks: 50, asal: kali100("pltb_faktor_kapasitas") },
    { id: "cf_bio", tahap: "rancangan", jenis: "persen", min: 20, maks: 90, asal: hipotesis(65) },
    { id: "baterai", tahap: "rancangan", jenis: "persen", min: 0, maks: 100, asal: hipotesis(25) },
    { id: "baterai_jam", tahap: "rancangan", jenis: "angka", satuan: "jam", min: 1, maks: 10, asal: hipotesis(4) },
    { id: "transmisi", tahap: "biaya", jenis: "angka", satuan: "km", min: 0, maks: 5000, asal: contoh(100) },
    { id: "kurs", tahap: "biaya", jenis: "angka", satuan: "Rp/USD", min: 10000, maks: 30000, asal: asumsi("kurs_rp_usd") },
    { id: "nilai_listrik", tahap: "uang", jenis: "angka", satuan: "Rp/kWh", min: 200, maks: 6000, ringkas: true, asal: (D, m) => {
      const t = D.data.banding_provinsi.baris.find((b) => b.kode === kodeSah(D, m))?.tarif;
      return t?.bpp_rp_kwh ? { nilai: t.bpp_rp_kwh, sumber: "banding_provinsi", bukti: "resmi", tanggal: `${t.tahun_bpp}-12-31`, bpp: t.tahun_bpp } : { ...D.asumsi("bpp_nasional"), bpp: 2020 };
    } },
    { id: "diskonto", tahap: "uang", jenis: "persen", min: 0, maks: 30, asal: asumsi("diskonto") },
  ],
  hitung,
  lanjut: (m, h) => [
    { alat: "pendanaan", alasan: "lanjut.pendanaan", bawa: { prov: m.prov, capex: Math.round(h.capex.total), produksi: Math.round(h.produksi.tahunan_kwh) } },
    { alat: "karbon", alasan: "lanjut.karbon", bawa: { prov: m.prov, produksi: Math.round(h.produksi.tahunan_kwh) } },
    { alat: "plts-darat", alasan: "lanjut.plts-darat", bawa: { prov: m.prov } },
  ],
};
