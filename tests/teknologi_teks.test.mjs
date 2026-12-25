// Data halaman teknologi: tanpa catatan kerja internal, dan isu rujukan benar-benar ada.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const j = (f) => JSON.parse(fs.readFileSync(new URL(`../public/data/${f}.json`, import.meta.url)));
const BERKAS = ['surya_modul', 'angin', 'hidro', 'panas_bumi', 'bioenergi'];
const teks = (v, k = '') => (typeof v === 'string' ? (/url|_rujuk|cocok|rumus|keterangan/.test(k) ? [] : [v])
  : v && typeof v === 'object' ? Object.entries(v).flatMap(([n, x]) => teks(x, Array.isArray(v) ? k : n)) : []);

test('teks data teknologi tanpa catatan panen', () => {
  for (const f of BERKAS) assert.deepEqual(teks({ ...j(f), rujukan: null }).filter((s) => /CAPTCHA|\b403\b|\.json\b|robots?\b|dipanen|panen berhenti| saya /.test(s)), [], f);
});

test('isu rujukan modul ada di isu.json', () => {
  const ada = new Set(j('isu').baris.map((x) => x.id));
  for (const f of ['angin', 'hidro', 'panas_bumi']) assert.deepEqual(j(f).rujukan.isu_ids.filter((i) => !ada.has(i)), [], f);
});
