// NPV, IRR, DSCR, biaya per unit, dan SROI lawan hitungan tangan.
import test from 'node:test';
import assert from 'node:assert/strict';
import { npv, irr, balikModal, kelayakan, sroi } from '../public/inti/laba_sosial.js';
const dekat = (a, b, t = 1e-6) => assert.ok(Math.abs(a - b) <= t * Math.max(1, Math.abs(b)), `${a} bukan ${b}`);
const P = { capex_usd: 1000, opex_usd_tahun: 50, bahan_baku_usd_tahun: 0, produksi_tahun: 1000, harga_jual_usd: 0.25, pendapatan_lain_usd_tahun: 0, penurunan_produksi: 0, kenaikan_harga: 0, kenaikan_opex: 0, umur_tahun: 10, bangun_tahun: 1, porsi_utang: 0, bunga_utang: 0.1, tenor_tahun: 5, tenggang_tahun: 0, pajak: 0, penyusutan_tahun: 10, imbal_ekuitas: 0.1 };
const anu = (1 - 1.1 ** -10) / 0.1;

test('npv, irr, balik modal', () => {
  dekat(npv([-100, 110], 0.1), 0); dekat(irr([-100, 110]), 0.1, 1e-9); assert.equal(irr([1, 2]), null); dekat(balikModal([-100, 40, 40, 40]), 2.5); assert.equal(balikModal([-100, 10]), null);
});
test('proyek tanpa utang dan pajak', () => {
  const h = kelayakan(P);
  dekat(h.npv, -1000 + 200 * anu); dekat(h.balik, 5); assert.equal(h.dscr_min, null); dekat(h.biaya_unit, (1000 / anu + 50) / 1000); dekat(h.irr, h.irr_ekuitas);
});
test('utang menaikkan IRR ekuitas bila bunganya di bawah IRR proyek; cicilan lunas; pajak menurunkan NPV', () => {
  const h = kelayakan({ ...P, porsi_utang: 0.6 }), c = (600 * 0.1) / (1 - 1.1 ** -5);
  dekat(h.dscr_min, 200 / c); assert.ok(h.irr_ekuitas > h.irr); assert.equal(h.rinci.filter((r) => r.utang > 0).length, 5); dekat(h.rinci.reduce((s, r) => s + r.utang, 0), 5 * c);
  assert.ok(kelayakan({ ...P, pajak: 0.22 }).npv < kelayakan(P).npv);
  dekat(kelayakan({ ...P, porsi_utang: 0.6, tenggang_tahun: 1 }).rinci[1].utang, 60);
});
test('SROI: potongan berurutan, dampak negatif mengurangi, jenjang berakhir di nilai bersih', () => {
  const h = { jumlah_tahun: 10, nilai_satuan_usd: 10, min_usd: 5, maks_usd: 20, tanpa_program: 0.2, tergeser: 0.5, kontribusi: 0.5, susut: 0.5, durasi_tahun: 2 };
  const s = sroi({ tahun_analisis: 5, diskonto_sosial: 0, investasi_usd: 10, hasil: [h, { ...h, nilai_satuan_usd: -2, min_usd: -4, maks_usd: -1 }] });
  dekat(s.baris[0].bersih, 20); dekat(s.baris[0].pv, 30); dekat(s.nilai, 24); dekat(s.rasio, 2.4); dekat(s.rasio_bawah, 0.3); dekat(s.rasio_atas, 5.7); dekat(s.jenjang.at(-1).v, 24); dekat(s.jenjang[0].v, 160); dekat(s.jenjang[3].v, 32);
});

test('masa hitung sangat panjang dijepit ke 100 tahun, bukan membekukan layar', () => {
  const p = { capex_usd: 1e6, porsi_utang: 0.7, bunga_utang: 0.09, tenor_tahun: 10, tenggang_tahun: 1, imbal_ekuitas: 0.12, produksi_tahun: 1000, harga_jual_usd: 400, pendapatan_lain_usd_tahun: 0, penurunan_produksi: 0, kenaikan_harga: 0, opex_usd_tahun: 0, bahan_baku_usd_tahun: 0, kenaikan_opex: 0, pajak: 0.22, umur_tahun: 1e9, bangun_tahun: 1e9, penyusutan_tahun: 10 };
  assert.equal(kelayakan(p).tahun.length, 200);
  const h = { jumlah_tahun: 1, nilai_satuan_usd: 1, tanpa_program: 0, tergeser: 0, kontribusi: 1, susut: 0, durasi_tahun: 1e9 };
  const s = (t) => sroi({ investasi_usd: 1, tahun_analisis: t, diskonto_sosial: 0, hasil: [h] }).rasio;
  assert.equal(s(1e9), 100);
});
