import test from 'node:test';
import assert from 'node:assert/strict';
import { hitungMacet, kelasSkor, naikKelas, bulanAntara } from '../public/inti/macet_rumus.js';

const T = '2026-12-01';
const A = { status: 'konstruksi', cod_target: [2025], tanggal_bukti: ['2025-09-30'], risiko: 50 };
const B = { status: 'rencana', cod_target: [{ nilai: 2026, sumber_id: 's1' }, { nilai: 2028, sumber_id: 's2' }], tanggal_bukti: ['2026-09-01'] };

test('fixture ALGORITMA §2: kasus A sampai D', () => {
  const a = hitungMacet(A, T);
  assert.equal(a.skor, 0.5387); assert.equal(a.kelas, 'tinggi');
  assert.equal(a.komponen.cod, 0.4583); assert.equal(a.komponen.kabar, 0.6667); assert.equal(a.komponen.tapak, 0.5);
  assert.equal(a.komponen.geser, null); assert.equal(a.komponen.tahap, null);
  const b = hitungMacet(B, T);
  assert.equal(b.skor, 0.2778); assert.equal(b.kelas, 'waspada');
  assert.deepEqual([b.komponen.cod, b.komponen.kabar, b.komponen.geser, b.komponen.tahap, b.komponen.tapak], [0, 0, 0.6667, 1, null]);
  assert.equal(hitungMacet({ status: 'beroperasi', cod_target: [2020] }, T).kelas, 'tak_dinilai');
  const d = hitungMacet({ status: 'rencana' }, T);
  assert.equal(d.kelas, 'tak_dinilai'); assert.equal(d.dinilai, false);
});

test('komponen kosong dikeluarkan; syarat minimal dua komponen dan salah satunya cod atau kabar', () => {
  assert.equal(hitungMacet({ status: 'konstruksi', cod_target: [2025] }, T).dinilai, false, 'cod saja = satu komponen');
  assert.equal(hitungMacet({ status: 'konstruksi', risiko: 80, cod_target: [] }, T).dinilai, false, 'tapak saja');
  const r = hitungMacet({ status: 'konstruksi', cod_target: [2025], risiko: 100 }, T);
  assert.equal(r.dinilai, true);
  assert.equal(r.skor, Math.round((0.35 * (11 / 24) + 0.10) / 0.45 * 1e4) / 1e4);
  assert.equal(hitungMacet({ status: 'dibatalkan', cod_target: [2020] }, T).alasan, 'di_luar_cakupan');
});

test('batas bulan: tepat 24 bulan = cod 1; batas kabar tepat belum dihitung', () => {
  const ms = (s) => Date.parse(s + 'T00:00:00Z');
  assert.equal(bulanAntara(ms('2025-12-31'), ms('2026-12-01')), 11);
  assert.equal(hitungMacet({ status: 'konstruksi', cod_target: [2000], tanggal_bukti: ['2026-06-01'] }, T).komponen.cod, 1);
  const k = (tgl) => hitungMacet({ status: 'konstruksi', cod_target: [2025], tanggal_bukti: [tgl] }, T).komponen.kabar;
  assert.equal(k('2026-06-01'), 0, '6 bulan tepat (183 hari/30,4375 = 6): belum terlambat');
  assert.ok(k('2026-05-01') > 0);
  const r = (tgl) => hitungMacet({ status: 'rencana', cod_target: [2030], tanggal_bukti: [tgl] }, T).komponen.kabar;
  assert.equal(r('2025-12-01'), 0, 'rencana: batas 12 bulan');
  assert.equal(r('2024-11-01'), 1);
});

test('tahap: s = 0, 1, 2 (rencana saja)', () => {
  const t = (c) => hitungMacet({ status: 'rencana', cod_target: [c], tanggal_bukti: ['2026-11-01'] }, T).komponen.tahap;
  assert.deepEqual([t(2026), t(2027), t(2028)], [1, 0.5, 0]);
  assert.equal(hitungMacet({ status: 'konstruksi', cod_target: [2026], tanggal_bukti: ['2026-11-01'] }, T).komponen.tahap, null);
});

test('geser butuh dua sumber berbeda; satu sumber dua tahun tidak dihitung', () => {
  const sama = hitungMacet({ status: 'rencana', cod_target: [{ nilai: 2026, sumber_id: 's' }, { nilai: 2028, sumber_id: 's' }], tanggal_bukti: ['2026-11-01'] }, T);
  assert.equal(sama.komponen.geser, null);
  assert.equal(hitungMacet({ status: 'rencana', cod_target: [{ nilai: 2020, sumber_id: 'a' }, { nilai: 2030, sumber_id: 'b' }], tanggal_bukti: ['2026-11-01'] }, T).komponen.geser, 1);
});

test('kelas di tepi 0,25, 0,50, 0,75 dan naik', () => {
  assert.deepEqual([0.2499, 0.25, 0.4999, 0.5, 0.7499, 0.75].map(kelasSkor), ['normal', 'waspada', 'waspada', 'tinggi', 'tinggi', 'kritis']);
  assert.equal(naikKelas('tinggi', 'waspada'), true);
  assert.equal(naikKelas('waspada', 'waspada'), false);
  assert.equal(naikKelas('waspada', 'tinggi'), false);
  assert.equal(naikKelas('kritis', undefined), false, 'tanpa potret sebelumnya bukan naik');
});
