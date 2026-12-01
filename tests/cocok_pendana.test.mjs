import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { skorPendana, cocokkanPendana, keUsd } from '../public/inti/cocok_pendana.js';

// Fixture ALGORITMA §3 (fiktif, hanya untuk uji).
const KURS = 18150, T = '2026-12-01';
const D = { teknologi: 'surya', provinsi: '32', status: 'rencana', jenis: 'utang', jumlah: 150_000_000_000, mata_uang: 'IDR' };
const X = { id: 'x', nama: 'Pendana X', teknologi: ['surya', 'bayu'], instrumen: ['utang'], tiket_min_usd: 5e6, tiket_maks_usd: 20e6, wilayah: ['nasional'], tahap: ['rencana', 'konstruksi'], tanggal_periksa: '2026-11-01' };
const Y = { id: 'y', nama: 'Pendana Y', teknologi: ['surya'], instrumen: ['campuran'], tiket_min_usd: 10e6, tiket_maks_usd: 50e6, wilayah: ['nasional'], tahap: ['rencana'], tanggal_periksa: '2026-11-01' };
const Z = { id: 'z', nama: 'Pendana Z', teknologi: ['bayu'], instrumen: ['utang'], wilayah: ['nasional'], tahap: ['rencana'] };
const op = { kurs: KURS, T };

test('fixture: X 1,0000; Y 0,8653 (instrumen 0,5, tiket 0,8264); Z tidak tampil', () => {
  assert.equal(Math.round(keUsd(D.jumlah, 'IDR', KURS)), 8264463);
  assert.equal(skorPendana(X, D, op).skor, 1);
  const y = skorPendana(Y, D, op);
  assert.equal(y.skor, 0.8653);
  assert.equal(y.komponen.instrumen, 0.5);
  assert.equal(Math.round(y.komponen.tiket * 1e4) / 1e4, 0.8264);
  assert.equal(skorPendana(Z, D, op), null);
  assert.deepEqual(cocokkanPendana([Z, Y, X], D, op).map((r) => [r.id, r.skor]), [['x', 1], ['y', 0.8653]]);
});

test('gerbang keras: tenggat lewat dikeluarkan, hari tenggat sendiri masih boleh', () => {
  assert.equal(skorPendana({ ...X, tenggat: '2026-11-30' }, D, op), null);
  assert.equal(skorPendana({ ...X, tenggat: '2026-12-01' }, D, op).skor, 1);
});

test('kurang dari tiga komponen = tak dinilai, tidak tampil', () => {
  const s = { id: 's', nama: 'S', teknologi: ['surya'], instrumen: ['utang'] };
  const h = skorPendana(s, D, op);
  assert.equal(h.dinilai, false); assert.equal(h.skor, null);
  assert.deepEqual(cocokkanPendana([s], D, op), []);
  assert.equal(skorPendana({ ...s, wilayah: ['nasional'] }, D, op).dinilai, true);
});

test('kurs hilang mengeluarkan komponen tiket; USD tidak butuh kurs; mata uang lain tak dikonversi', () => {
  assert.equal(skorPendana(X, D, { T }).komponen.tiket, null);
  assert.equal(skorPendana(X, D, { T }).skor, 1);
  assert.equal(skorPendana(X, { ...D, jumlah: 8e6, mata_uang: 'USD' }, { T }).komponen.tiket, 1);
  assert.equal(keUsd(100, 'EUR', KURS), null);
  assert.equal(skorPendana(X, { ...D, jumlah: 40e6, mata_uang: 'USD' }, { T }).komponen.tiket, 0.5);
});

test('instrumen tak cocok = 0; instrumen kosong dikeluarkan', () => {
  assert.equal(skorPendana({ ...X, instrumen: ['hibah'] }, D, op).komponen.instrumen, 0);
  assert.equal(skorPendana({ ...X, instrumen: [] }, D, op).komponen.instrumen, null);
});

test('urutan: skor, lalu tanggal periksa terbaru, lalu nama; maksimum 10', () => {
  const mk = (id, tgl) => ({ ...X, id, nama: id, tanggal_periksa: tgl });
  const r = cocokkanPendana([mk('b', '2026-10-01'), mk('a', '2026-10-01'), mk('c', '2026-11-01')], D, op);
  assert.deepEqual(r.map((e) => e.id), ['c', 'a', 'b']);
  const banyak = Array.from({ length: 15 }, (_, i) => mk('p' + String(i).padStart(2, '0'), '2026-10-01'));
  assert.equal(cocokkanPendana(banyak, D, op).length, 10);
});

test('label tetap bukan rekomendasi ada di potret profil (teks layar lewat i18n, bukan di inti)', () => {
  const profil = JSON.parse(fs.readFileSync(new URL('../public/data/pendana_profil.json', import.meta.url), 'utf8'));
  assert.match(profil.label, /bukan rekomendasi/);
});

// G45-1005 bagian tanpa layar: gerbang keras dan pendana non-proyek diuji atas data terbit.
test('data terbit: teknologi tak cocok tak pernah muncul; kredit karbon, insentif fiskal, dana riset tak pernah jadi pendana', () => {
  const profil = JSON.parse(fs.readFileSync(new URL('../public/data/pendana_profil.json', import.meta.url), 'utf8'));
  assert.ok(profil.baris.length > 0, 'penjaga hijau-kosong');
  for (const tek of ['surya', 'bayu', 'hidro', 'panas-bumi', 'bioenergi', 'penyimpanan']) {
    const r = cocokkanPendana(profil.baris, { teknologi: tek, provinsi: 'Jawa Barat', status: 'rencana', jenis: 'utang', jumlah: 1e7, mata_uang: 'USD' }, { T: profil.dibangun_pada });
    for (const h of r) assert.ok(profil.baris.find((p) => p.id === h.id).teknologi.includes(tek), h.id + ' tak punya ' + tek);
  }
  const instr = new Set(profil.baris.flatMap((p) => p.instrumen ?? []));
  for (const i of instr) assert.ok(['ekuitas', 'utang', 'hibah', 'campuran'].includes(i), i);
  assert.deepEqual(cocokkanPendana(profil.baris, { teknologi: 'tidak-ada', status: 'rencana', jenis: 'utang', jumlah: 1, mata_uang: 'USD' }), []);
});
