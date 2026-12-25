// Gerbang cakupan panen: tiap berkas public/data punya tepat satu entri di data/cakupan_panen.json, dan yang mengaku
// dipanen atau diturunkan otomatis memang punya skrip terjadwal yang bisa jalan di runner (tanpa data-panen).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { cocok, daftarBerkas, kumpulUrl, normalisasi, periksaUrl, terapkan, giliran, pantau } from '../scripts/panen/pantau_sumber.mjs';
import { buatBot } from '../scripts/panen/_bot.mjs';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const baca = (f) => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf-8'));
// Jumlah entri "belum". HANYA BOLEH TURUN: setiap kali satu dibereskan, kecilkan angka ini.
const BATAS_BELUM = 74;
const CARA = ['panen', 'turunan', 'kurasi', 'tetap'];
const OTOMATIS = ['harian', 'mingguan', 'bulanan', 'kuartalan'];

export function periksa(entri, { berkas, rangkai, sumber, adaSkrip = (s) => fs.existsSync(path.join(ROOT, s)) }) {
  const g = [], kode = new Set(sumber.map((s) => s.kode));
  const jadwalSkrip = (s) => (s === 'scripts/pipa/rangkai.mjs' ? OTOMATIS : [ // perangkai sendiri jalan tiap jadwal
    ...rangkai.langkah.filter((l) => !l.syarat.some((p) => p.startsWith('data-panen'))).flatMap((l) => l.skrip.filter((k) => k.skrip === s).flatMap((k) => k.jadwal)),
    ...sumber.filter((x) => x.skrip === s).map((x) => x.jadwal),
  ].filter((j) => OTOMATIS.includes(j)));
  for (const f of berkas) { const n = entri.filter((e) => cocok(e.berkas, f)).length; if (n !== 1) g.push(`${f}: ${n} entri`); }
  for (const e of entri) {
    const p = (m) => g.push(`${e.berkas}: ${m}`);
    if (!e.opsional && !berkas.some((f) => cocok(e.berkas, f))) p('entri tanpa berkas');
    if (!CARA.includes(e.cara)) p('cara di luar enum');
    for (const k of e.sumber || []) if (!kode.has(k)) p('sumber tak dikenal ' + k);
    if (e.skrip && !adaSkrip(e.skrip)) p('skrip tidak ada ' + e.skrip);
    if (e.cara === 'tetap') { if (!(e.catatan || '').trim()) p('tetap tanpa alasan'); continue; }
    if (!(e.basi_hari > 0)) p('basi_hari kosong');
    if (e.cara === 'kurasi') { if (!jadwalSkrip('scripts/panen/pantau_sumber.mjs').includes(e.jadwal)) p('kurasi tanpa jadwal pantau'); continue; }
    if (!e.belum && !(e.skrip && jadwalSkrip(e.skrip).includes(e.jadwal))) p('tidak berskrip atau tidak terjadwal, dan tidak ditandai belum');
  }
  return g;
}
const nyata = () => ({ berkas: daftarBerkas(path.join(ROOT, 'public/data')), rangkai: baca('data/rangkai.json'), sumber: baca('data/sumber_jadwal.json').sumber });

