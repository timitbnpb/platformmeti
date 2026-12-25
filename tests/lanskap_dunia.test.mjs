// Data lanskap dunia: sumber wajib, tanpa kembaran, peringkat campur satuan DITOLAK, berkas terbit sama dengan keluaran skrip.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { validasi, validasiPeringkat, peringkat, susun, daftarDirektori, namaBaku, acaraIcs, BANDING } from '../scripts/pipa/lanskap_dunia.mjs';

const baca = (f) => JSON.parse(fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8'));
const x = (nama, lain = {}) => ({ nama, sumber_url: 'https://contoh.org/a', tanggal_periksa: '2026-12-25', ...lain });

test('sumber dan tanggal periksa wajib; kembaran ditolak', () => {
  assert.deepEqual(validasi([x('Satu')]), []);
  assert.match(validasi([x('Satu', { sumber_url: null })])[0], /tanpa sumber/);
  assert.match(validasi([x('Satu', { tanggal_periksa: undefined })])[0], /tanggal periksa/);
  assert.match(validasi([x('PT Surya Tbk'), x('Surya')])[0], /kembaran/);
  assert.match(validasi([x('A', { situs: 'https://www.a.com/' }), x('B', { situs: 'http://a.com' })])[0], /kembaran/);
});

test('peringkat hanya dalam ukuran, satuan, dan tahun yang sama', () => {
  const b = (nama, nilai, lain) => x(nama, { ukuran: 'kirim_modul', satuan: 'GW', tahun: 2025, nilai, ...lain });
  const r = peringkat([b('a', 1), b('b', 2), b('c', 9, { tahun: 2024 }), b('d', 50, { satuan: 'MW' }), b('e', 3, { ukuran: 'pendapatan' }), b('f', 4, { ukuran: 'pendapatan' })]);
  assert.deepEqual(r.map((y) => y.peringkat && `${y.peringkat.ke}/${y.peringkat.dari}`), ['2/2', '1/2', null, null, null, null]);
  assert.deepEqual(validasiPeringkat(r), []);
});

test('peringkat campur satuan atau tahun DITOLAK', () => {
  const b = (nama, satuan, tahun, ke) => x(nama, { ukuran: 'kirim_modul', satuan, tahun, nilai: 1, peringkat: { ke, dari: 2 } });
  assert.ok(validasiPeringkat([b('a', 'GW', 2025, 1), b('b', 'MW', 2025, 2)]).length);
  assert.ok(validasiPeringkat([b('a', 'GW', 2025, 1), b('b', 'GW', 2024, 2)]).length);
  assert.ok(validasiPeringkat([x('c', { ukuran: 'pendapatan', nilai: 1, satuan: 'x', tahun: 1, peringkat: { ke: 1, dari: 1 } })]).length);
});

test('berkas terbit sama dengan keluaran skrip; org_id menunjuk direktori', () => {
  const { lanskap, forum } = susun();
  assert.deepEqual(baca('public/data/global/lanskap_dunia.json'), JSON.parse(JSON.stringify(lanskap)));
  assert.deepEqual(baca('public/data/forum_dunia.json'), forum);
  const dir = daftarDirektori(), ids = new Set(dir.map((o) => o.id)), nama = new Map(dir.map((o) => [namaBaku(o.nama), o.id]));
  for (const y of [...lanskap.perusahaan, ...lanskap.startup, ...lanskap.organisasi]) {
    if (y.org_id) assert.ok(ids.has(y.org_id), `${y.nama}: org_id ${y.org_id} tak ada`);
    else assert.ok(!nama.has(namaBaku(y.nama)), `${y.nama}: ada di direktori tanpa org_id`);
  }
  assert.ok([...BANDING].some((u) => lanskap.perusahaan.some((p) => p.ukuran === u && p.peringkat)));
});

test('forum: edisi bertanggal punya sumber; ICS hanya memuat edisi berikut yang bertanggal', () => {
  const { forum } = susun();
  for (const f of forum.baris) for (const e of [f.edisi_terakhir, f.edisi_berikut]) if (e) assert.ok(/^\d{4}-\d{2}-\d{2}$/.test(e.mulai) && e.selesai >= e.mulai && /^https?:/.test(e.sumber_url), f.nama);
  const n = forum.baris.filter((f) => f.edisi_berikut).length, a = acaraIcs(forum.baris);
  assert.equal(a.length, n);
  assert.equal(new Set(a.map((e) => e.id)).size, n);
  assert.equal(fs.readFileSync(new URL('../public/forum-dunia.ics', import.meta.url), 'utf8').split('BEGIN:VEVENT').length - 1, n);
});

test('kamus teks_dunia: kunci id sama dengan en, semua kode data berlabel', () => {
  const k = baca('public/data/teks_dunia.json'), { lanskap: d, forum } = susun();
  assert.deepEqual(Object.keys(k.id), Object.keys(k.en));
  const perlu = [...d.perusahaan.flatMap((p) => ['dn.seg.' + p.segmen, 'dn.uk.' + p.ukuran]), ...d.startup.map((s) => 'dn.bidang.' + s.bidang),
    ...d.organisasi.flatMap((o) => ['dn.lingkup.' + o.lingkup, 'dn.jenis.' + o.jenis, ...o.teknologi.map((t) => 'dn.tek.' + t)]),
    ...forum.baris.flatMap((f) => ['dn.jenis.' + f.jenis, 'dn.kawasan.' + f.kawasan, ...(f.frekuensi ? ['dn.frek.' + f.frekuensi] : []), ...f.teknologi.map((t) => 'dn.tek.' + t)])];
  for (const p of new Set(perlu)) assert.ok(k.id[p], p);
});

test('tiap pemain punya profil /o/<id> yang sah: direktori atau dn_*; id dn_* dilayani server dan masuk indeks cari', async () => {
  const { lanskap: d } = susun(), { halamanProfil } = await import('../src/profil.js'), { bangunIndeks } = await import('../scripts/pipa/indeks_cari.mjs');
  const semua = [...d.perusahaan, ...d.startup, ...d.organisasi];
  for (const y of semua) assert.match(y.org_id || y.id || '', /^[A-Za-z0-9_-]{4,60}$/, y.nama);
  const dn = semua.filter((y) => y.id);
  assert.equal(new Set(dn.map((y) => y.id)).size, new Set(dn.map((y) => namaBaku(y.nama))).size);
  const env = { ASSETS: { fetch: async (r) => { const p = new URL(r.url).pathname; return new Response(p === '/o' ? '<title>x</title><!--meta-->' : fs.readFileSync(new URL('../public' + p, import.meta.url))); } } };
  const url = new URL('https://contoh.org/o/' + dn[0].id);
  assert.match(await (await halamanProfil(new Request(url), env, url, 'o', dn[0].id)).text(), /<title>[^<]+\| Direktori METI/);
  assert.equal(await halamanProfil(new Request(url), env, url, 'o', 'dn_tidakada'), null);
  const u = new Set(bangunIndeks().org.map((e) => e.u));
  for (const y of dn) assert.ok(u.has('/o/' + y.id), y.nama);
});

test('nama tanpa keterangan berbahasa Indonesia; anggota bukan hitungan negara kegiatan; tabel label-nilai terbaca', () => {
  const { lanskap: d, forum } = susun();
  for (const y of [...d.perusahaan, ...d.startup, ...d.organisasi]) assert.doesNotMatch(y.nama, /\((dulu|grup|Perkumpulan)\b/, y.nama);
  for (const f of forum.baris) for (const p of f.penyelenggara) if (typeof p === 'string') assert.doesNotMatch(p, /Prakarsa|pemerintah| dan (FWTM)/i, p);
  for (const o of d.organisasi) if (['RMI', 'Energy Sector Management Assistance Program', 'I-TRACK Foundation', 'Global Environment Facility'].includes(o.nama)) assert.equal(o.anggota, null, o.nama);
  assert.match(fs.readFileSync(new URL('../public/inti/jm.css', import.meta.url), 'utf8'), /th:where\(\[scope="row"\]\)\{color:var\(--ink\)/);
});

test("padanan: daftar yang terlalu luas tidak ditampilkan sebagai padanan", async () => {
  const { padanan, PADAN_MAKS } = await import("../scripts/pipa/lanskap_dunia.mjs");
  const org = (n) => Array.from({ length: n }, (_, i) => ({ id: "o" + i, nama: "O" + i, kategori: { kode: "swasta" }, peran_rantai: ["IPP"] }));
  assert.equal(padanan("pembangkit", org(PADAN_MAKS)).n, PADAN_MAKS);
  assert.deepEqual(padanan("pembangkit", org(PADAN_MAKS + 1)), { n: 0, contoh: [], luas: true });
});
