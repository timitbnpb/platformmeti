// B51 (beda potret), B52 (riwayat angka), B53 (perkiraan rilis), dan perbaikan data yang menyertainya.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { bangun as beda, BATAS } from '../scripts/pipa/beda_potret.mjs';
import { tambah, turunkan } from '../scripts/pipa/riwayat_angka.mjs';
import { bangun as rilis } from '../scripts/pipa/kalender_rilis.mjs';
import { aktif, barisRinci } from '../public/inti/agregat_proyek.js';
import { namaProv } from '../scripts/pipa/potret_wilayah.mjs';
import { kembarTegas } from '../scripts/pipa/proyek_terpadu.mjs';

const baca = (f) => JSON.parse(fs.readFileSync(new URL('../' + f, import.meta.url)));

test('beda potret: baru, berubah (kolom), hilang, dan muat batas', () => {
  const o = beda([{ berkas: 'x.json', lama: { baris: [{ id: 'a', nama: 'A', mw: 1 }, { id: 'b', nama: 'B' }] }, kini: { baris: [{ id: 'a', nama: 'A', mw: 2 }, { id: 'c', nama: 'C' }] } }], '2026-12-24', {});
  const [k] = o.kumpulan;
  assert.deepEqual([k.id, k.baru, k.berubah, k.hilang], ['x', 1, 1, 1]);
  assert.deepEqual(k.kolom, [['mw', 1]]);
  const besar = Array.from({ length: 200 }, (_, i) => ({ berkas: `b${i}.json`, lama: [], kini: Array.from({ length: 40 }, (_, j) => ({ id: j, nama: 'x'.repeat(90) })) }));
  assert.ok(Buffer.byteLength(JSON.stringify(beda(besar, '2026-12-24', {}))) < BATAS);
});

test('riwayat angka kunci: hanya bertambah, revisi memuat nilai lama dan baru', () => {
  const potret = (nilai, tanggal) => ({ dibangun_pada: tanggal, angka: [{ id: 'a', nilai, tahun: 2025, satuan: 'MW', sumber: { nama: 'S', url: '/u' } }] });
  const r1 = tambah([], potret(1, '2026-01-01'));
  assert.equal(tambah(r1, potret(1, '2026-02-01')).length, 1);
  const r2 = tambah(r1, potret(2, '2026-03-01'));
  assert.deepEqual(turunkan(r2).baris.map((x) => [x.lama, x.baru, x.tanggal]), [[1, 2, '2026-03-01']]);
});

test('perkiraan rilis: tahun dari edisi tercatat, tanpa bulan atau tanggal karangan', () => {
  const s = [{ judul: 'Handbook of Energy, HEESI 2025', url: 'https://x', berkas: 'a.json' }, { judul: 'RUPTL PT PLN (Persero) 2025-2034', url: 'https://y', berkas: 'a.json' }];
  const b = rilis(s, { sumber: [] }, '2026-12-24').baris;
  assert.deepEqual(b.map((x) => [x.id, x.perkiraan, x.bulan]), [['heesi', 2027, null], ['ruptl', null, null]]);
});

test('kembar tegas: provinsi kosong diterima hanya bila titik tepat berjarak di bawah 1 km', () => {
  const a = { nama: 'Batang Toru hydropower project', tek: 'hidro', prov: null, mw: 510, lat: 1.58039, lng: 99.16883, presisi: 'titik_persis', asal: ['gem'] };
  const b = { ...a, nama: 'PLTA Batang Toru', prov: 'Sumatera Utara', asal: ['ruptl'] };
  assert.equal(kembarTegas(a, b), true);
  assert.equal(kembarTegas(a, { ...b, lat: 1.7 }), false);
});

test('proyek besar dan wilayah mengikuti agregat kanonik', () => {
  const t = baca('public/data/proyek_terpadu.json'), lebur = new Set(t.baris.flatMap((r) => r.id_kembar || []));
  const besar = Object.values(baca('public/data/proyek_besar.json').besar).flat();
  assert.ok(besar.every((r) => !lebur.has(r.id)));
  const rinci = barisRinci(t, baca('public/data/proyek.json')).filter((r) => aktif({ status: r.status?.[0]?.nilai }));   // E-37
  for (const w of baca('public/data/wilayah.json').baris) assert.equal(w.jumlah_proyek, rinci.filter((r) => namaProv(r.lokasi?.provinsi) === w.nama).length, w.nama);
});

test("B51: baris yang dilebur ke baris lain (id_lama) tidak dihitung hilang", async () => {
  const { beda } = await import("../scripts/pipa/beda_potret.mjs");
  const b = beda([{ id: "a", nama: "A" }, { id: "b", nama: "A" }, { id: "c", nama: "C" }], [{ id: "a", nama: "A", id_lama: ["b"] }]);
  assert.equal(b.hilang, 1); assert.equal(b.contoh.find((x) => x.jenis === "hilang").id, "c");
});

test("B51: tiap kumpulan yang tampil punya judul, bukan nama berkas", () => {
  const kunci = baca("public/i18n/id.json");
  assert.deepEqual(baca("public/data/perubahan_data.json").kumpulan.filter((k) => !k.judul?.id && !kunci["br2.kp." + k.berkas.replace(/\.json$/, "")]).map((k) => k.berkas), []);
});