test('cakupan: tiap berkas data terbitan tercakup dan jujur', () => assert.deepEqual(periksa(baca('data/cakupan_panen.json').entri, nyata()), []));
test('cakupan: jumlah "belum" hanya boleh turun', () => {
  const n = baca('data/cakupan_panen.json').entri.filter((e) => e.belum).length;
  assert.ok(n <= BATAS_BELUM, `belum naik: ${n} > ${BATAS_BELUM}`);
});
test('cakupan: contoh salah DITOLAK', () => {
  const rangkai = { langkah: [{ id: 'bangun', syarat: [], skrip: [{ skrip: 'a.mjs', jadwal: ['harian'] }, { skrip: 'm.mjs', jadwal: ['manual'] }] }, { id: 'salin', syarat: ['data-panen/x'], skrip: [{ skrip: 's.mjs', jadwal: ['harian'] }] }] };
  const k = { berkas: ['x.json'], rangkai, sumber: [{ kode: 'ada', jadwal: 'manual' }], adaSkrip: (s) => s !== 'hilang.mjs' };
  const baik = { berkas: 'x.json', cara: 'panen', skrip: 'a.mjs', sumber: ['ada'], jadwal: 'harian', basi_hari: 3, catatan: '' };
  assert.deepEqual(periksa([baik], k), []);
  const tolak = (ubah, pola, tambah = []) => assert.match(periksa([{ ...baik, ...ubah }, ...tambah], k).join('\n'), pola);
  assert.match(periksa([], k).join(), /x\.json: 0 entri/);
  tolak({}, /2 entri/, [{ ...baik, berkas: '*.json' }]);
  tolak({}, /entri tanpa berkas/, [{ ...baik, berkas: 'y.json' }]);
  tolak({ skrip: 'hilang.mjs' }, /skrip tidak ada/);
  tolak({ skrip: 'm.mjs' }, /tidak terjadwal/);
  tolak({ skrip: 's.mjs' }, /tidak terjadwal/);
  tolak({ skrip: null, cara: 'turunan' }, /tidak terjadwal/);
  tolak({ sumber: ['entah'] }, /sumber tak dikenal/);
  tolak({ cara: 'tetap' }, /tetap tanpa alasan/);
  tolak({ cara: 'kurasi' }, /tanpa jadwal pantau/);
});

const halaman = fs.readFileSync(path.join(ROOT, 'tests/fixture/pantau_halaman.html'), 'utf-8');
test('pantau: sidik tidak berubah oleh tanggal, jam, nonce, hitungan baca; berubah oleh angka', () => {
  const lain = halaman.replace('Ab12', 'Zz99').replace('25 Desember 2026 14:05', '1 Januari 2027 09:30').replace('1.204 kali', '9.999 kali').replace('zzz', 'yyy');
  assert.equal(normalisasi(lain), normalisasi(halaman));
  assert.notEqual(normalisasi(halaman.replace('1.444,70', '1.500,00')), normalisasi(halaman));
});
const botPalsu = (jawab) => buatBot({ jedaMs: 0, tidur: async () => {}, fetchFn: async (u) => {
  if (u.endsWith('/robots.txt')) return new Response('User-agent: *\nDisallow: /tutup');
  const [status, isi] = jawab(u);
  return new Response(isi, { status, headers: { 'content-type': 'text/html' } });
} });
test('pantau: hasil rusak ditolak (kosong, tantangan bot, 403, robots), 404 = mati', async () => {
  const bot = botPalsu((u) => (u.includes('kosong') ? [200, '<html></html>'] : u.includes('captcha') ? [200, '<title>Just a moment...</title>'] : u.includes('hilang') ? [404, ''] : u.includes('larang') ? [403, ''] : [200, halaman]));
  assert.match((await periksaUrl(bot, 'https://a.test/ok')).sidik, /^t:/);
  assert.ok((await periksaUrl(bot, 'https://a.test/kosong')).gagal);
  assert.ok((await periksaUrl(bot, 'https://a.test/captcha')).blokir);
  assert.equal((await periksaUrl(bot, 'https://a.test/hilang')).mati, '404');
  assert.match((await periksaUrl(bot, 'https://a.test/tutup')).blokir, /robots/);
  assert.match((await periksaUrl(bot, 'https://b.test/larang')).blokir, /403/);
  // gagal sementara tidak menghapus sidik lama, dan baru dinyatakan mati pada kegagalan kedua
  const a = terapkan({ sidik: 't:1' }, { gagal: '500' }, '2026-12-25');
  assert.ok(a.sidik === 't:1' && !a.mati && terapkan(a, { gagal: '500' }, '2027-01-01').mati);
});
test('pantau: URL gambar dan rujukan pengenal dibuang; giliran menyapu semuanya', () => {
  assert.deepEqual([...kumpulUrl({ a: ['https://x.test/a#b', 'https://x.test/f.webp', 'https://doi.org/1', 'http://x.test', 'https://x.com/a'] })], ['https://x.test/a']);
  const u = ['a', 'b', 'c', 'd', 'e'], kena = new Set(['2026-12-25', '2027-01-01', '2027-01-08'].flatMap((t) => giliran(u, 2, t)));
  assert.equal(kena.size, 5);
});
test('pantau: menandai berubah, tidak menyentuh data, tanda hilang sesudah data diperbarui', async () => {
  const akar = fs.mkdtempSync(path.join(os.tmpdir(), 'pantau-'));
  const tulis = (f, o) => { fs.mkdirSync(path.dirname(path.join(akar, f)), { recursive: true }); fs.writeFileSync(path.join(akar, f), JSON.stringify(o)); };
  const data = { diperiksa: '2026-12-01', sumber: 'https://a.test/tarif' };
  tulis('public/data/t.json', data); tulis('data/sumber_jadwal.json', { sumber: [] });
  tulis('data/cakupan_panen.json', { entri: [{ berkas: 't.json', cara: 'kurasi', sumber: [], basi_hari: 30 }] });
  let isi = halaman;
  const lari = (kini) => pantau({ akar, kini, bot: botPalsu(() => [200, isi]) });
  assert.deepEqual((await lari('2026-12-18')).tinjau.sumber_berubah, []);
  isi = halaman.replace('1.444,70', '1.500,00');
  const r = await lari('2027-01-05');
  assert.equal(r.tinjau.sumber_berubah.length, 1);
  assert.equal(r.tinjau.data_basi.length, 1);
  assert.equal((await lari('2027-01-12')).tinjau.sumber_berubah.length, 1, 'tanda bertahan sampai data diperbarui');
  assert.deepEqual(baca(path.relative(ROOT, path.join(akar, 'public/data/t.json'))), data);
  tulis('public/data/t.json', { ...data, diperiksa: '2027-01-13' });
  assert.deepEqual((await lari('2027-01-19')).tinjau.sumber_berubah, []);
  fs.writeFileSync(path.join(akar, 'data/bot/pantau_sumber.json'), '{rusak');
  await assert.rejects(lari('2027-01-26'), SyntaxError);
  fs.rmSync(akar, { recursive: true });
});

