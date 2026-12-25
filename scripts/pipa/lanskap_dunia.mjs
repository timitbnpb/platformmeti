#!/usr/bin/env node
// data/global/lanskap/*.json (kurasi bersumber) -> public/data/global/lanskap_dunia.json, public/data/forum_dunia.json, public/forum-dunia.ics.
//   node scripts/pipa/lanskap_dunia.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { bangun as ics } from './kalender_ics.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const baca = (f) => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8'));
export const JENIS_DATA = ['perusahaan', 'startup', 'organisasi', 'forum'];
/** Hanya ukuran dengan definisi yang sama antarbaris yang boleh diperingkat. */
export const BANDING = new Set(['kirim_modul', 'kirim_inverter', 'turbin_bnef', 'turbin_gwec', 'kirim_bess', 'kirim_ess_na', 'panas_bumi']);

export const namaBaku = (n) => String(n).toLowerCase().replace(/\([^)]*\)/g, ' ').replace(/\b(pt|tbk|persero|ltd|limited|inc|corp|corporation|co|group|plc|ag|sa|se|asa)\b/g, ' ').replace(/[^a-z0-9]+/g, '');
export const domain = (u) => { try { const x = new URL(u); return x.hostname.replace(/^www\./, '') + x.pathname.replace(/\/(index\.\w+)?$/, ''); } catch { return null; } };
const http = (u) => /^https?:\/\/\S+$/.test(u || '');
const kunci = (x) => [namaBaku(x.nama), domain(x.situs)].filter(Boolean);

/** Galat skema: sumber dan tanggal periksa wajib, tidak ada kembaran (nama badan hukum atau situs). */
export function validasi(baris, { situs = true } = {}) {
  const galat = [], lihat = new Map();
  for (const x of baris) {
    if (!x.nama) galat.push('nama kosong');
    if (!http(x.sumber_url)) galat.push(`${x.nama}: tanpa sumber`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(x.tanggal_periksa || '')) galat.push(`${x.nama}: tanpa tanggal periksa`);
    for (const k of situs ? kunci(x) : [namaBaku(x.singkatan || "") + "|" + String(x.nama).toLowerCase()]) { if (lihat.has(k)) galat.push(`${x.nama}: kembaran ${lihat.get(k)}`); else lihat.set(k, x.nama); }
  }
  return galat;
}

/** Peringkat hanya di dalam ukuran, satuan, dan tahun yang sama, dan hanya bila ada pembandingnya. */
export function peringkat(baris) {
  const grup = new Map();
  for (const x of baris) if (BANDING.has(x.ukuran) && x.nilai != null) { const k = [x.ukuran, x.satuan, x.tahun].join('|'); grup.set(k, [...(grup.get(k) || []), x]); }
  const ke = new Map();
  for (const g of grup.values()) if (g.length > 1) g.toSorted((a, b) => b.nilai - a.nilai).forEach((x, i) => ke.set(x, { ke: i + 1, dari: g.length }));
  return baris.map((x) => ({ ...x, peringkat: ke.get(x) || null }));
}

/** Menolak daftar berperingkat yang mencampur ukuran, satuan, atau tahun dalam satu urutan. */
export function validasiPeringkat(baris) {
  const galat = [], grup = new Map();
  for (const x of baris) {
    if (!x.peringkat) continue;
    if (!BANDING.has(x.ukuran) || x.nilai == null) galat.push(`${x.nama}: ukuran tidak bisa diperingkat`);
    const g = grup.get(x.ukuran) || { isi: new Set(), n: 0, dari: x.peringkat.dari };
    g.isi.add(`${x.satuan}|${x.tahun}`); g.n++; grup.set(x.ukuran, g);
  }
  // satu ukuran boleh punya beberapa grup (tahun berbeda), tetapi "dari" harus sama dengan isi grup satuan+tahunnya
  for (const x of baris) if (x.peringkat && x.peringkat.dari !== baris.filter((y) => y.peringkat && y.ukuran === x.ukuran && y.satuan === x.satuan && y.tahun === x.tahun).length) galat.push(`${x.nama}: peringkat campur satuan atau tahun`);
  return galat;
}

/** org_id: yang sudah dicatat kurasi, atau cocok nama badan hukum / situs dengan direktori dan pelaku global. */
export function cocokDirektori(baris, direktori) {
  const idx = new Map();
  for (const o of direktori) for (const k of kunci(o)) if (!idx.has(k)) idx.set(k, o.id);
  return baris.map((x) => ({ ...x, org_id: x.org_id || kunci(x).map((k) => idx.get(k)).find(Boolean) || null }));
}

export const daftarDirektori = () => [...baca('public/data/organisasi.json').baris, ...baca('public/data/global/pelaku_global.json').baris.map((p) => ({ id: p.org_id, nama: p.nama, situs: p.situs }))];

