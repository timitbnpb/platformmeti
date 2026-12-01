import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { periksaLonjakan, gerbangLonjakan, janggal } from '../scripts/pipa/jaga_lonjakan.mjs';

const siap = (lama, ringkas) => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'lonjak-')); fs.mkdirSync(path.join(d, 'publik'));
  fs.writeFileSync(path.join(d, 'publik/proyek.json'), JSON.stringify({ jumlah: lama }));
  fs.writeFileSync(path.join(d, 'publik/ringkas.json'), JSON.stringify({ lapis: 'publik', dibangun_pada: 'x', ...ringkas }));
  return d;
};
const baris = (n) => Array.from({ length: n }, (_, i) => ({ i }));

test('batas: turun 50% dan naik 300% lolos, lewatnya janggal', () => {
  assert.equal(janggal(100, 50), false); assert.equal(janggal(100, 49), true);
  assert.equal(janggal(100, 400), false); assert.equal(janggal(100, 401), true); assert.equal(janggal(0, 999), false);
});
test('potret wajar lolos, turun/naik janggal terdeteksi, total angka ringkas ikut dibandingkan', () => {
  const d = siap(100, { total: { mw: 1000 } });
  assert.deepEqual(periksaLonjakan(d, { publik: { proyek: baris(90) } }, { publik: { total: { mw: 950 } } }), []);
  assert.equal(periksaLonjakan(d, { publik: { proyek: baris(10) } }, { publik: { total: { mw: 1000 } } }).length, 1);
  assert.equal(periksaLonjakan(d, { publik: { proyek: baris(500) } }, { publik: { total: { mw: 1000 } } }).length, 1);
  assert.match(periksaLonjakan(d, { publik: { proyek: baris(100) } }, { publik: { total: { mw: 100 } } })[0], /ringkas/);
});
test('tanpa potret sebelumnya: lolos', () => assert.deepEqual(periksaLonjakan(fs.mkdtempSync(path.join(os.tmpdir(), 'kosong-')), { publik: { proyek: baris(3) } }, {}), []));
test('gerbang: ditahan + tercatat di status bot; PAKSA=1 melewati; bersih mereset', () => {
  const st = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'st-')), 'bot/status.json');
  for (let i = 0; i < 3; i++) assert.equal(gerbangLonjakan(['publik/proyek: baris 100 -> 10'], { berkasStatus: st, kini: '2026-12-01', env: {} }), false);
  const s = JSON.parse(fs.readFileSync(st, 'utf8')).sumber.potret_lonjakan;
  assert.equal(s.status, 'gagal'); assert.equal(s.gagal_beruntun, 3); assert.match(s.rinci, /DITAHAN/);
  assert.equal(gerbangLonjakan(['x'], { berkasStatus: st, kini: '2026-12-01', env: { PAKSA: '1' } }), true);
  assert.equal(gerbangLonjakan([], { berkasStatus: st, kini: '2026-12-02', env: {} }), true);
  assert.equal(JSON.parse(fs.readFileSync(st, 'utf8')).sumber.potret_lonjakan.status, 'ok');
});
