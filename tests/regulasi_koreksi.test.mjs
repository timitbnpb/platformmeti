import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { bentukDaerah, koreksi, selaraskanPustaka } from '../scripts/pipa/regulasi_koreksi.mjs';

const baca = (f) => JSON.parse(fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8'));

test('bentuk aturan daerah dibaca dari nama berkas, lalu ringkasan', () => {
  assert.equal(bentukDaerah({ url_pdf: 'https://x/Perbup%20Gunung%20Mas%20Nomor%2023.pdf' }), 'perbup');
  assert.equal(bentukDaerah({ url_pdf: 'https://x/2019pd0032002.pdf' }), 'perda');
  assert.equal(bentukDaerah({ url_pdf: 'https://x/NO.90.pdf', ringkasan: 'Peraturan Wali Kota Samarinda yang mengubah' }), 'perwali');
  assert.equal(bentukDaerah({ url_pdf: 'https://x/NO.90.pdf', ringkasan: 'Petunjuk pelaksanaan' }), null);
});

test('regulasi.json sudah memuat koreksi dan tidak merujuk yang dikeluarkan', () => {
  const d = baca('public/data/regulasi.json'), k = baca('data/regulasi_koreksi.json');
  assert.deepEqual(koreksi(structuredClone(d), k), d);
  for (const f of ['pustaka', 'kalender', 'kebijakan_info']) for (const id of Object.keys(k.keluar)) assert.ok(!JSON.stringify(baca(`public/data/${f}.json`)).includes(`"${id}"`), f + ' ' + id);
});

test('entri regulasi di Pustaka selaras dengan regulasi.json dan tidak menampilkan kode id', () => {
  const d = baca('public/data/regulasi.json'), p = baca('public/data/pustaka.json');
  assert.deepEqual(selaraskanPustaka(structuredClone(p), d), p);
  const id = new Set(d.baris.map((r) => r.id));
  for (const b of p.baris) for (const x of b.poin_kunci || []) for (const kata of x.teks.split(/[\s,.]+/)) assert.ok(!id.has(kata), b.id + ' ' + kata);
});