test('transaksi: membangun ulang tidak memalsukan tanggal ambil', async () => {
  const { pertahankanTanggal } = await import('../scripts/pipa/transaksi.mjs');
  const lama = { dibangun_pada: '2026-12-01', baris: [{ id: 'a', n: 1, tanggal_ambil: '2026-12-01' }] };
  const bangun = (n) => ({ dibangun_pada: '2026-12-25', baris: [{ id: 'a', n, tanggal_ambil: '2026-12-25' }] });
  const sama = bangun(1); pertahankanTanggal(sama, lama); assert.deepEqual(sama, lama);
  const beda = bangun(2); pertahankanTanggal(beda, lama); assert.equal(beda.baris[0].tanggal_ambil, '2026-12-25'); assert.equal(beda.dibangun_pada, '2026-12-25');
});
test('pembangun tanpa mentah DITOLAK dan berkas lama utuh', () => {
  for (const [skrip, berkas] of [['scripts/panen/data_pemerintah.mjs', 'public/data/pemerintah/comtrade_bulanan.json'], ['scripts/pipa/dataset_pendanaan.mjs', 'public/data/tkdn.json']]) {
    if (fs.existsSync(path.join(ROOT, 'data-panen')) || fs.existsSync(path.join(ROOT, 'data/pemerintah_mentah'))) return; // mesin dengan mentah lokal: jangan menulis
    const sebelum = fs.readFileSync(path.join(ROOT, berkas), 'utf-8');
    assert.equal(spawnSync(process.execPath, [path.join(ROOT, skrip)], { cwd: ROOT }).status, 1, skrip);
    assert.equal(fs.readFileSync(path.join(ROOT, berkas), 'utf-8'), sebelum, skrip);
  }
});
