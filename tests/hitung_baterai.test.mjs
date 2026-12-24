// Baterai (BESS). Kasus acuan dihitung tangan dari fixture di bawah (bukan asumsi nyata).
import test from "node:test";
import assert from "node:assert/strict";
import { hitung, ukuran } from "../public/hitung/rumus/baterai.js";
import { alat } from "../public/hitung/alat/baterai.js";
import { buatD, nilaiAwal, jalankan } from "../public/hitung/nalar.js";

const a = (nilai) => ({ nilai, rendah: nilai * 0.8, tinggi: nilai * 1.2, tingkat_bukti: "hipotesis" });
const berkas = { sumber: [], asumsi: Object.fromEntries(Object.entries({
  kurs_rp_usd: 10000, tarif_i3: 1000, harga_solar_industri: 30000, pltd_sfc: 0.3, baterai_dod: 80, baterai_efisiensi: 81,
  bess_energi: 350, bess_daya: 330, bess_proyek_lain: 40, bess_opex: 15000, baterai_umur: 15, bess_siklus: 7500,
  bunga_bank: 11, kenaikan_tarif: 0, diskonto: 10,
}).map(([k, v]) => [k, a(v)])) };
berkas.asumsi.kenaikan_tarif = { nilai: 0, rendah: 0, tinggi: 4 };
const data = { potensi_atlas: { baris: [] } };
const D = buatD(data, berkas);
const dasar = { daya: 100, jam: 2, unit_kwh: 100, unit_kw: 50, faktor_k: 1.5 };
const awal = (ubah = {}) => nilaiAwal(alat, D, { ...dasar, ...ubah }).m;
const dekat = (x, y, tol = 1) => assert.ok(Math.abs(x - y) <= tol, `${x} != ${y}`);
const nilai = (h, id) => h.utama.find((u) => u.id === id).nilai;

test("ukuran: kedalaman pakai, efisiensi, sisa kapasitas, batas 1C", () => {
  // 100 kW x 2 jam = 200 kWh; 200 / (0,8 x 0,9 x 0,8) = 347,2 -> 4 kabinet 100 kWh, 2 modul 50 kW
  const u = ukuran({ daya: 100, jam: 2, dod: 80, eff: 81, eol: 80, unit_kwh: 100, unit_kw: 50 });
  dekat(u.butuh, 347.22, 0.01);
  assert.deepEqual([u.kabinet, u.modul], [4, 2]);
  // 1000 kW setengah jam: energi cukup 1 kabinet 900 kWh, daya menuntut 2
  assert.equal(ukuran({ daya: 1000, jam: 0.5, dod: 100, eff: 100, eol: 100, unit_kwh: 900, unit_kw: 500 }).kabinet, 2);
});

test("acuan geser beban", () => {
  // keluar 100 x 2 x 300 = 60.000 kWh; masuk /0,81 = 74.074 kWh; 60.000 x 1.500 - 74.074 x 1.000 = 15,93 jt
  // om = 0,1 MW x 15.000 USD x 10.000 = 15 jt; capex = (400x350 + 100x330 + 400x40) x 10.000 = 1,89 M
  const h = hitung(awal(), D);
  assert.equal(h.capex.total, 1890000000);
  dekat(h.opex.total, 15000000 + 74074074.07);
  dekat(nilai(h, "hemat"), 90000000 - 74074074.07 - 15000000);
  assert.equal(nilai(h, "kwh"), 400);
});

test("acuan potong puncak: tambahan 100 kW x Rp40.000 x 12", () => {
  const g = hitung(awal(), D), p = hitung(awal({ fungsi: "puncak", biaya_puncak: 40000 }), D);
  dekat(nilai(p, "hemat") - nilai(g, "hemat"), 48000000);
});

test("acuan cadangan: hanya energi saat padam yang bernilai", () => {
  // 50 kW x 20 jam = 1.000 kWh x 10.000 = 10 jt; isi 1.234,6 kWh x 1.000
  const h = hitung(awal({ fungsi: "cadangan", daya: 50, jam: 4, padam_jam: 20, nilai_padam: 10000 }), D);
  dekat(h.opex.baris[1].nilai, 1234567.9);
  dekat(h.produksi.tahunan_kwh, 1000, 1e-9);
});

test("cadangan: tiap kejadian padam hanya ditutup selama satu pengosongan", () => {
  // 3 kejadian x 0,5 jam = 1,5 dari 500 jam padam; 50 kW -> 75 kWh
  const h = hitung(awal({ fungsi: "cadangan", daya: 50, jam: 0.5, padam_jam: 500, kejadian: 3 }), D);
  dekat(h.produksi.tahunan_kwh, 75, 1e-9);
  assert.ok(h.peringatan.some((p) => p.kunci === "ingat.tertutup"));
  assert.ok(h.peringatan.some((p) => p.kunci === "ingat.pajak"));
});

test("batas: jam WBP paling banyak 5, siklus memperpendek umur", () => {
  const h = hitung(awal({ jam: 8 }), D);
  dekat(h.produksi.tahunan_kwh, 100 * 5 * 300, 1e-9);
  assert.ok(h.peringatan.some((p) => p.kunci === "ingat.wbp"));
  const s = hitung(awal({ jam: 2, hari: 365 }), buatD(data, { ...berkas, asumsi: { ...berkas.asumsi, bess_siklus: a(3000) } }));
  assert.ok(s.peringatan.some((p) => p.kunci === "ingat.siklus"));
});

test("ditolak", () => {
  for (const [k, v] of [["daya", 0], ["jam", 13], ["eff", 99], ["fungsi", "x"], ["unit_kwh", NaN]]) assert.equal(jalankan(alat, awal({ [k]: v }), D).tolak[0].isian, k);
});
