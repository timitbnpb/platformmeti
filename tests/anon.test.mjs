import test from 'node:test';
import assert from 'node:assert/strict';
import { tekan, K_ANON_KLUB, K_ANON_STAT } from '../public/inti/anon.js';

test('fixture ALGORITMA §4: A tampil, B dan C ditekan, total baris tampil', () => {
  const h = tekan([4, 2, 1], [12000, 3000, 500]);
  assert.deepEqual(h.sel.map((s) => s.tampil), [true, false, false]);
  assert.equal(h.sel.some((s) => s.komplementer), false);
  assert.equal(h.total, 15500);
  assert.equal(h.totalTampil, true);
});

test('ambang tepat: 2 ditekan, 3 tampil, 4 tampil (k = 3)', () => {
  assert.equal(K_ANON_KLUB, 3);
  assert.deepEqual(tekan([2, 9, 9], [1, 2, 3]).sel.map((s) => s.n), [2, 9, 9]);
  const t = (n) => tekan([n, 50, 40], [1, 1, 1]).sel[0].tampil;
  assert.deepEqual([t(2), t(3), t(4)], [false, true, true]);
});

test('komplementer: satu sel tertekan menekan sel tampil terbesar; total tidak tampil', () => {
  const h = tekan([2, 6, 8], [10, 100, 500]);
  assert.deepEqual(h.sel.map((s) => s.tampil), [false, true, false]);
  assert.deepEqual(h.sel.map((s) => s.komplementer), [false, false, true]);
  assert.equal(h.totalTampil, true, 'dua sel tertekan: total tidak membuka sel satu-satu');
});

test('satu sel tunggal tertekan tanpa pasangan: total disembunyikan', () => {
  const h = tekan([1], [7]);
  assert.equal(h.sel[0].tampil, false);
  assert.equal(h.totalTampil, false);
});

test('sel kosong (n = 0) tidak ditekan; tanpa tekanan total tampil; K_ANON_STAT = 5', () => {
  const h = tekan([0, 5, 7], [0, 1, 2], K_ANON_STAT);
  assert.deepEqual(h.sel.map((s) => s.tampil), [true, true, true]);
  assert.equal(h.totalTampil, true);
  assert.equal(K_ANON_STAT, 5);
  assert.equal(tekan([4, 9], [1, 1], K_ANON_STAT).sel[0].tampil, false);
});

test('masukan salah ditolak', () => {
  assert.throws(() => tekan([1], [1, 2]), TypeError);
  assert.throws(() => tekan([1], [1], 0), RangeError);
});
