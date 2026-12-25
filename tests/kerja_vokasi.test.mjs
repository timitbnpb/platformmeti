import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { lspBaris } from '../scripts/pipa/kerja_vokasi.mjs';

const baca = (f) => JSON.parse(fs.readFileSync(new URL('../public/data/' + f, import.meta.url), 'utf8'));
test('LSP membawa masa lisensi; yang dibaca kedaluwarsa dibuang', () => {
  const d = baca('kerja_vokasi.json');
  assert.deepEqual(d.lsp, lspBaris(baca('prodi_pelatihan.json')));
  assert.equal(d.lsp.find((l) => l.sumber_url.endsWith('/geo-mineral-batubara-dan-energi')).berlaku_sampai, '2031-12-04');
  assert.ok(!d.lsp.some((l) => l.sumber_url.endsWith('/teknik-listrik')));
  assert.deepEqual(lspBaris({ lsp: [{ slug: 'x', status_lisensi: 'Mati', skema_ebt: ['a'], alamat: '' }] }), []);
});
