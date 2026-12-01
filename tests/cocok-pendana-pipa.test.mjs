import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { bangun } from '../scripts/pipa/cocok_pendana_profil.mjs';

const ent = (x) => ({ sumber_url: 'https://a.test/', tanggal_periksa: '2026-11-08', tingkat_bukti: 'resmi', ...x });
const sk = (id, pemberi, jenis, sektor, x = {}) => ent({ id, jenis_entri: 'skema', nama: id, pemberi, jenis, sektor, ...x });
const pj = (id, nilai, status = 'persiapan', x = {}) => ent({ id, jenis_entri: 'proyek', nama: id, pemberi: 'Bank A', jenis: '', status, nilai_usd: nilai, ...x });
const masukan = (extra = {}) => ({
  dibangun_pada: '2026-11-08', kurs: { usd_idr: 18150, tanggal: '2026-10-30', sumber: 'x' },
  pendana: [{ id: 'pn_a', nama: 'Bank A', jenis_pendana: 'multilateral dan DFI', teknologi: ['surya', 'jaringan'], proyek_ids: ['p1', 'p2', 'p3'] }, { id: 'pn_k', nama: 'Tanpa Teknologi', jenis_pendana: 'swasta', teknologi: ['jaringan'], proyek_ids: ['p4'] }],
  pendanaan: [
    sk('s1', 'Bank A', 'pinjaman lunak', ['surya', 'hidro']), sk('s2', 'Dana Hijau', 'hibah', ['bayu'], { iso2: 'ID' }),
    sk('s3', 'Pasar Karbon', 'kredit karbon', ['karbon']), sk('s4', 'Kemenkeu', 'insentif fiskal', ['kebijakan']), sk('s5', 'BRIN', 'dana riset', ['riset-data']),
    pj('p1', 1e6, 'persiapan'), pj('p2', 5e6, 'konstruksi'), pj('p3', 9e9, 'berjalan', { jenis: 'kredit karbon' }), pj('p4', 2e6),
  ],
  ...extra,
});

test('pemetaan skema ke instrumen; kredit karbon, insentif fiskal, dana riset tidak jadi pendana', () => {
  const p = bangun(masukan());
  const a = p.baris.find((b) => b.id === 'pn_a'), h = p.baris.find((b) => b.nama === 'Dana Hijau');
  assert.deepEqual(a.instrumen, ['utang']);
  assert.deepEqual(a.teknologi, ['hidro', 'surya'], 'hanya taksonomi TEK; jaringan keluar');
  assert.deepEqual(h.instrumen, ['hibah']); assert.deepEqual(h.wilayah, ['nasional']);
  assert.ok(!p.baris.some((b) => /Karbon|Kemenkeu|BRIN/.test(b.nama)));
  assert.equal(p.meta.skema_dikeluarkan, 3);
  assert.equal(p.label, 'Kecocokan data, bukan rekomendasi atau jaminan pendanaan');
});

test('bidang tanpa data dibiarkan kosong; tiket butuh minimal dua proyek bernilai; baris kredit karbon tak dihitung', () => {
  const a = bangun(masukan()).baris.find((b) => b.id === 'pn_a');
  assert.equal(a.tiket_min_usd, 1e6); assert.equal(a.tiket_maks_usd, 5e6, 'nilai 9e9 dari kredit karbon tak ikut');
  assert.deepEqual(a.tahap, ['konstruksi', 'rencana']); assert.deepEqual(a.wilayah, []);
  const h = bangun(masukan()).baris.find((b) => b.nama === 'Dana Hijau');
  assert.equal(h.tiket_min_usd, null); assert.deepEqual(h.tahap, []);
  assert.equal(a.asal_bidang.tiket, 'teramati');
});

test('pendana tanpa teknologi terpetakan tidak tampil; baris tanpa sumber ditolak dan dihitung (D5)', () => {
  const p = bangun(masukan());
  assert.equal(p.meta.tanpa_teknologi, 1); assert.ok(!p.baris.some((b) => b.id === 'pn_k'));
  const m = masukan(); m.pendanaan = m.pendanaan.map((e) => (e.id === 's2' ? { ...e, sumber_url: '' } : e));
  const q = bangun(m);
  assert.equal(q.meta.tanpa_sumber, 1); assert.ok(!q.baris.some((b) => b.nama === 'Dana Hijau'));
  for (const b of q.baris) assert.ok(b.sumber_url && b.tanggal_periksa && b.tingkat_bukti);
});

test('tingkat bukti memakai yang terendah dari sumber; deterministik; tanpa jaringan, jam, D1; terdaftar di rangkai', () => {
  const m = masukan(); m.pendanaan = m.pendanaan.map((e) => (e.id === 'p1' ? { ...e, tingkat_bukti: 'via-pihak-ketiga' } : e));
  assert.equal(bangun(m).baris.find((b) => b.id === 'pn_a').tingkat_bukti, 'via-pihak-ketiga');
  assert.equal(JSON.stringify(bangun(masukan())), JSON.stringify(bangun(masukan())));
  const src = fs.readFileSync(new URL('../scripts/pipa/cocok_pendana_profil.mjs', import.meta.url), 'utf8');
  assert.doesNotMatch(src, /fetch\(|Date\.now|new Date\(|wrangler|d1 /);
  assert.match(fs.readFileSync(new URL('../data/rangkai.json', import.meta.url), 'utf8'), /scripts\/pipa\/cocok_pendana_profil\.mjs/);
});

test('data nyata: potret terbit sama dengan hasil bangun dari pendanaan.json', () => {
  const j = (f) => JSON.parse(fs.readFileSync(new URL('../public/data/' + f, import.meta.url), 'utf8'));
  const terbit = j('pendana_profil.json');
  assert.ok(terbit.meta.jumlah > 0 && terbit.baris.length === terbit.meta.jumlah, 'penjaga hijau-kosong');
  assert.deepEqual(bangun(j('pendanaan.json')), terbit, 'potret basi: jalankan node scripts/pipa/cocok_pendana_profil.mjs');
});
