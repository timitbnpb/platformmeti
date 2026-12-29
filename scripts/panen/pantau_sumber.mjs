#!/usr/bin/env node
// Pantau sumber data kurasi (data/cakupan_panen.json): TIDAK PERNAH mengubah angka. Keluaran hanya daftar yang perlu ditinjau orang.
//   node scripts/panen/pantau_sumber.mjs [--batas=500] [--menit=20]   periksa satu giliran URL sumber (jaringan, lewat _bot.mjs)
//   node scripts/panen/pantau_sumber.mjs --kering                     hitung saja, tanpa jaringan dan tanpa menulis
//   node scripts/panen/pantau_sumber.mjs --basi                       peringatan data lewat batas umur (tanpa jaringan, selalu exit 0)
// data/bot/pantau_sumber.json = sidik per URL (memori antar putaran); data/bot/perlu_ditinjau.json = hasil. Tanggal tidak dicatat
// pada pemeriksaan yang hasilnya sama, supaya putaran tanpa perubahan tidak membengkakkan riwayat git. Giliran dihitung dari tanggal.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { buatBot, hostTerlarang, GalatBot } from './_bot.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const DIAM_HARI = 30; // URL berstatus blokir tidak disentuh selama ini
const GAGAL_MATI = 2; // 5xx/jaringan beruntun sebelum dinyatakan mati (404/410 langsung mati)

// pola: "*" satu ruas, "**" bebas.
const polaRe = new Map();
export const cocok = (pola, rel) => (polaRe.get(pola) || polaRe.set(pola, new RegExp('^' + pola.split('**').map((a) => a.split('*').map((s) => s.replace(/[.+?^${}()|[\]\\]/g, '\\$&')).join('[^/]*')).join('.*') + '$')).get(pola)).test(rel);
export const daftarBerkas = (akar) => fs.readdirSync(akar, { recursive: true, withFileTypes: true }).filter((e) => e.isFile() && !e.name.startsWith('.'))
  .map((e) => path.relative(akar, path.join(e.parentPath, e.name)).split(path.sep).join('/')).sort();

// Tautan pengenal (DOI, entri basis pengetahuan, peta interaktif): rujukan per baris, bukan sumber yang angkanya kami salin.
const RUJUKAN = /(^|\.)(doi\.org|openalex\.org|orcid\.org|wikidata\.org|wikipedia\.org|wikimedia\.org|globalsolaratlas\.info|google\.com|youtube\.com|youtu\.be)$/i;
const GAMBAR = /\.(png|jpe?g|webp|gif|svg|ico|mp4|webm|zip|woff2?)(\?|$)/i;
export function kumpulUrl(nilai, hasil = new Set()) {
  if (typeof nilai === 'string') {
    if (nilai.startsWith('https://') && !/\s/.test(nilai) && !GAMBAR.test(nilai)) { try { const u = new URL(nilai); u.hash = ''; if (!hostTerlarang(u.hostname) && !RUJUKAN.test(u.hostname) && !u.username) hasil.add(u.href); } catch { /* bukan URL */ } }
  } else if (nilai && typeof nilai === 'object') for (const v of Object.values(nilai)) kumpulUrl(v, hasil);
  return hasil;
}

