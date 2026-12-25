// PLTS darat. Acuan dihitung tangan; harga patokan dari Perpres 112/2022 (public/data/peluang.json).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { hitung, pangkas, rantaiRugi, faktorLokasi, hargaPatokan } from "../public/hitung/rumus/plts-darat.js";
import { alat } from "../public/hitung/alat/plts-darat.js";
import { buatD, nilaiAwal, jalankan } from "../public/hitung/nalar.js";

const peluang = JSON.parse(readFileSync(new URL("../public/data/peluang.json", import.meta.url), "utf8"));
const a = (nilai) => ({ nilai, rendah: nilai, tinggi: nilai, tingkat_bukti: "hipotesis" });
const nilai = {
  plts_rasio_dc_ac: 1.2, plts_modul_wp: 500, plts_rugi_kotor: 3, plts_darat_capex: 800, plts_harga_lahan: 100000, plts_darat_opex: 7500, kurs_rp_usd: 16000,
  porsi_pinjaman: 70, bunga_bank: 10, tenor_pinjaman: 10, pajak_badan: 22, diskonto: 10, plts_luas_darat: 10000, plts_noct: 45, plts_iradiasi_efektif: 800,
  plts_koef_suhu: 0.4, plts_rugi_kabel: 3, plts_efisiensi_inverter: 98, plts_puncak_iradiasi: 0.95, plts_rugi_ac: 1.5, plts_ketersediaan: 99, plts_umur: 25,
  plts_degradasi: 0, plts_inverter_ganti_tahun: 12, plts_inverter_ganti_persen: 8, plts_susut_pajak: 8, plts_modul_inverter: 0.41, plts_struktur_kabel: 0.27,
  plts_pemasangan: 0.12, pltmh_jaringan: 4e8, plts_jaringan_150kv: 5e9, plts_tegangan_maks: 1100, plts_modul_voc: 49.9, faktor_emisi_grid_jawa_bali: 1, faktor_emisi_grid_timor: 1.5,
};
const berkas = { sumber: [], asumsi: Object.fromEntries(Object.entries(nilai).map(([k, v]) => [k, a(v)])) };
const D = buatD({ potensi_atlas: { baris: [{ kode: "32", gti_optimal_kwh_per_m2_tahun: 1800, suhu_udara_c: 25 }] }, peluang }, berkas);
const awal = (ubah) => nilaiAwal(alat, D, ubah).m;

test("pemangkasan inverter, faktor lokasi, harga patokan", () => {
  assert.equal(pangkas(1), 0);
  assert.ok(Math.abs(pangkas(2) - 0.3424) < 1e-3); // (2 cos 30 - 0,5 x (pi - pi/3)) / 2
  assert.deepEqual(["32", "51", "12", "21", "53", "64", "81", "91"].map(faktorLokasi), [1, 1, 1.1, 1.2, 1.2, 1.1, 1.25, 1.5]);
  assert.equal(hargaPatokan(peluang, 0.5), 11.47);
  assert.equal(hargaPatokan(peluang, 10), 8.26);
  assert.equal(hargaPatokan(peluang, 50, "tahun_11_dst"), 4.17);
});

test("rantai rugi: suhu sel 25 + (45-20)/800 x 800 = 50 C, rugi 0,4 x 25 = 10 persen", () => {
  const { langkah, pr } = rantaiRugi({ suhu: 25, rasio: 1, kotor: 0, bayangan: 0 }, (k) => nilai[k]);
  assert.ok(Math.abs(langkah[0][1] - 0.1) < 1e-12);
  assert.ok(Math.abs(pr - 0.9 * 0.97 * 0.98 * 0.985 * 0.99) < 1e-12);
});

test("acuan 10 MW: capex, produksi, pendapatan", () => {
  const h = hitung(awal({ lahan: 20, kotor: 3, bayangan: 0, rasio: 1.2 }), D);
  // 12.000 kWp x 800 x 16.000 = 153,6 M; lahan 12 ha x 100.000 = 12 miliar; jaringan 5 km x 400 jt = 2 miliar
  assert.equal(h.capex.total, 153.6e9 + 12e9 + 2e9);
  assert.equal(h.opex.total, 7500 * 10 * 16000);
  const g = h.grafik[0].seri[0].y;
  assert.ok(Math.abs(g.reduce((s, v) => s + v, 0) - h.produksi.tahunan_kwh / 1000) < 1e-6, "air terjun berakhir di produksi");
  // tahun 1: energi x 8,26 sen x 16.000, sebelum pajak (tahun 1 rugi pajak karena penyusutan) dikurangi opex
  assert.ok(Math.abs(h.arus.proyek[1] - (h.produksi.tahunan_kwh * 0.0826 * 16000 - h.opex.total)) < h.arus.proyek[1] * 0.2);
  assert.equal(h.rancangan.find((r) => r.id === "inverter").jumlah, 40);
  assert.equal(h.grafik[1].id, "dscr");
  assert.equal(hitung(awal({ lahan: 20, skema: "tunai" }), D).grafik[1].id, "pendapatan");
});

test("lahan kurang dan di luar rentang ditolak", () => {
  const t = jalankan(alat, awal({ lahan: 6 }), D).tolak[0];
  assert.equal(t.kunci, "tolak.lahan");
  assert.deepEqual(t.param, { perlu: 12, muat: 5 });
  for (const [k, v] of [["mwac", 0], ["rasio", 3], ["harga1", NaN], ["skema", "sewa"]]) assert.equal(jalankan(alat, awal({ [k]: v }), D).tolak[0].isian, k);
});

test("faktor emisi mengikuti sistem provinsi", () => {
  const h = hitung(awal({ prov: "53", gti: 1800, suhu: 25, lahan: 20 }), D);
  assert.equal(h.emisi.asumsi, "faktor_emisi_grid_timor");
  assert.ok(Math.abs(h.emisi.ton_per_tahun - (h.produksi.tahunan_kwh * 1.5) / 1000) < 1e-6);
});
