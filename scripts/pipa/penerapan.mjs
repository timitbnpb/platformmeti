// Energi terbarukan per sektor (E-47): data/penerapan/<sektor>.json menjadi public/data/penerapan/<sektor>.json dan indeks.json.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { semuaObjek } from './kajian_program.mjs';

const AKAR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), ASAL = path.join(AKAR, 'data/penerapan'), TUJUAN = path.join(AKAR, 'public/data/penerapan');
const baca = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));
/** Urut tampil dan ikon tiap sektor. */
export const SEKTOR = Object.entries({ infrastruktur: 'menara', pertanian: 'tek-bio', peternakan: 'bioenergi', 'perkebunan-kehutanan': 'karbon', 'perikanan-kelautan': 'kapal', 'pangan-rantai-dingin': 'koper', 'air-sanitasi': 'air-energi', industri: 'industri', pertambangan: 'beliung', bangunan: 'gedung', transportasi: 'mobil', kesehatan: 'perisai', pendidikan: 'akademi', pariwisata: 'kamera', 'telekomunikasi-data': 'tablet', 'desa-pulau-darurat': 'desa' });
export function periksa(id, d) {
  const g = [], gal = (s) => g.push(`${id}: ${s}`);
  if (d.id !== id) gal('id tidak sama dengan nama berkas');
  for (const k of ['nama', 'lead', 'angka', 'rantai', 'penerapan', 'kasus', 'potensi', 'model_usaha', 'regulasi', 'hambatan', 'langkah', 'sumber']) if (!d[k]) gal(`bagian ${k} tidak ada`);
  if (g.length) return g;
  if (d.rantai.length !== 9) gal(`rantai ${d.rantai.length} tahap`);
  for (const [k, s] of Object.entries(d.sumber)) if (!/^https?:\/\/[^\s]+$/.test(s.url || '') || /antaranews/.test(s.url) || !s.judul) gal(`sumber ${k} tidak sah`);
  for (const [j, o] of semuaObjek({ ...d, sumber: null })) {
    for (const s of [].concat(o.sumber ?? [])) if (typeof s === 'string' && !d.sumber[s]) gal(`${j} menunjuk sumber ${s}`);
    if (typeof o.id === 'string' && typeof o.en === 'string' && /[—·→]/.test(o.id + o.en)) gal(`${j} memuat tanda baca terlarang`);
  }
  return g;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const tanggal = process.argv.find((a) => a.startsWith('--tanggal='))?.slice(10) ?? new Date().toISOString().slice(0, 10), reg = new Set(baca(path.join(AKAR, 'public/data/regulasi.json')).baris.map((r) => r.id)), galat = [], semua = [];
  for (const [id, ikon] of SEKTOR) {
    const f = path.join(ASAL, id + '.json'); if (!fs.existsSync(f)) { galat.push(id + ': bahan belum ada'); continue; }
    const d = baca(f); d.regulasi = (d.regulasi || []).filter((r) => reg.has(r.id)); galat.push(...periksa(id, d)); semua.push([ikon, d]);
  }
  if (galat.length) { console.error(galat.join('\n')); process.exitCode = 1; }
  if (!galat.length || process.argv.includes('--paksa')) {
    fs.mkdirSync(TUJUAN, { recursive: true });
    for (const [ikon, d] of semua) fs.writeFileSync(path.join(TUJUAN, d.id + '.json'), JSON.stringify({ lapis: 'publik', dibangun_pada: tanggal, ikon, ...d }) + '\n');
    fs.writeFileSync(path.join(TUJUAN, 'indeks.json'), JSON.stringify({ lapis: 'publik', dibangun_pada: tanggal, jumlah: semua.length, sektor: semua.map(([ikon, d]) => ({ id: d.id, ikon, nama: d.nama, lead: d.lead, angka: d.angka[0] ?? null, penerapan: d.penerapan.map((p) => p.nama), kasus_n: d.kasus.length, sumber_n: Object.keys(d.sumber).length })) }) + '\n');
    console.log(semua.length, 'sektor');
  }
}
