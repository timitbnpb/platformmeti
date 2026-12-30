#!/usr/bin/env node
// B51: perubahan antarpotret data. Membandingkan public/data/*.json di folder kerja dengan versi git sebelumnya (HEAD),
// per kumpulan baris ber-id, lalu menulis public/data/perubahan_data.json (ringkas). Jalankan sebelum commit potret baru;
// tanpa perubahan apa pun, berkas lama dipertahankan.   node scripts/pipa/beda_potret.mjs [--tanggal=YYYY-MM-DD]
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

export const BATAS = 150 * 1024, CONTOH = 30;
const DIRI = 'perubahan_data.json', LEWATI = new Set([DIRI, 'katalog_data.json', 'kesegaran_publik.json', 'beranda.json', 'beranda_rinci.json', 'apa_baru_data.json', 'kuadran.json', 'riwayat_publik.json', 'peta_lapisan.json', 'sistem_data.json']) /* potret tentang potret atau turunan, bukan data */;
// kolom teknis: baris yang hanya berubah di sini bukan kabar bagi pembaca
const TEKNIS = new Set(['id_lama', 'id_kembar', 'm', 'k', 'presisi', 'ikon', 'berita_ids']);
// judul untuk berkas yang tidak membawa judul sendiri (katalog hanya menurunkan nama berkas)
const J = (id, en) => ({ id, en });
export const JUDUL = { 'tkdn_produk.json': J('Sertifikat TKDN produk', 'TKDN product certificates'), 'wkp.json': J('Wilayah kerja panas bumi', 'Geothermal working areas'), 'peristiwa_ebt.json': J('Peristiwa energi terbarukan', 'Renewable energy events'),
  'proyek_terpadu.json': J('Proyek', 'Projects'), 'proyek.json': J('Rincian proyek', 'Project details'), 'indeks.json': J('Indeks proyek dan provinsi', 'Project and province index'), 'orang.json': J('Orang', 'People'), 'organisasi.json': J('Lembaga', 'Organisations'),
  'insentif.json': J('Insentif', 'Incentives'), 'investasi.json': J('Peluang investasi', 'Investment opportunities'), 'karbon_registri.json': J('Registri karbon', 'Carbon registry'), 'integritas_karbon.json': J('Integritas karbon', 'Carbon integrity'),
  'penyedia_teknologi.json': J('Penyedia teknologi', 'Technology providers'), 'plts_atap_hitung.json': J('Hitungan PLTS atap', 'Rooftop solar estimates'), 'siaran_pers.json': J('Siaran pers', 'Press releases'),
  'event_mitra.json': J('Acara mitra', 'Partner events'), 'galeri.json': J('Galeri', 'Gallery') };
const berbaris = (a) => Array.isArray(a) && a.length > 0 && a.every((x) => x && typeof x === 'object' && ['string', 'number'].includes(typeof x.id));
/** Kumpulan baris ber-id di satu berkas: larik paling atas ('') atau tiap properti berupa larik ber-id. */
export const kumpulan = (d) => new Map(Array.isArray(d) ? (berbaris(d) ? [['', d]] : []) : Object.entries(d || {}).filter(([, v]) => berbaris(v)));
const teks = (v) => (typeof v === 'string' ? v : v?.id);
const nama = (r) => String(teks(r.nama) || teks(r.judul) || r.id).slice(0, 90);

/** {baru, berubah, hilang, kolom: [[nama, n]], contoh} atau null bila sama. */
export function beda(lama, kini) {
  const L = new Map(lama.map((r) => [r.id, r])), K = new Map(kini.map((r) => [r.id, r])), kolom = new Map();
  const dilebur = new Set(kini.flatMap((r) => r.id_lama || []));   // baris yang dilebur ke baris lain tidak hilang
  const baru = [...K.values()].filter((r) => !L.has(r.id)).map((r) => ({ jenis: 'baru', id: r.id, nama: nama(r) }));
  const hilang = [...L.values()].filter((r) => !K.has(r.id) && !dilebur.has(r.id)).map((r) => ({ jenis: 'hilang', id: r.id, nama: nama(r) }));
  const berubah = [];
  for (const r of K.values()) {
    const d = L.get(r.id); if (!d) continue;
    const k = [...new Set([...Object.keys(d), ...Object.keys(r)])].filter((x) => !TEKNIS.has(x) && JSON.stringify(d[x]) !== JSON.stringify(r[x]));
    if (!k.length) continue;
    for (const x of k) kolom.set(x, (kolom.get(x) || 0) + 1);
    berubah.push({ jenis: 'berubah', id: r.id, nama: nama(r), kolom: k.slice(0, 8) });
  }
  if (!baru.length && !hilang.length && !berubah.length) return null;
  // contoh bergilir supaya ketiga jenis terwakili
  const contoh = [], antre = [baru, berubah, hilang];
  for (let i = 0; contoh.length < CONTOH && antre.some((a) => i < a.length); i++) for (const a of antre) if (a[i] && contoh.length < CONTOH) contoh.push(a[i]);
  return { baru: baru.length, berubah: berubah.length, hilang: hilang.length, kolom: [...kolom].sort((a, b) => b[1] - a[1]).slice(0, 8), contoh };
}

