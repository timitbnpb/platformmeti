// Pembangun data kajian, penerapan, potensi, Uruguay, dan energi laut: pemeriksa menolak yang keliru, data terbit bersih.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { periksaUmum, periksaUruguay, periksaRisiko, gabungLaut, URUGUAY, LAUT } from '../scripts/pipa/wawasan.mjs';

const S = { a: { judul: 'A', url: 'https://contoh.id/a' } };

test('periksaUmum menolak sumber hilang, url terlarang, koordinat, dan rentang keliru', () => {
  assert.deepEqual(periksaUmum('x', { sumber: S, b: { nilai: 2, min: 1, maks: 3, sumber: ['a'] } }), []);
  const g = periksaUmum('x', { sumber: { b: { judul: 'B', url: 'https://www.antaranews.com/x' } }, p: { sumber_ids: ['z'] }, q: { lat: 120, lng: 3 }, r: { nilai: 9, maks: 3 } });
  assert.equal(g.length, 4);
  assert.deepEqual(periksaUmum('x', { sumber: [{ id: 's', judul: 'S', url: 'https://contoh.id' }], p: { sumber_ids: ['s'] } }), []);
});

test('periksaUruguay menjaga bauran, profil 24 jam, dan listrik tidak melebihi energi', () => {
  const g = periksaUruguay({ uruguay: { bauran: [{ tahun: 2020, hidro: 50, bayu: 20 }] }, dampak: { energi_akhir: { sektor: [{ id: 'industri', energi: 1, listrik: 2 }] } } });
  assert.equal(g.length, 2);
});

test('periksaRisiko menolak nilai, persen, dan trivia yang keliru', () => {
  const s = { kode: 'surya', risiko: [{ id: 'a', peluang: 3, dampak: 5 }], keberhasilan: [{ id: 'k', n: 1, dari: 4, persen: 25 }], trivia: [{ n: 1, dari: 10 }] };
  assert.deepEqual(periksaRisiko([s]), []);
  assert.equal(periksaRisiko([s, { ...s, risiko: [{ id: 'a', peluang: 6, dampak: 1 }], keberhasilan: [{ id: 'k', n: 1, dari: 4, persen: 40 }], trivia: [{ n: 5, dari: 4 }] }]).length, 4);
});

test('gabungLaut menyatukan bagian dan menolak id sumber ganda', () => {
  const isi = Object.fromEntries(LAUT.map((n, i) => [n, { ['k' + i]: i, sumber: [{ id: 's' + i }], celah: [i] }]));
  const o = gabungLaut(isi);
  assert.equal(o.sumber.length, 4);
  assert.equal(o.k3, 3);
  isi[LAUT[1]].sumber[0].id = 's0';
  assert.throws(() => gabungLaut(isi), /ganda/);
});

test('data terbit lolos pemeriksa yang sama', () => {
  const isi = Object.fromEntries(URUGUAY.map((n) => [n, JSON.parse(fs.readFileSync(`public/data/uruguay/${n}.json`))]));
  assert.deepEqual(periksaUruguay(isi), []);
  const berkas = [...URUGUAY.map((n) => 'uruguay/' + n), 'energi_laut', 'potensi/berbasis_alam', 'risiko_sektor', 'inovasi_terapan', 'hibrida'];
  for (const n of berkas) assert.deepEqual(periksaUmum(n, JSON.parse(fs.readFileSync(`public/data/${n}.json`))), []);
  assert.deepEqual(periksaRisiko(JSON.parse(fs.readFileSync('public/data/risiko_sektor.json')).sektor), []);
});
