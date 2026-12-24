// Hemat energi bangunan. Angka acuan dihitung tangan dari fixture di bawah (bukan asumsi nyata).
import test from "node:test";
import assert from "node:assert/strict";
import { hitung, kategoriIke, pemakaian } from "../public/hitung/rumus/hemat-energi.js";
import { alat } from "../public/hitung/alat/hemat-energi.js";
import { buatD, nilaiAwal, jalankan } from "../public/hitung/nalar.js";

const dekat = (a, b, t = 0.001) => assert.ok(Math.abs(a - b) <= Math.abs(b) * t, `${a} != ${b}`);
const a = (nilai) => ({ nilai, rendah: nilai * 0.8, tinggi: nilai * 1.2, tingkat_bukti: "hipotesis" });
const bangunD = (data, nilai) => buatD(data, { sumber: [], asumsi: Object.fromEntries(Object.entries(nilai).map(([k, v]) => [k, a(v)])) });
const D = bangunD({}, {
  tarif_b2: 1000, lampu_lama_w: 36, lampu_led_w: 16, ac_inverter_harga: 5000000, kenaikan_tarif: 0, diskonto: 10, ac_daya_1pk: 800, ac_setelan_hemat: 6,
  ac_inverter_hemat: 30, motor_ie3_hemat: 4, vsd_hemat: 25, lampu_led_umur: 15000, lampu_led_harga: 45000, motor_ie3_harga: 1800000, vsd_harga: 2500000,
  hemat_umur_analisis: 10, ac_umur: 10, motor_umur: 15, vsd_umur: 10, faktor_emisi_grid_jawa_bali: 1,
  ike_ac_sangat_efisien: 8.5, ike_ac_efisien: 14, ike_ac_boros: 18.5, ike_nonac_sangat_efisien: 3.4, ike_nonac_efisien: 5.6, ike_nonac_boros: 7.4,
});
const isi = { luas: 200, tagihan: 1000000, ac_unit: 2, ac_pk: 1, ac_jam: 10, lampu_unit: 20, lampu_jam: 10, motor_kw: 2, motor_jam: 5, setelan: 21, setelan_baru: 23, ac_beban: 100, motor_beban: 100 };
const awal = (ubah) => nilaiAwal(alat, D, { ...isi, ...ubah }).m;
const sisi = (h, id) => h.rancangan.find((r) => r.id === id);

test("kategori IKE dan skala pemakaian", () => {
  const b = { sangat: 8.5, efisien: 14, boros: 18.5 };
  assert.deepEqual([8, 14, 15, 18.5].map((x) => kategoriIke(x, b)), ["sangat_efisien", "efisien", "cukup", "boros"]);
  const p = pemakaian(1000, { ac: 1000, lampu: 500, motor: 500 });
  assert.equal(p.ac, 500);
  assert.equal(p.lain, 0);
});

test("acuan: 12.000 kWh, hemat tiap tindakan", () => {
  // AC 1,6 kW x 10 jam x 300 = 4.800; lampu 20 x 36 W x 10 x 300 = 2.160; motor 2 x 5 x 300 = 3.000
  const h = hitung(awal(), D);
  // setelan 1 - 0,94^2 = 11,64% x 4.800 = 558,72; LED 2.160 x 20/36 = 1.200; inverter 30% x 4.241,28; IE3 4% x 3.000; VSD 25% x 2.880
  dekat(h.utama[1].nilai, 558.72 + 1200 + 1272.384 + 120 + 720 - (sisi(h, "motor_tunda") ? 120 : 0) - (sisi(h, "inverter_tunda") ? 1272.384 : 0) - (sisi(h, "vsd_tunda") ? 720 : 0));
  // LED: umur 15.000 / 3.000 = 5 tahun; 900.000 x 0,263797 / 1.200 = 197,85 Rp/kWh
  dekat(sisi(h, "led").nilai, 197.85);
  assert.equal(h.rancangan[0].id, "setelan"); // gratis paling depan
  // inverter 2 unit x 1 PK x 5 juta = 10 juta; 0,162745 / 1.272 = 1.279 Rp/kWh, di atas tarif 1.000
  dekat(sisi(h, "inverter_tunda").nilai, 1279.1);
  assert.ok(h.peringatan.some((x) => x.kunci === "ingat.mahal"));
  assert.equal(h.peringatan[1].kunci, "ingat.ike_sangat_efisien"); // 1.000 kWh / 200 m2 = 5
  const air = h.grafik[0];
  dekat(air.seri[0].y.reduce((s, v) => s + v, 0), 12000 - h.utama[1].nilai);
});

test("anggaran membatasi tindakan", () => {
  const h = hitung(awal({ anggaran: 1000000 }), D);
  assert.equal(h.capex.total, 900000);
  dekat(h.utama[1].nilai, 1758.72);
  const k = hitung(awal({ anggaran: 500000 }), D); // LED Rp900 ribu tidak muat: tinggal setelan
  dekat(k.utama[1].nilai, 558.72);
  assert.ok(k.peringatan.some((x) => x.kunci === "ingat.anggaran"));
});

test("tanpa alat apa pun tetap angka nol yang jujur, dan isian salah ditolak", () => {
  const h = hitung(awal({ ac_unit: 0, lampu_unit: 0, motor_kw: 0 }), D);
  assert.equal(h.utama[1].nilai, 0);
  assert.equal(h.utama[3].nilai, null);
  assert.equal(h.ukuran.lcoe, null);
  for (const [k, v] of [["luas", 1], ["tagihan", NaN], ["setelan", 40]]) assert.equal(jalankan(alat, awal({ [k]: v }), D).tolak[0].isian, k);
});

test("harga AC sebanding PK, faktor beban, dan arah terbalik ditolak", () => {
  const capex = (pk) => hitung(awal({ ac_pk: pk, tagihan: 60000000, tarif: 5000 }), D).capex.baris.find((b) => b.id === "inverter").nilai;
  assert.equal(capex(10), capex(1) * 10);
  const vsd = (ubah) => hitung(awal(ubah), D).grafik[2].seri[0].y;
  const penuh = vsd({ tagihan: 60000000 }), separuh = vsd({ tagihan: 60000000, ac_beban: 50, motor_beban: 70 });
  dekat(separuh[0], penuh[0] * 0.5);
  dekat(separuh[2], penuh[2] * 0.7);
  assert.equal(nilaiAwal(alat, D).m.motor_beban, 70);
  assert.equal(jalankan(alat, awal({ setelan: 25, setelan_baru: 21 }), D).tolak[0].kunci, "tolak.setelan");
  assert.equal(jalankan(alat, awal({ led_watt: 100 }), D).tolak[0].kunci, "tolak.led");
  assert.deepEqual(jalankan(alat, awal({ led_watt: 100, lampu_unit: 0, ac_unit: 0, setelan_baru: 16 }), D).tolak, []);
});
