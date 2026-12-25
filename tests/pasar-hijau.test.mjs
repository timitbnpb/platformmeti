// public/data/pasar_hijau.json: pemilik pembangkit (GPPD) dan proyek per wilayah; tarif hijau masih celah.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { bangun, KOREKSI_MW, namaPemilik } from '../scripts/pipa/pasar_hijau.mjs';

const D = JSON.parse(fs.readFileSync(new URL('../public/data/pasar_hijau.json', import.meta.url), 'utf8'));
const G = JSON.parse(fs.readFileSync(new URL('../public/data/gppd.json', import.meta.url), 'utf8'));

test('berkas sama dengan hasil bangun()', () => assert.deepEqual(JSON.parse(JSON.stringify(bangun())), D));
test('kapasitas pemilik berjumlah sama dengan GPPD', () => {
  const a = D.pemilik_pembangkit.reduce((s, p) => s + p.kapasitas_mw, 0), b = G.baris.reduce((s, x) => s + (KOREKSI_MW[x.id]?.mw ?? x.kapasitas_mw), 0);
  assert.ok(Math.abs(a - b) < 5, `${a} vs ${b}`);
  assert.equal(D.pemilik_pembangkit.reduce((s, p) => s + p.unit, 0), G.baris.length);
});
test('grup hanya pln atau swasta-atau-lain; urut menurun; sumber terdaftar', () => {
  const ids = new Set(D.sumber.map((s) => s.id));
  for (const p of D.pemilik_pembangkit) { assert.ok(['pln', 'swasta-atau-lain'].includes(p.grup)); assert.ok(ids.has(p.sumber_id)); }
  for (let i = 1; i < D.pemilik_pembangkit.length; i++) assert.ok(D.pemilik_pembangkit[i - 1].kapasitas_mw >= D.pemilik_pembangkit[i].kapasitas_mw);
  assert.ok(D.pemilik_pembangkit.some((p) => p.grup === 'pln') && D.pemilik_pembangkit.some((p) => p.grup === 'swasta-atau-lain'));
});
test('wilayah: MW per status tidak melebihi total; celah tarif hijau tercatat', () => {
  for (const r of D.proyek_wilayah) assert.ok(Math.abs(r.beroperasi_mw + r.konstruksi_mw + r.rencana_mw + r.belum_diketahui_mw - r.mw) <= 3, r.provinsi);
  assert.deepEqual(D.celah.map((c) => c.kunci), ['tarif_hijau']);
  assert.doesNotMatch(JSON.stringify(D), /[—·]/);
});

test('satu pemilik satu baris: ejaan PLN, Indonesia Power, PJB digabung; Paiton tidak melebihi GEM', () => {
  assert.equal(namaPemilik('PLN -.PT Indonesia Power'), namaPemilik('PT. Indonesia Power'));
  assert.equal(namaPemilik('PLN - Java Bali Generation Unit / PT. PJB'), namaPemilik('PT. PJB'));
  assert.equal(namaPemilik('PT PLN Persero'), namaPemilik('PLN'));
  assert.notEqual(namaPemilik('bright PLN Batam'), namaPemilik('PLN'));
  assert.equal(D.pemilik_pembangkit.find((p) => /Paiton Energy/.test(p.pemilik)).kapasitas_mw, 1230);
});

test('total wilayah sama dengan total /proyek (daftar terpadu, E-37)', () => {
  const b = JSON.parse(fs.readFileSync(new URL('../public/data/proyek_terpadu.json', import.meta.url), 'utf8')).baris.filter((r) => !r.ragu && r.status !== 'ditunda' && r.status !== 'dibatalkan');
  const mw = b.filter((r) => r.tek !== 'penyimpanan' && r.tek !== 'nuklir').reduce((s, r) => s + (r.mw || 0), 0);
  assert.equal(D.proyek_wilayah.reduce((s, r) => s + r.proyek, 0), b.length);
  assert.ok(Math.abs(D.proyek_wilayah.reduce((s, r) => s + r.mw, 0) - mw) < 25);
});