const BULAN = 'jan|feb|mar|apr|mei|may|jun|jul|agu|agt|aug|sep|okt|oct|nov|des|dec';
// Teks yang tampak saja: skrip, gaya, atribut (nonce, token), tanggal, dan jam berjalan dibuang.
export function normalisasi(html) {
  return String(html)
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<(script|style|noscript|svg|iframe|template)\b[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&[a-z#0-9]+;/gi, ' ')
    .replace(new RegExp(`\\b\\d{1,2}[\\s-]+(${BULAN})[a-z]*[\\s,-]+\\d{4}\\b`, 'gi'), ' ')
    .replace(new RegExp(`\\b(${BULAN})[a-z]*\\s+\\d{1,2},?\\s+\\d{4}\\b`, 'gi'), ' ')
    .replace(/\b\d{4}-\d\d-\d\d\b|\b\d{1,2}[/.]\d{1,2}[/.]\d{2,4}\b/g, ' ')
    .replace(/\b\d{1,2}[:.]\d\d([:.]\d\d)?\s*(wib|wita|wit|am|pm|gmt|utc)\b|\b\d{1,2}:\d\d(:\d\d)?\b/gi, ' ')
    .replace(/\b\d[\d.,]*\s*(x\s*)?(views?|dibaca|dilihat|kali|pembaca|shares?|komentar)\b/gi, ' ')
    .replace(/\s+/g, ' ').trim().toLowerCase();
}
const sha = (x) => crypto.createHash('sha256').update(x).digest('hex').slice(0, 24);
const CAPTCHA = /just a moment\.\.\.|cf-chl-|g-recaptcha|h-captcha|verify you are human|attention required! \| cloudflare/i;

// sambungan menggantung tidak boleh menghabiskan jatah job
const botBerbatas = () => buatBot({ fetchFn: (u, o) => fetch(u, { ...o, signal: AbortSignal.timeout(20000) }) });

// Satu URL -> { sidik } | { mati } | { blokir } | { gagal }
export async function periksaUrl(bot, url) {
  try {
    if (/\.(pdf|xlsx?|docx?|csv)(\?|$)/i.test(url)) {
      const h = await bot.ambilSopan(url, { method: 'HEAD' });
      if (h.status === 404 || h.status === 410) return { mati: String(h.status) };
      const tanda = h.ok && (h.headers.get('etag') || h.headers.get('last-modified'));
      if (tanda) return { sidik: 'h:' + sha(tanda) };
    }
    const r = await bot.ambilSopan(url);
    if (r.status === 404 || r.status === 410) return { mati: String(r.status) };
    if (!r.ok) return { gagal: String(r.status) };
    if (!/html|^text\//i.test(r.headers.get('content-type') || '')) return { sidik: 'b:' + sha(r.buf) };
    const mentah = r.teks();
    if (CAPTCHA.test(mentah.slice(0, 5000))) return { blokir: 'halaman tantangan bot' };
    const isi = normalisasi(mentah);
    return isi.length < 80 ? { gagal: 'halaman tanpa teks' } : { sidik: 't:' + sha(isi) };
  } catch (e) {
    if (e instanceof GalatBot && ['robots', 'blokir', 'daftar_hitam'].includes(e.kode)) return { blokir: e.message.slice(0, 160) };
    return { gagal: String(e.message).slice(0, 160) };
  }
}

export function terapkan(lama, hasil, kini) {
  const b = { ...lama };
  if (hasil.sidik) {
    if (b.sidik && b.sidik !== hasil.sidik) b.berubah_pada = kini;
    b.sidik = hasil.sidik; delete b.mati; delete b.blokir; delete b.gagal;
  } else if (hasil.mati) { b.mati ||= { sejak: kini, alasan: hasil.mati }; delete b.blokir; }
  else if (hasil.blokir) b.blokir = { dicek: kini, alasan: hasil.blokir };
  else { b.gagal = (b.gagal || 0) + 1; if (b.gagal >= GAGAL_MATI) b.mati ||= { sejak: kini, alasan: hasil.gagal }; }
  return b;
}

// Giliran tanpa kursor: minggu ke-n mengambil potongan ke-n.
export function giliran(urls, batas, kini) {
  if (urls.length <= batas) return urls;
  const mulai = (Math.floor(Date.parse(kini) / 6048e5) * batas) % urls.length;
  return [...urls.slice(mulai), ...urls.slice(0, mulai)].slice(0, batas);
}

export function tanggalData(json) {
  for (const o of [json, json?.meta]) for (const k of ['diperiksa', 'diperbarui', 'dibangun_pada', 'diambil', 'dibuat', 'dibangun']) {
    const m = typeof o?.[k] === 'string' && o[k].match(/^\d{4}-\d\d-\d\d/); if (m) return m[0];
  }
  return null;
}
// tanggal commit terakhir per berkas, satu panggilan git (per berkas terlalu lambat)
function tanggalGit(akar) {
  const peta = new Map();
  try {
    let tgl = null;
    for (const l of execFileSync("git", ["log", "--format=@%cs", "--name-only", "--", "public/data"], { cwd: akar, encoding: "utf-8", maxBuffer: 1 << 28, stdio: ["ignore", "pipe", "ignore"] }).split("\n")) {
      if (l.startsWith("@")) tgl = l.slice(1); else if (l && !peta.has(l)) peta.set(l, tgl);
    }
  } catch { /* bukan repo git: tanpa tanggal */ }
  return peta;
}

// Berkas yang dipantau: kurasi dan panen bersumber semi_manual.
export function kumpulkan({ akar = ROOT, cakupan, registri }) {
  const dir = path.join(akar, 'public/data'), semua = daftarBerkas(dir), semi = new Set(registri.filter((s) => s.mode === 'semi_manual').map((s) => s.kode));
  const urlBerkas = new Map(), berkas = [];
  const git = tanggalGit(akar);
  for (const e of cakupan.entri) {
    const pantau = e.cara === 'kurasi' || (e.cara === 'panen' && e.sumber.some((k) => semi.has(k)));
    for (const rel of e.cara === 'tetap' ? [] : semua.filter((f) => cocok(e.berkas, f))) {
      let json = null; try { json = JSON.parse(fs.readFileSync(path.join(dir, rel), 'utf-8')); } catch { /* bukan JSON */ }
      berkas.push({ rel, entri: e, tanggal: tanggalData(json) || git.get('public/data/' + rel) || null });
      if (pantau && json) for (const u of kumpulUrl(json)) (urlBerkas.get(u) || urlBerkas.set(u, []).get(u)).push(rel);
    }
  }
  return { berkas, urlBerkas };
}

export function susunTinjauan({ berkas, urlBerkas, keadaan, kini }) {
  const tgl = new Map(berkas.map((b) => [b.rel, b.tanggal]));
  const sumber_berubah = [], sumber_mati = [], sumber_blokir = [];
  for (const u of [...urlBerkas.keys()].sort()) {
    const k = keadaan[u]; if (!k) continue;
    const di = urlBerkas.get(u);
    if (k.mati) sumber_mati.push({ url: u, sejak: k.mati.sejak, alasan: k.mati.alasan, berkas: di });
    if (k.blokir) sumber_blokir.push({ url: u, dicek: k.blokir.dicek, alasan: k.blokir.alasan, berkas: di });
    // tanda berubah hilang sendiri begitu orang memperbarui data (tanggal datanya melewati tanggal perubahan)
    const basi = k.berubah_pada ? di.filter((r) => !tgl.get(r) || tgl.get(r) < k.berubah_pada) : [];
    if (basi.length) sumber_berubah.push({ url: u, berubah_pada: k.berubah_pada, berkas: basi });
  }
  const data_basi = berkas.filter((b) => b.entri.basi_hari && b.tanggal && (Date.parse(kini) - Date.parse(b.tanggal)) / 864e5 > b.entri.basi_hari)
    .map((b) => ({ berkas: b.rel, tanggal: b.tanggal, basi_hari: b.entri.basi_hari, cara: b.entri.cara }));
  return { sumber_berubah, sumber_mati, sumber_blokir, data_basi };
}

/** Laporan harian data_basi sebagai peringatan: tanggal tidak pernah membuat job merah. */
export function laporanBasi(data_basi, kini) {
  const b = data_basi.map((x) => ({ ...x, umur: Math.floor((Date.parse(kini) - Date.parse(x.tanggal)) / 864e5) })).sort((a, z) => z.umur - z.basi_hari - (a.umur - a.basi_hari));
  if (!b.length) return 'data lewat batas umur: tidak ada';
  return [`::warning title=data basi::${b.length} berkas lewat batas umur, terlama ${b[0].berkas} (${b[0].umur} hari)`, ...b.map((x) => `- ${x.berkas}: tanggal ${x.tanggal}, umur ${x.umur} hari, batas ${x.basi_hari}`)].join('\n');
}

const tulisAtomik = (f, o) => { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f + '.tmp', JSON.stringify(o, null, 1) + '\n'); fs.renameSync(f + '.tmp', f); };

export async function pantau({ akar = ROOT, kini, batas = 500, menit = 20, bot = botBerbatas(), sekarang = () => Date.now(), kering = false }) {
  const baca = (f) => JSON.parse(fs.readFileSync(path.join(akar, f), 'utf-8'));
  const { berkas, urlBerkas } = kumpulkan({ akar, cakupan: baca('data/cakupan_panen.json'), registri: baca('data/sumber_jadwal.json').sumber });
  const fKeadaan = path.join(akar, 'data/bot/pantau_sumber.json');
  // berkas keadaan rusak = berhenti (jangan diam-diam mengulang dari nol dan menghapus tanda berubah)
  const keadaan = fs.existsSync(fKeadaan) ? JSON.parse(fs.readFileSync(fKeadaan, 'utf-8')).url : {};
  if (!keadaan || typeof keadaan !== 'object') throw new Error('data/bot/pantau_sumber.json rusak');
  if (!urlBerkas.size) throw new Error('tidak ada URL sumber terkumpul, cakupan atau data rusak');
  // urutan menurut sidik URL: host tercampur, tidak satu giliran menghantam satu situs
  const antre = giliran([...urlBerkas.keys()].sort((a, b) => sha(a).localeCompare(sha(b))), batas, kini), habis = sekarang() + menit * 6e4;
  let diperiksa = 0;
  if (!kering) {
    // per host berurutan (jeda dijaga bot), antar host sejajar 6
    const host = new Map(); for (const u of antre) { const h = new URL(u).host; (host.get(h) || host.set(h, []).get(h)).push(u); }
    const tugas = [...host.values()];
    await Promise.all(Array.from({ length: 6 }, async () => {
      for (let urls; (urls = tugas.shift());) for (const u of urls) {
        const b = keadaan[u]?.blokir;
        if (sekarang() > habis || (b && (Date.parse(kini) - Date.parse(b.dicek)) / 864e5 < DIAM_HARI)) continue;
        keadaan[u] = terapkan(keadaan[u], await periksaUrl(bot, u), kini); diperiksa++;
      }
    }));
  }
  const tinjau = susunTinjauan({ berkas, urlBerkas, keadaan, kini });
  if (!kering) {
    const urut = Object.fromEntries(Object.keys(keadaan).filter((u) => urlBerkas.has(u)).sort().map((u) => [u, keadaan[u]]));
    tulisAtomik(fKeadaan, { url: urut });
    tulisAtomik(path.join(akar, 'data/bot/perlu_ditinjau.json'), tinjau);
  }
  return { url: urlBerkas.size, antre: antre.length, diperiksa, tinjau };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const a = process.argv.slice(2), angka = (k, d) => Number((a.find((x) => x.startsWith(k + '=')) || '').split('=')[1]) || d;
  const kini = process.env.TANGGAL_BANGUN || new Date().toISOString().slice(0, 10);
  if (a.includes('--basi')) {
    const baca = (f) => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf-8'));
    const { berkas, urlBerkas } = kumpulkan({ cakupan: baca('data/cakupan_panen.json'), registri: baca('data/sumber_jadwal.json').sumber });
    const teks = laporanBasi(susunTinjauan({ berkas, urlBerkas, keadaan: {}, kini }).data_basi, kini);
    console.log(teks);
    if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, teks.replace(/^::warning title=data basi::/, '') + '\n');
    process.exit(0);
  }
  const r = await pantau({ kini: process.env.TANGGAL_BANGUN || new Date().toISOString().slice(0, 10), batas: angka('--batas', 500), menit: angka('--menit', 20), kering: a.includes('--kering') });
  console.log(`pantau sumber: ${r.url} URL, giliran ${r.antre}, diperiksa ${r.diperiksa}; ` + Object.entries(r.tinjau).map(([k, v]) => `${k} ${v.length}`).join(', '));
}
