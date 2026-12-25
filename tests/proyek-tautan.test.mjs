// Alias pemilik, jenis pemilik (PLN grup atau IPP), dan tinjauan judul peristiwa ESDM.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { jenisDariPemilik } from '../scripts/pipa/proyek_terpadu.mjs';
import { terapkanKoreksi } from '../scripts/pipa/esdm_peristiwa.mjs';

const J = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));
const A = J('data/pemilik_alias.json');

test('jenis pemilik: grup PLN, IPP; captive, lembaga lain, dan tak tertaut kosong', () => {
  const o = (id, kode) => ({ id, kategori: { kode } });
  assert.equal(jenisDariPemilik(o('su_ed074ff5', 'bumn'), A), 'pln');
  assert.equal(jenisDariPemilik(o('x', 'swasta'), A), 'ipp');
  assert.equal(jenisDariPemilik(o('pm_129dbx35045', 'swasta'), A), null);
  assert.equal(jenisDariPemilik(o('x', 'perguruan-tinggi'), A), null);
  assert.equal(jenisDariPemilik(null, A), null);
});

test('alias menunjuk organisasi yang ada dan dipakai di daftar terpadu', () => {
  const org = new Set(J('public/data/organisasi.json').baris.map((o) => o.id));
  assert.deepEqual([...Object.values(A.alias), ...A.grup_pln, ...Object.keys(A.bukan_ipp)].filter((i) => !org.has(i)), []);
  const T = J('public/data/proyek_terpadu.json').baris;
  assert.deepEqual(T.filter((r) => r.pemilik && A.alias[r.pemilik.nama] && !r.pemilik.org_id).map((r) => r.id), []);
  assert.deepEqual(T.filter((r) => r.pemilik?.org_id && A.grup_pln.includes(r.pemilik.org_id) && r.pemilik_jenis !== 'pln').map((r) => r.id), []);
});

test('tinjauan judul menang atas ekstraksi otomatis dan sudah terpasang', () => {
  assert.deepEqual(terapkanKoreksi([{ id: 'a', peristiwa: 'ppa', judul: 'x' }, { id: 'b', peristiwa: 'cod' }], { a: { peristiwa: null } }), [{ id: 'a', peristiwa: null, judul: 'x' }, { id: 'b', peristiwa: 'cod' }]);
  const per = new Map(J('public/data/peristiwa_ebt.json').baris.map((b) => [b.id, b]));
  for (const [id, v] of Object.entries(J('data/peristiwa_koreksi.json').baris)) for (const [k, n] of Object.entries(v)) assert.equal(per.get(id)?.[k], n, `${id}.${k}`);
});
