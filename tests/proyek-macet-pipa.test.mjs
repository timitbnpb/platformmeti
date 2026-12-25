import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { bangun } from '../scripts/pipa/proyek_macet.mjs';

const T = '2026-12-01';
const pj = (id, status, cod, tgl, x = {}) => ({ id, nama: id, teknologi: 'surya', lokasi: { provinsi: 'P' }, status: [{ nilai: status }], cod_target: cod, sumber: tgl ? [{ id: 's', tanggal: tgl }] : [], ...x });
const masukan = (baris, extra = {}) => ({
  proyek: { dibangun_pada: T, baris }, peristiwa: { baris: [] }, risiko: { baris: [{ id: 'a', skor: 50 }] }, ...extra,
});
const A = pj('a', 'konstruksi', [{ nilai: 2025, sumber_id: 's' }], '2025-09-30');

test('fixture ALGORITMA §2 lewat pipa: A 0,5387 tinggi; operasi, tanpa data, di luar cakupan tidak muncul', () => {
  const p = bangun(masukan([A, pj('c', 'beroperasi', [], '2026-01-01'), pj('d', 'rencana', [], null), pj('e', 'dibatalkan', [{ nilai: 2020 }], '2020-01-01')]));
  assert.equal(p.baris.length, 1);
  assert.equal(p.baris[0].skor, 0.5387); assert.equal(p.baris[0].kelas, 'tinggi');
  assert.deepEqual([p.meta.tak_dinilai, p.meta.di_luar_cakupan], [1, 2]);
  assert.equal(p.baris[0].status_skor, 'Hipotesis'); assert.equal(p.meta.status_bobot, 'Hipotesis');
});

test('peristiwa dan ajuan menggeser tanggal bukti terakhir', () => {
  const p = bangun(masukan([A], { peristiwa: { baris: [{ proyek_id: 'a', tanggal: '2026-11-15' }] }, ajuan: [{ proyek_id: 'a', tanggal: '2026-11-20' }] }));
  assert.equal(p.baris[0].bukti_terakhir, '2026-11-20');
  assert.equal(p.baris[0].komponen.kabar, 0);
});

test('naik terhadap potret sebelumnya, stabil bila dijalankan ulang pada tanggal sama, urut skor menurun', () => {
  const B = pj('b', 'konstruksi', [{ nilai: 2026, sumber_id: 's' }], '2026-11-01');
  const awal = bangun(masukan([A, B]));
  assert.deepEqual(awal.baris.map((r) => r.id), ['a', 'b']);
  assert.equal(awal.meta.naik, 0, 'tanpa potret sebelumnya tidak ada yang naik');
  const lama = { dibangun_pada: '2026-11-01', baris: [{ id: 'a', kelas: 'waspada' }, { id: 'b', kelas: 'waspada' }] };
  const n = bangun({ ...masukan([A, B]), sebelumnya: lama });
  assert.equal(n.baris.find((r) => r.id === 'a').naik, true, 'waspada -> tinggi');
  assert.equal(n.baris.find((r) => r.id === 'b').naik, false);
  const ulang = bangun({ ...masukan([A, B]), sebelumnya: n });
  assert.equal(JSON.stringify(ulang), JSON.stringify(n), 'jalan ulang pada tanggal sama = byte sama');
});

test('deterministik; tanpa jaringan, jam, D1; terdaftar di rangkai', () => {
  assert.equal(JSON.stringify(bangun(masukan([A]))), JSON.stringify(bangun(masukan([A]))));
  const src = fs.readFileSync(new URL('../scripts/pipa/proyek_macet.mjs', import.meta.url), 'utf8');
  assert.doesNotMatch(src, /fetch\(|Date\.now|new Date\(|wrangler|d1 /);
  assert.match(fs.readFileSync(new URL('../data/rangkai.json', import.meta.url), 'utf8'), /scripts\/pipa\/proyek_macet\.mjs/);
});

test('data nyata: potret terbit sama dengan hasil bangun dari masukan di repo', () => {
  const j = (f) => JSON.parse(fs.readFileSync(new URL('../public/data/' + f, import.meta.url), 'utf8'));
  const terbit = j('proyek_macet.json');
  assert.ok(terbit.meta.jumlah > 0 && terbit.baris.length === terbit.meta.jumlah, 'penjaga hijau-kosong');
  const ulang = bangun({ proyek: j('proyek.json'), terpadu: j('proyek_terpadu.json'), peristiwa: j('proyek_peristiwa.json'), risiko: j('risiko_proyek.json'), sebelumnya: terbit });
  assert.deepEqual(ulang, terbit, 'potret basi: jalankan node scripts/pipa/proyek_macet.mjs');
});
