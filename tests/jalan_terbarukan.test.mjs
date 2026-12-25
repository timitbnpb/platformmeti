// Model jalan terbarukan: neraca satu hari, batas sumber, dana, penghematan, dan porsi energi akhir.
import test from 'node:test';
import assert from 'node:assert/strict';
import { sistemTahun, jalan, hemat, gantiEnergi } from '../public/inti/jalan_terbarukan.js';

const dekat = (a, b, t = 1e-3) => assert.ok(Math.abs(a - b) <= t * Math.max(1, Math.abs(b)), `${a} bukan ${b}`);
const surya = Array.from({ length: 24 }, (_, i) => (i >= 8 && i < 16 ? 1 / 8 : 0));
const beban = Array(24).fill(1);
const T = (id, fk, x = {}) => ({ id, faktor_kapasitas: fk, capex: { nilai: 1000 }, capex_2040: null, opex_persen: 0, kerja_bangun_orang_tahun_per_mw: 2, kerja_operasi_per_mw: 1, lahan_ha_per_mw: 1, ...x });
const teknologi = [T('surya', null), T('bayu', 0.3), T('hidro', 0.5), T('panas_bumi', 0.9), T('bioenergi', 0.7), T('baterai', null, { capex: { nilai: 100 } })];
const sistem = { id: 's', listrik_twh: 87.6, tahun: 2026, tumbuh: 0, kwh_per_kwp: 1460, kini_gw: { hidro: 1 }, batas_gw: { hidro: 2, panas_bumi: 1 } };
const tek = Object.fromEntries(teknologi.map((t) => [t.id, t]));
const d = { sistem: [sistem], teknologi, profil_beban: beban, profil_surya: surya };

test('surya menutup siang langsung dan malam lewat baterai', () => {
  const r = sistemTahun(sistem, tek, { beban, surya }, { tahun: 2026, porsi: 1, efisiensi: 0.8 });
  dekat(r.gw.hidro, 2);
  dekat(r.gw.panas_bumi, 1);
  const n = 10 - 1.9; // GW yang tidak tertutup sumber tetap
  dekat(r.baterai_gwh, (n * 16) / 0.8);
  dekat(r.gw.surya, ((n * 8 + (n * 16) / 0.8) * 365) / 1460);
  dekat(r.fosil_twh, 0);
});

test('porsi rendah cukup dari sumber tetap, yang terpasang tidak dibongkar', () => {
  const r = sistemTahun(sistem, tek, { beban, surya }, { tahun: 2026, porsi: 0.1 });
  assert.equal(r.baterai_gwh, 0);
  assert.equal(r.gw.surya, 0);
  dekat(r.gw.hidro, 1);
});

test('jalan sampai tujuan, kapasitas tidak turun, dana sama dengan tambahan kali biaya', () => {
  const j = jalan(d, { akhir: 2030, porsi: 1, porsi_jaringan: 0 });
  const a = j.baris[0];
  const z = j.baris.at(-1);
  dekat(z.porsi, 1);
  for (let i = 1; i < j.baris.length; i++) assert.ok(j.baris[i].gw.surya >= j.baris[i - 1].gw.surya);
  dekat(j.dana, ['hidro', 'panas_bumi', 'surya'].reduce((s, k) => s + z.gw[k] - a.gw[k], 0) + (z.baterai_gwh - a.baterai_gwh) * 0.1);
});

test('hemat: listrik fosil yang diganti kali biaya bahan bakar, nol pada tahun awal', () => {
  const j = jalan(d, { akhir: 2030, porsi: 1 });
  const h = hemat(j, d, { bahan_bakar_usd_mwh: 50, faktor_fosil: 1 });
  dekat(h.baris[0].bersih, 0);
  const g = 87.6 - 4.38; // hidro 1 GW x 0,5 sudah ada
  dekat(h.baris.at(-1).diganti_twh, g);
  dekat(h.baris.at(-1).bahan_bakar, (g * 50) / 1000);
});

test('porsi energi akhir: listrik 100 persen terbarukan bukan berarti seluruh energi', () => {
  const r = gantiEnergi([{ id: 'x', energi: 100, listrik: 20, bisa_listrik: 0.5, hemat: 0.25 }], 1);
  dekat(r.porsi_tanpa_pindah, 0.2);
  dekat(r.energi, 70); // 40 pindah jadi 10
  dekat(r.porsi_terbarukan, 30 / 70);
  dekat(r.turun, 0.3);
});
