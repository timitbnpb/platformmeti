// Potensi Indonesia (E-49): data/keunggulan/*.json menjadi public/data/potensi/{dunia,banding,lapisan,provinsi}.json.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { semuaObjek } from './kajian_program.mjs';

const AKAR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), ASAL = path.join(AKAR, 'data/keunggulan'), TUJUAN = path.join(AKAR, 'public/data/potensi');
const baca = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));
export const DUNIA = ['dunia-energi', 'dunia-mineral', 'dunia-nabati'], PROVINSI = [1, 2, 3, 4, 5, 6].map((i) => 'provinsi-' + i);
const TEK = ['surya', 'bayu', 'hidro', 'mikrohidro', 'panas_bumi', 'bioenergi', 'laut'];

/** Kunci sumber diberi awalan nama berkas supaya tidak bertabrakan saat digabung. */
export function awali(d, awal) {
  const ganti = (s) => (typeof s === 'string' && d.sumber[s] ? `${awal}.${s}` : s), x = structuredClone(d);
  for (const [, o] of semuaObjek({ ...x, sumber: null })) if ('sumber' in o && o.sumber) o.sumber = Array.isArray(o.sumber) ? o.sumber.map(ganti) : ganti(o.sumber);
  x.sumber = Object.fromEntries(Object.entries(d.sumber).map(([k, v]) => [`${awal}.${k}`, v]));
  return x;
}
export function periksa(nama, d) {
  const g = [], gal = (s) => g.push(`${nama}: ${s}`);
  for (const [k, s] of Object.entries(d.sumber)) if (!/^https?:\/\/[^\s]+$/.test(s.url || '') || /antaranews/.test(s.url) || !s.judul) gal(`sumber ${k} tidak sah`);
  for (const [j, o] of semuaObjek({ ...d, sumber: null })) {
    for (const s of [].concat(o.sumber ?? [])) if (typeof s === 'string' && !d.sumber[s]) gal(`${j} menunjuk sumber ${s}`);
    if (typeof o.id === 'string' && typeof o.en === 'string' && /[—·→]/.test(o.id + o.en)) gal(`${j} memuat tanda baca terlarang`);
    if (o.pangsa_dunia_persen != null && !(o.pangsa_dunia_persen >= 0 && o.pangsa_dunia_persen <= 100)) gal(`${j} pangsa ${o.pangsa_dunia_persen}`);
  }
  return g;
}
/** Lapisan energi dari peluang.json, disatukan dengan lapisan mineral, nabati, dan pasar hasil riset. */
export function lapisanEnergi(peluang) {
  return TEK.map((k) => ({ id: k.replace('_', '-'), kelompok: 'energi', satuan: { id: 'MW', en: 'MW' }, nilai: Object.fromEntries(peluang.baris.map((b) => [b.kode, b.potensi[k]?.mw ?? null])), tahun: Math.max(...peluang.baris.map((b) => b.potensi[k]?.tahun ?? 0)) }))
    .filter((l) => Object.values(l.nilai).filter((v) => v != null).length >= 5);
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const tanggal = process.argv.find((a) => a.startsWith('--tanggal='))?.slice(10) ?? new Date().toISOString().slice(0, 10), kepala = { lapis: 'publik', dibangun_pada: tanggal }, galat = [], isi = {};
  for (const n of [...DUNIA, 'banding', 'tabel-provinsi', ...PROVINSI]) { const f = path.join(ASAL, n + '.json'); if (!fs.existsSync(f)) { galat.push(n + ': bahan belum ada'); continue; } const d = baca(f); galat.push(...periksa(n, d)); isi[n] = awali(d, n.replace('provinsi-', 'p').replace('dunia-', 'd-')); }
  const gabung = (daftar, k) => ({ ...kepala, [k]: daftar.flatMap((n) => isi[n]?.[k] ?? []), celah: daftar.flatMap((n) => isi[n]?.celah ?? []), sumber: Object.assign({}, ...daftar.map((n) => isi[n]?.sumber ?? {})) });
  const prov = gabung(PROVINSI, 'provinsi'), kode = new Set(baca(path.join(AKAR, 'public/data/peluang.json')).baris.map((b) => b.kode)), kab = new Map(baca(path.join(AKAR, 'public/data/radar_kabupaten.json')).baris.map((b) => [b.kode, b.prov]));
  if (isi['provinsi-6']) for (const k of kode) if (prov.provinsi.filter((p) => p.kode === k).length !== 1) galat.push(`provinsi ${k} tidak tepat satu`);
  for (const p of prov.provinsi) for (const x of [...p.analisis, ...p.peluang]) for (const k of x.kabkota ?? []) if (kab.get(k) !== p.kode) galat.push(`${p.kode}: kab/kota ${k} bukan miliknya`);
  for (const l of isi['tabel-provinsi']?.lapisan ?? []) { const v = Object.entries(l.nilai), n = v.reduce((s, [, x]) => s + (x ?? 0), 0); if (v.some(([k]) => !kode.has(k))) galat.push(`${l.id}: kode provinsi asing`); if (l.nasional && n > l.nasional * 1.03) galat.push(`${l.id}: jumlah provinsi ${n} melebihi nasional ${l.nasional}`); }
  if (galat.length) { console.error(galat.join('\n')); process.exitCode = 1; }
  if (!galat.length || process.argv.includes('--paksa')) {
    fs.mkdirSync(TUJUAN, { recursive: true });
    const tulis = (n, o) => fs.writeFileSync(path.join(TUJUAN, n + '.json'), JSON.stringify(o) + '\n');
    tulis('dunia', gabung(DUNIA, 'sumber_daya')); if (isi.banding) tulis('banding', { ...kepala, ...isi.banding }); tulis('provinsi', prov);
    tulis('lapisan', { ...kepala, lapisan: [...lapisanEnergi(baca(path.join(AKAR, 'public/data/peluang.json'))), ...(isi['tabel-provinsi']?.lapisan ?? [])], cekungan: isi['tabel-provinsi']?.cekungan ?? [], celah: isi['tabel-provinsi']?.celah ?? [], sumber: isi['tabel-provinsi']?.sumber ?? {} });
    console.log(prov.provinsi.length, 'provinsi');
  }
}
