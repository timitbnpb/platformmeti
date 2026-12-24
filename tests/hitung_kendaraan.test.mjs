// Kendaraan listrik dan SPKLU. Kasus acuan dihitung tangan dari fixture di bawah (bukan asumsi nyata).
import test from "node:test";
import assert from "node:assert/strict";
import { hitung, pengisiArmada } from "../public/hitung/rumus/kendaraan.js";
import { alat } from "../public/hitung/alat/kendaraan.js";
import { buatD, nilaiAwal, jalankan } from "../public/hitung/nalar.js";

const a = (nilai) => ({ nilai, rendah: nilai * 0.8, tinggi: nilai * 1.2, tingkat_bukti: "hipotesis" });
const berkas = { sumber: [], asumsi: Object.fromEntries(Object.entries({
  ev_mobil_konsumsi: 0.15, ev_motor_konsumsi: 0.025, bensin_mobil_konsumsi: 12, bensin_motor_konsumsi: 45, ev_rugi_isi: 10,
  ev_perawatan_hemat: 30, harga_bensin: 15000, spklu_capex_lambat: 55000000, spklu_capex_sedang: 200000000,
  spklu_capex_ultrafast: 1000000000, spklu_pemasangan: 30, spklu_sewa_opex: 5, tarif_b2: 1400, spklu_tarif: 2467,
  spklu_biaya_fast: 25000, spklu_biaya_ultrafast: 57000, bunga_bank: 11, inflasi: 0, diskonto: 10,
  faktor_emisi_bensin: 2.31, faktor_emisi_grid_jawa_bali: 1, faktor_emisi_grid_timor: 1.36, faktor_emisi_grid_sumatera: 0.79,
}).map(([k, v]) => [k, a(v)])) };
berkas.asumsi.inflasi = { nilai: 0, rendah: 0, tinggi: 4 };
const D = buatD({ potensi_atlas: { baris: [] } }, berkas);
const awal = (ubah = {}) => nilaiAwal(alat, D, ubah).m;
const dekat = (x, y, tol = 1) => assert.ok(Math.abs(x - y) <= tol, `${x} != ${y}`);
const nilai = (h, id) => h.utama.find((u) => u.id === id).nilai;

test("jumlah pengisi armada", () => {
  assert.equal(pengisiArmada({ jumlah: 20, kwhKendaraan: 13.2, daya: 7, jamIsi: 8 }).pengisi, 5); // 1,89 jam, 4 kendaraan per pengisi
  assert.equal(pengisiArmada({ jumlah: 5, kwhKendaraan: 100, daya: 7, jamIsi: 8 }).pengisi, null);
});

test("acuan armada motor", () => {
  // 10 motor x 50 km x 300 = 150.000 km; listrik 4.125 kWh x 1.400 = 5,775 jt; bensin 3.333 L x 15.000 = 50 jt
  // rawat bensin 100/km = 15 jt, listrik 70/km = 10,5 jt; pengisi 1,375 jam, 5 motor per pengisi -> 2
  const h = hitung(awal({ kendaraan: "motor", jumlah: 10, km_hari: 50 }), D);
  dekat(h.opex.baris[0].nilai, 5775000);
  assert.equal(h.rancangan[1].jumlah, 2);
  assert.equal(h.capex.total, 80000000 + 2 * 1500000 * 1.3);
  dekat(nilai(h, "km_ev"), (5775000 + 10500000) / 150000, 1e-6);
  dekat(nilai(h, "km_bbm"), 65000000 / 150000, 1e-6);
  dekat(h.emisi.ton_per_tahun, (150000 / 45) * 0.00231 - 4.125, 1e-9);
});

test("acuan SPKLU 2 x 50 kW, 10 sesi 25 kWh", () => {
  // terjual 2x10x365x25 = 182.500 kWh; pendapatan x2.467 + 7.300 sesi x 25.000; listrik 200.750 x 1.400
  // capex 2 x 200 jt x 1,3 = 520 jt; lahan dan rawat 5% = 26 jt
  const h = hitung(awal({ mode: "spklu", sesi_hari: 10 }), D);
  assert.equal(h.capex.total, 520000000);
  dekat(h.opex.total, 281050000 + 26000000);
  dekat(nilai(h, "margin"), 182500 * 2467 + 7300 * 25000 - 281050000 - 26000000);
  // sesi impas: (anuitas 520 jt 10% 8 th + 26 jt) / (2 x 365 x (25 x (2467 - 1540) + 25.000))
  const anuitas = (520e6 * 0.1) / (1 - 1.1 ** -8);
  dekat(nilai(h, "impas"), (anuitas + 26e6) / (730 * (25 * 927 + 25000)), 1e-6);
});

test("sesi impas membuat NPV nol", () => {
  const h = hitung(awal({ mode: "spklu" }), D);
  dekat(hitung(awal({ mode: "spklu", sesi_hari: nilai(h, "impas") }), D).ukuran.npv, 0, 100);
});

test("ditolak: batas fisik dan rentang", () => {
  const tolak = (ubah) => jalankan(alat, awal(ubah), D).tolak[0];
  assert.equal(tolak({ kendaraan: "motor", daya_pengisi: "50" }).kunci, "tolak.motor");
  assert.equal(tolak({ km_hari: 600, daya_pengisi: "7" }).kunci, "tolak.lambat");
  assert.equal(tolak({ mode: "spklu", daya_pengisi: "22", sesi_hari: 20 }).kunci, "tolak.sesi");
  for (const [k, v] of [["jumlah", 0], ["mode", "x"], ["diskonto", 31]]) assert.equal(tolak({ [k]: v }).isian, k);
});

test("baterai armada diganti setelah umur baterai", () => {
  // 10 motor, umur 15, ganti tiap 8 tahun -> satu kali di tahun 9 sebesar 10 x 6 jt (inflasi 0)
  const h = hitung(awal({ kendaraan: "motor", jumlah: 10, km_hari: 50, umur: 15 }), D);
  dekat(h.arus.proyek[8] - h.arus.proyek[9], 60000000);
  assert.ok(h.peringatan.some((p) => p.kunci === "ingat.ganti"));
  assert.ok(hitung(awal({ kendaraan: "motor", km_hari: 100 }), D).peringatan.some((p) => p.kunci === "ingat.jarak"));
});

test("faktor emisi mengikuti sistem provinsi", () => {
  const ton = (prov) => hitung(awal({ prov }), D).emisi;
  assert.equal(ton("53").asumsi, "faktor_emisi_grid_timor");
  assert.equal(ton("11").asumsi, "faktor_emisi_grid_sumatera");
  assert.ok(ton("53").ton_per_tahun < ton("31").ton_per_tahun);
});

test("grafik impas berpotongan di sesi impas, juga dengan kenaikan harga dan pinjaman", () => {
  const h = hitung(awal({ mode: "spklu", naik: 3, porsi_utang: 60 }), D);
  const g = h.grafik[0], [masuk, biaya] = g.seri.map((s) => s.y), x = g.x.map(Number);
  const selisih = x.map((_, i) => masuk[i] - biaya[i]);
  const potong = x[0] - (selisih[0] * (x[1] - x[0])) / (selisih[1] - selisih[0]);
  dekat(potong, nilai(h, "impas"), 1e-6);
});
