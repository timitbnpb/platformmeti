import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { buangKembar, lampirKarya } from '../scripts/pipa/riset.mjs';
import { olahHibah } from '../public/riset_dana.js';

const baca = (f) => JSON.parse(fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8'));
const k = (o) => ({ judul: 'Potensi Surya', tahun: 2020, penulis: ['Heru Rianto'], sektor: ['surya'], wilayah: [], pakar: [], ...o });

test('buangKembar: DOI sama atau judul+tahun+penulis sama dilebur; yang lain tidak', () => {
  assert.deepEqual(buangKembar([k({ doi: '10.1/A' }), k({ doi: '10.1/a', penulis: ['X'], sektor: ['bayu'] })])[0].sektor, ['bayu', 'surya']);
  assert.equal(buangKembar([k({ doi: '10.1/a' }), k({ penulis: ['Rianto, Heru'] })]).length, 1);
  assert.equal(buangKembar([k(), k({ tahun: 2021 })]).length, 2);
  assert.equal(buangKembar([k(), k({ penulis: ['Lain Orang'] })]).length, 2);
  assert.equal(buangKembar([k({ doi: '10.1/a' }), k({ doi: '10.1/b' })]).length, 2);
  assert.equal(buangKembar([k({ doi: '10.1/a' }), k({ doi: '10.1/a', judul: 'Judul lain sama sekali' })]).length, 2);
});
test('lampirKarya: nama sama di kampus lain tidak ikut', () => {
  const p = [{ nama: 'Heru Rianto', kampus: 'ITB' }];
  assert.equal(lampirKarya(p, [k({ kampus: 'UGM' })])[0].karya_daftar, undefined);
  assert.equal(lampirKarya(p, [k({ kampus: 'ITB', sumber_url: 'https://x' })])[0].n_daftar, 1);
});
test('berkas terbit: tanpa kembar DOI, tiap pendana bernegara, porsi konsisten', () => {
  const riset = baca('public/data/riset.json'), hibah = baca('public/data/hibah_riset.json');
  assert.equal(buangKembar(riset).length, riset.length);
  assert.ok(hibah.every((x) => /^[A-Z]{2}$/.test(x.negara)));
  const r = olahHibah(hibah);
  assert.equal(r.top.length, 15);
  assert.ok(r.luar > 0 && r.luar < r.semua);
  assert.equal(olahHibah([{ total: 3, per_sektor: { surya: 3 } }]).semua, 0);
});
