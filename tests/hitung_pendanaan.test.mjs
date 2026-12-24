// Banding pendanaan. Kasus acuan dihitung tangan: capex 1.000 juta, 100.000 kWh x Rp2.000 = 200 juta/tahun, 10 tahun,
// tanpa perawatan, susut, pajak, kenaikan, dan diskonto, sehingga NPV = jumlah arus.
import test from "node:test";
import assert from "node:assert/strict";
import { hitung, SKEMA } from "../public/hitung/rumus/pendanaan.js";
import { alat } from "../public/hitung/alat/pendanaan.js";
import { buatD, nilaiAwal, jalankan } from "../public/hitung/nalar.js";

const a = (nilai) => ({ nilai, rendah: nilai, tinggi: nilai, tingkat_bukti: "hipotesis" });
const D = buatD({ potensi_atlas: { baris: [] } }, { sumber: [], asumsi: Object.fromEntries(Object.entries({
  tarif_b2: 2000, plts_umur: 10, plts_degradasi: 0, plts_usaha_om_persen: 0, plts_inverter_ganti_tahun: 12, plts_inverter_ganti_persen: 0,
  porsi_pinjaman: 50, tenor_pinjaman: 5, bunga_bank: 0, provisi_bank: 1, bunga_lunak: 0, margin_sewa: 0, diskon_ppa: 10, hibah_porsi: 30,
  obligasi_hijau_kupon: 8, obligasi_biaya_terbit: 2, kenaikan_tarif: 0, pajak_badan: 0, diskonto: 0, faktor_emisi_grid_jawa_bali: 1, faktor_emisi_grid_wamena: 0.5,
}).map(([k, v]) => [k, a(v)])) });
const awal = (ubah) => nilaiAwal(alat, D, { produksi: 100000, kontrak: 4, ...ubah }).m;
const dekat = (x, y) => assert.ok(Math.abs(x - y) < 1, `${x} != ${y}`);

test("acuan tujuh skema", () => {
  const s = hitung(awal({}), D).skema;
  dekat(s.tunai.ukuran.npv, 1000e6); // 10 x 200 jt - 1.000 jt
  dekat(s.bank.ukuran.npv, 995e6); // bunga 0, provisi 1% x 500 jt
  dekat(s.lunak.ukuran.npv, 1000e6);
  dekat(s.hibah.ukuran.npv, 1300e6); // hibah 300 jt
  dekat(s.obligasi.ukuran.npv, 1000e6 - 0.02 * 500e6 - 0.08 * 500e6 * 5);
  dekat(s.sewa.ukuran.npv, 1000e6); // bunga sewa 0: total cicilan = capex
  dekat(s.ppa.ukuran.npv, 4 * 20e6 + 6 * 200e6);
  assert.equal(s.sewa.modal, 0);
  assert.equal(s.ppa.ukuran.balik, null);
  dekat(s.tunai.ukuran.balik, 5);
  dekat(s.tunai.ukuran.lcoe, 1000); // 1.000 jt / 1 juta kWh
});

test("hasil mengikuti skema terpilih; ganti komponen masuk arus", () => {
  const h = hitung(awal({ pilih: "bank" }), D);
  assert.equal(h.capex.total, 1005e6);
  assert.equal(h.utama[1].nilai, 505e6);
  dekat(h.ukuran.dscr, 2);
  assert.ok(h.peringatan.some((p) => p.kunci === "ingat.terbaik.ppa" || p.kunci === "ingat.terbaik.hibah"));
  assert.equal(h.grafik[0].seri[0].y.length, SKEMA.length);
  assert.ok(h.grafik[0].seri[0].y.every((v) => v >= 0));
  const g = hitung(awal({ pilih: "tunai", ganti_tahun: 3, ganti_persen: 10 }), D);
  dekat(g.arus.ekuitas[3], 100e6);
});

test("batas: hibah penuh tidak butuh modal; ditolak di luar rentang", () => {
  const h = hitung(awal({ pilih: "hibah", hibah_porsi: 100 }), D);
  assert.equal(h.ukuran.roi, null);
  assert.equal(h.utama[1].nilai, 0);
  for (const [k, v] of [["capex", 0], ["produksi", -1], ["tarif", NaN], ["pilih", "arisan"], ["umur", 50]]) assert.equal(jalankan(alat, awal({ [k]: v }), D).tolak[0].isian, k);
});

test("komponen diganti tiap kelipatan selang sebelum umur berakhir", () => {
  const p = awal({ pilih: "tunai", umur: 27, ganti_tahun: 12, ganti_persen: 10 });
  const e = hitung(p, D).arus.ekuitas;
  assert.deepEqual([11, 12, 24].map((t) => e[t]), [200e6, 100e6, 100e6]);
  const q = hitung(awal({ pilih: "ppa", umur: 40, ganti_tahun: 2, ganti_persen: 10, kontrak: 4 }), D).arus.ekuitas;
  assert.deepEqual([2, 4, 6, 38, 40].map((t) => q[t]), [20e6, 20e6, 100e6, 100e6, 200e6]);
});

test("obligasi: balik modal setelah pokok dibayar, peringatan pokok dan kas negatif", () => {
  // setoran 1.000 - 900 + 18 (biaya terbit) = 118 jt; kas 128 jt/tahun, lalu -772 jt di tahun 5, kumulatif akhir tahun 5 = -378 jt
  const h = hitung(awal({ pilih: "obligasi", porsi: 90 }), D);
  dekat(h.arus.kumulatif[5], -378e6);
  assert.ok(Math.abs(h.ukuran.balik - (6 + 178 / 200)) < 1e-9, String(h.ukuran.balik));
  assert.deepEqual(h.peringatan.find((p) => p.kunci === "ingat.pokok").nilai, { nilai: 900, tahun: 5 });
  assert.deepEqual(h.peringatan.find((p) => p.kunci === "ingat.kas").nilai, { tahun: 1, nilai: 772 });
});

test("sewa berkas negatif diperingatkan; ppa murah tetap mencatat beli listrik; emisi ikut provinsi", () => {
  const s = hitung(awal({ pilih: "sewa", tarif: 1000 }), D); // cicilan 250 jt, hemat 100 jt, 4 tahun
  assert.deepEqual(s.peringatan.find((p) => p.kunci === "ingat.kas").nilai, { tahun: 4, nilai: 150 });
  assert.ok(!hitung(awal({ pilih: "tunai" }), D).peringatan.some((p) => p.kunci === "ingat.kas"));
  const p = hitung(awal({ pilih: "ppa", capex: 2e10, om: 5 }), D);
  assert.deepEqual(p.opex.baris, [{ id: "beli_listrik", nilai: 180e6 }]);
  assert.equal(hitung(awal({ prov: "95" }), D).emisi.ton_per_tahun, 50);
  assert.equal(hitung(awal({}), D).emisi.ton_per_tahun, 100);
  assert.deepEqual(jalankan(alat, awal({ capex: 477464559505754 }), D).tolak, []);
});
