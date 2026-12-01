import test from 'node:test';
import assert from 'node:assert/strict';
import { rekonsiliasi, normalisasi, pilihRujukan, cekCakupan, cakupanRegistri } from '../public/inti/rekon_rumus.js';

const s = (id, nilai, extra = {}) => ({ id, nilai, satuan: 'MW', tahun_data: 2024, tanggal_data: '2024-12-31', tingkat_bukti: 'resmi', definisi: {}, ...extra });
const b = (...sumber) => ({ id: 'x', sumber });
const rel = (...nilai) => rekonsiliasi(b(...nilai.map((v, i) => s('s' + i, v))));

test('fixture ALGORITMA §1: selaras, kecil, besar', () => {
  const a = rel(100, 101.5); assert.equal(a.kelas, 'selaras'); assert.equal(a.selisih_rel, 0.0149); assert.equal(a.median, 100.75);
  const k = rel(100, 108); assert.equal(k.kelas, 'kecil'); assert.equal(k.selisih_rel, 0.0769); assert.equal(k.median, 104);
  const g = rel(100, 104, 130); assert.equal(g.kelas, 'besar'); assert.equal(g.selisih_rel, 0.2885); assert.equal(g.belum_dijelaskan, true);
});

test('sebab cakupan: [100, 130] dengan definisi.cakupan beda = besar, sebab cakupan', () => {
  const r = rekonsiliasi(b(s('a', 100, { definisi: { cakupan: 'on-grid' } }), s('b', 130, { definisi: { cakupan: 'on-grid dan off-grid' } })));
  assert.equal(r.kelas, 'besar'); assert.deepEqual(r.sebab, ['cakupan']); assert.equal(r.belum_dijelaskan, false);
});

test('sebab lain: sistem, tanggal, metode, pembulatan, revisi; bidang kosong bukan beda', () => {
  const r = rekonsiliasi(b(s('a', 100, { definisi: { sistem: 'PLN', metode: 'm1' }, tanggal_data: '2024-06-30' }), s('b', 130, { definisi: { sistem: 'semua', metode: 'm2' } })));
  assert.deepEqual(r.sebab, ['sistem', 'tanggal', 'metode']);
  assert.deepEqual(rekonsiliasi(b(s('a', 100, { definisi: { cakupan: 'x' } }), s('b', 130))).sebab, [], 'sisi kosong tidak dihitung beda');
  assert.deepEqual(rekonsiliasi(b(s('a', 1000), s('b', 1001))).sebab, [], 'selaras tidak diberi sebab');
  assert.deepEqual(rekonsiliasi(b(s('a', 1), s('b', 1.5))).sebab, ['pembulatan'], 'selisih < 1 satuan, kelas besar');
  assert.deepEqual(rekonsiliasi(b(s('a', 100), s('b', 130, { revisi_dari: 'a' }))).sebab, ['revisi']);
});

test('beda tahun: selisih > 1 tahun dipisah; sumber utama tunggal = beda_tahun', () => {
  const r = rekonsiliasi(b(s('a', 100), s('b', 101, { tahun_data: 2025 }), s('c', 300, { tahun_data: 2019 })));
  assert.equal(r.kelas, 'selaras'); assert.deepEqual(r.beda_tahun, ['c']); assert.equal(r.n, 2);
  const x = rekonsiliasi(b(s('a', 100), s('c', 300, { tahun_data: 2019 })));
  assert.equal(x.kelas, 'beda_tahun'); assert.deepEqual(x.beda_tahun, ['c']);
  assert.ok(x.selisih_rel === null);
});

test('satuan: GW dan MW disatukan; MWp dan MWac tak sebanding; IDR butuh kurs', () => {
  assert.equal(rekonsiliasi(b(s('a', 940.97), s('b', 0.94, { satuan: 'GW' }))).kelas, 'selaras');
  assert.equal(rekonsiliasi(b(s('a', 100, { satuan: 'MWp' }), s('b', 100, { satuan: 'MWac' }))).kelas, 'tak_sebanding');
  assert.equal(rekonsiliasi(b(s('a', 100), s('b', 100, { satuan: 'MWp' }))).kelas, 'tak_sebanding');
  assert.equal(normalisasi(1, 'TWh').nilai, 1e9);
  assert.equal(normalisasi(1, 'GWh').nilai, 1e6);
  assert.equal(normalisasi(1815, 'IDR'), null);
  assert.equal(normalisasi(18150, 'IDR', { usd_idr: 18150 }).nilai, 1);
  const tk = rekonsiliasi(b(s('a', 1, { satuan: 'USD' }), s('b', 18150, { satuan: 'IDR' })));
  assert.equal(tk.kelas, 'tak_sebanding', 'tanpa kurs tidak dibandingkan'); assert.deepEqual(tk.tanpa_kurs, ['b']);
  assert.equal(rekonsiliasi(b(s('a', 1, { satuan: 'USD' }), s('b', 18150, { satuan: 'IDR' })), { kurs: { usd_idr: 18150 } }).kelas, 'selaras');
});

test('satu sumber ditandai; angka sama = selaras; median nol aman', () => {
  const r = rekonsiliasi(b(s('a', 5)));
  assert.equal(r.kelas, 'satu_sumber'); assert.equal(r.satu_sumber, true); assert.equal(r.rujukan, 'a');
  assert.equal(rel(0, 0).kelas, 'selaras');
  assert.equal(rel(0, 5).kelas, 'besar');
});

test('rujukan: tingkat bukti lalu tanggal; tidak dirata-rata; putusan menimpa dengan alasan', () => {
  const x = [s('a', 1, { tingkat_bukti: 'kajian', tanggal_data: '2025-01-01' }), s('b', 2, { tingkat_bukti: 'resmi', tanggal_data: '2024-01-01' }), s('c', 3, { tingkat_bukti: 'resmi', tanggal_data: '2024-12-31' })];
  const p = pilihRujukan(x);
  assert.equal(p.rujukan.id, 'c'); assert.deepEqual(p.kalah.map((k) => k.id), ['b', 'a']); assert.equal(p.dasar, 'bukti');
  assert.equal(pilihRujukan(x, { sumber_id: 'a', alasan: 'metodenya lebih sesuai' }).rujukan.id, 'a');
  assert.equal(pilihRujukan(x, { sumber_id: 'a', alasan: ' ' }).rujukan.id, 'c', 'tanpa alasan putusan diabaikan');
  assert.equal(pilihRujukan(x, { sumber_id: 'zzz', alasan: 'x' }).rujukan.id, 'c', 'putusan ke sumber tak ada diabaikan');
  assert.equal(rekonsiliasi(b(s('a', 100), s('b', 130)), { putusan: { sumber_id: 'b', alasan: 'lebih baru' } }).rujukan, 'b');
});

test('cakupan: terlacak melebihi nasional melanggar; cakupan registri', () => {
  assert.deepEqual(cekCakupan(1056.3, 1493.97), { melebihi: false, persen: 70.7 });
  assert.equal(cekCakupan(2000, 1493.97).melebihi, true);
  assert.equal(cekCakupan(5, 0).persen, null);
  assert.equal(cakupanRegistri([b(s('a', 1), s('b', 1)), b(s('a', 1))]), 50);
  assert.equal(cakupanRegistri([]), null);
});
