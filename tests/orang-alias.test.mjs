// Id orang lama (pm_) tetap terbaca: potret direktori dialihkan saat dibaca, dan perkenalan ke id lama sampai ke orang gabungan.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { alihOrang } from '../src/direktori.js';
import { namaSasaran } from '../src/perkenalan.js';

const J = (f) => JSON.parse(fs.readFileSync(new URL('../public/data/' + f, import.meta.url), 'utf8'));
const alias = J('orang_alias.json').alias;

test('orang_alias: tiap id lama menunjuk orang yang ada dan tercatat di id_lama', () => {
  const byId = new Map(J('orang.json').baris.map((o) => [o.id, o]));
  for (const [lama, baru] of Object.entries(alias)) { assert.ok(!byId.has(lama), lama); assert.ok(byId.get(baru)?.id_lama?.includes(lama), lama + ' -> ' + baru); }
});

test('alihOrang: id lama diganti, baris ganda dilebur, isian kosong diisi', () => {
  const r = alihOrang([{ id: 'o_1', nama: 'A', jabatan: null }, { id: 'pm_1', nama: 'A', jabatan: 'Ketua' }, { id: 'pm_2', nama: 'B' }], { pm_1: 'o_1', pm_2: 'o_2' });
  assert.deepEqual(r.map((x) => x.id), ['o_1', 'o_2']);
  assert.equal(r[0].jabatan, 'Ketua');
  assert.deepEqual(r[1].id_lama, ['pm_2']);
});

test('perkenalan: nama sasaran untuk id gabungan terbaca dari orang.json', async () => {
  const env = { ASSETS: { fetch: async () => new Response(fs.readFileSync(new URL('../public/data/orang.json', import.meta.url))) } };
  const baru = Object.values(alias)[0];
  assert.ok(await namaSasaran(env, new Request('http://x/'), 'orang', baru), baru);
});
