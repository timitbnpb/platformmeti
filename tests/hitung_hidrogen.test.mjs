// Hidrogen hijau. Angka acuan dihitung tangan dari fixture di bawah (bukan asumsi nyata).
import test from "node:test";
import assert from "node:assert/strict";
import { hitung, kompresi, jamPlts } from "../public/hitung/rumus/hidrogen.js";
import { alat } from "../public/hitung/alat/hidrogen.js";
import { buatD, nilaiAwal, jalankan } from "../public/hitung/nalar.js";

const dekat = (a, b, t = 0.001) => assert.ok(Math.abs(a - b) <= Math.abs(b) * t, `${a} != ${b}`);
const a = (nilai) => ({ nilai, rendah: nilai * 0.8, tinggi: nilai * 1.2, tingkat_bukti: "hipotesis" });
const bangunD = (data, nilai) => buatD(data, { sumber: [], asumsi: Object.fromEntries(Object.entries(nilai).map(([k, v]) => [k, a(v)])) });
const D = bangunD({ potensi_atlas: { baris: [{ kode: "73", pvout_kwh_per_kwp_tahun: 1460 }] } }, {
  elektroliser_efisiensi: 63, elektroliser_capex: 2000, tarif_i3: 1100, hidrogen_listrik_kontrak: 1000, air_harga: 15000, harga_gas_industri: 7, hidrogen_harga_jual: 60000,
  bunga_bank: 11, diskonto: 10, kurs_rp_usd: 10000, hidrogen_umur: 20, elektroliser_tekanan: 30, kompresor_efisiensi: 0.6, kompresor_capex: 4000, tangki_h2_capex: 800,
  plts_darat_capex: 800, plts_darat_opex: 7500, hidrogen_air: 15, elektroliser_opex: 3, elektroliser_umur_stack: 50000, elektroliser_ganti_stack: 30, faktor_emisi_grid_sulbagsel: 1,
  faktor_emisi_grid_jawa_bali: 1, faktor_emisi_grid_sumatera: 0.8, faktor_emisi_gas: 50, porsi_pinjaman: 70, pajak_badan: 22, smr_efisiensi: 76, smr_capex: 720, smr_opex: 5, smr_jam: 8000,
});
const awal = (ubah) => nilaiAwal(alat, D, { target: 1000, tekanan: 30, jam: 5000, efisiensi: 66.66, ...ubah }).m;

test("kompresi dan jam PLTS", () => {
  // 0,341 x ln(200/30) / 0,6 = 1,078 kWh/kg
  dekat(kompresi(200, 30, 0.6), 1.078);
  assert.equal(kompresi(30, 30, 0.6), 0);
  dekat(jamPlts(1460, 1), 1460); // tanpa potongan
  // rasio 3: puncak pi/2; integral sinus terpotong = 2,4802 x 12/pi jam = 9,474 jam x 365 = 3.458
  dekat(jamPlts(1460, 3), 3457.9);
});

test("acuan: 1.000 kg/hari, 50 kWh/kg, 5.000 jam", () => {
  const h = hitung(awal(), D);
  // beban 365.000 x 50 / 5.000 = 3.650 kW, jadi 4 modul 1 MW; capex 4.000 kW x USD 2.000 x 10.000 = 80 miliar
  assert.equal(h.rancangan[0].jumlah, 4);
  dekat(h.capex.baris[0].nilai, 80e9);
  dekat(h.capex.baris[1].nilai, 1000 * 800 * 10000);
  dekat(h.opex.baris[0].nilai, 365000 * 50 * 1000);
  assert.equal(h.rancangan.find((r) => r.id === "stack").jumlah, 1); // 50.000 jam / 5.000 = tahun ke-10
  // pecahan LCOH berjumlah LCOH
  dekat(h.grafik[0].seri[0].y.reduce((s, v) => s + v, 0), h.utama[0].nilai);
  // gas: 0,14964 MMBTU x 70.000 = 10.475; modal 29.997 x (0,11746 + 0,05) = 5.023; tangki 8 miliar x (0,11746 + 0,03) / 365.000 = 3.232; total 18.730
  dekat(h.utama[1].nilai, 18730);
  // garis harga listrik lewat titik yang dihitung
  dekat(h.grafik[1].seri[0].y[h.grafik[1].x.indexOf("1000")], h.utama[0].nilai);
});

test("PLTS khusus: rasio di grafik cocok dengan hasil utama, listrik jaringan beremisi", () => {
  const p = hitung(awal({ sumber: "plts", rasio: 1.6, tekanan: 200 }), D);
  dekat(p.grafik[1].seri[0].y[p.grafik[1].x.indexOf("1.6")], p.utama[0].nilai);
  assert.ok(p.emisi.ton_per_tahun > 0);
  const g = hitung(awal({ sumber: "jaringan" }), D);
  assert.ok(g.emisi.ton_per_tahun < 0 && g.peringatan.some((x) => x.kunci === "ingat.jaringan"));
});

test("harga karbon menaikkan gas, dan isian salah ditolak", () => {
  assert.ok(hitung(awal({ harga_karbon: 1000000 }), D).utama[1].nilai > 18730);
  for (const [k, v] of [["target", 5], ["jam", 9000], ["sumber", "nuklir"], ["harga_listrik", NaN]]) assert.equal(jalankan(alat, awal({ [k]: v }), D).tolak[0].isian, k);
});

test("gas pembanding memuat kompresi yang sama, dan oksigen memakai satuan berkunci", () => {
  const h = hitung(awal({ tekanan: 200 }), D);
  // tambahan: kompresor 365.000/8.000 kg/jam x USD 4.000 x 10.000 = 1,825 miliar x 0,14746 / 365.000 = 737; listrik 1,078 x 1.000 = 1.078
  dekat(h.utama[1].nilai, 18730 + 737 + 1078);
  const g = h.grafik[1];
  dekat(g.seri[1].y[g.x.indexOf("1000")], h.utama[1].nilai);
  dekat(g.seri[1].y[g.x.indexOf("1200")], h.utama[1].nilai + 1.078 * 200);
  assert.equal(h.rancangan.find((r) => r.id === "oksigen").satuan, "ton_thn");
});
