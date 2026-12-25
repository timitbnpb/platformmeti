import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { jarakSekitar } from '../scripts/pipa/kawasan_jarak.mjs';

const sumber = {
  gardu: { meta: { cakupan_bbox: [[-11, 100, 6, 120]] }, gardu: [{ nama: 'GI A', teg_kv: 150, lat: -6, lng: 107 }] },
  transmisi: { garis: [{ nama: 'S', teg_kv: 150, koordinat: [[107, -6.1], [107.1, -6.1]] }] },
  proyek: { baris: [
    { id: 'pj_1', nama: 'dekat', tek: 'surya', status: 'rencana', presisi: 'titik_persis', lat: -6, lng: 107.1 },
    { id: 'pj_2', nama: 'batal', tek: 'surya', status: 'dibatalkan', presisi: 'titik_persis', lat: -6, lng: 107.1 },
    { id: 'pj_3', nama: 'pusat provinsi', tek: 'surya', status: 'rencana', presisi: 'provinsi', lat: -6, lng: 107 },
    { id: 'pj_4', nama: 'jauh', tek: 'surya', status: 'rencana', presisi: 'titik_persis', lat: -8, lng: 112 },
  ] },
};
test('jarak turunan: proyek batal, titik kasar, dan di luar radius ditolak; luar cakupan jaringan tanpa gardu', () => {
  const baris = [{ jenis: 'kek', lat: -6, lng: 107 }, { jenis: 'ki', lat: -2, lng: 140 }, { jenis: 'ki' }];
  jarakSekitar(baris, sumber);
  assert.equal(baris[0].acuan, 'titik');
  assert.equal(baris[0].gardu.gardu, 'GI A');
  assert.deepEqual(baris[0].proyek_dekat.map((x) => x.id), ['pj_1']);
  assert.deepEqual([baris[1].acuan, baris[1].gardu, baris[1].proyek_dekat.length], ['pusat', null, 0]);
  assert.deepEqual([baris[2].acuan, baris[2].gardu], [undefined, null]);
});
test('berkas terbit: tiap jarak punya acuan, tidak ada proyek di luar 50 km', () => {
  const d = JSON.parse(fs.readFileSync(new URL('../public/data/kawasan_industri.json', import.meta.url), 'utf8'));
  for (const r of d.baris) {
    if (r.gardu || r.proyek_dekat.length) assert.ok(['titik', 'pusat'].includes(r.acuan), r.id);
    assert.ok(r.proyek_dekat.every((x) => x.km <= 50), r.id);
  }
});
