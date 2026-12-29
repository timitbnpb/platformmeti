// Potongan data layar (scripts/pipa/potong_data.mjs): berkas terbit sama dengan keluaran skrip, tidak ada butir hilang,
// dan rumus ember di layar (public/jr_kj.js) sama dengan rumus pipa. Tanpa ini potongan basi atau id tak ketemu lolos diam-diam.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { bangun, potongHukum, potongIstilah, potongKembaran, emberFakta, PER, DIR } from '../scripts/pipa/potong_data.mjs';

const DATA = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../public/data');
const baca = (f) => JSON.parse(fs.readFileSync(path.join(DATA, f), 'utf-8'));
const o = bangun();

test('penjaga: sumber ada dan potongan tidak kosong', () => {
  assert.ok(Object.keys(o).length >= 40, `hanya ${Object.keys(o).length} potongan: sumber belum dibangun?`);
});

test('berkas terbit sama dengan keluaran potong_data.mjs, tanpa potongan basi', () => {
  for (const [k, v] of Object.entries(o)) assert.ok(fs.existsSync(path.join(DATA, k)) && fs.readFileSync(path.join(DATA, k), 'utf-8') === v, `${k} basi: jalankan node scripts/pipa/potong_data.mjs`);
  const ada = DIR.flatMap((d) => fs.readdirSync(path.join(DATA, d)).map((n) => d + '/' + n));
  assert.deepEqual(ada.sort(), Object.keys(o).filter((k) => k.includes('/')).sort());
});

test('deterministik: dua kali bangun sama persis', () => assert.deepEqual(bangun(), o));

test('tiap potongan di bawah 1,5 MB (sebagian besar jauh lebih kecil)', () => {
  for (const [k, v] of Object.entries(o)) assert.ok(Buffer.byteLength(v) < 1.5e6, k);
  const n = Object.entries(o).filter(([k]) => /\/(p-\d+|(gi|jl|rs)-.)\.json$/.test(k)).map(([, v]) => Buffer.byteLength(v));
  assert.ok(Math.max(...n) < 200e3, `potongan kartu terbesar ${Math.max(...n)} B`);
});

test('istilah: indeks + potongan dirakit ulang sama dengan istilah.json', () => {
  const d = baca('istilah.json'), ix = baca('istilah/indeks.json');
  assert.equal(ix.per, PER); assert.equal(ix.istilah.length, d.istilah.length);
  const rakit = ix.istilah.map((x, i) => ({ panjang: '', resmi: false, ...x, ...baca(`istilah/p-${Math.floor(i / PER)}.json`)[i % PER] }));
  const urut = (x) => JSON.stringify(Object.keys(x).sort().map((k) => [k, x[k]]));
  assert.deepEqual(rakit.map(urut), d.istilah.map(urut));
  assert.equal(ix.n_topik, new Set(d.istilah.flatMap((x) => x.sumber.filter((s) => s.jenis === 'topik').map((s) => s.ref))).size);
});

test('potongIstilah: batas potongan tepat (PER dan PER + 1 butir)', () => {
  const butir = (n) => Array.from({ length: n }, (_, i) => ({ id: 'a' + i, nama: 'A' + i, panjang: '', alias: [], arti: { id: 'x', en: 'y' }, kat: 'teknis', resmi: false, sumber: [], terkait: [] }));
  assert.deepEqual(Object.keys(potongIstilah({ istilah: butir(PER) })), ['istilah/indeks.json', 'istilah/p-0.json']);
  const p = potongIstilah({ istilah: butir(PER + 1) });
  assert.equal(p['istilah/p-1.json'].length, 1);
});

test('kembaran: tiap id fakta dan pb_rinci ada di ember yang ditunjuk rumus, isinya sama; inti = dasar + jl', () => {
  const f = baca('kembaran/objek-fakta.json'), inti = baca('kembaran/objek-inti.json'), ember = new Map();
  const dari = (id) => { const e = emberFakta(id); assert.match(e, /^[a-z]+(-[a-z0-9])?$/, id); return ember.get(e) ?? ember.set(e, baca(`kembaran/fakta/${e}.json`)).get(e); };
  for (const [id, v] of Object.entries(f.fakta)) assert.deepEqual(dari(id).fakta[id], v, id);
  for (const [id, v] of Object.entries(f.pb_rinci)) assert.deepEqual(dari(id).pb_rinci[id], v, id);
  assert.equal([...ember.values()].reduce((n, b) => n + Object.keys(b.fakta).length, 0), Object.keys(f.fakta).length);
  assert.deepEqual({ ...baca('kembaran/inti/dasar.json'), ...baca('kembaran/inti/jl.json') }, inti);
  assert.ok(!('jl' in baca('kembaran/inti/dasar.json')));
});

