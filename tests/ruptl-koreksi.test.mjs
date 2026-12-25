// Koreksi RUPTL yang dicocokkan dengan gambar halaman (data/ruptl_koreksi.json) terpasang di berkas terbit dan tidak bisa hilang diam-diam.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { terapkanRuptl, ringkasRuptl } from '../scripts/pipa/data_energi.mjs';

const J = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));
const d = J('public/data/ruptl.json'), k = J('data/ruptl_koreksi.json'), per = new Map(d.baris.map((b) => [b.id, b]));

test('berkas terbit sudah memuat semua koreksi, dan memasangnya lagi tidak mengubah apa pun', () => {
  assert.deepEqual(terapkanRuptl(d.baris), d.baris, 'jalankan node scripts/pipa/data_energi.mjs ruptl-koreksi');
  assert.deepEqual(d.ringkasan, ringkasRuptl(d.baris));
  assert.equal(d.meta.jumlah, d.baris.length);
  for (const id of Object.keys(k.baris)) assert.ok(per.has(id), `koreksi menunjuk baris yang tidak ada: ${id}`);
});
test('hasil urai yang salah ditolak: sel tetangga yang ikut terjumlah kembali ke angka naskah', () => {
  const salah = [{ id: 'rp_9cd2276f', tabel_ruptl: 'A1', nama: 'PLTS tersebar PLTS BESS Sumatera 2', kapasitas_mw: 602, kapasitas_catatan: 'jumlah 2 tahap/unit: 300 + 302', nama_perlu_tinjau: true }, { id: 'rp_d62a6be3', tabel_ruptl: 'C12', nama: 'PLTS Sumba', kapasitas_mw: 8 }];
  const [b, ...sisa] = terapkanRuptl(salah);
  assert.equal(sisa.length, 0);
  assert.equal(b.kapasitas_mw, 302); assert.equal(b.kapasitas_catatan, null); assert.ok(!('nama_perlu_tinjau' in b));
});
test('jumlah tahap di catatan sama dengan kapasitasnya', () => {
  for (const b of d.baris) {
    const m = /tahap\/unit: ([\d. +]+)/.exec(b.kapasitas_catatan || '');
    if (m) assert.ok(Math.abs(m[1].split('+').reduce((n, x) => n + Number(x), 0) - b.kapasitas_mw) < 0.01, `${b.id} ${b.nama}: ${m[1]} != ${b.kapasitas_mw}`);
  }
});
test('Aceh sama dengan rekap Tabel A1.9: panas bumi 10 MW, surya bernama 302,3 MW, baterai 250 MW', () => {
  const n = (t) => +d.baris.filter((b) => b.tabel_ruptl === 'A1' && b.teknologi === t).reduce((a, b) => a + b.kapasitas_mw, 0).toFixed(2);
  assert.deepEqual([n('panas-bumi'), n('surya'), n('penyimpanan')], [10, 302.3, 250]);
});
test('pengembang RUPTL menunjuk baris yang masih ada', () => {
  assert.deepEqual(Object.keys(J('public/data/ruptl_pengembang.json').baris).filter((id) => !per.has(id)), []);
});
