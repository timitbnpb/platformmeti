#!/usr/bin/env node
// Berita harian untuk runner CI tanpa data-panen/ (D25): jalankan berita.mjs (feed sah, tanpa Antara), lalu tambahkan baris BARU
// ke public/data/berita.json yang terlacak git. Arsip lama tidak pernah dibuang atau ditimpa; jumlah tidak boleh menyusut.
// Bila aturan relevan() berubah, arsip disaring ulang dengan tangan: scripts/pipa/berita_saring.mjs (yang terbuang disimpan, tidak dihapus).
//   node scripts/pipa/berita_harian.mjs [--sumber=gdelt,rss]     (argumen diteruskan ke berita.mjs)
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { bukanAntara, kepakaranDari, norm } from '../panen/berita.mjs';
import { beritaRelevan } from '../../public/inti/berita_saring.js';
import { wilayahDari } from '../panen/berita_wilayah.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const BERKAS = path.join(ROOT, 'public/data/berita.json'), JSONL = path.join(ROOT, 'data-panen/berita/berita.jsonl');

/* Judul harus menyebut energi (topik lintas bidang seperti pembiayaan atau kebijakan saja tidak cukup). GDELT mencocokkan isi artikel,
   jadi berita luar negeri dari sana baru diterima bila judulnya menyebut Indonesia. */
const UMUM = new Set(['pembiayaan', 'industri', 'kebijakan', 'transisi-adil']);
const ENERGI = /\b(energi|energy|listrik|kelistrikan|electricity|power|pln|ruptl|spklu|pltu|ebt|ebtke|emisi|emission|karbon|carbon)\b/;
// Harga dan antrean BBM bukan berita energi terbarukan kecuali menyebut bahan bakar nabati; berita perang yang kebetulan menyebut energi juga bukan.
const BBM = /\b(bbm|pertalite|pertamax|spbu|harga minyak)\b/, BERSIH = /\b(plts|pltb|pltp|plta|pltsa|pltu|surya|panas bumi|sampah|energi (terbarukan|bersih)|(mobil|motor|kendaraan) listrik)\b/;
// "Solar" di judul berbahasa Indonesia yang bicara harga atau kuota berarti minyak solar, bukan energi surya.
const SOLAR = (j) => /\bsolar\b/.test(j) && /\b(harga|kuota|konsumsi|subsidi|liter|antrean)\b/.test(j);
const NABATI = /\b(biodiesel|bioetanol|bioethanol|bioavtur|b[1-9]0|b100|e5|e10|e20)\b/;
const PERANG = /\b(rudal|missile|serangan|perang(?! dagang| harga| tarif)|militer|military|jet tempur|fighter jets?|defense|defence)\b/;
export function relevan(a) {
  const j = norm(a.judul);
  if (((BBM.test(j) || (a.bahasa !== 'en' && SOLAR(j))) && !NABATI.test(j) && !BERSIH.test(j)) || PERANG.test(j)) return false;
  if (/^gdelt/.test(a.sumber_panen || '') && a.bahasa === 'en' && !/\bindonesian?\b/.test(j)) return false;
  return kepakaranDari(a.judul).some((k) => !UMUM.has(k)) || ENERGI.test(j);
}

export function gabung(lama, baruMentah, kini) {
  const ada = new Set(lama.baris.map((b) => b.id)), tambah = [];
  for (const a of baruMentah.filter(bukanAntara).filter(relevan).filter(beritaRelevan)) {
    if (ada.has(a.id) || !/^https:\/\//.test(a.url || '') || !a.judul || !a.terbit) continue;
    ada.add(a.id);
    const w = wilayahDari(a.judul), kp = kepakaranDari(a.judul);
    tambah.push({ id: a.id, judul: a.judul, url: a.url, media: a.media, terbit: a.terbit, bahasa: a.bahasa, ...(kp.length ? { kepakaran: kp } : {}), ...(w.length ? { wilayah: w } : {}), sumber_panen: a.sumber_panen, tanggal_ambil: a.tanggal_ambil });
  }
  const baris = [...lama.baris, ...tambah];
  if (baris.length < lama.baris.length) throw new Error('arsip menyusut, ditolak');
  return { hasil: { ...lama, dibangun_pada: tambah.length ? kini : lama.dibangun_pada, jumlah: baris.length, baris }, ditambah: tambah.length };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const kini = process.env.TANGGAL_BANGUN || new Date().toISOString().slice(0, 10);
  const lama = JSON.parse(fs.readFileSync(BERKAS, 'utf-8'));
  try { execFileSync(process.execPath, [path.join(ROOT, 'scripts/panen/berita.mjs'), ...process.argv.slice(2)], { cwd: ROOT, stdio: ['ignore', 'inherit', 'inherit'], timeout: 25 * 6e4 }); }
  catch (e) { console.error('berita.mjs gagal (exit ' + e.status + '); arsip tidak diubah'); process.exit(e.status === 2 ? 2 : 1); }
  const baru = fs.readFileSync(JSONL, 'utf-8').split('\n').filter(Boolean).map((l) => JSON.parse(l));
  const { hasil, ditambah } = gabung(lama, baru, kini);
  fs.writeFileSync(BERKAS + '.tmp', JSON.stringify(hasil) + '\n', 'utf-8'); fs.renameSync(BERKAS + '.tmp', BERKAS);
  const terbaru = hasil.baris.reduce((m, b) => (b.terbit > m ? b.terbit : m), '');
  console.log(`berita_harian: +${ditambah}, jumlah ${hasil.jumlah}, terbaru ${terbaru}`);
}
