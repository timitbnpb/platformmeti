// organisasi_ringkas.json (potong_data.mjs): bidang yang dirender layar tidak hilang, bidang berat tidak ikut, dan halaman topik tidak kembali mengunduh berkas utuh.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { potongRingkas } from '../scripts/pipa/potong_data.mjs';

const j = (f) => JSON.parse(fs.readFileSync(new URL('../public/data/' + f, import.meta.url), 'utf-8'));

test('potongRingkas: hanya bidang layar; kosong tidak ditulis', () => {
  const [a, b] = potongRingkas({ baris: [{ id: 'a', nama: 'A', logo: '/img/a.png', singkatan: 'AA', nama_lain: ['A1'], kategori: { kode: 'k', label: 'K' }, profil: 'x', sumber: [1] }, { id: 'b', nama: 'B', logo: null, nama_lain: [] }] })['organisasi_ringkas.json'].baris;
  assert.deepEqual(a, { id: 'a', nama: 'A', nama_lain: ['A1'], singkatan: 'AA', logo: '/img/a.png', kategori: { kode: 'k', label: 'K' } });
  assert.deepEqual(b, { id: 'b', nama: 'B' });
});

test('tiap organisasi ada dengan nama, logo, kategori, kepakaran, peran rantai, dan negara yang sama', () => {
  const r = new Map(j('organisasi_ringkas.json').baris.map((o) => [o.id, o])), u = j('organisasi.json').baris;
  assert.equal(r.size, u.length);
  for (const o of u) { const x = r.get(o.id); const p = (y) => [y?.nama, y?.logo || null, y?.kategori?.label, y?.kategori?.kode, y?.kepakaran || [], y?.peran_rantai || [], y?.internasional?.negara || null]; assert.deepEqual(p(x), p(o), o.id); }
});

test('halaman topik memuat potongan, bukan berkas utuh', () => {
  for (const f of [...'ang bio gsj h2 hdr nkl pbm swe sy tpl rg3 jr'.split(' ').map((p) => p + '_umum'), 'topik_halaman']) {
    const s = fs.readFileSync(new URL(`../public/${f}.js`, import.meta.url), 'utf-8');
    assert.ok(s.includes('organisasi_ringkas.json"') && !/["/]organisasi\.json"/.test(s), f);
  }
  // /pasar-listrik-hijau tidak lagi memuat daftar lembaga sama sekali (tabel komitmen pindah ke /korporat)
  assert.doesNotMatch(fs.readFileSync(new URL('../public/pasar_hijau.js', import.meta.url), 'utf-8'), /organisasi(_ringkas)?\.json/);
});

test('tab ringkasan sepuluh modul energi memuat potongan (dulu 238 KB terkompresi per kunjungan)', () => {
  const s = fs.readFileSync(new URL('../public/tek_ringkasan.js', import.meta.url), 'utf-8');
  assert.ok(s.includes('"organisasi_ringkas"') && !s.includes('"organisasi"'));
});
