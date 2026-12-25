// Pembersih teks tampil (E-38) dan daya sampah per provinsi (E-37: ton per hari bukan MW).
import test from 'node:test';
import assert from 'node:assert/strict';
import { bersih } from '../scripts/pipa/topik_bersih.mjs';
import { dataProv } from '../scripts/pipa/topik_sampah_energi.mjs';

test('nama berkas hilang, desimal Indonesia memakai koma, alamat tidak disentuh', () => {
  const k = bersih({ id: 'Tarif (biaya_listrik.json) naik 3.8 persen.', url: 'https://contoh.id/a.json' });
  assert.deepEqual(k, { id: 'Tarif naik 3,8 persen.', url: 'https://contoh.id/a.json' });
});
test('ton per hari tidak dijumlahkan sebagai MW; tanpa angka daya tetap kosong', () => {
  const p = (prov, nilai, satuan) => ({ teknologi: 'biomassa-sampah', lokasi: { provinsi: prov }, kapasitas: [{ nilai, satuan }] });
  const r = dataProv(['biomassa-sampah'], [p('A', 1000, 'ton/hari'), p('A', 9, 'MW'), p('B', 1500, 'ton/hari')]);
  assert.deepEqual(r.map((x) => [x.prov, x.mw, x.n]), [['A', 9, 2], ['B', null, 1]]);
});
