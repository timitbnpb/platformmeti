// Potret untuk pengguna (kesegaran, riwayat, banding provinsi, profil kabupaten/kota): bentuk, sumber, ukuran, sinkron dengan berkas terbit.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { semua, periksa, kesegaranPublik, riwayatPublik } from '../scripts/pipa/potret_pengguna.mjs';

const b = semua();
const TINGKAT = new Set(['resmi', 'EST', 'hipotesis', 'via-pihak-ketiga', 'media']);

test('periksa bersih: tanpa em dash, data pribadi, atau berkas > 2 MB', () => assert.deepEqual(periksa(b), []));

test('berkas terbit identik dengan keluaran skrip (deterministik, tanpa jam)', () => {
  for (const [f, o] of Object.entries(b)) assert.equal(fs.readFileSync('public/data/' + f, 'utf8'), JSON.stringify(o) + '\n', f);
});

test('kesegaran publik: status tiga nilai, tanpa url internal atau galat mentah', () => {
  const k = b['kesegaran_publik.json'];
  assert.ok(k.baris.length >= 10);
  for (const x of k.baris) {
    assert.ok(['segar', 'lambat', 'gagal'].includes(x.status), x.id);
    assert.ok(x.nama.id && x.nama.en && /^\d{4}-\d\d-\d\d$/.test(x.tanggal_panen_terakhir), x.id);
    assert.deepEqual(Object.keys(x).sort(), ['id', 'jadwal', 'nama', 'status', 'sumber', 'tanggal_panen_terakhir', 'umur_hari']);
    assert.ok(x.sumber.every((s) => !/[/:]/.test(s)), 'sumber hanya nama domain');
  }
  assert.ok(!/https?:|galat|error|exception|stack/i.test(JSON.stringify(k.baris)));
  assert.equal(k.ringkas.segar + k.ringkas.lambat + k.ringkas.gagal, k.jumlah);
});

test('kesegaran: umur melewati batas memberi lambat lalu gagal', () => {
  const s = (umur, segar, basi) => kesegaranPublik({ dibangun_pada: 'x', dataset: [{ kunci: 'proyek', dibangun: 'd', umur, segar, basi, sumber: [], status: umur <= segar ? 'segar' : umur <= basi ? 'perlu' : 'basi' }] }).baris[0].status;
  assert.deepEqual([s(14, 14, 45), s(20, 14, 45), s(46, 14, 45)], ['segar', 'lambat', 'gagal']);
});

test('riwayat publik: paling banyak 500, tanpa orang, sumber https, kolom ubah membawa lama/baru', () => {
  const r = b['riwayat_publik.json'];
  assert.ok(r.baris.length > 0 && r.baris.length <= 500);
  assert.ok(r.baris.every((x) => x.dataset !== 'orang' && (!x.sumber || x.sumber.startsWith('https://'))));
  const u = riwayatPublik({ dibangun_pada: '2026-01-01', jumlah_total: 3, awal: '2026-01-01', perubahan: [
    { t: '2026-01-01', d: 'proyek', id: 'a', n: 'A', j: 'ubah', m: 'kapasitas', a: '10 MW', b: '20 MW', u: 'https://x.id/a' },
    { t: '2026-01-01', d: 'orang', id: 'o', n: 'O', j: 'tambah', u: '' },
    { t: '2026-01-01', d: 'proyek', id: 'c', n: 'C', j: 'ubah', m: 'pemilik', a: 'x@y.com', b: 'z', u: '' },
  ] });
  assert.deepEqual(u.baris.map((x) => [x.id, x.kolom, x.lama, x.baru]), [['a', 'kapasitas', '10 MW', '20 MW']]);
});

test('banding provinsi: 38 provinsi, tiap kelompok angka menunjuk sumber terdaftar', () => {
  const p = b['banding_provinsi.json'], id = new Set(p.sumber.map((s) => s.id));
  assert.equal(p.baris.length, 38);
  assert.ok(p.sumber.every((s) => s.url && s.tanggal && TINGKAT.has(s.tingkat_bukti)));
  for (const x of p.baris) {
    for (const g of ['ebt', 'sistem', 'tarif', 'jaringan']) assert.ok(id.has(x[g].sumber_id), x.kode + g);
    assert.equal(typeof x.ebt.terpasang_mw, 'number');
    assert.equal(typeof x.tarif.bpp_rp_kwh, 'number');
    assert.equal(typeof x.jaringan.rasio_elektrifikasi_persen, 'number');
  }
});

test('kabkota: 514 profil, tiap kab di berkas provinsinya, indeks selaras radar', () => {
  const r = JSON.parse(fs.readFileSync('public/data/radar_kabupaten.json', 'utf8'));
  const idx = b['kabkota/indeks.json'];
  assert.equal(idx.baris.length, 514);
  const berkas = Object.entries(b).filter(([f]) => /^kabkota\/\d+\.json$/.test(f));
  const kode = berkas.flatMap(([, o]) => o.baris.map((x) => x.kode));
  assert.equal(new Set(kode).size, 514);
  assert.deepEqual([...kode].sort(), r.baris.map((x) => x.kode).sort());
  for (const [f, o] of berkas) {
    assert.ok(o.sumber.every((s) => s.url && s.tanggal) && TINGKAT.has(o.tingkat_bukti), f);
    for (const x of o.baris) assert.equal('kabkota/' + x.provinsi.kode + '.json', f);
  }
  for (const [kd, , , prov, skor] of idx.baris) assert.equal(skor, r.baris.find((x) => x.kode === kd).skor, kd + prov);
});

test('kabkota: kasus desa energi hanya bila sumber punya url https dan tanggal', () => {
  const kasus = Object.entries(b).filter(([f]) => /^kabkota\/\d+\.json$/.test(f)).flatMap(([, o]) => o.baris.flatMap((x) => x.desa_energi.kasus));
  assert.ok(kasus.length > 0);
  for (const c of kasus) assert.ok(/^https:\/\//.test(c.sumber_url) && c.sumber_tanggal, c.id);
});
