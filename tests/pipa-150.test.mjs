// Rekomendasi 150, data: nomor 26, 28, 30, 31, 32, 33, 34, 35, 36.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { susunKesegaran } from '../scripts/pipa/riwayat.mjs';
import { rangkai } from '../scripts/pipa/rangkai.mjs';
import { keCsv, bahanSitasi } from '../public/data_unduh.js';
import { turunanIkatan } from '../scripts/pipa/regulasi_koreksi.mjs';
import { muat, periksa } from '../scripts/pipa/konsistensi.mjs';
import { terapkanTerpadu } from '../scripts/pipa/proyek_koreksi.mjs';
import { aktif, kanonik } from '../public/inti/agregat_proyek.js';
import { buatEnv } from './_bantu.mjs';
import worker from '../src/worker.js';

const teks = (f) => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const data = (f) => JSON.parse(teks('public/data/' + f));

test('26: tanggal di laporan kesegaran sama dengan dibangun_pada berkasnya', () => {
  // berita digabung lewat PR tersendiri (D25), jadi laporan di main boleh tertinggal untuk berita saja
  const k = data('kesegaran.json');
  for (const x of k.dataset.filter((x) => !x.kunci.startsWith('berita'))) assert.equal(x.dibangun, data(x.kunci + '.json').dibangun_pada.slice(0, 10), x.kunci);
  assert.ok(k.dataset.length > 10);
  assert.deepEqual(data('kesegaran_publik.json').dibangun_pada, k.dibangun_pada);
});
test('26: langkah akhir (kesegaran) tetap jalan di tiap jadwal walau langkah lain gagal', async () => {
  for (const jadwal of ['harian', 'mingguan', 'bulanan']) {
    const lap = await rangkai({ jadwal, kini: '2026-12-29', tulis: false, ada: () => false, panenFn: async () => ({ hasil: [], isu: [] }), lariFn: async () => ({ kode: 1, teks: 'gagal' }), log: () => {} });
    assert.match(lap['akhir:riwayat.mjs --kesegaran'], /^gagal/, jadwal);   // dipanggil, bukan "dilewati"
    assert.match(lap['akhir:potret_pengguna.mjs'], /^gagal/, jadwal);
  }
});
test('30: tarif yang masa berlakunya lewat ditandai basi (peringatan, bukan uji tanggal)', () => {
  const baca = (f) => { if (f !== 'tarif_harga.json') throw new Error('tak ada'); return data(f); };
  assert.notEqual(susunKesegaran('2026-12-31', baca).dataset[0].status, 'basi');
  assert.equal(susunKesegaran('2027-01-01', baca).dataset[0].status, 'basi');
});
test('30: tarif triwulan IV 2026 ada dengan tautan penetapan; triwulan I 2027 tidak diisi', () => {
  const t = data('tarif_harga.json').baris.filter((b) => b.kelompok === 'tarif_listrik');
  const q4 = t.filter((b) => b.periode === '2026-Q4');
  assert.equal(q4.length, 5);
  assert.ok(q4.every((b) => b.berlaku_sampai === '2026-12-31' && b.penetapan_url.startsWith('https://www.pln.co.id/')));
  const gol = data('plts_atap_hitung.json').tarif.map((x) => x.golongan);
  assert.equal(new Set(gol).size, gol.length, 'kalkulator: satu baris per golongan');
});
test('31: halaman biaya memuat tarif berlaku per golongan beserta periode dan dasar hukum', () => {
  const b = data('pasar_listrik.json').tarif.berlaku;
  assert.equal(b.golongan.length, 13);
  assert.ok(b.dari && b.sampai && b.dasar_hukum && b.golongan.every((g) => g.rp_kwh > 0));
  assert.ok(data('pasar_listrik.json').sumber.some((s) => s.id === b.sumber_id));
  assert.match(teks('public/pasar_listrik.js'), /tb-berlaku/);
});
test('28: CSV dataset utama memuat kolom bersarang yang dulu hilang; kolom internal tidak ikut', () => {
  const kepala = (f, p) => keCsv(data(f)[p]).split('\r\n')[0].slice(1).split(',');
  const wajib = [['rued.json', 'baris', ['realisasi.ebt_mw', 'realisasi.sumber_url']], ['lelang.json', 'putaran', ['penyelenggara.nama', 'lokasi.teks']],
    ['pendanaan.json', 'pendanaan', ['sumber.url']], ['proyek_terpadu.json', 'baris', ['status_sumber.jenis', 'status_sumber.url', 'pemilik.nama']]];
  for (const [f, p, kolom] of wajib) { const k = kepala(f, p); for (const c of kolom) assert.ok(k.includes(c), `${f}: ${c}`); }
  const c = keCsv([{ a: { nama: 'x', surel: 'r@x.id', catatan_internal: 'z' }, b: [{ n: 1 }, { m: 2 }] }]);
  assert.equal(c.slice(1), 'a.nama,b.n,b.m\r\nx,1; ,; 2\r\n');
});
test('32: aturan dicabut atau diubah yang punya pasangan menampilkannya di JSON dan CSV', () => {
  assert.deepEqual(turunanIkatan({ ikatan: [{ ke: 'b', jenis: 'mencabut' }], diikat_oleh: [{ dari: 'c', jenis: 'mengubah' }] }),
    { ikatan: [{ ke: 'b', jenis: 'mencabut' }], diikat_oleh: [{ dari: 'c', jenis: 'mengubah' }], mencabut: ['b'], diubah_oleh: ['c'] });
  const r = data('regulasi.json').baris;
  for (const x of r) for (const i of x.diikat_oleh || []) assert.ok(x[i.jenis === 'mencabut' ? 'dicabut_oleh' : 'diubah_oleh'].includes(i.dari), x.id);
  assert.match(keCsv(r), /keppres-104-2003[^\n]*perpres-8-2011/);
});
test('33: kutipan tidak pernah memakai tanggal akses sebagai tanggal terbit', () => {
  const x = bahanSitasi({ berkas: 'a.json' }, { origin: 'https://x.test', akses: '2026-12-29' });
  assert.equal(x.tanggal, null); assert.equal(x.tahun, null); assert.equal(x.akses, '2026-12-29');
  assert.match(teks('public/data.js'), /kdt\.sit\.tgl_tak/);
});
test('34: daftar duplikat proyek kosong, dan duplikat baru di daftar terpadu tertangkap', () => {
  const d = muat();
  assert.deepEqual(periksa(d).peringatan.duplikat.filter((x) => x.jenis === 'proyek'), [], 'putuskan di data/proyek_koreksi.json (gabung_ke atau beda)');
  const asli = kanonik(d.proyek_terpadu)[0];
  d.proyek_terpadu = { ...d.proyek_terpadu, baris: [...d.proyek_terpadu.baris, { ...asli, id: 'baru_ganda' }] };
  assert.equal(periksa(d).peringatan.duplikat.length, 1);
  assert.equal(terapkanTerpadu([{ id: 'a', asal: [], nama: 'N' }], [{ id: 'a', medan: 'beda', nilai: 'b' }])[0].beda, undefined);
});
test('35: tiap angka jumlah proyek punya definisi dan cocok satu sama lain', () => {
  const t = data('proyek_terpadu.json'), semua = kanonik(t).length, n = kanonik(t).filter(aktif).length;
  const ak = data('angka_kunci.json').angka.find((x) => x.id === 'proyek_terlacak');
  assert.equal(ak.nilai, n); assert.equal(data('beranda.json').hitung.proyek, n);
  assert.equal(data('proyek_rekon.json').angka_proyek.terlacak, semua);
  const kamus = JSON.parse(teks('public/i18n/id.json'));
  assert.match(kamus['pj.k.total'], /aktif.*tanpa ditunda, dibatalkan/);
  assert.match(kamus['pj.ex.daftar.j'], /termasuk yang ditunda dan dibatalkan/);
  assert.match(kamus['cak.jawaban.isi'], /termasuk ditunda dan dibatalkan/);
  assert.match(kamus['bd.isi.proyek'], /aktif/);
});
test('36: harapan status di pantau.yml sama dengan jawaban Worker untuk tamu', async () => {
  const pasang = [...teks('.github/workflows/pantau.yml').match(/for pasang in (.+); do/)[1].matchAll(/"(\S+) (\d{3})"/g)].map((m) => [m[1], Number(m[2])]);
  assert.ok(pasang.some(([p, k]) => p === '/' && k === 200) && pasang.some(([, k]) => k === 302), 'beranda publik dan satu halaman terkunci');
  const { env, tutup } = await buatEnv({ tambahan: { ASSETS: { fetch: async () => new Response('<html></html>', { headers: { 'content-type': 'text/html' } }) } } });
  try {
    for (const [p, harap] of pasang) assert.equal((await worker.fetch(new Request('https://uji.test' + p), env, { waitUntil() {} })).status, harap, p);
  } finally { await tutup(); }
});
