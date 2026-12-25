// Data terbit kajian program (E-47), penerapan per sektor (E-46), dan potensi Indonesia (E-49): lengkap, bersumber, dan tidak basi terhadap bahannya.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as K from '../scripts/pipa/kajian_program.mjs';
import * as P from '../scripts/pipa/penerapan.mjs';
import * as U from '../scripts/pipa/keunggulan.mjs';

const baca = (f) => JSON.parse(fs.readFileSync(new URL('../public/data/' + f, import.meta.url), 'utf8'));
const polos = (x) => JSON.parse(JSON.stringify(x));

test('delapan kajian program terbit, lolos pemeriksa, dan sama dengan hasil rakitan bahannya', () => {
  assert.equal(K.KODE.length, 8);
  const semua = {};
  for (const k of K.KODE) {
    const d = baca(`kajian_program/${k}.json`);
    assert.deepEqual(K.periksa(k, d), [], k);
    assert.deepEqual(polos(K.rakit(k, d.dibangun_pada)), d, `${k} basi: jalankan node scripts/pipa/kajian_program.mjs`);
    semua[k] = d;
  }
  const i = baca('kajian_program/indeks.json');
  assert.deepEqual(polos(K.indeks(semua, i.dibangun_pada)), i);
});

test('enam belas sektor penerapan terbit dan lolos pemeriksa', () => {
  assert.equal(P.SEKTOR.length, 16);
  for (const [id] of P.SEKTOR) assert.deepEqual(P.periksa(id, baca(`penerapan/${id}.json`)), [], id);
  assert.equal(baca('penerapan/indeks.json').jumlah, 16);
});

test('potensi: 38 provinsi masing-masing satu kali, semua berkas lolos pemeriksa, lapisan peta memakai kode provinsi sah', () => {
  for (const n of ['dunia', 'banding', 'provinsi', 'lapisan']) assert.deepEqual(U.periksa(n, baca(`potensi/${n}.json`)), [], n);
  const p = baca('potensi/provinsi.json').provinsi, kode = new Set(baca('peluang.json').baris.map((b) => b.kode));
  assert.equal(p.length, 38); assert.deepEqual(new Set(p.map((x) => x.kode)), kode);
  for (const l of baca('potensi/lapisan.json').lapisan) for (const k of Object.keys(l.nilai)) assert.ok(kode.has(k), `${l.id} ${k}`);
});

test('pemeriksa potensi menolak sumber hilang, url buruk, dan pangsa di atas 100 persen', () => {
  const d = { x: [{ sumber: ['tak-ada'], pangsa_dunia_persen: 120 }], sumber: { a: { judul: 'J', url: 'ftp://x' } } };
  assert.equal(U.periksa('uji', d).length, 3);
});

test('teks tampil tidak menyebut kunci sumber mentah (e3, b30) atau nama kolom', () => {
  const salah = [];
  const jalan = (o, r, f) => { if (Array.isArray(o)) o.forEach((x) => jalan(x, r, f)); else if (o && typeof o === 'object') for (const [k, v] of Object.entries(o)) { if (k === 'sumber') continue; if ((k === 'id' || k === 'en') && typeof v === 'string' && / /.test(v)) { if (r?.test(v) || /\b[a-z]+_[a-z_]+\b/.test(v)) salah.push(`${f}: ${v.slice(0, 120)}`); } else jalan(v, r, f); } };
  for (const m of ['potensi', 'uruguay', 'kajian_program', 'penerapan']) for (const n of fs.readdirSync(new URL('../public/data/' + m, import.meta.url))) {
    const d = baca(`${m}/${n}`), k = Object.keys(d.sumber ?? {}).map((x) => x.split('.').at(-1)).filter((x) => /^[a-z]+\d+$/.test(x));
    jalan(d, k.length ? new RegExp(`(?<![\\w.])(${[...new Set(k)].join('|')})(?!\\w)`) : null, `${m}/${n}`);
  }
  assert.deepEqual(salah, []);
});
