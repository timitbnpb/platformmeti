// Tabel basis angka di /metode: potret = keluaran pembangun, dan angka yang "dikutip" sama dengan yang dipakai halaman lain.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { bangun } from '../scripts/pipa/basis_angka.mjs';

const J = (f) => JSON.parse(fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8'));
const d = bangun();
const cari = (angka) => d.baris.find((r) => r.angka.id === angka);

test('potret basis_angka.json tidak basi', () => assert.deepEqual(J('public/data/basis_angka.json'), JSON.parse(JSON.stringify(d))));
test('tiap baris punya basis dwibahasa, sumber, dan nilai', () => {
  for (const r of d.baris) assert.ok(r.basis.id && r.basis.en && r.sumber && r.di && Number.isFinite(r.nilai), r.angka.id);
});
test('angka yang dikutip satu basis: proyek terlacak, terlambat, angin, PLTS atap', () => {
  assert.equal(cari('Proyek terlacak (angka yang dikutip)').nilai, J('public/data/ringkas.json').kartu.find((k) => k.kode === 'proyek').nilai);
  const bayu = J('public/data/lembar_fakta.json').lembar.find((l) => l.ref === 'bayu').angka.find((a) => a.id === 'pembangkitan');
  assert.equal(bayu.nilai, cari('EMBER').nilai);
  assert.equal(J('public/data/target_realisasi.json').target.find((t) => t.id === 'plts-atap-2025').nilai, cari('Kuota 2025 (angka yang dikutip)').nilai);
});
