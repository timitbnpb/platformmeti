// public/data/radar_kabupaten.json: 514 kabupaten/kota, skor dihitung ulang dari norma + bobot (radar_rumus.js), komponen kosong dikeluarkan, kamus i18n lengkap.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { bangun, daftarKabkota, pisah } from '../scripts/pipa/radar_kabupaten.mjs';
import { skorTek, komponen, skor, minmaks, gabungTitik, buktiKomponen, BOBOT_SEMUA, BOBOT_TEK, TEK, MIN_SEMUA } from '../public/radar_rumus.js';

const baca = (n) => JSON.parse(fs.readFileSync(new URL(`../public/data/${n}.json`, import.meta.url), 'utf8'));
const UTAMA = baca('radar_kabupaten'), TITIK = baca('radar_titik'), D = gabungTitik(UTAMA, TITIK);
const ID = JSON.parse(fs.readFileSync(new URL('../public/i18n/id.json', import.meta.url), 'utf8'));
const EN = JSON.parse(fs.readFileSync(new URL('../public/i18n/en.json', import.meta.url), 'utf8'));

test('berkas sama dengan hasil bangun() (tak ada suntingan tangan)', () => { const p = JSON.parse(JSON.stringify(pisah(bangun()))); assert.deepEqual(p.utama, UTAMA); assert.deepEqual(p.titik, TITIK); });
test('514 kabupaten/kota unik, tiap provinsi dikenal peluang.json (38 provinsi)', () => {
  assert.equal(D.baris.length, 514);
  assert.equal(new Set(D.baris.map((b) => b.kode)).size, 514);
  assert.equal(Object.keys(D.provinsi).length, 38);
  for (const b of D.baris) assert.ok(D.provinsi[b.prov], `${b.nama}: provinsi ${b.prov}`);
  assert.equal(D.baris.filter((b) => b.nama === 'Kota Batam').length, 1);
  assert.deepEqual(daftarKabkota().map((k) => k.kode), D.baris.map((b) => b.kode));
});
test('Papua dipetakan ke provinsi berlaku (jumlah per provinsi sesuai pemekaran 2022)', () => {
  const n = (p) => D.baris.filter((b) => b.prov === p).length;
  assert.deepEqual(['91', '92', '93', '94', '95', '96'].map(n), [9, 7, 4, 8, 8, 6]);
});
test('skor 0-100 dan sama dengan perhitungan ulang dari norma', () => {
  for (const b of D.baris) {
    const ulang = skorTek('semua', D.provinsi[b.prov].norma, b.kab_norma).skor;
    assert.equal(b.skor, ulang, b.nama);
    assert.ok(b.skor >= 0 && b.skor <= 100, b.nama);
    for (const k of TEK) assert.equal(b.skor_tek[k], skorTek(k, D.provinsi[b.prov].norma, b.kab_norma).skor);
  }
});
test('bobot dihitung ulang saat komponen kosong: jumlah bobot efektif = 1, minimal 3 komponen', () => {
  const pn = { pvout: 1, bpp: 0.5, harga: null, akses: null, celah: { semua: 0 } };
  const h = skor(komponen('semua', pn, null), BOBOT_SEMUA);
  assert.equal(Object.keys(h.bobot).length, 3);
  assert.ok(Math.abs(Object.values(h.bobot).reduce((a, b) => a + b, 0) - 1) < 1e-9);
  assert.equal(skor(komponen('semua', { pvout: 1, bpp: 1 }, null), BOBOT_SEMUA).skor, null); /* 2 komponen: tak dinilai */
  assert.equal(Math.round(Object.values(BOBOT_SEMUA).reduce((a, b) => a + b, 0) * 100), 100);
  assert.equal(Math.round(Object.values(BOBOT_TEK).reduce((a, b) => a + b, 0) * 100), 100);
});
test('minmaks: semua sama jadi 0,5; null tetap null', () => { assert.deepEqual(minmaks([2, 2]), [0.5, 0.5]); assert.deepEqual(minmaks([0, null, 10]), [0, null, 1]); });
test('provinsi dengan potensi RUEN belum dipisah tak dinilai (tanpa melambung dari data separuh)', () => {
  const tanpa = D.baris.filter((b) => b.skor === null);
  assert.ok(tanpa.length > 0 && tanpa.every((b) => D.provinsi[b.prov].mentah.celah.semua === null));
  assert.equal(MIN_SEMUA, 5);
  assert.ok(D.baris.every((b) => b.skor === null || b.skor <= 100));
});
test('kabupaten dengan bukti tingkat kabupaten membawa angka mentah dan norma', () => {
  const pk = D.baris.filter((b) => b.dasar === 'provinsi+kabupaten');
  assert.ok(pk.length > 50);
  for (const b of pk) { assert.ok(b.kab && b.kab_norma, b.nama); assert.ok(b.kab.proyek_mw >= 0); }
  for (const b of D.baris.filter((x) => x.dasar === 'provinsi')) assert.ok(!b.kab);
});
test('data jujur: celah tercatat, tingkat bukti hipotesis, tanpa em dash', () => {
  assert.ok(D.celah.length >= 4); assert.equal(D.tingkat_bukti, 'hipotesis'); assert.doesNotMatch(JSON.stringify(D), /[—–·]/);
  for (const s of D.sumber) assert.ok(s.judul && s.tanggal);
});
test('kamus rd2.* id dan en setara, tanpa nilai kosong, tanpa panah teks', () => {
  const a = Object.keys(ID).filter((k) => k.startsWith('rd2.')), b = Object.keys(EN).filter((k) => k.startsWith('rd2.'));
  assert.deepEqual(a, b); assert.ok(a.length > 100);
  for (const k of a) { assert.ok(ID[k] && EN[k], k); assert.doesNotMatch(ID[k] + EN[k], /[—–→←]|->/, k); }
});
test('kunci i18n dinamis radar ada semua', () => {
  const ada = (k) => assert.ok(ID[k] && EN[k], k);
  for (const k of ['pvout', 'celah', 'sumber', 'bpp', 'harga', 'akses', 'pasar', 'amdal', 'perda']) ada('rd2.k.' + k);
  for (const k of ['t', 's', 'r', 'kab', 'prov']) ada('rd2.tingkat.' + k);
  for (const k of ['p', 'pk', 'p.i', 'pk.i']) ada('rd2.dasar.' + k);
  for (const i of [1, 2, 3, 4]) { ada('rd2.celah.' + i); ada('rd2.d.celah.' + i); }
  for (const i of [1, 2, 3, 4, 5, 6]) ada('rd2.d.r' + i);
  for (const k of ['t', 's', 'r']) ada('rd2.d.prio.' + k);
  for (const k of ['rendah', 'dasar', 'tinggi']) ada('rd2.d.sk.' + k);
  for (const k of ['pangsa', 'liter', 'bpp', 'pvout']) ada('rd2.d.b.' + k);
  ada('nav.radar');
});

