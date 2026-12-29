// Daftar /data menggabungkan folder berkas sejenis (rekomendasi 135).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { gabungFolder } from '../public/data_unduh.js';

test('laporan/ dan rapor/ jadi satu entri; berkas lain dan folder lain tidak digabung', () => {
  const b = (berkas, o) => ({ berkas, tema: 'data', baris: 2, ukuran: 10, dibangun: '2026-12-01', halaman: ['data'], ...o });
  const h = gabungFolder([b('angin.json'), b('topik/surya.json'), b('laporan/a.json'), b('laporan/b.json', { dibangun: '2026-12-09', halaman: ['pustaka'] }), b('rapor/11.json')]);
  assert.deepEqual(h.map((x) => x.berkas), ['angin.json', 'topik/surya.json', 'laporan/', 'rapor/']);
  const l = h[2];
  assert.deepEqual([l.anggota.length, l.baris, l.ukuran, l.dibangun, l.halaman], [2, 4, 20, '2026-12-09', ['data', 'pustaka']]);
});

test('katalog nyata: daftar awal jauh lebih pendek, tidak ada berkas hilang', () => {
  const k = JSON.parse(fs.readFileSync('public/data/katalog_data.json', 'utf8')).berkas;
  const h = gabungFolder(k);
  assert.equal(h.reduce((s, x) => s + (x.anggota?.length ?? 1), 0), k.length);
  assert.ok(h.length < k.length - 400);
});
