#!/usr/bin/env node
// B53: perkiraan rilis data resmi. Edisi terakhir dibaca dari sumber yang tercatat di public/data; tidak ada tanggal karangan:
// bulan hanya ada bila sumbernya mencatat bulan rilis, dan terbitan berjadwal tidak tetap tidak diberi perkiraan.
//   node scripts/pipa/kalender_rilis.mjs [--tanggal=YYYY-MM-DD]
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const tahunDi = (s) => Number(/20\d\d/.exec(s)?.[0]) || null;
// pola = judul sumber yang dihitung; tahunan = false berarti jadwalnya tidak tetap;
// jeda = selisih tahun terbit terhadap tahun edisi (HEESI edisi 2025 berisi data 2025 dan terbit 2026). Our World in Data tidak masuk: kumpulan bergulir tanpa edisi
export const TERBITAN = [
  { id: 'heesi', nama: 'Handbook of Energy and Economic Statistics of Indonesia (HEESI)', penerbit: 'Kementerian ESDM', pola: /HEESI|Handbook of Energy/i, jeda: 1 },
  { id: 'statistik_listrik', nama: 'Statistik Ketenagalistrikan', penerbit: 'Ditjen Ketenagalistrikan ESDM', pola: /Statistik Ketenagalistrikan/i, jeda: 1 },
  { id: 'ruptl', nama: 'RUPTL PLN', penerbit: 'PT PLN (Persero)', pola: /^RUPTL PT PLN/i, tahunan: false },
  { id: 'irena', nama: 'IRENA Renewable Energy Statistics', penerbit: 'IRENA', pola: /Renewable (Energy|Capacity) Statistics/i },
  { id: 'ember', nama: 'Ember Yearly Electricity Data', penerbit: 'Ember', pola: /^Ember Yearly Electricity/i, jeda: 1 },
];

/** Semua entri sumber (objek ber-url berjudul) di pohon data. */
export function sumberDi(x, berkas, out = []) {
  if (Array.isArray(x)) for (const v of x) sumberDi(v, berkas, out);
  else if (x && typeof x === 'object') {
    const judul = typeof x.judul === 'string' ? x.judul : typeof x.nama === 'string' ? x.nama : '';
    if (judul && /^https?:\/\//.test(x.url || '')) out.push({ judul, url: x.url, berkas, tahun: Number(x.tahun) || null, terbit: String(x.terbit || x.tanggal_terbit || x.rilis || '') });
    for (const v of Object.values(x)) sumberDi(v, berkas, out);
  }
  return out;
}

export function bangun(sumber, gem, tanggal) {
  const kini = Number(tanggal.slice(0, 4)), baris = [];
  const isi = (t, edisi, bulan, url, berkas) => {
    const perkiraan = t.tahunan === false ? null : edisi + 1 + (t.jeda || 0);
    baris.push({ id: t.id, nama: t.nama, penerbit: t.penerbit, edisi, bulan, perkiraan, lewat: perkiraan !== null && perkiraan < kini, url, berkas });
  };
  for (const t of TERBITAN) {
    let terbaik = null;
    for (const s of sumber) {
      if (!t.pola.test(s.judul)) continue;
      const edisi = tahunDi(s.judul) || s.tahun || tahunDi(s.terbit);
      if (edisi && edisi <= kini && (!terbaik || edisi > terbaik.edisi)) terbaik = { ...s, edisi };
    }
    if (terbaik) isi(t, terbaik.edisi, null, terbaik.url, terbaik.berkas);
  }
  for (const g of gem?.sumber || []) {
    const m = /^(20\d\d)-(\d\d)$/.exec(g.rilis || '');
    if (m) isi({ id: 'gem_' + g.tracker, nama: g.nama, penerbit: 'Global Energy Monitor' }, Number(m[1]), Number(m[2]), g.url, 'gem_pembangkit.json');
  }
  return { lapis: 'publik', dibangun_pada: tanggal, baris: baris.sort((a, b) => (a.perkiraan ?? 9999) - (b.perkiraan ?? 9999) || (a.bulan ?? 13) - (b.bulan ?? 13) || a.nama.localeCompare(b.nama)) };
}

/** Sumber dari public/data (berita dan teks panjang dilewati). */
export function muat(dir) {
  const lewati = new Set(['berita.json', 'kalender_rilis.json', 'katalog_data.json', 'perubahan_data.json', 'riwayat_angka.json']);
  return fs.readdirSync(dir).filter((f) => f.endsWith('.json') && !lewati.has(f)).sort().flatMap((f) => sumberDi(JSON.parse(fs.readFileSync(dir + f, 'utf8')), f));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const DIR = fileURLToPath(new URL('../../public/data/', import.meta.url));
  const tanggal = (process.argv.find((a) => a.startsWith('--tanggal=')) || '--tanggal=' + (process.env.TANGGAL_BANGUN || new Date().toISOString().slice(0, 10))).slice(10, 20);
  const out = bangun(muat(DIR), JSON.parse(fs.readFileSync(DIR + 'gem_pembangkit.json', 'utf8')), tanggal);
  fs.writeFileSync(DIR + 'kalender_rilis.json', JSON.stringify(out) + '\n');
  console.log('kalender_rilis:', out.baris.length, 'terbitan');
}
