import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { bangun, hitungBaris, MAKS_BUTIR } from '../scripts/pipa/apa_baru.mjs';

const p = (berkas, dibangun_pada, baris) => ({ berkas, dibangun_pada, baris });
const awal = [p('a.json', '2026-11-01', 10), p('b.json', '2026-11-01', 5), p('c.json', null, 3)];

test('jalan pertama hanya garis dasar: tanpa butir karangan', () => {
  const d = bangun({ potret: awal });
  assert.deepEqual(d.butir, []); assert.equal(d.meta.jumlah_potret, 3);
  assert.deepEqual(d.ringkas['a.json'], ['2026-11-01', 10]);
});

test('satu butir per potret yang berubah, dengan jumlah baris sebelum dan sesudah; yang tak berubah tidak muncul', () => {
  const d0 = bangun({ potret: awal });
  const d1 = bangun({ potret: [p('a.json', '2026-11-05', 12), p('b.json', '2026-11-01', 5), p('c.json', null, 3), p('d.json', '2026-11-04', 7)], judul: { 'a.json': { id: 'Judul A', en: 'Title A' } }, halaman: { 'a.json': 'a' }, sebelumnya: d0 });
  assert.deepEqual(d1.butir.map((b) => b.berkas), ['a.json', 'd.json']);
  const a = d1.butir[0];
  assert.deepEqual([a.baris, a.baris_sebelumnya, a.selisih, a.baru, a.tanggal, a.halaman], [12, 10, 2, false, '2026-11-05', '/a']);
  assert.equal(a.judul.id, 'Judul A');
  const dd = d1.butir[1];
  assert.deepEqual([dd.baru, dd.baris_sebelumnya, dd.selisih], [true, null, null]);
  assert.equal(dd.judul.id, 'D', 'judul bawaan dari nama berkas');
});

test('jalan ulang pada masukan sama = byte sama; butir dibatasi', () => {
  const d0 = bangun({ potret: awal });
  const sekarang = [p('a.json', '2026-11-05', 12), ...awal.slice(1)];
  const d1 = bangun({ potret: sekarang, sebelumnya: d0 });
  assert.equal(JSON.stringify(bangun({ potret: sekarang, sebelumnya: d1 })), JSON.stringify(d1));
  assert.equal(JSON.stringify(bangun({ potret: sekarang, sebelumnya: d0 })), JSON.stringify(bangun({ potret: sekarang, sebelumnya: d0 })));
  const banyak = Array.from({ length: MAKS_BUTIR + 20 }, (_, i) => p(`f${String(i).padStart(3, '0')}.json`, '2026-11-02', 1));
  const b0 = bangun({ potret: banyak }), b1 = bangun({ potret: banyak.map((x) => ({ ...x, baris: 2 })), sebelumnya: b0 });
  assert.equal(b1.butir.length, MAKS_BUTIR);
});

test('hitungBaris: jumlah, baris, larik terpanjang, larik langsung', () => {
  assert.equal(hitungBaris({ jumlah: 7, baris: [1] }), 7); assert.equal(hitungBaris({ baris: [1, 2] }), 2);
  assert.equal(hitungBaris({ x: [1], y: [1, 2, 3] }), 3); assert.equal(hitungBaris([1, 2]), 2); assert.equal(hitungBaris('x'), null);
});

test('tanpa jaringan, jam, D1, git; terdaftar di rangkai; potret terbit berbentuk benar', () => {
  const src = fs.readFileSync(new URL('../scripts/pipa/apa_baru.mjs', import.meta.url), 'utf8');
  assert.doesNotMatch(src, /fetch\(|Date\.now|new Date\(|wrangler|d1 |execFile|child_process/);
  assert.match(fs.readFileSync(new URL('../data/rangkai.json', import.meta.url), 'utf8'), /scripts\/pipa\/apa_baru\.mjs/);
  const t = JSON.parse(fs.readFileSync(new URL('../public/data/apa_baru_data.json', import.meta.url), 'utf8'));
  assert.equal(t.lapis, 'publik'); assert.ok(Object.keys(t.ringkas).length > 100);
  assert.ok(t.butir.length <= MAKS_BUTIR);
});
