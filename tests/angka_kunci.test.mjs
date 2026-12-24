// Registri angka kunci dan agregat proyek: semua keluaran memakai satu dataset dan satu fungsi hitung.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { bangun, muat } from '../scripts/pipa/angka_kunci.mjs';
import { agregat, aktif, terbarukan, kanonik, barisRinci } from '../public/inti/agregat_proyek.js';
import { segarkan } from '../public/inti/kesegaran.js';
import { gabungGanda } from '../scripts/pipa/orang_gabung.mjs';

const J = (f) => JSON.parse(fs.readFileSync(new URL(`../public/data/${f}.json`, import.meta.url), 'utf8'));
const terbit = J('angka_kunci');

test('angka_kunci: terbit sama dengan hasil bangun, lengkap dan bersumber', () => {
  assert.deepEqual(terbit, bangun(muat()));
  assert.ok(terbit.angka.length >= 20);
  assert.equal(new Set(terbit.angka.map((a) => a.id)).size, terbit.jumlah);
  for (const a of terbit.angka) {
    assert.ok(Number.isFinite(a.nilai), a.id);
    assert.ok(a.nama.id && a.nama.en && a.definisi.id && a.definisi.en && a.tahun && a.tingkat_bukti, a.id);
    assert.match(a.besaran, /^(energi-primer|pembangkitan|kapasitas|proyek|pelaku|emisi|investasi|harga|akses)$/);
    assert.match(a.sumber.url, /^(https?:\/\/|\/)/, a.id);
    for (const p of a.pembanding) assert.ok(p.nama && Number.isFinite(p.nilai) && p.tahun && p.url, a.id);
  }
});

test('proyek: ringkas, /proyek, peta, dan angka kunci sama', () => {
  const tp = J('proyek_terpadu'), r = J('ringkas'), ag = agregat(kanonik(tp));
  const a = (id) => terbit.angka.find((x) => x.id === id).nilai;
  const hidup = kanonik(tp).filter(aktif), mwUtama = agregat(hidup.filter(terbarukan)).mw;   // E-37
  assert.equal(r.hitung.proyek, hidup.length);
  assert.equal(barisRinci(tp, J('proyek')).length, ag.jumlah);
  assert.equal(a('proyek_terlacak'), hidup.length);
  assert.equal(a('kapasitas_proyek'), mwUtama);
  assert.equal(r.kartu.find((k) => k.kode === 'kapasitas').nilai, mwUtama);
  // layar /proyek: jumlah dan MW per status sama dengan agregat, dan tiap status punya tempat di saringan dan legenda
  const layar = agregat(barisRinci(tp, J('proyek')).map((p) => ({ status: p.status[0].nilai, tek: p.teknologi, mw: p.kapasitas[0]?.nilai })));
  assert.deepEqual(layar.status, ag.status);
  const src = fs.readFileSync(new URL('../public/proyek.js', import.meta.url), 'utf8');
  const daftar = (re) => JSON.parse(src.match(re)[1]);
  const urut = [...daftar(/const TAHAP = (\[[^\]]*\])/), 'ditunda', 'dibatalkan', 'tidak-diketahui'];
  assert.match(src, /const URUT_ST = \[\.\.\.TAHAP, "ditunda", "dibatalkan"\]/);
  for (const k of Object.keys(ag.status)) assert.ok(urut.includes(k), k);
});

test('kesegaran dihitung dari umur saat tampil', () => {
  const d = { dataset: [{ dibangun: '2026-01-01', segar: 14, basi: 45, status: 'segar' }] };
  assert.equal(segarkan(d, '2026-01-10').dataset[0].status, 'segar');
  assert.equal(segarkan(d, '2026-02-01').dataset[0].status, 'perlu');
  assert.equal(segarkan(d, '2026-06-01').ringkas.basi, 1);
});

test('orang ganda: hanya nama dan afiliasi sama yang digabung', () => {
  const { baris, alias } = gabungGanda([{ id: 'pm_1', nama: 'A B', organisasi_id: 'x' }, { id: 'o_1', nama: 'A B', organisasi_id: 'x' }, { id: 'o_2', nama: 'A B', organisasi_id: 'y' }]);
  assert.equal(baris.length, 2);
  assert.equal(alias.pm_1, 'o_1');
});

test('tidak ada pangsa provinsi mustahil dan sumber kembar', () => {
  for (const b of J('banding_provinsi').baris) assert.ok(!(b.sistem.pangsa_ebt_persen > 100), b.nama);
  for (const e of J('kuadran').entitas) for (const v of Object.values(e.skor)) if (v?.sumber) assert.equal(new Set(v.sumber.map((s) => s.url + s.judul)).size, v.sumber.length, e.nama);
  for (const x of J('peristiwa_ebt').baris) if (x.kapasitas) assert.equal(new Set(x.kapasitas.map((k) => k.mw)).size, x.kapasitas.length);
});
