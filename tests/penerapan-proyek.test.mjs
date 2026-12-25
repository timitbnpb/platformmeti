import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const J = (f) => JSON.parse(fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8'));
const profil = new Set(J('public/data/proyek.json').baris.map((p) => p.id));
const salah = (kasus) => kasus.filter((k) => k.proyek_id && !profil.has(k.proyek_id)).map((k) => k.id);

test('contoh penerapan hanya menaut proyek yang punya halaman; id karangan ditolak', () => {
  const kasus = fs.readdirSync(new URL('../data/penerapan', import.meta.url)).flatMap((f) => J('data/penerapan/' + f).kasus);
  assert.deepEqual(salah(kasus), []);
  assert.equal(kasus.find((k) => k.id === 'pulau-tunda').proyek_id, 'pjb_014');
  assert.deepEqual(salah([{ id: 'x', proyek_id: 'pj_9999' }]), ['x']);
});
