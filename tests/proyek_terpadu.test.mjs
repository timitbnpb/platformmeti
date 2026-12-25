// Uji pelacak proyek terpadu (B1): skor dedup, keterlambatan COD, geometri OSM, dan konsistensi keluaran.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { skor, keterlambatan, AMBANG_GABUNG, AMBANG_RAGU, GANDA, STATUS_BERITA } from '../scripts/pipa/proyek_terpadu.mjs';
import { kvMaks, sederhana, fitur, BATAS_BYTE } from '../scripts/panen/osm_jaringan.mjs';
const J = (f) => JSON.parse(readFileSync(new URL('../' + f, import.meta.url), 'utf8'));
const B = (o) => ({ nama: 'PLTP Ijen', tek: 'panas-bumi', mw: 110, prov: 'Jawa Timur', lat: null, lng: null, presisi: 'provinsi', ...o });

test('skor: teknologi beda = 0, nama+kapasitas+provinsi sama = gabung', () => {
  assert.equal(skor(B({}), B({ tek: 'surya' })), 0);
  assert.ok(skor(B({}), B({ nama: 'Ijen geothermal power plant' })) >= AMBANG_RAGU);
  assert.ok(skor(B({}), B({})) >= AMBANG_GABUNG);
  assert.ok(skor(B({}), B({ nama: 'PLTP Sarulla', prov: 'Sumatera Utara', mw: 330 })) < AMBANG_RAGU);
});
test('keterlambatan: aktual, perkiraan, lewat jadwal, batal', () => {
  const r = (o) => ({ status: 'rencana', cod_rencana: 2024, cod_terbaru: null, ...o });
  assert.deepEqual(keterlambatan(r({ status: 'beroperasi', cod_terbaru: 2026 }), 2026), { tahun: 2, jenis: 'aktual' });
  assert.deepEqual(keterlambatan(r({ cod_terbaru: 2028 }), 2026), { tahun: 4, jenis: 'perkiraan' });
  assert.deepEqual(keterlambatan(r({}), 2026), { tahun: 2, jenis: 'lewat' });
  assert.equal(keterlambatan(r({ status: 'dibatalkan' }), 2026), null);
  assert.equal(keterlambatan(r({ cod_rencana: null }), 2026), null);
});
test('OSM: tegangan, penyederhanaan, saring < 150 kV', () => {
  assert.equal(kvMaks('275000;150000'), 275);
  assert.equal(kvMaks('abc'), 0);
  assert.equal(sederhana([[0, 0], [1, 0.0001], [2, 0]], 0.01).length, 2);
  const g = (v) => ({ type: 'way', tags: { power: 'line', voltage: v }, geometry: [{ lon: 100, lat: 0 }, { lon: 100.5, lat: 0 }] });
  assert.equal(fitur(g('70000'), 0.001), null);
  assert.equal(fitur(g('150000'), 0.001).properties.v, 150);
});
test('keluaran proyek_terpadu.json konsisten', () => {
  const d = J('public/data/proyek_terpadu.json');
  const hitung = d.baris.filter((r) => !r.ragu);
  assert.equal(d.meta.jumlah, hitung.length);
  assert.ok(new Set(d.baris.map((r) => r.id)).size === d.baris.length, 'id unik');
  assert.ok(hitung.every((r) => r.status && r.tek && r.asal.length));
  assert.ok(d.antrean_tinjau.every((q) => q.alasan === 'ragu-pipeline-gem' || (q.skor >= AMBANG_RAGU && q.skor < AMBANG_GABUNG + 0.2)));
});
test('jaringan_osm.geojson: atribusi ODbL dan ukuran <= 3 MB', { skip: !existsSync(new URL('../public/data/geo/jaringan_osm.geojson', import.meta.url)) }, () => {
  const f = 'public/data/geo/jaringan_osm.geojson';
  assert.ok(statSync(f).size <= BATAS_BYTE);
  const d = J(f);
  assert.match(d.attribution, /OpenStreetMap contributors/);
  assert.match(d.lisensi, /ODbL/);
  assert.ok(d.features.every((x) => x.properties.v >= 150));
});
test('kurasi: baris ganda tidak muncul lagi, PLTS 100 GWp dan panas bumi Jawa Barat berstatus', () => {
  const by = new Map(J('public/data/proyek_terpadu.json').baris.map((r) => [r.id, r]));
  for (const [buang, ke] of Object.entries(GANDA)) { assert.ok(!by.has(buang), buang); assert.ok(by.has(ke), ke); }
  for (const [id, st] of Object.entries(STATUS_BERITA)) assert.equal(by.get(id).status, st, id);
  for (const id of ['pj_0241', 'pj_0228', 'pj_0230']) assert.equal(by.get(id).status, 'beroperasi', id);
});

