// Anggaran kinerja (ratchet): ukuran JS, CSS, dan data yang diunduh layar tidak boleh membengkak diam-diam.
// Ambang hanya boleh DITURUNKAN. Berkas melewati ambang = pecah berkasnya (impor malas, potongan data), bukan naikkan angkanya.
// Padanan di browser (jumlah permintaan dan byte muatan awal): tests/e2e-browser/anggaran.spec.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const PUB = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../public');
const jalan = (d, h = []) => { for (const n of fs.readdirSync(path.join(PUB, d), { withFileTypes: true })) { const p = path.posix.join(d, n.name); if (n.isDirectory()) { if (p !== 'vendor') jalan(p, h); } else h.push(p); } return h; }; // vendor/: pustaka pihak ketiga, bukan kode kita
const SEMUA = jalan('');
const ukuran = (f) => fs.statSync(path.join(PUB, f)).size;

// Ambang umum = berkas terbesar (di luar daftar sisa) per 2 Des 2026 + 5%: proyek.js 71.670 B, inti/jm.css 89.488 B.
const AMBANG = { js: 75_250, css: 93_960 };
// Berkas sisa: sudah di atas ambang umum saat anggaran dipasang. Hanya boleh menyusut (angka = ukuran 2 Des 2026); turunkan angkanya tiap kali dipecah.
const SISA = {
  'direktori.js': 315_216, // port direktori satu berkas; pecah per tab lewat import() malas
  'direktori.css': 272_120, // gaya port direktori; pecah per tab bersama direktori.js
};
// Data: berkas public/data di atas 1,5 MB wajib tercatat di salah satu daftar di bawah, dengan alasan.
const BATAS_DATA = 1_500_000;
const DIMUAT_LAYAR = { // pengecualian: masih diunduh utuh oleh layar; hanya boleh menyusut
  'data/hukum/katalog.json': 3_110_159, // dimuat hukum_isi.js; sedang dipecah di tiket lain (butir 17, pustaka hukum)
  'data/riset.json': 1_716_097, // tab Riset direktori (direktori.js memuat /data/<nama>.json); belum dipecah
};
const SUMBER_PIPA = [ // berkas utuh, sumber kebenaran pipa dan uji; layar memuat potongannya (scripts/pipa/potong_data.mjs)
  'data/istilah.json', // layar: data/istilah/indeks.json + p-<n>.json
  'data/kembaran/objek-fakta.json', // layar: data/kembaran/fakta/<ember>.json
];

for (const [ext, batas] of Object.entries(AMBANG)) {
  test(`tiap berkas .${ext} di bawah ${batas} B, berkas sisa tidak membesar`, () => {
    const berkas = SEMUA.filter((f) => f.endsWith('.' + ext));
    assert.ok(berkas.length > 100, `hanya ${berkas.length} berkas .${ext} terbaca`);
    const lewat = berkas.map((f) => [f, ukuran(f), SISA[f] ?? batas]).filter(([, n, b]) => n > b).map(([f, n, b]) => `${f}: ${n} B > ${b} B`);
    assert.deepEqual(lewat, []);
  });
}

test('daftar sisa dan pengecualian tidak basi: berkasnya ada, masih di atas ambang, dan angkanya mengikuti ukuran (ratchet turun)', () => {
  for (const [f, b] of Object.entries(SISA)) { assert.ok(ukuran(f) > AMBANG[f.split('.').pop()], `${f} sudah di bawah ambang umum: hapus dari SISA`); assert.ok(ukuran(f) > b * 0.9, `${f} menyusut > 10%: turunkan angka SISA ke ${ukuran(f)}`); }
  for (const [f, b] of Object.entries(DIMUAT_LAYAR)) { if (!fs.existsSync(path.join(PUB, f))) continue; /* sudah dipecah dan dipindah tiket lain */ assert.ok(ukuran(f) > BATAS_DATA, `${f} sudah di bawah batas: hapus dari DIMUAT_LAYAR`); assert.ok(ukuran(f) <= b, `${f}: ${ukuran(f)} B > ${b} B (hanya boleh menyusut)`); }
});

test('tiap berkas public/data di atas 1,5 MB tercatat (pengecualian layar atau sumber pipa)', () => {
  const besar = SEMUA.filter((f) => f.startsWith('data/') && f.endsWith('.json') && ukuran(f) > BATAS_DATA);
  assert.deepEqual(besar.filter((f) => !(f in DIMUAT_LAYAR) && !SUMBER_PIPA.includes(f)), [], 'berkas data baru di atas 1,5 MB: pecah (potong_data.mjs) atau catat dengan alasan');
});

test('sumber pipa tidak diunduh layar: tak ada literal jalurnya di JS public', () => {
  const js = SEMUA.filter((f) => f.endsWith('.js')).map((f) => [f, fs.readFileSync(path.join(PUB, f), 'utf-8')]);
  for (const f of SUMBER_PIPA) {
    const rel = f.slice(5).replace(/[.]/g, '\\.'), re = new RegExp(`["'\`](?:/data/)?${rel}["'\`]`); // "/data/x.json" atau muatData("x.json"); sebutan di komentar tidak dihitung
    assert.deepEqual(js.filter(([, s]) => re.test(s)).map(([n]) => n), [], f);
  }
});

test('penjaga pemeriksa: literal muat tertangkap, komentar tidak', () => {
  const re = /["'`](?:\/data\/)?istilah\.json["'`]/;
  assert.ok(re.test('muatData("istilah.json")') && re.test('fetch(`/data/istilah.json`)'));
  assert.ok(!re.test('/* turunan /data/istilah.json */') && !re.test('"/data/istilah/indeks.json"'));
});
