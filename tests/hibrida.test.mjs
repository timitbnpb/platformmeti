// Simulasi pembangkit hibrida: neraca energi tertutup dan kendali cerdas tidak menciptakan energi.
import test from 'node:test';
import assert from 'node:assert/strict';
import { cuaca, geserBeban, simulasi, biayaListrik } from '../public/inti/hibrida.js';

const S = (a) => a.reduce((s, x) => s + x, 0);
const dekat = (a, b, t = 1e-6) => assert.ok(Math.abs(a - b) <= t * Math.max(1, Math.abs(b)), `${a} bukan ${b}`);
const p = { beban_harian_kwh: 2400, profil_beban: Array(24).fill(1), surya_kw: 300, angin_kw: 100, baterai_kwh: 800, diesel_kw: 150, liter_kwh: 0.28 };

test('cuaca berulang sama dan rata-ratanya sesuai masukan', () => {
  const c = cuaca({ surya_harian: 4.2, fk_angin: 0.2 });
  assert.deepEqual(c, cuaca({ surya_harian: 4.2, fk_angin: 0.2 }));
  dekat(S(c.surya) / c.hari, 4.2, 0.02);
  dekat(S(c.angin) / c.angin.length, 0.2, 0.05);
  assert.ok(c.surya.every((x) => x >= 0 && x <= 1) && c.surya[0] === 0);
});
test('geser beban menjaga jumlah harian dan tidak pernah negatif', () => {
  const c = cuaca({});
  const b = Array(c.surya.length).fill(100);
  const g = geserBeban(b, c.surya.map((x) => x * 300), 0.3);
  for (let h = 0; h < b.length; h += 24) dekat(S(g.slice(h, h + 24)), 2400);
  assert.ok(g.every((x) => x >= 0));
});
test('neraca energi tertutup pada baterai tanpa rugi', () => {
  const c = cuaca({});
  for (const cerdas of [false, true]) {
    const h = simulasi({ ...p, efisiensi: 1 }, c, cerdas);
    const masuk = S(h.deret.map((d) => d.surya + d.angin + d.diesel));
    const simpan = (h.deret.at(-1).isi - 0.5) * p.baterai_kwh * 0.8;
    dekat(masuk, h.beban_kwh + h.terbuang + simpan - h.padam, 1e-6);
    assert.ok(h.deret.every((d) => d.isi >= -1e-9 && d.isi <= 1 + 1e-9));
  }
});
test('tanpa surya, angin, dan baterai semuanya diesel; solar mengikuti kurva', () => {
  const h = simulasi({ ...p, surya_kw: 0, angin_kw: 0, baterai_kwh: 0, porsi_kosong: 0 }, cuaca({}), false);
  dekat(h.porsi_terbarukan, 0);
  dekat(h.liter, h.beban_kwh * 0.28);
  dekat(h.padam, 0);
});
test('kendali cerdas mengurangi solar pada contoh ini tanpa menambah padam', () => {
  const c = cuaca({});
  const a = simulasi(p, c, false);
  const b = simulasi(p, c, true);
  assert.ok(b.liter < a.liter, `${b.liter} lawan ${a.liter}`);
  assert.ok(b.padam <= a.padam + 1e-9);
  dekat(b.beban_kwh, a.beban_kwh);
});
test('biaya listrik tanpa modal sama dengan biaya solar per kWh', () => {
  const q = { ...p, surya_kw: 0, angin_kw: 0, baterai_kwh: 0, porsi_kosong: 0 };
  dekat(biayaListrik(q, simulasi(q, cuaca({}), false), { surya: 1, angin: 1, baterai: 1, umur: 20, bunga: 0.08, solar_liter: 1 }).per_kwh, 0.28);
});
test('porsi terbarukan tidak pernah negatif, dan kosong bila tidak ada listrik yang terlayani', () => {
  const mati = { ...p, surya_kw: 0, angin_kw: 0, baterai_kwh: 0, diesel_kw: 0 };
  assert.equal(simulasi(mati, cuaca({}), false).porsi_terbarukan, null);
  const isi = simulasi({ ...p, surya_kw: 0, angin_kw: 0, baterai_kwh: 2000, diesel_kw: 300, beban_harian_kwh: 3000 }, cuaca({}), true).porsi_terbarukan;
  assert.ok(isi >= 0 && isi <= 1, String(isi));
});
