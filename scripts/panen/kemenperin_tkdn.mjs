#!/usr/bin/env node
// Panen sertifikat TKDN (pencarian publik /sertifikat?q=) -> public/data/tkdn_produk.json. Hanya MENAMBAH sertifikat baru;
// baris yang sudah terbit (termasuk kategori yang dirapikan orang) tidak diubah atau dihapus.
//   node scripts/panen/kemenperin_tkdn.mjs
// Keluar 0 ok; 1 hasil rusak (berkas lama tidak disentuh); 2 robots/403/429.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buatBot, GalatBot } from './_bot.mjs';
import { parseTkdn } from './panen_keuangan.mjs';
import { bangun } from '../pipa/tkdn_produk.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
export const KATA = ['modul surya', 'panel surya', 'inverter', 'baterai lithium', 'battery pack', 'turbin', 'mikrohidro', 'transformator', 'trafo', 'kabel', 'tiang', 'mounting'];
const MAKS_HALAMAN = 8;
export const AMBANG = 0.5; // sertifikat terurai harus sedikitnya separuh jumlah yang sudah terbit

const kunci = (b) => [b.pabrikan, b.produk, b.merk, b.tipe, b.berlaku_sampai].join('|');
export function gabung(lama, halaman, { kini, org = [] }) {
  const hasil = bangun(halaman, org), ambang = Math.ceil(lama.baris.length * AMBANG);
  if (hasil.length < ambang) throw new Error(`hasil rusak: ${hasil.length} sertifikat terurai, ambang ${ambang}`);
  // pabrikan/produk yang berisi label kartu berarti susunan halaman bergeser
  const cacat = hasil.filter((b) => !b.produk || /^(Berlaku|Kedaluwarsa|Merk |Tipe |HS |·)/.test(b.pabrikan) || /^(Merk |Tipe |·)/.test(b.produk) || !b.berlaku_sampai || !(b.tkdn_persen <= 100));
  if (cacat.length > hasil.length / 10) throw new Error(`hasil rusak: ${cacat.length} dari ${hasil.length} tanpa produk, masa berlaku, TKDN wajar, atau susunan kolom bergeser`);
  const ada = new Set(lama.baris.map(kunci));
  let n = Math.max(0, ...lama.baris.map((b) => +b.id.slice(4)));
  const baru = hasil.filter((b) => !cacat.includes(b) && !ada.has(kunci(b)))
    .map((b) => ({ ...b, id: 'tkp_' + String(++n).padStart(4, '0'), tanggal: kini })); // aktif tetap dari bangun(): dihitung terhadap TGL (meta.celah)
  if (!baru.length) return null;
  const baris = [...lama.baris, ...baru], per = {};
  for (const b of baris) per[b.kategori] = (per[b.kategori] || 0) + 1;
  return { ...lama, dibangun_pada: kini, jumlah: baris.length, baris, meta: { ...lama.meta, diperbarui: kini, per_kategori: per, jumlah_pabrikan: new Set(baris.map((b) => b.pabrikan)).size } };
}

// kata inti ditambah semua kata yang dulu menghasilkan baris terbit, supaya cakupannya tidak lebih sempit (~270 halaman, ~10 menit)
export const kataDari = (baris) => [...new Set([...KATA, ...baris.map((b) => new URL(b.sumber_url).searchParams.get('q')).filter(Boolean)])];
export async function ambilHalaman(bot, kata = KATA) {
  const halaman = [];
  for (const q of kata) for (let p = 1; p <= MAKS_HALAMAN; p++) {
    const url = `https://tkdn.kemenperin.go.id/sertifikat?q=${encodeURIComponent(q)}${p > 1 ? '&page=' + p : ''}`;
    const r = await bot.ambilSopan(url);
    if (!r.ok) throw new Error(`${r.status} ${url}`);
    const { rows } = parseTkdn(r.teks());
    if (p === 1 && !rows.length && KATA.includes(q)) throw new Error('hasil rusak: 0 baris di ' + url);
    halaman.push({ url, rows });
    if (rows.length < 10) break;
  }
  return halaman;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const kini = process.env.TANGGAL_BANGUN || new Date().toISOString().slice(0, 10);
  const baca = (f) => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf-8'));
  try {
    const lama = baca('public/data/tkdn_produk.json');
    const isi = gabung(lama, await ambilHalaman(buatBot(), kataDari(lama.baris)), { kini, org: baca('public/data/organisasi.json').baris });
    if (isi) { // satu baris seperti dataset_lib.tulis; tulis ke .tmp lalu ganti nama
      const f = path.join(ROOT, 'public/data/tkdn_produk.json');
      fs.writeFileSync(f + '.tmp', JSON.stringify(isi) + '\n', 'utf-8'); fs.renameSync(f + '.tmp', f);
    }
    console.log(isi ? `tkdn: ${isi.jumlah - lama.jumlah} sertifikat baru, total ${isi.jumlah}` : 'tkdn: tidak ada sertifikat baru');
  } catch (e) { console.error('tkdn: ' + e.message); process.exit(e instanceof GalatBot && e.kode !== 'gagal' ? 2 : 1); }
}