/** Padanan di Indonesia (EST): swasta, BUMN, atau koperasi di direktori yang kepakaran atau peran rantainya sesuai segmen. Bukan pernyataan setara ukuran. */
const PADAN = {
  pembangkit: (k, r) => r.some((x) => x === 'pengembang' || x === 'IPP'),
  surya: (k, r) => (k.includes('surya') || k.includes('plts')) && r.some((x) => ['manufaktur', 'modul', 'sel'].includes(x)),
  inverter: (k, r) => r.some((x) => x.includes('inverter')),
  angin: (k, r) => k.includes('bayu') && r.some((x) => ['manufaktur', 'pengembang', 'IPP'].includes(x)),
  baterai: (k, r) => r.includes('bess') || (k.includes('penyimpanan') && r.includes('manufaktur')),
  panas_bumi: (k, r) => k.includes('panas-bumi') && r.some((x) => ['pengembang', 'IPP', 'operator', 'panas-bumi'].includes(x)),
  hidro: (k, r) => k.includes('hidro') && r.some((x) => ['pengembang', 'IPP', 'manufaktur', 'hidro'].includes(x)),
  bioenergi: (k, r) => k.includes('bioenergi') && r.some((x) => ['produsen BBN', 'pengembang', 'biofuel', 'manufaktur'].includes(x)),
  hidrogen: (k, r) => k.includes('hidrogen') || r.includes('hidrogen'),
  jaringan: (k, r) => k.includes('jaringan') && r.some((x) => ['EPC', 'manufaktur', 'jaringan'].includes(x)),
};
export const DALAM_NEGERI = new Set(['swasta', 'bumn', 'koperasi']);
// lebih dari ini bukan padanan, hanya daftar sesegmen yang berulang di tiap baris
export const PADAN_MAKS = 10;
export function padanan(segmen, organisasi) {
  const cocok = organisasi.filter((o) => DALAM_NEGERI.has(o.kategori?.kode) && PADAN[segmen]?.(o.kepakaran || [], o.peran_rantai || []))
    .sort((a, b) => (b.kategori.kode === 'bumn') - (a.kategori.kode === 'bumn') || a.nama.localeCompare(b.nama));
  if (cocok.length > PADAN_MAKS) return { n: 0, contoh: [], luas: true };
  return { n: cocok.length, contoh: cocok.slice(0, 3).map((o) => ({ id: o.id, nama: o.nama })) };
}

export function acaraIcs(forum) {
  return forum.filter((f) => f.edisi_berikut).map((f) => ({ id: 'forum_' + String(f.nama).toLowerCase().replace(/[^a-z0-9]+/g, ''), tanggal: f.edisi_berikut.mulai, judul: f.edisi_berikut.selesai.slice(0, 7) === f.edisi_berikut.mulai.slice(0, 7) && f.edisi_berikut.selesai !== f.edisi_berikut.mulai ? `${f.nama} ${+f.edisi_berikut.mulai.slice(8)}-${+f.edisi_berikut.selesai.slice(8)} ${['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'][+f.edisi_berikut.mulai.slice(5, 7) - 1]}` : f.nama, mitra: f.penyelenggara.map((p) => p.id ?? p).join(', '), lokasi: f.edisi_berikut.kota, sumber: { url: f.edisi_berikut.sumber_url } }));
}

export function susun() {
  const k = Object.fromEntries(JENIS_DATA.map((j) => [j, baca(`data/global/lanskap/${j}.json`).baris]));
  for (const j of JENIS_DATA) { const g = validasi(k[j], { situs: j !== 'forum' }); if (g.length) throw new Error(`${j}: ${g.join('; ')}`); }
  const dir = daftarDirektori();
  const org = baca('public/data/organisasi.json').baris;
  const perusahaan = peringkat(cocokDirektori(k.perusahaan, dir)).map((x) => ({ ...x, padanan: padanan(x.segmen, org) }));
  const g = validasiPeringkat(perusahaan); if (g.length) throw new Error(g.join('; '));
  const tanggal = JENIS_DATA.flatMap((j) => k[j].map((x) => x.tanggal_periksa)).sort().at(-1);
  // baris tanpa profil direktori mendapat id sendiri untuk /o/<id>
  const beriId = (a) => a.map((x) => (x.org_id ? x : { ...x, id: 'dn_' + namaBaku(x.nama).slice(0, 50) }));
  return {
    lanskap: { lapis: 'publik', dibangun_pada: tanggal, perusahaan: beriId(perusahaan), startup: beriId(cocokDirektori(k.startup, dir)), organisasi: beriId(cocokDirektori(k.organisasi, dir)) },
    forum: { lapis: 'publik', dibangun_pada: tanggal, baris: k.forum },
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { lanskap, forum } = susun();
  fs.writeFileSync(path.join(ROOT, 'public/data/global/lanskap_dunia.json'), JSON.stringify(lanskap));
  fs.writeFileSync(path.join(ROOT, 'public/data/forum_dunia.json'), JSON.stringify(forum));
  fs.writeFileSync(path.join(ROOT, 'public/forum-dunia.ics'), ics({ dibangun_pada: forum.dibangun_pada, baris: acaraIcs(forum.baris) }).replace('X-WR-CALNAME:Kalender METI', 'X-WR-CALNAME:Forum dunia EBT'));
  console.log(`perusahaan ${lanskap.perusahaan.length}, startup ${lanskap.startup.length}, organisasi ${lanskap.organisasi.length}, forum ${forum.baris.length}`);
}
