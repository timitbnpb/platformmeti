// Profil negara mitra: tiap kerangka bersumber resmi dan bertanggal, berkas terbit sama dengan keluaran skrip, kosong tetap kosong.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { susun } from '../scripts/pipa/mitra_negara.mjs';

const baca = (f) => JSON.parse(fs.readFileSync(new URL('../public/data/' + f, import.meta.url), 'utf8'));

test('berkas terbit sama dengan keluaran skrip; sepuluh negara; kerangka bersumber', () => {
  const d = baca('mitra_negara.json');
  assert.deepEqual(d, JSON.parse(JSON.stringify(susun())));
  assert.deepEqual(d.negara.map((n) => n.iso2).sort(), ['AE', 'AU', 'CN', 'DE', 'DK', 'JP', 'KR', 'NL', 'SG', 'US']);
  for (const n of d.negara) {
    assert.ok(n.kerangka.length, n.iso2);
    for (const x of n.kerangka) assert.ok(/^\d{4}-\d\d-\d\d$/.test(x.tanggal) && /^https:\/\//.test(x.url) && !/antaranews/.test(x.url) && x.id && x.en, n.iso2);
  }
});

test('tanpa data = null, bukan nol; pinjaman Tiongkok hanya untuk Tiongkok', () => {
  const per = Object.fromEntries(susun().negara.map((n) => [n.iso2, n]));
  assert.equal(per.AE.iati, null);
  assert.equal(per.SG.iati, null);
  assert.ok(per.CN.pinjaman_tiongkok.n > 0);
  assert.equal(per.JP.pinjaman_tiongkok, null);
});

test('teks id dan en setara; semua kunci yang dipakai ada', () => {
  const k = baca('teks_mitra_negara.json'), js = fs.readFileSync(new URL('../public/mitra_negara.js', import.meta.url), 'utf8');
  assert.deepEqual(Object.keys(k.id), Object.keys(k.en));
  for (const [, x] of js.matchAll(/"(mt\.[a-z]+(?:\.[a-z]+)?)"/g)) assert.ok(k.id[x], x);
});
