#!/usr/bin/env node
// Saring ulang arsip publik berita dengan relevan() dari berita_harian.mjs. Yang terbuang tidak hilang: disimpan di data-panen/berita/berita_terbuang.jsonl
// (arsip mentah berita.jsonl tidak disentuh). Jalankan setiap kali aturan diperketat; idempoten.
//   node scripts/pipa/berita_saring.mjs     lalu node scripts/pipa/berita_turunan.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { relevan } from './berita_harian.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const BERKAS = path.join(ROOT, 'public/data/berita.json'), DIR = path.join(ROOT, 'data-panen/berita');
const d = JSON.parse(fs.readFileSync(BERKAS, 'utf-8'));
// Dihitung dari gabungan arsip publik dan yang pernah terbuang, supaya aturan yang dilonggarkan mengembalikan beritanya.
const TERBUANG = path.join(DIR, 'berita_terbuang.jsonl');
const lama = fs.existsSync(TERBUANG) ? fs.readFileSync(TERBUANG, 'utf-8').split('\n').filter(Boolean).map((l) => JSON.parse(l)) : [];
const semua = [...new Map([...d.baris, ...lama].map((a) => [a.id, a])).values()];
const baris = semua.filter(relevan), buang = semua.filter((a) => !relevan(a));
if (baris.length !== d.baris.length || buang.length !== lama.length) {
  fs.mkdirSync(DIR, { recursive: true });
  fs.writeFileSync(TERBUANG, buang.map((a) => JSON.stringify(a)).join('\n') + '\n');
  fs.writeFileSync(BERKAS, JSON.stringify({ ...d, jumlah: baris.length, baris }) + '\n');
}
// Tautan ke berita yang sudah disaring ikut dibuang (organisasi, orang, proyek, dan foto berita).
const ada = new Set(baris.map((a) => a.id)), tulis = (f, x, asli) => fs.writeFileSync(path.join(ROOT, f), JSON.stringify(x, null, /^\{\s*\n/.test(asli) ? 1 : 0) + (asli.endsWith('\n') ? '\n' : ''));
for (const f of ['public/data/organisasi.json', 'public/data/orang.json', 'public/data/proyek.json']) {
  const asli = fs.readFileSync(path.join(ROOT, f), 'utf-8'), x = JSON.parse(asli);
  let n = 0;
  for (const r of x.baris) if (r.berita_ids?.some((i) => !ada.has(i))) { r.berita_ids = r.berita_ids.filter((i) => ada.has(i)); n++; }
  if (n) { tulis(f, x, asli); console.log(`${f}: ${n} baris dibersihkan`); }
}
{
  const f = 'public/data/berita_foto.json', asli = fs.readFileSync(path.join(ROOT, f), 'utf-8'), foto = JSON.parse(asli);
  const pakai = new Set([...ada, ...fs.readFileSync(path.join(ROOT, 'public/data/siaran_pers.json'), 'utf-8').match(/[0-9a-f]{10}/g)]);
  const sisa = Object.fromEntries(Object.entries(foto).filter(([id]) => pakai.has(id)));
  if (Object.keys(sisa).length < Object.keys(foto).length) { tulis(f, sisa, asli); console.log(`${f}: ${Object.keys(foto).length - Object.keys(sisa).length} dibuang`); }
}
console.log(`berita_saring: ${d.baris.length} -> ${baris.length}, terbuang ${buang.length}`);
