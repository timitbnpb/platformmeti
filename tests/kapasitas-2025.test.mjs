// Kapasitas terpasang edisi 2025 di situs, dan faktor kapasitas tetap memakai tahun produksinya (2024).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { petaKapasitas } from '../scripts/pipa/statistik_pln.mjs';
import { bangun as kinerja } from '../scripts/pipa/kinerja_pembangkit.mjs';

const J = (f) => JSON.parse(fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8'));
const benih = J('data/strategis/kelistrikan_2025.json');
const stat = J('public/data/statistik_pln.json');
const wil = J('public/data/wilayah.json');
const jumlah = (a, f) => a.reduce((s, x) => s + f(x), 0);

test('kapasitas 38 provinsi = nasional 2025, di wilayah.json dan statistik_pln.json sama dengan benih', () => {
  assert.equal(benih.nasional.kapasitas_mw.total, 107499);
  for (const total of [jumlah(wil.baris, (b) => b.listrik.kapasitas_jenis_mw.total), jumlah(stat.baris, (b) => b.kapasitas_terpasang_mw.total)])
    assert.ok(Math.abs(total - 107499) <= 20, String(total));
  for (const r of benih.baris) {
    const p = petaKapasitas(r.kapasitas_mw), w = wil.baris.find((b) => b.kode === r.kode).listrik.kapasitas_jenis_mw, s = stat.baris.find((b) => b.kode === r.kode);
    assert.deepEqual([w.pltu, w.pltg, w.pltd, w.plta, w.pltb, w.plt_bio, w.pltp, w.plts, w.pltgb, w.plt_lain, w.total], Object.values(p), r.nama);
    assert.equal(w.tahun, 2025, r.nama);
    assert.deepEqual(s.kapasitas_terpasang_mw, p, r.nama);
    assert.equal(s.kapasitas_tahun, 2025, r.nama);
  }
});

test('faktor kapasitas: penyebut 2024, setahun dengan produksi', () => {
  assert.equal(stat.tahun, 2024);
  assert.ok(Math.abs(jumlah(stat.baris, (b) => b.kapasitas_2024_mw.total) - 100647) <= 20);
  const d = kinerja();
  assert.equal(d.tahun_data, 2024);
  assert.equal(d.nasional.find((n) => n.id === 'panas').kapasitas_esdm_mw, jumlah(stat.baris, (b) => b.kapasitas_2024_mw.PLTP));
  for (const w of d.wilayah) assert.equal(w.tek.panas.kap_mw, stat.baris.find((b) => b.kode === w.kode).kapasitas_2024_mw.PLTP, w.provinsi);
});
