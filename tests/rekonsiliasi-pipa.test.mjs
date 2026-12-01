import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { bangun, ambil } from '../scripts/pipa/rekonsiliasi.mjs';

const sm = (id, nilai, x = {}) => ({ id, nilai, satuan: 'MW', tahun_data: 2024, tanggal_data: '2024-12-31', tanggal_periksa: '2026-01-02', url: 'https://contoh.test/' + id, tingkat_bukti: 'resmi', definisi: {}, ...x });
const reg = { besaran: [{ id: 'b1', nama: { id: 'B', en: 'B' }, satuan: 'MW', sumber: [sm('a', 100), sm('b', 130, { tingkat_bukti: 'kajian' })], dipakai_di: [] }, { id: 'b2', nama: { id: 'C', en: 'C' }, satuan: 'MW', sumber: [sm('a', 5)] }], cakupan: [{ id: 'c', berkas: 'f.json', jalur_terlacak: 't', jalur_nasional: 'n' }] };
const baca = (n) => { if (n === 'f.json') return { t: 90, n: 80 }; throw new Error('tak ada ' + n); };

test('potret: ringkasan, rujukan menurut bukti, antrean, cakupan melebihi', () => {
  const p = bangun(reg, {}, baca);
  assert.equal(p.lapis, 'publik');
  assert.equal(p.dibangun_pada, '2026-01-02', 'tanggal dari masukan, bukan jam');
  assert.equal(p.besaran[0].kelas, 'besar'); assert.equal(p.besaran[0].rujukan.id, 'a');
  assert.equal(p.besaran[1].satu_sumber, true);
  assert.equal(p.cakupan_registri.persen_dua_sumber, 50);
  assert.deepEqual(p.antrean.map((a) => a.alasan), ['belum_dijelaskan', 'terlacak_melebihi_nasional']);
});

test('deterministik: dua kali jalan sama byte', () => {
  assert.equal(JSON.stringify(bangun(reg, {}, baca)), JSON.stringify(bangun(reg, {}, baca)));
});

test('sumber tanpa url, tanggal_periksa, atau tingkat_bukti ditolak dan dihitung (D5)', () => {
  const jahat = { besaran: [{ ...reg.besaran[0], sumber: [sm('a', 1), sm('b', 2, { url: '' }), sm('c', 3, { tingkat_bukti: undefined, tanggal_periksa: undefined })] }], cakupan: [] };
  const p = bangun(jahat, {}, baca);
  assert.deepEqual(p.ditolak.map((d) => [d.sumber, d.kurang.join()]), [['b', 'url'], ['c', 'tanggal_periksa,tingkat_bukti']]);
  assert.equal(p.besaran[0].sumber.length, 1);
});

test('putusan menimpa hanya dengan alasan', () => {
  assert.equal(bangun(reg, { putusan: { b1: { sumber_id: 'b', alasan: 'lebih mutakhir' } } }, baca).besaran[0].rujukan.id, 'b');
  assert.equal(bangun(reg, { putusan: { b1: { sumber_id: 'b' } } }, baca).besaran[0].rujukan.id, 'a');
});

test('ambil: filter larik harus tepat satu', () => {
  const o = { baris: [{ k: 'a', v: 1 }, { k: 'b', v: 2 }, { k: 'b', v: 3 }] };
  assert.equal(ambil(o, 'baris.[k=a].v'), 1);
  assert.equal(ambil(o, 'baris.[k=b].v'), undefined, 'ambigu');
  assert.equal(ambil(o, 'baris.[k=z].v'), undefined);
});

test('skrip tidak menyentuh jaringan, jam, atau D1 dan terdaftar di rangkai', () => {
  const src = fs.readFileSync(new URL('../scripts/pipa/rekonsiliasi.mjs', import.meta.url), 'utf8');
  assert.doesNotMatch(src, /fetch\(|Date\.now|new Date\(|wrangler|d1 /);
  assert.match(fs.readFileSync(new URL('../data/rangkai.json', import.meta.url), 'utf8'), /scripts\/pipa\/rekonsiliasi\.mjs/);
});
