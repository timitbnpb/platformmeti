#!/usr/bin/env node
// public/data/pasar_hijau.json (FITUR-200 B05, M10, B11): pembangkit swasta (IPP) dari GPPD dan proyek METI per wilayah; tarif hijau dicatat sebagai celah (REC dan komitmen RE100 sudah ada di korporat.json dan tabel komitmen).
//   node scripts/pipa/pasar_hijau.mjs  (offline; membaca public/data/gppd.json, proyek.json, proyek_terpadu.json)
import { ASAL } from '../mesin/asal.mjs';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { aktif, barisRinci, terbarukan } from '../../public/inti/agregat_proyek.js';

const AKAR = fileURLToPath(new URL('../../', import.meta.url));
const TGL = '2026-11-08';
const baca = (f) => JSON.parse(fs.readFileSync(AKAR + f, 'utf8'));
const GRUP_PLN = /\b(PLN|Perusahaan Listrik Negara|Indonesia Power|Pembangkitan Jawa|PJB|Pembangkitan Listrik Negara)\b/i;
const BAHAN = { Coal: 'batubara', Gas: 'gas', Oil: 'minyak', Hydro: 'air', Geothermal: 'panas-bumi' };
export const SUMBER = [
  { id: 'gppd', judul: 'Global Power Plant Database v1.3.0 (baris IDN)', penerbit: 'World Resources Institute', tahun: 2021, url: 'https://github.com/wri/global-power-plant-database', lisensi: 'CC BY 4.0', tingkat_bukti: 'via-pihak-ketiga' },
  { id: 'proyek', judul: 'Daftar proyek METI, bersumber RUPTL dan sumber per baris', penerbit: 'Platform Jaringan METI', tahun: 2026, url: `${ASAL}/proyek`, lisensi: 'Data METI; sumber per baris', tingkat_bukti: 'kata-pihak' },
];
export const CELAH = [
  { kunci: 'tarif_hijau', url: 'https://web.pln.co.id' },
];
/* Baris GPPD yang bertentangan dengan GEM: satu baris 'Paiton I Unit 7 & 8' 5.355 MW, GEM Paiton-1 (dua unit 615 MW) 1.230 MW. */
export const KOREKSI_MW = { WRI1000941: { mw: 1230, sumber: 'https://www.gem.wiki/Paiton-1_power_station' } };
/* Satu entitas, banyak ejaan di GPPD. Nama sekarang (subholding PLN sejak Sep 2022). Konsorsium dan anak usaha lain dibiarkan. */
export function namaPemilik(n) {
  if (/Bajradaya|Bukit Pembangkit|electrindo|\+/.test(n)) return n;
  if (/Indonesia Power/i.test(n)) return 'PT PLN Indonesia Power';
  if (/Java Bali Generation|^PT\.? PJB$/i.test(n)) return 'PT PLN Nusantara Power';
  if (/^(PT\.? )?PLN( Persero)?($|\s*[(\/]|\s*[-–]\s*(rental|sewa|Pandan)|.*(Unit|Sector)\b)/i.test(n)) return 'PT PLN (Persero)';
  return n;
}
export const REC = [
  { kunci: 'volume', tanggal: '2026-01-23', penerbit: 'Kontan', url: 'https://industri.kontan.co.id/news/tumbuh-1965-yoy-pln-catat-penjualan-rec-643-twh-sepanjang-2025', tingkat_bukti: 'media' },
  { kunci: 'mou', tanggal: '2026-10-08', penerbit: 'Listrik Indonesia', url: 'https://listrikindonesia.com/detail/21402/pln-dan-the-climate-group-buka-jalan-investasi-energi-hijau-di-indonesia', tingkat_bukti: 'media' },
];
export function bangun() {
  const g = baca('public/data/gppd.json').baris.map((x) => (KOREKSI_MW[x.id] ? { ...x, kapasitas_mw: KOREKSI_MW[x.id].mw } : x));
  const pem = new Map();
  for (const x of g) {
    const nama = namaPemilik((x.pemilik || '').trim()) || 'tanpa-nama';
    if (!pem.has(nama)) pem.set(nama, { pemilik: nama, grup: GRUP_PLN.test(nama.replace(/\(.*$/, '')) ? 'pln' : 'swasta-atau-lain', unit: 0, kapasitas_mw: 0, bahan: {} });
    const p = pem.get(nama); p.unit++; p.kapasitas_mw += x.kapasitas_mw || 0;
    const b = BAHAN[x.bahan_bakar] || x.bahan_bakar; p.bahan[b] = (p.bahan[b] || 0) + (x.kapasitas_mw || 0);
  }
  const pemilik = [...pem.values()].map((p) => ({ ...p, kapasitas_mw: Math.round(p.kapasitas_mw * 10) / 10, bahan: Object.fromEntries(Object.entries(p.bahan).map(([k, v]) => [k, Math.round(v * 10) / 10])), sumber_id: 'gppd', tingkat_bukti: 'via-pihak-ketiga', tanggal: TGL })).sort((a, b) => b.kapasitas_mw - a.kapasitas_mw);
  // Daftar yang sama dengan /proyek (E-37): total = energi terbarukan yang tidak ditunda atau dibatalkan; tunda/batal berkolom sendiri.
  const terpadu = baca('public/data/proyek_terpadu.json');
  const prov = new Map();
  for (const p of barisRinci(terpadu, baca('public/data/proyek.json'))) {
    const nama = p.lokasi?.provinsi || 'tanpa-provinsi', st = p.status[0].nilai || 'tidak-diketahui', mw = p.kapasitas[0]?.nilai || 0, a = aktif({ status: st });
    if (!prov.has(nama)) prov.set(nama, { provinsi: nama, proyek: 0, mw: 0, beroperasi_mw: 0, konstruksi_mw: 0, rencana_mw: 0, belum_diketahui_mw: 0, tunda_batal_mw: 0, pln: 0 });
    const r = prov.get(nama);
    if (a) { r.proyek++; if (p.pihak?.pemilik?.some((x) => /PLN/.test(x.nilai))) r.pln++; }
    if (!terbarukan({ tek: p.teknologi })) continue;
    if (!a) { r.tunda_batal_mw += mw; continue; }
    r.mw += mw;
    r[st === 'beroperasi' ? 'beroperasi_mw' : st === 'konstruksi' ? 'konstruksi_mw' : st === 'tidak-diketahui' ? 'belum_diketahui_mw' : 'rencana_mw'] += mw;
  }
  const bulat = (r) => Object.fromEntries(Object.entries(r).map(([k, v]) => [k, k.endsWith('mw') ? Math.round(v) : v]));
  const wilayah = [...prov.values()].map((r) => ({ ...bulat(r), sumber_id: 'proyek', tingkat_bukti: 'kata-pihak', tanggal: terpadu.dibangun_pada })).sort((a, b) => b.mw - a.mw);
  return { lapis: 'publik', dibangun_pada: TGL, sumber: SUMBER, pemilik_pembangkit: pemilik, proyek_wilayah: wilayah, rec: REC, celah: CELAH, meta: { diperbarui: TGL, catatan_klasifikasi: 'grup pln dicocokkan dari nama pemilik (EST); sisanya swasta atau lain', celah_gppd: 'Ejaan pemilik yang sama digabung ke nama sekarang; baris Paiton dikoreksi ke angka GEM. GPPD berhenti 2021 dan tanpa surya/bayu' } };
}
if (process.argv[1] === fileURLToPath(import.meta.url)) { const d = bangun(); fs.writeFileSync(AKAR + 'public/data/pasar_hijau.json', JSON.stringify(d) + '\n'); console.log('pemilik', d.pemilik_pembangkit.length, d.pemilik_pembangkit.slice(0, 5).map((p) => p.pemilik + ' ' + p.grup + ' ' + p.kapasitas_mw), 'wilayah', d.proyek_wilayah.length); }
