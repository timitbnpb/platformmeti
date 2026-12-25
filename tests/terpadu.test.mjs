// Sambungan antarprofil (public/inti/terpadu.js) dan potret tapak (scripts/pipa/terpadu.mjs).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { serupa, garisWaktu, rapor } from '../public/inti/terpadu.js';
import { bangun, km, tapak } from '../scripts/pipa/terpadu.mjs';

const P = (id, o = {}) => ({ id, tek: 'surya', mw: 100, prov: 'Bali', profil: true, ...o });

test('serupa: teknologi wajib sama, urut provinsi lalu ukuran, tanpa profil atau ragu dibuang', () => {
  const b = [P('a'), P('prov', { mw: 1000 }), P('dua'), P('ukuran', { prov: 'Aceh' }), P('lain', { tek: 'bayu' }), P('jauh', { prov: 'Aceh', mw: 900 }), P('x', { profil: false }), P('y', { ragu: true })];
  const h = serupa(b, 'a');
  assert.deepEqual(h.map((r) => r.id), ['dua', 'prov', 'ukuran']);
  assert.deepEqual(h[0].alasan, ['tek', 'prov', 'ukuran']);
  assert.deepEqual(serupa([P('a', { mw: null }), P('b', { mw: null })], 'a')[0].alasan, ['tek', 'prov']);
  assert.deepEqual(serupa(b, 'tak-ada'), []);
});

test('garis waktu: terbaru dulu, tanpa tanggal dibuang, kembar sekali', () => {
  const h = garisWaktu({
    berita: [{ terbit: '2026-03-02T01:00:00Z', judul: 'B', url: 'https://x' }, { terbit: '2026-03-02', judul: 'B' }, { judul: 'tanpa tanggal' }],
    regulasi: [{ id: 'r 1', tahun: 2025, judul: 'R' }], tahap: [{ tgl: 2030, judul: 'COD' }, { tgl: undefined, judul: 'kosong' }], agenda: [{ tanggal: '2026-04-01', judul: 'A' }],
  });
  assert.deepEqual(h.map((x) => [x.tgl, x.jenis]), [['2030', 'tahap'], ['2026-04-01', 'agenda'], ['2026-03-02', 'berita'], ['2025', 'regulasi']]);
  assert.equal(h.at(-1).url, '/regulasi?id=r%201');
});

test('rapor: hitung yang ada dan daftar yang kurang', () => {
  assert.deepEqual(rapor([{ k: 'a', ada: true }, { k: 'b', ada: false }]), { ada: 1, total: 2, kurang: [{ k: 'b', ada: false }] });
});

test('tapak: titik pusat provinsi tidak diberi jarak; gardu hanya di cakupan panen', () => {
  const bahan = { gardu: [{ nama: 'G', lat: 0, lng: 100, teg_kv: 150 }], cakupan: [[-1, 99, 1, 101]], kawasan: [{ nama: 'K', lat: 5, lng: 100 }], risiko: new Map(), potensi: new Map() };
  const p = (presisi, lat = 0) => ({ id: 'p', lokasi: { lat, lng: 100, presisi } });
  assert.deepEqual(tapak(p('provinsi'), null, bahan), { presisi: 'provinsi' });
  assert.deepEqual(tapak(p('titik_persis'), null, bahan).g, ['G', 0, 150]);
  assert.equal(tapak(p('kabupaten', 4), null, bahan).g, undefined);
  assert.ok(Math.abs(km({ lat: 0, lng: 0 }, { lat: 0, lng: 1 }) - 111.2) < 0.5);
});

test('potret terbit sama dengan keluaran skrip dan tetap kecil', () => {
  const teks = fs.readFileSync('public/data/terpadu.json', 'utf8');
  assert.deepEqual(JSON.parse(teks), bangun());
  assert.ok(teks.length < 150e3);
});

test('tautan Bandingkan memakai parameter yang dibaca /banding', async () => {
  const { bacaUrl } = await import('../public/banding_hitung.js');
  const berkas = ['public/inti/terpadu.js', 'public/p.js', 'public/o_ringkas.js', 'public/wilayah_profil.js'];
  const tautan = berkas.flatMap((f) => [...fs.readFileSync(f, 'utf8').matchAll(/\/banding\?m=(\w+)&(\w)=/g)]);
  assert.equal(tautan.length, 4);
  for (const [, mode, k] of tautan) assert.deepEqual(bacaUrl(`?m=${mode}&${k}=abc`).ids, ['abc'], `${mode} ${k}`);
});
