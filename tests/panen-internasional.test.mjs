// Pemanen internasional: Pink Sheet, IATI d-portal, dan pengalihan robots.txt. Tanpa jaringan.
import test from 'node:test';
import assert from 'node:assert/strict';
import { susun, tautanBulanan } from '../scripts/panen/pink_sheet.mjs';
import { gabungBaris } from '../scripts/panen/pendanaan_int.mjs';
import { buatBot } from '../scripts/panen/_bot.mjs';

const o = { url: 'https://x.test/a.xlsx', kini: '2026-12-25' };
const judul = { B: 'Aluminum', C: 'Copper', D: 'Nickel', E: 'Silver', F: 'Iron ore, cfr spot' };
const bulan = (n) => Array.from({ length: n }, (_, i) => ({ A: `${2018 + Math.floor(i / 12)}M${String((i % 12) + 1).padStart(2, '0')}`, B: '1', C: '2.345', D: '3', E: '4', F: '5' }));

test('pink sheet: deret terbaca; kolom hilang, terlalu pendek, dan menyusut DITOLAK', () => {
  const a = susun([judul, ...bulan(72)], null, o);
  assert.deepEqual(a.deret.tembaga[0], { periode: '2018-01', nilai: 2.35 });
  assert.equal(a.diambil, o.kini);
  assert.throws(() => susun([{ ...judul, D: 'Nikel baru' }, ...bulan(72)], null, o), /kolom hilang Nickel/);
  assert.throws(() => susun(bulan(72), null, o), /format berubah/);
  assert.throws(() => susun([judul, ...bulan(12)], null, o), /ambang 60/);
  assert.throws(() => susun([judul, ...bulan(71)], a, o), /ambang 72/);
  assert.equal(tautanBulanan('<a href="https://thedocs.worldbank.org/en/doc/z/related/CMO-Historical-Data-Monthly.xlsx">'), 'https://thedocs.worldbank.org/en/doc/z/related/CMO-Historical-Data-Monthly.xlsx');
});

test('pendanaan: tanggal dan isian lama dipertahankan; menyusut atau kolom wajib hilang DITOLAK', () => {
  const b = { id: 'a', nama: 'n', pemberi: 'p', pemberi_org_id: null, nilai_usd: 1, sumber_id: 's-iati', sumber_url: 'https://x.test', tanggal: '2026-12-25' };
  const lama = [{ ...b, tanggal: '2026-11-07', pemberi_org_id: 'in_1', catatan_orang: 'x' }];
  assert.deepEqual(gabungBaris([b], lama, b.tanggal), lama);
  assert.equal(gabungBaris([{ ...b, nilai_usd: 2 }], lama, b.tanggal)[0].tanggal, b.tanggal);
  assert.throws(() => gabungBaris([], [], b.tanggal), /ambang/);
  assert.throws(() => gabungBaris([b], [...lama, { ...b, id: 'c' }], b.tanggal), /ambang/);
  assert.throws(() => gabungBaris([{ ...b, id: 'z', nilai_usd: null }], [], b.tanggal), /tanpa nilai_usd/);
});

test('bot: robots.txt yang dialihkan tidak berputar tanpa akhir', async () => {
  let n = 0;
  const bot = buatBot({ jedaMs: 0, tidur: async () => {}, fetchFn: async (u) => {
    assert.ok(++n < 10, 'berputar');
    return u.endsWith('/robots.txt') ? new Response(null, { status: 302, headers: { location: '/cari' } }) : new Response('<html>cari</html>');
  } });
  assert.equal((await bot.ambilSopan('https://a.test/data')).status, 200);
});
