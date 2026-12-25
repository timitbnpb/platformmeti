// Angka bicara: bentuk, batas penyebut, halaman sah, tiap provinsi terisi, dan hitung ulang mandiri dari data mentah.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { bangun, MIN_PENYEBUT } from '../scripts/pipa/angka_bicara.mjs';
import { SEMUA } from '../public/inti/peta_situs.js';

const baca = (f) => JSON.parse(fs.readFileSync(new URL(`../public/data/${f}.json`, import.meta.url)));
const d = baca('angka_bicara');
const butir = (id) => d.butir.find((b) => b.id === id);
const nd = (id) => [butir(id)?.n, butir(id)?.dari];

test('berkas terbit sama dengan hasil bangun ulang (deterministik)', () => {
  assert.deepEqual(bangun(d.dibangun_pada), d);
});
test('tiap butir: pecahan sah, id unik, penanda {p}, halaman di peta situs, teks bersih', () => {
  const jalur = new Set(SEMUA.map((x) => x.jalur));
  assert.equal(new Set(d.butir.map((b) => b.id)).size, d.butir.length, 'id ganda');
  assert.equal(new Set(d.butir.map((b) => b.kalimat.id)).size, d.butir.length, 'kalimat ganda');
  for (const b of d.butir) {
    assert.ok(Number.isInteger(b.n) && Number.isInteger(b.dari) && b.n > 0 && b.n < b.dari && b.dari >= MIN_PENYEBUT, b.id);
    for (const h of b.halaman) assert.ok(jalur.has(h), `${b.id}: ${h}`);
    for (const k of ['id', 'en']) {
      assert.equal(b.kalimat[k].split('{p}').length, 2, `${b.id} penanda ${k}`);
      for (const t of [b.kalimat[k], b.arti[k], b.metode[k]]) assert.doesNotMatch(t, /[—·→]|\bEBT\b|\p{Extended_Pictographic}|undefined|NaN/u, b.id);
    }
    assert.ok(['proyek', 'daerah', 'sektor', 'aturan', 'dana', 'pelaku', 'desa', 'pasar'].includes(b.jenis), b.id);
    for (const a of b.asal) assert.ok(fs.existsSync(new URL(`../public/data/${a}`, import.meta.url)), a);
  }
});
test('Mandarin: tiap butir punya zh; pecahan {p} dan angka sama dengan en', () => {
  const angkaSaja = (t) => (t.match(/\d+(?:[.,]\d+)*/g) ?? []).sort();
  for (const b of d.butir) for (const k of ['kalimat', 'arti', 'metode']) {
    assert.ok(typeof b[k].zh === 'string' && (b[k].zh || !b[k].en), `${b.id}: ${k} tanpa zh (tambah pola di data/angka_bicara_zh.json)`);
    assert.deepEqual(angkaSaja(b[k].zh), angkaSaja(b[k].en), `${b.id}: ${k}`);
    assert.equal(b[k].zh.split('{p}').length, b[k].en.split('{p}').length, b.id);
  }
});
test('tiap provinsi punya 3 sampai 6 butir', () => {
  for (const p of baca('peluang').baris) {
    const n = d.butir.filter((b) => b.prov === p.kode).length;
    assert.ok(n >= 3 && n <= 6, `${p.nama}: ${n}`);
  }
});
test('rasio: hanya nasib jelas, penyebut cukup, rentang mengapit persen', () => {
  for (const r of d.rasio) {
    assert.equal(r.jelas, r.beroperasi + r.dibatalkan + r.ditunda);
    assert.ok(r.jelas >= MIN_PENYEBUT && r.rentang[0] <= r.persen && r.persen <= r.rentang[1], `${r.tek} ${r.prov}`);
  }
});
test('hitung ulang mandiri dari data mentah', () => {
  const p = baca('proyek_terpadu').baris.filter((x) => !x.ragu);
  const geo = p.filter((x) => x.tek === 'panas-bumi');
  assert.deepEqual(nd('panas-bumi-operasi'), [geo.filter((x) => x.status === 'beroperasi').length, geo.length]);
  assert.deepEqual(nd('proyek-rasio'), [p.filter((x) => x.status === 'beroperasi').length, p.filter((x) => ['beroperasi', 'ditunda', 'dibatalkan'].includes(x.status)).length]);
  const ntt = baca('desa_listrik').baris.find((x) => x.kode === '53');
  assert.deepEqual(nd('p53-desa-non-pln'), [ntt.desa_non_pln, ntt.jumlah_desa]);
  const reg = baca('regulasi').baris;
  assert.deepEqual(nd('reg-mati'), [reg.filter((x) => /^(dicabut|diubah)$/.test(x.status)).length, reg.length]);
  const dd = baca('dedieselisasi').baris;
  assert.deepEqual(nd('diesel-pangsa'), [dd.filter((x) => x.pangsa_pltd > 10).length, dd.length]);
  const surya = baca('kinerja_pembangkit').wilayah.map((w) => w.tek.surya).filter((x) => x.kap_mw > 0 && x.prod_gwh > 0);
  assert.deepEqual(nd('kinerja-surya'), [surya.filter((x) => x.fk < 10).length, surya.length]);
  const sis = baca('transisi').sistem;
  assert.deepEqual(nd('sistem-ebt'), [sis.filter((x) => x.bauran_ebt_persen[0] < 23).length, sis.length]);
});
test('terpasang di rangkaian pipa', () => {
  const rj = JSON.parse(fs.readFileSync(new URL('../data/rangkai.json', import.meta.url)));
  assert.ok(rj.langkah.find((l) => l.id === 'salin').skrip.some((s) => s.skrip === 'scripts/pipa/angka_bicara.mjs'));
});
