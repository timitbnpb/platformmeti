import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { olahBkpm } from '../public/inv_bkpm.js';

const d = JSON.parse(fs.readFileSync(new URL('../public/data/pemerintah/bkpm_listrik.json', import.meta.url), 'utf8'));

test('olahBkpm: tahun penuh terakhir, total dan peringkat cocok data sektor listrik', () => {
  const r = olahBkpm(d);
  assert.equal(r.tahun, 2025);
  assert.equal(r.triwulan.length, d.triwulan_tersedia.length);
  assert.equal(r.total.toFixed(1), '95.0');
  assert.deepEqual([r.provinsi[0].label, r.provinsi[0].v.toFixed(1)], ['Kalimantan Barat', '14.5']);
  assert.deepEqual([r.negara[0].label, r.negara[0].v.toFixed(1)], ['Hongkong, RRT', '21.3']);
});
test('olahBkpm: tahun yang belum empat triwulan tidak dipakai untuk peringkat', () => {
  const s = (tahun, triwulan, rp) => ({ tahun, triwulan, status: 'PMA', listrik_gas_air: { rp_juta: rp } });
  const r = olahBkpm({ sektor: [1, 2, 3, 4].map((q) => s(2025, q, 1e6)).concat(s(2026, 1, 9e6)), provinsi: [{ tahun: 2026, provinsi: 'X', rp_juta: 1 }], negara_asal_pma: [] });
  assert.deepEqual([r.tahun, r.total, r.provinsi.length], [2025, 4, 0]);
});
