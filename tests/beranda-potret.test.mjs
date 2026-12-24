// Potret beranda: ukuran di bawah 40 KB, bentuk lengkap, sama dengan agregat proyek dan angka kunci.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { bangun, muat, BATAS } from '../scripts/pipa/beranda.mjs';
import { aktif, agregat, kanonik } from '../public/inti/agregat_proyek.js';

const teks = fs.readFileSync(new URL('../public/data/beranda.json', import.meta.url), 'utf8');
const teksRinci = fs.readFileSync(new URL('../public/data/beranda_rinci.json', import.meta.url), 'utf8');
const P = JSON.parse(teks), R = JSON.parse(teksRinci), B = { ...R, ...P, asal: { ...R.asal, ...P.asal } };

test('beranda.json: di bawah batas dan sama dengan hasil bangun', () => {
  assert.ok(Buffer.byteLength(teks) < BATAS && Buffer.byteLength(teksRinci) < BATAS);
  const d = JSON.parse(JSON.stringify(bangun(muat())));
  // minggu dan cap tanggal ikut berita harian (digabung otomatis tanpa berkas ini), jadi tidak dibandingkan
  for (const k of ['angka', 'peluang', 'tahap', 'teknologi', 'provinsi', 'logo']) assert.deepEqual(B[k], d[k], k + ' basi: jalankan node scripts/pipa/beranda.mjs');
});

test('beranda.json: bentuk, batas jumlah, asal tiap bagian', () => {
  for (const k of ['angka', 'minggu', 'peluang', 'tahap', 'teknologi', 'provinsi', 'agenda', 'hitung', 'logo']) assert.ok(B[k] && B.asal[k], k);
  assert.ok(B.minggu.length <= 12 && B.peluang.length <= 12 && B.agenda.length <= 4);
  assert.equal(B.provinsi.length, 38);
  assert.equal(B.logo.length, 24);
  for (const x of B.minggu) assert.ok(x.jenis && x.judul && x.tanggal && x.tautan, x.judul);
  for (const x of B.peluang) assert.ok(x.nama && x.tahap && x.tautan && x.sumber.url, x.nama);
  for (const l of B.logo) assert.ok(fs.existsSync(new URL('../public' + l.logo, import.meta.url)), l.logo);
  assert.doesNotMatch(teks + teksRinci, /[\u2014\u00b7]/);
  const ag = agregat(kanonik(muat().proyek_terpadu));
  assert.deepEqual(B.tahap, ag.status);
  const hidup = kanonik(muat().proyek_terpadu).filter(aktif).length;
  assert.equal(B.hitung.proyek, hidup);
  assert.equal(B.angka.find((a) => a.id === 'proyek_terlacak').nilai, hidup);
});
