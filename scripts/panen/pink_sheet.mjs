#!/usr/bin/env node
// Harga komoditas bulanan World Bank Pink Sheet (CC BY 4.0) -> data/bot/panen/worldbank_pink_sheet.json.
// public/data/global/bahan_baku.json disusun dari angka tinjauan di teknologi_tren_lib.mjs; panen ini tidak menimpanya.
// Keluar 0 ok; 1 hasil rusak/jaringan (berkas lama tidak disentuh); 2 robots/403/429.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buatBot, GalatBot } from './_bot.mjs';
import { bacaXlsx } from './global_negara_xlsx.mjs';
import { tulisAtom } from './daftar_resmi.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const HALAMAN = 'https://www.worldbank.org/en/research/commodity-markets';
const KOLOM = { aluminium: 'Aluminum', tembaga: 'Copper', nikel: 'Nickel', perak: 'Silver', bijih_besi: 'Iron ore, cfr spot' };

export const tautanBulanan = (html) => (html.match(/https:\/\/thedocs\.worldbank\.org\/[^"' ]+CMO-Historical-Data-Monthly\.xlsx/) || [])[0] || null;

// baris = objek {A: '2026M11', B: ...} dari lembar "Monthly Prices"; lama = isi berkas sebelumnya.
export function susun(baris, lama, { url, kini }) {
  const kepala = baris.find((r) => Object.values(r).includes(KOLOM.tembaga));
  if (!kepala) throw new Error('format berubah: baris judul kolom tidak ada');
  const kol = Object.fromEntries(Object.entries(KOLOM).map(([id, nama]) => {
    const k = Object.keys(kepala).find((x) => kepala[x].trim() === nama);
    if (!k) throw new Error('format berubah: kolom hilang ' + nama);
    return [id, k];
  }));
  const deret = {};
  for (const [id, k] of Object.entries(kol)) {
    deret[id] = baris.filter((r) => /^20(1[89]|[2-9]\d)M\d\d$/.test(r.A || '') && Number(r[k]) > 0).map((r) => ({ periode: r.A.replace('M', '-'), nilai: Math.round(Number(r[k]) * 100) / 100 }));
    // ambang: minimal 60 bulan dan tidak lebih sedikit dari panen sebelumnya
    const min = Math.max(60, lama?.deret?.[id]?.length || 0);
    if (deret[id].length < min) throw new Error(`hasil rusak: ${id} ${deret[id].length} bulan, ambang ${min}`);
  }
  return { sumber: 'World Bank Commodity Price Data (Pink Sheet)', lisensi: 'CC BY 4.0', url, diambil: kini, satuan: 'USD nominal: ton (aluminium, tembaga, nikel), troy oz (perak), dmt (bijih besi)', deret };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const kini = process.env.TANGGAL_BANGUN || new Date().toISOString().slice(0, 10), berkas = path.join(ROOT, 'data/bot/panen/worldbank_pink_sheet.json');
  try {
    const bot = buatBot(), ambil = async (u) => { const r = await bot.ambilSopan(u); if (!r.ok) throw new Error(`${r.status} ${u}`); return r; };
    const url = tautanBulanan((await ambil(HALAMAN)).teks());
    if (!url) throw new Error('format berubah: tautan xlsx bulanan tidak ada di halaman');
    const baris = [];
    bacaXlsx((await ambil(url)).buf, 2, (r) => { baris.push(r); }); // lembar 2 = Monthly Prices (lembar 1 tersembunyi)
    const isi = susun(baris, fs.existsSync(berkas) ? JSON.parse(fs.readFileSync(berkas, 'utf-8')) : null, { url, kini });
    tulisAtom(berkas, isi);
    console.log(`worldbank_pink_sheet: ${isi.deret.tembaga.length} bulan, terakhir ${isi.deret.tembaga.at(-1).periode}`);
  } catch (e) { console.error('worldbank_pink_sheet: ' + e.message); process.exit(e instanceof GalatBot && e.kode !== 'gagal' ? 2 : 1); }
}
