// Pemanen daftar resmi dan TKDN: pengurai pada cuplikan, penolakan hasil rusak, berkas lama dan tinjauan orang tidak tertimpa.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { urai, gabung, satukanAntrean, panen, SUMBER } from '../scripts/panen/daftar_resmi.mjs';
import { gabung as gabungTkdn } from '../scripts/panen/kemenperin_tkdn.mjs';
import { parseTkdn } from '../scripts/panen/panen_keuangan.mjs';

const fx = JSON.parse(fs.readFileSync(new URL('./fixture/daftar_resmi.json', import.meta.url), 'utf-8'));
const kini = '2026-12-25';

test('pengurai membaca tiap cuplikan sumber', () => {
  for (const [n, f] of Object.entries(urai)) {
    const r = f(fx[n]);
    assert.equal(r.length, 1, n); assert.ok(r[0].id && r[0].judul && r[0].url.startsWith('https://'), n);
  }
  assert.equal(urai.jetp(fx.jetp)[0].tanggal, '2025-12-11');
  assert.equal(urai.migas_icp(fx.migas_icp)[0].periode, '2026-11');
  assert.equal(urai.jdih_esdm(fx.jdih_esdm)[0].nomor, '14');
  assert.throws(() => urai.ebtke('<html>pemeliharaan</html>'));
  assert.throws(() => urai.ebtke('{"rows":[]}'), /format berubah/);
});

test('aturan baru hanya masuk antrean tinjau; tinjauan orang dan baris lama tidak tertimpa', () => {
  const mentah = Array.from({ length: 10 }, (_, i) => ({ ...urai.jdih_setneg(fx.jdih_setneg)[0], id: 'setneg-' + i, nomor: String(i) }));
  const a = gabung(null, mentah, { kode: 'jdih_setneg', kini, regulasi: [{ jenis: 'pp', nomor: '0', tahun: 2025 }] });
  assert.equal(a.baris.length, 9, 'yang sudah terbit di regulasi.json tidak diantre');
  assert.ok(a.baris.every((x) => x.status === 'perlu_tinjau' && x.diambil === kini));
  a.baris[0].status = 'ditolak';
  const b = gabung(a, mentah, { kode: 'jdih_setneg', kini: '2027-01-01', regulasi: [{ jenis: 'pp', nomor: '0', tahun: 2025 }] });
  assert.deepEqual(b.baris, a.baris);
});

test('hasil rusak ditolak: terlalu sedikit, kolom wajib hilang, menyusut; berkas lama utuh', async () => {
  const satu = urai.ebtke(fx.ebtke), banyak = Array.from({ length: 30 }, (_, i) => ({ ...satu[0], id: 'e-' + i }));
  assert.throws(() => gabung(null, satu, { kode: 'ebtke_siaran_pers', kini }), /ambang/);
  assert.throws(() => gabung(null, banyak.map((x) => ({ ...x, judul: '' })), { kode: 'ebtke_siaran_pers', kini }), /tanpa judul/);
  assert.throws(() => gabung({ mentah_terakhir: 80, baris: [] }, banyak, { kode: 'ebtke_siaran_pers', kini }), /ambang 40/);
  const akar = fs.mkdtempSync(path.join(os.tmpdir(), 'panen-')), berkas = path.join(akar, 'data/bot/panen/ebtke_siaran_pers.json');
  fs.mkdirSync(path.dirname(berkas), { recursive: true }); fs.writeFileSync(berkas, '{"baris":[]}');
  const bot = { ambilSopan: async () => ({ ok: true, teks: () => '{"data":[]}' }) };
  await assert.rejects(panen('ebtke_siaran_pers', { bot, kini, akar }), /0 baris/);
  assert.equal(fs.readFileSync(berkas, 'utf-8'), '{"baris":[]}');
  fs.rmSync(akar, { recursive: true });
  assert.ok(Object.values(SUMBER).every((s) => s.min > 0));
});

test('tkdn: kartu berkode HS, sorotan kata cari, dan komentar tetap terbaca di kolom yang benar', () => {
  const html = fx.tkdn.replace('<span>Berlaku</span>', '<i>HS 87116093</i><span>Berlaku</span>').replace('Merk UJI · Tipe NYY', '<!>Merk UJI<!> · <!>Tipe NYY<!>').replace('PT Kabel Uji', 'PT <mark class="x">Kabel</mark> Uji');
  assert.deepEqual(parseTkdn(html).rows, parseTkdn(fx.tkdn).rows);
});

test('tkdn: hanya menambah; baris lama tetap; hasil rusak ditolak', () => {
  const rows = parseTkdn(fx.tkdn).rows, halaman = [{ url: 'https://tkdn.kemenperin.go.id/sertifikat?q=kabel', rows }];
  const tua = { id: 'tkp_0007', kategori: 'kabel', pabrikan: 'PT Lama', produk: 'Kabel', tkdn_persen: 40, berlaku_sampai: '2027-01-01' };
  const lama = { jumlah: 1, meta: { celah: ['x'] }, baris: [tua] };
  const baru = gabungTkdn(lama, halaman, { kini });
  assert.equal(baru.jumlah, 2); assert.deepEqual(baru.baris[0], tua);
  assert.equal(baru.baris[1].id, 'tkp_0008'); assert.equal(baru.baris[1].tkdn_persen, 55.5); assert.equal(baru.baris[1].tanggal, kini);
  assert.equal(gabungTkdn(baru, halaman, { kini }), null, 'tidak ada yang baru, berkas tidak ditulis');
  assert.throws(() => gabungTkdn({ ...lama, baris: Array(10).fill(tua) }, halaman, { kini }), /ambang 5/);
  assert.throws(() => gabungTkdn(lama, [{ url: 'x', rows: rows.map((r) => ({ ...r, berlaku_sd: null })) }], { kini }), /masa berlaku/);
});

test('antrean: tinjauan orang di main menang; data-bot hanya menambah entri yang belum ada', () => {
  const main = { baris: [{ id: 'a', status: 'diterima' }], mentah_terakhir: 5 }, bot = { baris: [{ id: 'b', status: 'baru' }, { id: 'a', status: 'perlu_tinjau' }], mentah_terakhir: 9 };
  assert.deepEqual(satukanAntrean(main, bot).baris, [{ id: 'b', status: 'baru' }, { id: 'a', status: 'diterima' }]);
  assert.equal(satukanAntrean(main, { baris: [{ id: 'a', status: 'perlu_tinjau' }] }), main);
  assert.equal(satukanAntrean(null, bot), bot);
});
