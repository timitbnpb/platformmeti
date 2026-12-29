// Katalog sumber data untuk /metode: menghimpun meta "sumber" dari semua public/data/*.json menjadi public/data/sumber_katalog.json.
// Hanya entri berbentuk objek dengan judul dan url https. Jalankan: node scripts/pipa/katalog_sumber.mjs
import { LISENSI_GEM } from '../../public/data_unduh.js';
import fs from 'node:fs';
import path from 'node:path';
import { bukanAntara } from '../panen/berita.mjs';
const DIR = path.join(process.cwd(), 'public/data');
const baris = [], lihat = new Set();
for (const f of fs.readdirSync(DIR).filter((x) => x.endsWith('.json') && x !== 'sumber_katalog.json').sort()) {
  let d; try { d = JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf-8')); } catch { continue; }
  // sumber bisa di akar atau di meta, berbentuk larik atau kamus id -> sumber
  for (const x of [d.sumber, d.meta?.sumber].flatMap((s) => (s && typeof s === 'object' ? Object.values(s) : []))) {
    if (!x || typeof x !== 'object' || !x.judul || !/^https:\/\//.test(x.url || '')) continue;
    if (!bukanAntara({ media: x.penerbit, url: x.url })) continue; // katalog tidak menonjolkan Antara (gerbang S04)
    const k = x.url + '|' + x.judul; if (lihat.has(k)) continue; lihat.add(k);
    baris.push({ dataset: f.replace(/\.json$/, ''), judul: x.judul, penerbit: x.penerbit || '', tahun: x.tahun ?? null, url: x.url, lisensi: x.penerbit === 'Global Energy Monitor' ? LISENSI_GEM : x.lisensi || '', tingkat_bukti: x.tingkat_bukti || '', diperbarui: d.dibangun_pada || d.meta?.diperbarui || '' });
  }
}
const hasil = { lapis: 'publik', dibangun_pada: new Date().toISOString().slice(0, 10), jumlah: baris.length, dataset: new Set(baris.map((b) => b.dataset)).size, baris };
fs.writeFileSync(path.join(DIR, 'sumber_katalog.json'), JSON.stringify(hasil) + '\n');
console.log(`sumber_katalog: ${baris.length} sumber dari ${hasil.dataset} dataset`);