test('kembar tegas: dua sumber digabung; fase, pemilik beda, atau sumber sama tidak', async () => {
  const { kembarTegas } = await import('../scripts/pipa/proyek_terpadu.mjs');
  const a = B({ nama: 'Saguling hydro', tek: 'hidro', mw: 701, asal: ['wikipedia'], pemilik: { nama: 'PT. Indonesia Power' } });
  const b = { ...a, nama: 'Saguling hydroelectric plant', asal: ['gem'], pemilik: { nama: 'PT PLN Indonesia Power' } };
  assert.ok(kembarTegas(a, b));
  assert.ok(!kembarTegas(a, { ...b, nama: 'Saguling hydro II' }));
  assert.ok(!kembarTegas(a, { ...b, mw: 600 }));
  assert.ok(!kembarTegas(a, { ...b, pemilik: { nama: 'Vale' } }));
  assert.ok(!kembarTegas(a, { ...b, asal: ['wikipedia'] }));
  const d = J('public/data/proyek_terpadu.json'), id = new Set(d.baris.map((r) => r.id));
  assert.ok(d.baris.every((r) => (r.id_kembar || []).every((x) => !id.has(x))));
});

test("titik proyek tidak jatuh jauh di luar provinsinya; tahap Cisokan tidak dihitung dua kali", async () => {
  const { batasProvinsi, jarakKeWilayah, BATAS_LUAR_KM } = await import("../scripts/pipa/proyek_terpadu.mjs");
  const B = batasProvinsi(JSON.parse(readFileSync("public/geo/provinsi.json", "utf8"))), d = J("public/data/proyek_terpadu.json");
  assert.equal(jarakKeWilayah([5, 5], [[[0, 0], [10, 0], [10, 10], [0, 10], [0, 0]]]), 0);
  assert.ok(Math.abs(jarakKeWilayah([11, 0], [[[0, 0], [10, 0], [10, 10], [0, 10], [0, 0]]]) - 111.3) < 0.5);
  const luar = d.baris.filter((r) => r.lat != null && r.presisi !== "provinsi" && B.has(r.prov_kode) && jarakKeWilayah([r.lng, r.lat], B.get(r.prov_kode)) > BATAS_LUAR_KM);
  assert.deepEqual(luar.map((r) => r.id), []);
  assert.ok(Array.isArray(d.titik_ditolak));
  const c = d.baris.filter((r) => /cisokan/i.test(r.nama));
  assert.equal(c.length, 1); assert.equal(c[0].mw, 1040); assert.equal(c[0].cod_rencana, 2028);
});

test('titik terkoreksi disalin ke proyek.json sekali, titik sumber tetap tersimpan', async () => {
  const { samakanTitik } = await import('../scripts/pipa/proyek_terpadu.mjs');
  const baris = [{ id: 'a', lokasi: { lat: 1, lng: 2, presisi: 'kabupaten' } }, { id: 'b', lokasi: { lat: 5, lng: 6, presisi: 'titik_persis' } }];
  const d = { titik_ditolak: [{ id: 'a' }], baris: [{ id: 'a', lat: -3, lng: 120, presisi: 'provinsi' }, { id: 'b', lat: 9, lng: 9, presisi: 'provinsi' }] };
  assert.equal(samakanTitik(baris, d), 1);
  assert.equal(samakanTitik(baris, d), 0);
  assert.deepEqual(baris[0].lokasi, { lat: -3, lng: 120, presisi: 'provinsi', titik_asli: { lat: 1, lng: 2, presisi: 'kabupaten' } });
  assert.equal(baris[1].lokasi.lat, 5);
});
