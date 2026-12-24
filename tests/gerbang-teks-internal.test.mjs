// Catatan kerja internal tidak boleh tampil di teks antarmuka (E-38).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const DILARANG = /unduhan pemilik|aturan panen|panen dihentikan|repo ini|plts_atap_hitung|\bpj_\d/i;

test('teks antarmuka id tidak memuat catatan kerja internal', () => {
  const id = JSON.parse(fs.readFileSync(new URL('../public/i18n/id.json', import.meta.url), 'utf8'));
  assert.deepEqual(Object.entries(id).filter(([, v]) => DILARANG.test(v)).map(([k]) => k), []);
});
