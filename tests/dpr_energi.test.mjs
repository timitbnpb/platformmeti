import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { rakit } from '../scripts/panen/dpr_energi.mjs';

const d = JSON.parse(fs.readFileSync(new URL('../public/data/dpr_energi.json', import.meta.url), 'utf8'));
test('dpr_energi.json sama dengan pembangunnya; tiap sikap dan agenda bersumber, bertanggal, milik anggota terdaftar', () => {
  assert.deepEqual(d, JSON.parse(JSON.stringify(rakit())));
  const ang = new Set(d.anggota.map((a) => a.id));
  assert.equal(new Set(d.sikap.map((s) => s.id)).size, d.sikap.length);
  for (const s of d.sikap) assert.ok(ang.has(s.anggota) && d.sumber[s.sumber_id] && s.tanggal <= d.dibangun_pada, s.id);
  for (const a of d.agenda) assert.ok(/^https:\/\//.test(d.sumber[a.sumber_id]?.url) && /^\d{4}-\d\d-\d\d$/.test(a.tanggal) && a.tanggal <= d.dibangun_pada, a.tanggal);
  assert.ok(!ang.has('mukhtarudin'));
  // skala sumbu batang topik di dpr-energi.js
  for (const t of ['ruu-ebet', 'power-wheeling', 'nuklir', 'pltu', 'tkdn']) assert.ok(d.sikap.filter((s) => s.topik.includes(t)).length <= 6, t);
});
