#!/usr/bin/env node
// Panen IATI (lewat d-portal) -> public/data/pendanaan_internasional.json, memakai penyusun scripts/pipa/dataset_pendanaan_int.mjs.
// Ditolak (keluar 1, berkas lama tidak disentuh) bila satu kelompok sektor kosong, baris < 80% dari yang terbit, atau kolom wajib hilang.
// Kolom tambahan pada baris lama dipertahankan; baris yang isinya sama tetap memakai tanggal ambil lamanya. 2 = robots/403/429.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buatBot, GalatBot } from './_bot.mjs';
import { bersihTeks } from './global_negara_pembiayaan.mjs';
import { bangun, SUMBER, CELAH } from '../pipa/dataset_pendanaan_int.mjs';
import { bacaAda, saring, bungkus, pilihSumber } from '../pipa/dataset_lib.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const SEKTOR = ['230', '231', '232', '234', '236'];
const WAJIB = ['id', 'nama', 'pemberi', 'nilai_usd', 'sumber_id', 'sumber_url', 'tanggal'];
const url = (g) => `https://d-portal.org/q.json?select=aid,title,reporting,reporting_ref,day_start,day_end,commitment,spend,sector_code,sector_group,sector_percent&from=act,country,sector&country_code=ID&sector_group=${g}&limit=2000`;

export function gabungBaris(baru, lama, kini) {
  if (baru.length < Math.ceil(lama.length * 0.8) || !baru.length) throw new Error(`hasil rusak: ${baru.length} baris, terbit ${lama.length}, ambang 80%`);
  const peta = new Map(lama.map((b) => [b.id, b]));
  return baru.map((b) => {
    const l = peta.get(b.id), g = { ...l, ...b };
    for (const k of Object.keys(g)) if (g[k] == null && l?.[k] != null) g[k] = l[k]; // tautan isian orang tidak dikosongkan
    g.tanggal = l && Object.keys(g).every((k) => k === 'tanggal' || JSON.stringify(g[k]) === JSON.stringify(l[k])) ? l.tanggal : kini;
    const hilang = WAJIB.filter((k) => g[k] == null || g[k] === '');
    if (hilang.length) throw new Error(`hasil rusak: ${g.id} tanpa ${hilang}`);
    return g;
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const kini = process.env.TANGGAL_BANGUN || new Date().toISOString().slice(0, 10);
  try {
    const bot = buatBot({ tenggatMs: 240000 }), mentah = []; // d-portal lambat untuk join sektor
    for (const g of SEKTOR) {
      const r = await bot.ambilSopan(url(g));
      if (!r.ok) throw new Error(`${r.status} d-portal sektor ${g}`);
      const rows = JSON.parse(r.teks()).rows;
      if (!Array.isArray(rows) || !rows.length) throw new Error('hasil rusak: sektor ' + g + ' kosong');
      mentah.push(...rows);
    }
    const lama = bacaAda('public/data/pendanaan_internasional.json')?.baris ?? [];
    const orgs = bacaAda('public/data/organisasi.json')?.baris ?? [], pj = new Set((bacaAda('public/data/proyek.json')?.baris ?? []).map((p) => p.id));
    const kd = new Set((bacaAda('public/data/keuangan.json')?.baris ?? []).map((b) => b.id).filter(Boolean));
    const { ok, ditolak } = saring(bangun(mentah, { orgs, proyekIds: pj, idKeuangan: kd, tgl: kini }));
    const baris = bersihTeks(gabungBaris(ok, lama, kini));
    const isi = { ...bungkus({ baris, sumber: pilihSumber(SUMBER, baris), celah: CELAH, ditolak }), dibangun_pada: kini };
    const berkas = path.join(ROOT, 'public/data/pendanaan_internasional.json');
    fs.writeFileSync(berkas + '.tmp', JSON.stringify(isi) + '\n'); // satu baris, sama dengan format terbit
    fs.renameSync(berkas + '.tmp', berkas);
    console.log(`pendanaan_internasional: ${baris.length} baris (sebelumnya ${lama.length})`);
  } catch (e) { console.error('pendanaan_internasional: ' + e.message); process.exit(e instanceof GalatBot && e.kode !== 'gagal' ? 2 : 1); }
}
