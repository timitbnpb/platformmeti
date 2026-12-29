// Rekomendasi 74, 75, 76, 78, 79, 83, 84, 86: unduhan data membawa sumber, lisensi, tanggal; riwayat nilai; data basi sebagai peringatan.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { registerHooks } from 'node:module';
import { keCsv, rataUnduh, paketProvinsi, LISENSI_GEM } from '../public/data_unduh.js';
import { lisensiBerkas } from '../scripts/pipa/lisensi.mjs';
import { bangun } from '../scripts/pipa/katalog_data.mjs';
import { potret, bandingkan, susunKeluaran } from '../scripts/pipa/riwayat.mjs';
import { riwayatPublik } from '../scripts/pipa/potret_pengguna.mjs';
import { laporanBasi } from '../scripts/panen/pantau_sumber.mjs';

registerHooks({ resolve: (s, c, lanjut) => lanjut(s === '/data_unduh.js' ? new URL('../public/data_unduh.js', import.meta.url).href : s, c) });
const { BERKAS_KAMUS, kamusBerkas, artiKolom } = await import('../public/data_kamus.js');
const KAM = JSON.parse(fs.readFileSync(new URL('../public/i18n/kamus_kolom.json', import.meta.url), 'utf8'));

const data = (f) => JSON.parse(fs.readFileSync(new URL('../public/data/' + f, import.meta.url), 'utf8'));
const kolomDari = (rows) => keCsv(rows).split('\r\n')[0].slice(1).split(',');

test('74: CSV proyek dan profil provinsi berisi status, kapasitas, dan sumber', () => {
  const p = rataUnduh('proyek.json', data('proyek.json').baris), w = rataUnduh('wilayah.json', data('wilayah.json').baris);
  for (const k of ['status', 'status_sumber_url', 'kapasitas', 'kapasitas_sumber_url', 'lisensi_sumber']) assert.ok(kolomDari(p).includes(k), k);
  for (const k of ['status_rued', 'kapasitas_total_mw', 'kapasitas_sumber_url', 'rued_sumber_url']) assert.ok(kolomDari(w).includes(k), k);
  assert.ok(p.every((r, i) => i > 20 || r.status_sumber_url));
  assert.equal(w.length, 38);
  const g = rataUnduh('proyek_terpadu.json', data('proyek_terpadu.json').baris);
  assert.ok(g.filter((r) => r.asal.includes('gem')).every((r) => r.lisensi === LISENSI_GEM), 'baris GEM bisa dipisah');
  assert.ok(g.some((r) => r.lisensi === ''));
});

const K = bangun();
test('75: tiap entri katalog punya lisensi atau tanda belum dicek; GEM, IRENA, Comtrade perlu izin', () => {
  assert.deepEqual(K.berkas.filter((b) => !b.lisensi).map((b) => b.berkas), []);
  const dari = (f) => K.berkas.find((b) => b.berkas === f);
  for (const f of ['gem_pembangkit.json', 'proyek_terpadu.json']) assert.equal(dari(f).izin, 'perlu', f);
  assert.ok(dari('proyek.json').csv && dari('wilayah.json').csv);
  for (const s of ['https://www.irena.org/x', 'https://comtradeplus.un.org', 'https://gem.wiki/x']) assert.equal(lisensiBerkas({ sumber: { url: s } }).izin, 'perlu', s);
});
test('75: yang tidak jelas tidak dianggap bebas', () => {
  assert.equal(lisensiBerkas({ sumber: { penerbit: 'Kementerian ESDM', url: 'https://esdm.go.id' } }).izin, 'belum_dicek');
  // satu sumber terbuka tidak membuat berkas campuran jadi terbuka
  assert.equal(lisensiBerkas({ sumber: [{ url: 'https://id.wikipedia.org/a' }, { url: 'https://esdm.go.id' }] }).izin, 'belum_dicek');
  assert.equal(lisensiBerkas({ sumber: { url: 'https://id.wikipedia.org/a' } }).izin, null);
});

