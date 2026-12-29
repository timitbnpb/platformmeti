#!/usr/bin/env node
// G45-1502: bahan "apa yang baru" (fitur 100), ALGORITMA §8. Memindai public/data/**/*.json dan membandingkan (tanggal bangun, jumlah baris)
// tiap potret dengan potret sebelumnya yang tersimpan di berkas keluaran sendiri; satu butir per potret yang berubah, bukan per baris.
// Tanpa git, tanpa jam, tanpa jaringan, tanpa D1: butir bertanggal dibangun_pada potretnya; jalan ulang tanpa perubahan = byte sama.
// Jalan pertama (tanpa potret sebelumnya) hanya mencatat garis dasar: tidak ada butir karangan.
//   node scripts/pipa/apa_baru.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const AKAR = fileURLToPath(new URL('../../', import.meta.url));
const DATA = AKAR + 'public/data';
const DIRI = 'apa_baru_data.json', KATALOG = 'katalog_data.json';
export const MAKS_BUTIR = 100;
/** Potret bantu (indeks cari, pecahan per wilayah, potret tentang potret): dicatat sebagai garis dasar, tetapi bukan kabar bagi pembaca. */
export const BANTU = /\/|^(beranda|kesegaran|katalog|riwayat|perubahan|konsistensi|lembar_fakta|angka_kunci|ringkas|terpadu|indeks_cari|teks_|rilis_platform)/;
const TGL = /^\d{4}-\d{2}-\d{2}$/;

/** Jumlah baris sebuah potret: `jumlah` bila angka, selain itu panjang `baris`, larik tertinggi, atau larik itu sendiri. */
export function hitungBaris(d) {
  if (Array.isArray(d)) return d.length;
  if (!d || typeof d !== 'object') return null;
  if (Number.isInteger(d.jumlah)) return d.jumlah;
  if (Array.isArray(d.baris)) return d.baris.length;
  const l = Object.values(d).filter(Array.isArray).map((a) => a.length);
  return l.length ? Math.max(...l) : null;
}
const manusia = (rel) => { const s = rel.replace(/\.json$/, '').replace(/[_/-]+/g, ' ').trim(); return s.charAt(0).toUpperCase() + s.slice(1); };

function* jalan(d, rel = '') {
  for (const n of fs.readdirSync(d, { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : 1))) {
    const r = rel ? rel + '/' + n.name : n.name;
    if (n.isDirectory()) yield* jalan(path.join(d, n.name), r); else if (n.name.endsWith('.json')) yield r;
  }
}

/** potret: [{ berkas, dibangun_pada|null, baris|null }]; judul: { berkas: {id,en} } opsional; sebelumnya: keluaran lama atau null. */
export function bangun({ potret, judul = {}, halaman = {}, sebelumnya = null, bantu = null }) {
  const ringkas = {};
  for (const p of [...potret].sort((a, b) => (a.berkas < b.berkas ? -1 : 1))) ringkas[p.berkas] = [TGL.test(p.dibangun_pada ?? '') ? p.dibangun_pada : null, Number.isInteger(p.baris) ? p.baris : null];
  const tanggalMaks = Object.values(ringkas).map((v) => v[0]).filter(Boolean).sort().at(-1) ?? null;
  const lama = sebelumnya?.ringkas ?? null;
  const baru = [];
  if (lama) {
    for (const [berkas, [tgl, n]] of Object.entries(ringkas)) {
      const l = lama[berkas];
      if (l && l[0] === tgl && l[1] === n) continue;
      // kabar bagi pembaca: hanya kumpulan yang jumlah barisnya berubah atau baru, punya halaman untuk dibuka, dan punya tanggalnya sendiri
      if (bantu && (bantu.test(berkas) || n == null || (l && l[1] === n) || !halaman[berkas] || !tgl)) continue;
      baru.push({
        id: berkas + '@' + (tgl ?? tanggalMaks) + (n != null ? '#' + n : ''), jenis: 'data', berkas, judul: judul[berkas] ?? { id: manusia(berkas), en: manusia(berkas) },
        halaman: halaman[berkas] ? '/' + halaman[berkas] : null, tanggal: tgl ?? tanggalMaks, baris: n, baris_sebelumnya: l ? l[1] : null,
        selisih: n != null && l && l[1] != null ? n - l[1] : null, baru: !l, tingkat_bukti: 'turunan',
      });
    }
  }
  const sudah = new Set(baru.map((b) => b.id));
  const butir = [...baru, ...(sebelumnya?.butir ?? []).filter((b) => !sudah.has(b.id) && (!bantu || b.halaman))]
    .sort((a, b) => (a.tanggal < b.tanggal ? 1 : a.tanggal > b.tanggal ? -1 : a.berkas < b.berkas ? -1 : a.berkas > b.berkas ? 1 : a.id < b.id ? -1 : 1))
    .slice(0, MAKS_BUTIR);
  return {
    lapis: 'publik', dibangun_pada: tanggalMaks, tingkat_bukti: 'turunan',
    meta: {
      jumlah_potret: potret.length, jumlah_butir: butir.length, maks_butir: MAKS_BUTIR, // butir_baru dan garis_dasar sengaja tidak disimpan: jalan ulang harus byte sama
      aturan: 'Satu butir per potret yang tanggal bangun atau jumlah barisnya berubah dibanding potret sebelumnya; bukan per baris. Jalan pertama hanya mencatat garis dasar.',
    },
    butir, ringkas,
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const baca = (rel) => { try { return JSON.parse(fs.readFileSync(path.join(DATA, rel), 'utf8')); } catch { return null; } };
  const potret = [];
  for (const rel of jalan(DATA)) {
    if (rel === DIRI) continue;
    const d = baca(rel);
    potret.push({ berkas: rel, dibangun_pada: d && typeof d === 'object' && !Array.isArray(d) ? d.dibangun_pada : null, baris: hitungBaris(d) });
  }
  const kat = baca(KATALOG)?.berkas ?? [];
  const judul = Object.fromEntries(kat.filter((b) => b.judul?.id).map((b) => [b.berkas, b.judul]));
  const halaman = Object.fromEntries(kat.filter((b) => b.halaman?.[0]).map((b) => { const n = b.berkas.replace(/\.json$/, '').replace(/_/g, '-'); return [b.berkas, b.halaman.includes(n) ? n : b.halaman[0]]; })); // halaman senama lebih dulu
  const lama = baca(DIRI), d = bangun({ potret, judul, halaman, sebelumnya: lama, bantu: BANTU });
  const ids = new Set((lama?.butir ?? []).map((b) => b.id));
  fs.writeFileSync(DATA + '/' + DIRI, JSON.stringify(d) + '\n');
  console.log('potret', d.meta.jumlah_potret, 'butir_baru', d.butir.filter((b) => !ids.has(b.id)).length, 'butir', d.meta.jumlah_butir, lama ? '' : '(garis dasar)');
}
