import test from 'node:test';
import assert from 'node:assert/strict';
import { kelasTenggat, adaLonceng } from '../public/inti/tenggat.js';

// 2026-12-20 sore WIB; waktu WIB = UTC+7
const wib = (s) => new Date(s + '+07:00');
const hari = (d, tgl = '2026-12-10T10:00') => kelasTenggat(d, wib(tgl));

test('batas 0, 3, 4, 14, 15 hari', () => {
  assert.deepEqual(hari('2026-12-10'), { kelas: 'kritis', sisa: 0 });
  assert.deepEqual(hari('2026-12-13'), { kelas: 'kritis', sisa: 3 });
  assert.deepEqual(hari('2026-12-14'), { kelas: 'dekat', sisa: 4 });
  assert.deepEqual(hari('2026-12-24'), { kelas: 'dekat', sisa: 14 });
  assert.deepEqual(hari('2026-12-25'), { kelas: 'ada', sisa: 15 });
});

test('lewat dan tanpa tenggat', () => {
  assert.deepEqual(hari('2026-12-09'), { kelas: 'lewat', sisa: -1 });
  assert.deepEqual(hari(null), { kelas: 'belum_diumumkan', sisa: null });
  assert.deepEqual(hari(''), { kelas: 'belum_diumumkan', sisa: null });
  assert.deepEqual(hari('bukan-tanggal'), { kelas: 'belum_diumumkan', sisa: null });
});

test('pergantian hari WIB: 23:59 masih kritis, 00:00 hari berikutnya lewat', () => {
  assert.equal(kelasTenggat('2026-12-10', wib('2026-12-10T23:59')).kelas, 'kritis');
  assert.equal(kelasTenggat('2026-12-10', wib('2026-12-11T00:00')).kelas, 'lewat');
  // 17:30 UTC tanggal 10 = 00:30 WIB tanggal 11
  assert.equal(kelasTenggat('2026-12-10', new Date('2026-12-10T17:30:00Z')).kelas, 'lewat');
  assert.equal(kelasTenggat('2026-12-10', new Date('2026-12-10T16:30:00Z')).kelas, 'kritis');
});

test('lonceng pada sisa 14, 7, 3, 1 saja', () => {
  assert.deepEqual([14, 7, 3, 1].map(adaLonceng), [true, true, true, true]);
  assert.deepEqual([15, 8, 5, 2, 0, -1].map(adaLonceng), [false, false, false, false, false, false]);
});
