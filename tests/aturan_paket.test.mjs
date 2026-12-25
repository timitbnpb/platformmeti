// Logika baru paket aturan: silsilah aturan, status isu dari umur kabar, penggabungan forum dunia ke kalender, batas usulan insentif, kamus teks_aturan.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { silsilah } from '../public/regulasi_silsilah.js';
import { statusKabar, posisiProgram } from '../scripts/pipa/isu_bangun.mjs';
import { dariForum, samaAcara } from '../scripts/pipa/potret_kalender.mjs';
import { nilaiInsentif } from '../public/inti/insentif_cek.js';
import { perkaya, nomorRingkas } from '../scripts/pipa/insentif_fiskal.mjs';

const J = (f) => JSON.parse(readFileSync(new URL('../public/data/' + f, import.meta.url), 'utf8'));

test('silsilah: rantai 3 aturan urut tanggal; pasangan saja, rujukan luar basis, dan jenis lain tidak dihitung', () => {
  const a = { id: 'a', tahun: 2001 }, b = { id: 'b', tahun: 2002, ikatan: [{ ke: 'a', jenis: 'mencabut' }] };
  const c = { id: 'c', tahun: 2003, ikatan: [{ ke: 'b', jenis: 'mengubah' }, { ke: 'tidak-ada', jenis: 'mencabut' }, { ke: 'd', jenis: 'merujuk' }] }, d = { id: 'd', tahun: 2004 };
  const M = new Map([c, a, d, b].map((r) => [r.id, r]));
  assert.deepEqual(silsilah('a', M).map((x) => x.r.id), ['a', 'b', 'c']);
  assert.deepEqual(silsilah('a', M)[1].mencabut, ['a']);
  assert.deepEqual(silsilah('d', M), []);
  assert.deepEqual(silsilah('a', new Map([['a', a], ['b', b]])), []);
});

test('isu: aktif tanpa kabar 6 bulan mereda; tahun berjalan, tanpa tanggal, dan status lain tidak diubah', () => {
  assert.equal(statusKabar('aktif', ['2026-06-24'], '2026-12-25'), 'mereda');
  assert.equal(statusKabar('aktif', ['2026-06-25'], '2026-12-25'), 'aktif');
  assert.equal(statusKabar('aktif', ['2026'], '2026-12-25'), 'aktif');
  assert.equal(statusKabar('aktif', [null], '2026-12-25'), 'aktif');
  assert.equal(statusKabar('selesai', ['2020'], '2026-12-25'), 'selesai');
  assert.deepEqual(posisiProgram(['x'], [{ program_id: 'p', dasar_hukum: [{ reg_id: 'y' }], posisi_meti: [{}] }, { program_id: 'q', dasar_hukum: [{ reg_id: 'x' }] }]), []);
  const isu = J('isu.json').baris;
  assert.ok(isu.some((i) => i.posisi_program?.length));
  const reg = new Map(J('regulasi.json').baris.map((r) => [r.id, r]));
  assert.deepEqual(isu.flatMap((i) => i.regulasi_ids.filter((x) => reg.get(x)?.status === 'dicabut').map((x) => i.id + ' ' + x)), []);
});

test('kalender: forum yang sama tidak digandakan, kawasan lain dan yang lewat ditolak, idempoten', () => {
  const f = (nama, mulai, lain = {}) => ({ nama, singkatan: null, kawasan: 'global', penyelenggara: ['X'], edisi_berikut: { mulai, sumber_url: 'https://contoh.example/a' }, ...lain });
  const kal = { jumlah: 1, baris: [{ id: 'kd_1', tanggal: '2027-07-07', judul: 'ASIA Sustainable Energy Week 2027' }] };
  assert.ok(samaAcara(f('ASEAN Sustainable Energy Week', '2027-07-07'), kal.baris[0]));
  const forum = [f('ASEAN Sustainable Energy Week', '2027-07-07'), f('Kongres Baru', '2027-05-01'), f('Forum Eropa', '2027-05-01', { kawasan: 'eropa' }), f('Sudah Lewat', '2026-01-01')];
  const h = dariForum(kal, forum, '2026-12-25');
  assert.deepEqual(h.baris.map((b) => b.id), ['fd_kongres-baru-2027', 'kd_1']);
  assert.equal(h.jumlah, 2);
  assert.deepEqual(dariForum(h, forum, '2026-12-25'), h);
  const t = J('kalender.json');
  assert.equal(t.jumlah, t.baris.length);
});

test('insentif: batas usulan lewat menjadi "perlu dicek", besaran terpasang hanya pada yang dibaca, status satu kosakata', () => {
  const r = { id: 'x', status_berlaku: 'berlaku', judul_resmi: 'x', teknologi: ['semua pembangkit'], batas_usulan: '2025-12-31' };
  const jawab = { pembangkit: true, industri: true };
  const lewat = nilaiInsentif({ ...J('insentif_fiskal.json').baris.find((b) => b.id === 'if_tax_holiday') }, jawab, '2026-12-25');
  assert.notEqual(lewat.kelompok, 'ya');
  assert.notEqual(nilaiInsentif(r, jawab, '2025-01-01').alasan, 'batas_lewat');
  assert.equal(nomorRingkas('Peraturan Menteri Keuangan Nomor 154/PMK.011/2008 Tahun 2008'), 'PMK 154/PMK.011/2008');
  assert.equal(perkaya([{ id: 'tanpa', nomor_aturan: 'PP 1/2000' }])[0].besaran, undefined);
  const F = J('insentif_fiskal.json').baris, I = J('insentif.json').baris;
  assert.deepEqual(F, perkaya(F), 'jalankan node scripts/pipa/insentif_fiskal.mjs --perkaya');
  for (const b of F.filter((x) => x.besaran)) assert.ok(b.besaran.id && b.besaran.en && b.besaran_dibaca, b.id);
  for (const b of [...F, ...I]) assert.ok(['berlaku', 'tidak berlaku', 'berlaku-belum-dicek'].includes(b.status_berlaku), b.id);
  for (const b of I) { const x = F.find((y) => y.sumber_url === b.sumber_url); if (x) assert.equal(b.status_berlaku, x.status_berlaku, b.id); }
});

test('teks_aturan: kunci id dan en setara dan semua tt("atr.*") yang dipakai ada', () => {
  const T = J('teks_aturan.json');
  assert.deepEqual(Object.keys(T.id).sort(), Object.keys(T.en).sort());
  for (const f of ['regulasi.js', 'keuangan_hijau.js', 'isu_umum.js', 'isu_detail.js', 'istilah.js']) for (const m of readFileSync(new URL('../public/' + f, import.meta.url), 'utf8').matchAll(/tt\("((?:atr|ic)\.[a-z0-9._]*[a-z0-9_])"[,)]/g)) assert.ok(m[1] in T.id, f + ' ' + m[1]);
});
