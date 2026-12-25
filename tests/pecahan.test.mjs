import test from 'node:test';
import assert from 'node:assert/strict';
import { pecahan, rentangWilson, rasioBerhasil } from '../public/inti/pecahan.js';

test('pecahan kecil yang jujur', () => {
  const s = (n, N) => { const p = pecahan(n, N); return `${p.a}/${p.b}${p.persis ? '' : '~'}`; };
  assert.equal(s(50, 100), '1/2');
  assert.equal(s(33, 100), '1/3~');
  assert.equal(s(70, 100), '7/10');
  assert.equal(s(101, 1000), '1/10~');
  assert.equal(s(12, 587), '1/50~');
  assert.equal(s(1522, 345195), '1/230~');
  assert.equal(s(7, 2651), '1/380~');
  assert.equal(s(985, 1000), '985/1000');
});
test('sampel kecil, nol, dan penuh ditulis apa adanya; masukan keliru ditolak', () => {
  assert.deepEqual([pecahan(2, 7).a, pecahan(2, 7).b], [2, 7]);
  assert.equal(pecahan(0, 40).a, 0);
  assert.equal(pecahan(40, 40).b, 40);
  assert.equal(pecahan(5, 3), null);
  assert.equal(pecahan(1, 0), null);
});
test('penyebut tidak pernah melebihi jumlah aslinya (dulu "44 dari 50 provinsi" dari 34)', () => {
  for (let N = 10; N <= 120; N++) for (let n = 1; n < N; n++) { const q = pecahan(n, N); assert.ok(q.b <= N || q.a === 1, `${n}/${N} jadi ${q.a}/${q.b}`); }
  assert.deepEqual([pecahan(13, 15).a, pecahan(13, 15).b], [13, 15]);
});
test('proporsi sangat kecil tidak dibulatkan jadi nol atau jauh meleset', () => {
  const p = pecahan(1, 1000);
  assert.deepEqual([p.a, p.b], [1, 1000]);
  for (let n = 1; n < 200; n++) { const q = pecahan(n, 200); assert.ok(Math.abs(q.a / q.b - n / 200) <= 0.02); }
});
test('rentang Wilson melebar saat sampel kecil', () => {
  const [a, b] = rentangWilson(5, 10);
  assert.ok(Math.abs(a - 23.7) < 0.2 && Math.abs(b - 76.3) < 0.2);
  assert.ok(rentangWilson(50, 100)[1] - rentangWilson(50, 100)[0] < b - a);
});
test('rasio berhasil hanya menghitung yang nasibnya jelas', () => {
  const r = rasioBerhasil([{ status: 'beroperasi' }, { status: 'beroperasi' }, { status: 'dibatalkan' }, { status: 'ditunda' }, { status: 'rencana' }, { status: 'tidak-diketahui' }]);
  assert.equal(r.jelas, 4);
  assert.equal(r.persen, 50);
  assert.equal(r.berjalan, 1);
  assert.equal(rasioBerhasil([]).persen, null);
});