/** Susun keluaran; contoh dipangkas merata sampai muat BATAS. pasangan: [{berkas, lama, kini}] */
export function bangun(pasangan, tanggal, acuan, judul = {}) {
  const K = [];
  for (const { berkas, lama, kini } of pasangan) {
    const l = kumpulan(lama), k = kumpulan(kini);
    for (const kunci of new Set([...l.keys(), ...k.keys()])) {
      const b = beda(l.get(kunci) || [], k.get(kunci) || []);
      if (b && !/^(titik_ditolak|dikeluarkan)$|(^|\.)(sumber|celah)$/.test(kunci || '')) K.push({ id: berkas.replace(/\.json$/, '') + (kunci && kunci !== 'baris' ? '.' + kunci : ''), berkas, judul: JUDUL[berkas] ?? judul[berkas] ?? null, ...b });
    }
  }
  K.sort((a, b) => b.baru - a.baru || b.berubah + b.hilang - (a.berubah + a.hilang) || a.id.localeCompare(b.id)); // baris baru lebih berarti bagi pembaca daripada hitung ulang
  const out = { lapis: 'publik', dibangun_pada: tanggal, acuan, jumlah: K.length, kumpulan: K };
  for (let n = CONTOH; n > 0 && Buffer.byteLength(JSON.stringify(out)) >= BATAS; n -= 5) for (const x of K) x.contoh = x.contoh.slice(0, n - 5);
  return out;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const AKAR = fileURLToPath(new URL('../../', import.meta.url));
  const git = (...a) => execFileSync('git', a, { cwd: AKAR, encoding: 'utf8', maxBuffer: 256e6 });
  const ACUAN = (process.argv.find((a) => a.startsWith('--acuan=')) || '--acuan=HEAD').slice(8);   // sebelum terbit: --acuan=origin/main, yaitu yang terakhir dilihat pembaca
  const ubah = git('diff', '--name-only', '--diff-filter=M', ACUAN, '--', 'public/data').split('\n').filter((f) => /^public\/data\/[^/]+\.json$/.test(f) && !LEWATI.has(f.split('/').at(-1)) && fs.existsSync(AKAR + f));
  const pasangan = ubah.map((f) => ({ berkas: f.slice('public/data/'.length), lama: JSON.parse(git('show', ACUAN + ':' + f)), kini: JSON.parse(fs.readFileSync(AKAR + f, 'utf8')) }));
  // orang yang sudah keluar dari direktori tidak disebut lagi
  for (const p of pasangan) if (p.berkas === 'orang.json') { const ada = new Set(p.kini.baris.map((r) => r.id)); p.lama.baris = p.lama.baris.filter((r) => ada.has(r.id)); }
  const tanggal = (process.argv.find((a) => a.startsWith('--tanggal=')) || '--tanggal=' + (process.env.TANGGAL_BANGUN || new Date().toISOString().slice(0, 10))).slice(10, 20);
  const [sha, tgl] = git('log', '-1', '--format=%h %cs', ACUAN).trim().split(' ');
  const judul = Object.fromEntries(JSON.parse(fs.readFileSync(AKAR + 'public/data/katalog_data.json', 'utf8')).berkas.map((b) => [b.berkas, b.judul]));
  const out = bangun(pasangan, tanggal, { commit: sha, tanggal: tgl }, judul);
  if (out.jumlah || !fs.existsSync(AKAR + 'public/data/' + DIRI)) fs.writeFileSync(AKAR + 'public/data/' + DIRI, JSON.stringify(out) + '\n');
  console.log('perubahan_data:', out.jumlah, 'kumpulan,', Buffer.byteLength(JSON.stringify(out)), 'byte');
}
