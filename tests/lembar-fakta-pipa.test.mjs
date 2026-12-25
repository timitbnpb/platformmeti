import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { bangun } from '../scripts/pipa/lembar_fakta.mjs';

const j = (f) => JSON.parse(fs.readFileSync(new URL('../public/data/' + f, import.meta.url), 'utf8'));
const masukan = () => ({ tren: j('kapasitas_tren.json'), wilayah: j('wilayah.json'), proyek: j('proyek.json'), terpadu: j('proyek_terpadu.json'), target: j('target_realisasi.json'), rekon: j('rekonsiliasi.json') });

test('potret terbit sama dengan hasil bangun; dua jalan sama byte', () => {
  const terbit = j('lembar_fakta.json');
  assert.ok(terbit.lembar.length === 45, 'penjaga hijau-kosong: 1 nasional + 38 provinsi + 6 teknologi');
  assert.equal(JSON.stringify(bangun(masukan())), JSON.stringify(bangun(masukan())));
  assert.deepEqual(bangun(masukan()), terbit, 'potret basi: jalankan node scripts/pipa/lembar_fakta.mjs');
});

test('cakupan: nasional, 38 provinsi, teknologi; 6 sampai 10 angka tiap lembar; tanggal beku sama', () => {
  const d = j('lembar_fakta.json');
  const per = (k) => d.lembar.filter((l) => l.jenis === k);
  assert.deepEqual([per('nasional').length, per('provinsi').length, per('teknologi').length], [1, 38, 6]);
  for (const l of d.lembar) {
    assert.ok(l.angka.length >= 6 && l.angka.length <= 10, `${l.jenis}/${l.ref}: ${l.angka.length} angka`);
    assert.equal(l.kurang, false); assert.equal(l.tanggal_beku, d.dibangun_pada);
  }
  assert.equal(new Set(d.lembar.map((l) => l.jenis + '/' + l.ref)).size, d.lembar.length, 'ref unik');
});

test('tiap angka bersumber: nama, url, tanggal, tingkat bukti; est wajib punya cara; tanpa angka kosong atau NaN', () => {
  for (const l of j('lembar_fakta.json').lembar) {
    const ids = new Set();
    for (const a of l.angka) {
      const w = `${l.jenis}/${l.ref}/${a.id}`;
      assert.ok(!ids.has(a.id), 'id angka ganda ' + w); ids.add(a.id);
      assert.ok(Number.isFinite(a.nilai), 'nilai ' + w);
      assert.ok(a.sumber.nama && (/^https:\/\//.test(a.sumber.url) || /^\/[a-z]/.test(a.sumber.url)), 'sumber ' + w);
      assert.match(a.tanggal, /^\d{4}-\d{2}-\d{2}$/, 'tanggal ' + w);
      assert.ok(a.tingkat_bukti, 'tingkat bukti ' + w);
      assert.ok(a.label.id && a.label.en, 'label dwibahasa ' + w);
      if (a.est) assert.ok(a.cara?.id && a.cara?.en, 'cara menghitung ' + w); else assert.equal(a.cara, null, 'cara hanya untuk est ' + w);
    }
  }
});

test('angka rujukan rekonsiliasi dipakai bila besaran ada; sumber yang sama dengan rujukan', () => {
  const rekon = j('rekonsiliasi.json'), nas = j('lembar_fakta.json').lembar.find((l) => l.jenis === 'nasional');
  const surya = nas.angka.find((a) => a.id === 'kapasitas_surya');
  const b = rekon.besaran.find((x) => x.id === surya.rekon);
  assert.ok(b, 'besaran rekonsiliasi terpakai');
  assert.equal(surya.nilai, Math.round(b.rujukan.nilai * 100) / 100); assert.equal(surya.sumber.url, b.rujukan.url); assert.equal(surya.tanggal, b.rujukan.tanggal_periksa);
});

test('angka tanpa sumber, tanggal, atau tingkat bukti ditolak dan dihitung (D5)', () => {
  const m = masukan();
  m.tren = { ...m.tren, baris: m.tren.baris.map((r) => (r.teknologi === 'total_ebt' ? { ...r, tingkat_bukti: null } : r)) };
  m.rekon = { ...m.rekon, besaran: m.rekon.besaran.filter((b) => !b.id.startsWith('kapasitas-ebt-')) }; // tanpa rujukan ESDM: baris tren yang dipakai, lalu ditolak
  const d = bangun(m);
  assert.ok(d.meta.angka_ditolak >= 1);
  assert.ok(!d.lembar.find((l) => l.jenis === 'nasional').angka.some((a) => a.id === 'kapasitas_ebt'));
});

test('tanpa jaringan, jam, D1; terdaftar di rangkai', () => {
  const src = fs.readFileSync(new URL('../scripts/pipa/lembar_fakta.mjs', import.meta.url), 'utf8');
  assert.doesNotMatch(src, /fetch\(|Date\.now|new Date\(|wrangler|d1 /);
  assert.match(fs.readFileSync(new URL('../data/rangkai.json', import.meta.url), 'utf8'), /scripts\/pipa\/lembar_fakta\.mjs/);
});