test('potongKembaran: jenis kecil satu berkas, jenis besar per karakter terakhir id (huruf kecil)', () => {
  const p = potongKembaran({ op: [], jl: [] }, { fakta: { op_a: [1], gi_w12: [2], rs_X: [3] }, pb_rinci: { pb_1: { pemilik: 'x' } } });
  assert.deepEqual(Object.keys(p).sort(), ['kembaran/fakta/gi-2.json', 'kembaran/fakta/op.json', 'kembaran/fakta/pb.json', 'kembaran/fakta/rs-x.json', 'kembaran/inti/dasar.json', 'kembaran/inti/jl.json']);
  assert.deepEqual(p['kembaran/fakta/pb.json'], { fakta: {}, pb_rinci: { pb_1: { pemilik: 'x' } } });
});

test('rumus ember di layar (public/jr_kj.js) sama dengan pipa', () => {
  const s = fs.readFileSync(path.join(DATA, '../jr_kj.js'), 'utf-8'), m = s.match(/export const emberFakta = (\(id\) => \{[^\n]+\});\n/);
  assert.ok(m, 'emberFakta tidak ditemukan di jr_kj.js');
  const layar = new Function('return ' + m[1])();
  for (const id of [...Object.keys(baca('kembaran/objek-fakta.json').fakta), 'rs_ABC', 'op_x']) assert.equal(layar(id), emberFakta(id), id);
});

test('layar tidak lagi mengunduh berkas utuh', () => {
  const s = ['istilah.js', 'jr_kj.js', 'jr_peta.js', 'jr_bauran.js', 'jr_ontologi.js'].map((f) => fs.readFileSync(path.join(DATA, '..', f), 'utf-8')).join('\n');
  for (const f of ['"istilah.json"', 'objek-inti.json"', 'objek-fakta.json"']) assert.ok(!s.includes(f), f);
});

test('hukum: indeks memuat tiap naskah katalog, berurutan, dengan kolom yang dipakai layar; hasil cari dan cek "mengubah" sama', () => {
  const k = baca('hukum/katalog.json'), ix = baca('hukum_indeks.json');
  // sama dengan saringan daftarDok di hukum_isi.js
  const cari = (dok, q) => dok.filter((d) => `${d.judul} ${d.singkatan} ${d.nomor ?? ''}/${d.tahun ?? ''} ${d.id}`.toLowerCase().includes(q)).map((d) => d.id);
  for (const q of ['', 'energi', 'uu 30/2009', '2026', 'tidak-ada-xyz']) assert.deepEqual(cari(ix.dok, q), cari(k.dok, q), q);
  for (const [i, d] of ix.dok.entries()) for (const [kol, v] of Object.entries(d)) assert.deepEqual(v, k.dok[i][kol], `${d.id}.${kol}`);
  const layar = fs.readFileSync(new URL('../public/hukum_isi.js', import.meta.url), 'utf-8') + fs.readFileSync(new URL('../public/banding_hukum.js', import.meta.url), 'utf-8');
  assert.ok(!layar.includes('hukum/katalog.json'), 'layar tidak boleh mengunduh katalog utuh');
  assert.ok(ix.ubah.length > 0 && ix.ubah.every(([a, b]) => k.relasi.some((r) => r.dari === a && r.ke === b && r.jenis === 'mengubah')));
  const p = potongHukum({ dok: [{ id: 'a' }, { id: 'b' }], relasi: [{ dari: 'a', ke: 'b', jenis: 'mencabut' }, { dari: 'b', ke: 'luar', jenis: 'mengubah' }] });
  assert.deepEqual(p['hukum_indeks.json'].ubah, [], 'relasi lain jenis dan ke luar katalog tidak ikut');
});
