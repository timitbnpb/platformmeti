// Pencocokan titik tepat OSM/GEM (rekomendasi 137): hanya yang kuat, yang lemah ditolak.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cocokkanTitik } from '../scripts/pipa/proyek_terpadu.mjs';
import { pasang } from '../scripts/pipa/pelengkap.mjs';

const batas = new Map([['33', [[[110, -8], [111, -8], [111, -7], [110, -7]]]]]);
const baris = (o) => ({ id: 'x', nama: 'PLTS Contoh', tek: 'surya', mw: 10, prov_kode: '33', lat: -7.9, lng: 110.1, presisi: 'kabupaten', ...o });
const osm = (o) => ({ osm_id: 'way/1', nama: 'PLTS Contoh', sumber: 'solar', kapasitas_mw: 10, lat: -7.5, lng: 110.5, ...o });
const jalan = (r, ...o) => { cocokkanTitik([r], { osm: o }, batas); return r; };

test('cocok kuat: titik naik tepat, cara dan keyakinan tertulis', () => {
  const r = jalan(baris(), osm());
  assert.deepEqual([r.presisi, r.lat, r.lng, r.titik_cocok.keyakinan, r.titik_cocok.cara], ['titik_persis', -7.5, 110.5, 'tinggi', 'nama, jenis, kapasitas, provinsi']);
  assert.equal(jalan(baris(), osm({ kapasitas_mw: 8.5 })).titik_cocok.keyakinan, 'sedang');
});

test('ditolak: nama, jenis, kapasitas, atau provinsi tidak cocok; calon berjauhan', () => {
  for (const o of [{ nama: 'PLTS Contoh 2' }, { nama: null }, { sumber: 'wind' }, { kapasitas_mw: 3 }, { kapasitas_mw: null }, { lat: -5, lng: 105 }])
    assert.equal(jalan(baris(), osm(o)).presisi, 'kabupaten', JSON.stringify(o));
  assert.equal(jalan(baris(), osm(), osm({ lat: -7.2 })).presisi, 'kabupaten');
});

test('titik yang sudah tepat dan baris ragu tidak disentuh', () => {
  assert.equal(jalan(baris({ presisi: 'titik_persis' }), osm()).lat, -7.9);
  assert.equal(jalan(baris({ ragu: true }), osm()).lat, -7.9);
});

test('isian pelengkap tidak menurunkan titik yang sudah dicocokkan', () => {
  const r = jalan(baris(), osm());
  pasang({ baris: [r] }, { baris: [{ id: 'x', isi: { presisi: 'kabupaten', lat: -7.1 }, ganti: ['presisi', 'lat'], sumber: { presisi: 'https://contoh.id/a', lat: 'https://contoh.id/a' } }] });
  assert.deepEqual([r.presisi, r.lat], ['titik_persis', -7.5]);
});