test('angin per titik masuk skor bayu saja, tiap baris punya titik di dalam Indonesia', () => {
  const pn = { pvout: 0.2, bpp: 0.5, harga: 0.5, akses: 0.5, celah: { semua: 0.5, bayu: 0.4, surya: 0.6, hidro: 0.5 } };
  assert.equal(komponen('bayu', pn, { angin: 1 }).sumber, 0.7);
  assert.equal(komponen('bayu', pn, {}).sumber, 0.4);
  assert.equal(komponen('surya', pn, { angin: 1 }).sumber, 0.4);
  assert.equal(komponen('hidro', pn, { angin: 1 }).sumber, 0.5);
  assert.equal(komponen('bayu', { celah: {} }, {}).sumber, null); // tanpa angin dan celah: ditolak, bukan nol
  const sah = (b) => Array.isArray(b.titik) && b.titik[0] >= -11.5 && b.titik[0] <= 6.5 && b.titik[1] >= 94 && b.titik[1] <= 141.5;
  assert.ok(D.baris.every((b) => sah(b) && Number.isFinite(b.angin) && Number.isFinite(b.kab_norma.angin)));
  assert.ok(!sah({ titik: [120, -3] }) && !sah({ titik: null }));
});
test('rincian: komponen berpoin tidak pernah tanpa nilai (bayu: angin m/s tampil, bertingkat kabupaten)', () => {
  const kosong = (tek, b, bk = buktiKomponen(tek, D.provinsi[b.prov].mentah, b)) => Object.keys(skor(komponen(tek, D.provinsi[b.prov].norma, b.kab_norma), tek === 'semua' ? BOBOT_SEMUA : BOBOT_TEK).bobot).filter((id) => !bk[id].v.length);
  for (const b of D.baris) for (const tek of ['semua', ...TEK]) assert.deepEqual(kosong(tek, b), [], `${b.nama} ${tek}`);
  const b = D.baris.find((x) => x.nama === 'Kabupaten Lanny Jaya'), s = buktiKomponen('bayu', D.provinsi[b.prov].mentah, b).sumber;
  assert.equal(s.v[0][0], 'angin'); assert.ok(s.kab);
  assert.deepEqual(kosong('bayu', b, buktiKomponen('bayu', D.provinsi[b.prov].mentah, { ...b, angin: null, pvout: null })).includes('sumber'), D.provinsi[b.prov].mentah.celah.bayu === null); // tanpa angin, nilai yang dibuang tertangkap
  assert.ok(!UTAMA.baris.some((x) => 'titik' in x || 'angin' in x || 'angin' in x.kab_norma), 'titik dan angin hanya di radar_titik.json');
});