test('76: satu pernyataan GEM di meta berkas, katalog sumber, dan data GEM', () => {
  for (const f of ['proyek_terpadu.json', 'gem_pembangkit.json', 'sumber_katalog.json']) assert.ok(JSON.stringify(data(f)).includes(LISENSI_GEM), f);
  for (const x of data('sumber_katalog.json').baris.filter((x) => x.penerbit === 'Global Energy Monitor')) assert.equal(x.lisensi, LISENSI_GEM, x.judul);
  for (const f of ['proyek_terpadu.json', 'gem_pembangkit.json', 'proyek.json', 'kuadran.json']) assert.doesNotMatch(JSON.stringify(data(f)), /(Global Energy Monitor|GEM)[^"]{0,120}CC BY 4\.0(?!, sebagian)/, f);
});

test('78: tiap kolom kumpulan utama punya arti dan satuan dalam tiga bahasa', () => {
  for (const f of BERKAS_KAMUS) {
    const d = data(f), rows = rataUnduh(f, d.baris ?? d.tabel);
    for (const bhs of ['id', 'en', 'zh']) assert.deepEqual(kamusBerkas(KAM, f, rows, bhs).filter((r) => !r[1] || !r[2]).map((r) => r[0]), [], `${f} ${bhs}`);
  }
  assert.equal(artiKolom(KAM, 'kolom_yang_tidak_ada'), null);
  assert.deepEqual(kamusBerkas(KAM, 'berita.json', [{ a: 1 }], 'id'), []);
});

test('86: keterangan sumber, lisensi, dan tanggal ikut di CSV; OSM dan Ember beratribusi', () => {
  assert.equal(keCsv([{ a: 1 }], [['Sumber', 'X, Y'], ['Lisensi', 'Z']]), '﻿a\r\n1\r\n\r\nSumber,"X, Y"\r\nLisensi,Z\r\n');
  const l = (f) => K.berkas.find((b) => b.berkas === f).lisensi;
  assert.match(l('pembangkit_osm.json'), /OpenStreetMap contributors/);
  assert.match(l('ember_bulanan.json'), /Ember/);
});

test('83: paket provinsi memuat angka berikut sumber; baris GEM tidak ikut', () => {
  const p = data('wilayah.json').baris.find((x) => x.kode === '52');
  const terpadu = { baris: [
    { prov_kode: '52', nama: 'PLTS Boleh', status: 'rencana', mw: 5, asal: ['ruptl'], url: '', status_sumber: { jenis: 'ruptl', url: 'https://gatrik.esdm.go.id/x' } },
    { prov_kode: '52', nama: 'PLTS Rahasia GEM', status: 'rencana', mw: 9, asal: ['gem'], url: 'https://www.gem.wiki/x', status_sumber: { jenis: 'gem' } },
    { prov_kode: '11', nama: 'Provinsi lain', status: 'rencana', mw: 1, asal: ['ruptl'] },
  ] };
  const b = paketProvinsi(p, { terpadu, capaian: data('rued_capaian.json'), emisi: data('emisi_provinsi.json'), kelistrikan: data('kelistrikan.json') });
  for (const bagian of ['profil', 'kelistrikan', 'energi_terbarukan', 'rued', 'emisi_perkiraan', 'proyek']) assert.ok(b.some((x) => x.bagian === bagian), bagian);
  assert.deepEqual(b.filter((x) => !x.sumber || !x.lisensi).map((x) => x.butir), []);
  assert.deepEqual(b.filter((x) => x.bagian === 'proyek').map((x) => x.butir), ['PLTS Boleh (rencana)']);
});

test('79: status proyek yang berubah keluar dengan nilai lama, baru, dan sumber; dijadwalkan di bot', () => {
  const doc = (status) => ({ dibangun_pada: '2026-12-01', baris: [{ id: 'pj_1', nama: 'PLTA Uji', status: [{ nilai: status }], sumber: [{ url: 'https://contoh.go.id/s' }] }] });
  const rantai = [['2026-12-01', 'rencana'], ['2026-12-20', 'konstruksi']].map(([tgl, s]) => ({ nama: tgl, tgl, snap: potret('proyek', doc(s), tgl) }));
  assert.equal(bandingkan(rantai[0].snap, rantai[0].snap).length, 0);
  const [r] = riwayatPublik(susunKeluaran({ proyek: rantai }, '2026-12-29').terbaru).baris;
  assert.deepEqual([r.jenis, r.kolom, r.lama, r.baru, r.sumber], ['ubah', 'status', 'rencana', 'konstruksi', 'https://contoh.go.id/s']);
  const akhir = JSON.parse(fs.readFileSync(new URL('../data/rangkai.json', import.meta.url), 'utf8')).langkah.find((l) => l.id === 'akhir').skrip;
  assert.ok(akhir.find((k) => k.skrip.endsWith('riwayat.mjs') && k.args?.includes('--awal-git')).jadwal.includes('harian'));
});

test('84: data basi jadi peringatan, tidak pernah menggagalkan job', () => {
  assert.equal(laporanBasi([], '2026-12-29'), 'data lewat batas umur: tidak ada');
  assert.match(laporanBasi([{ berkas: 'a.json', tanggal: '2026-01-01', basi_hari: 30 }], '2026-12-29'), /^::warning title=data basi::1 berkas/);
  const keluar = execFileSync(process.execPath, ['scripts/panen/pantau_sumber.mjs', '--basi'], { cwd: new URL('..', import.meta.url), env: { ...process.env, TANGGAL_BANGUN: '2030-01-01', GITHUB_STEP_SUMMARY: '' } }).toString(); // exit 0 walau semua basi
  assert.match(keluar, /::warning title=data basi::/);
  assert.match(fs.readFileSync(new URL('../.github/workflows/panen-harian.yml', import.meta.url), 'utf8'), /pantau_sumber\.mjs --basi/);
});
