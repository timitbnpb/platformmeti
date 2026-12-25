// Belajar dari Uruguay, energi ombak dan laut, dan solusi berbasis alam:
// risiko per sektor, inovasi terapan, dan pembangkit hibrida. data/{uruguay,laut,risiko_sektor,inovasi_terapan}/*.json menjadi public/data/.
// Pakai: node scripts/pipa/wawasan.mjs [--tanggal=2026-12-25] [--paksa]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { semuaObjek } from './kajian_program.mjs';
import { awali } from './keunggulan.mjs';

const AKAR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const baca = (f) => JSON.parse(fs.readFileSync(path.join(AKAR, f), 'utf8'));
const ada = (f) => fs.existsSync(path.join(AKAR, f));
export const URUGUAY = ['uruguay', 'terjemahan', 'model', 'dana-kerja', 'dampak'];
export const RISIKO = ['surya', 'bayu-laut', 'hidro-panasbumi', 'bio-sampah', 'baru', 'jaringan-desa'];
export const LAUT = ['sumber-daya', 'teknologi-proyek', 'ekonomi-peluang', 'kebijakan-pelaku'];
const SISTEM = ['sumatera', 'jawa-bali', 'kalimantan', 'sulawesi', 'nusa-tenggara', 'maluku-papua'];
const jumlah = (a) => a.reduce((s, x) => s + (x ?? 0), 0);

/** Sumber bisa berupa kamus {kunci: sumber} atau larik [{id}]; rujukannya `sumber` atau `sumber_ids`. */
export function periksaUmum(nama, d) {
  const g = [];
  const gal = (s) => g.push(`${nama}: ${s}`);
  const kamus = Array.isArray(d.sumber) ? Object.fromEntries(d.sumber.map((s) => [s.id, s])) : (d.sumber ?? {});
  for (const [k, s] of Object.entries(kamus)) if (!/^https?:\/\/[^\s]+$/.test(s.url || '') || /antaranews/.test(s.url) || !s.judul) gal(`sumber ${k} tidak sah`);
  for (const [j, o] of semuaObjek({ ...d, sumber: null })) {
    for (const s of [...[].concat(o.sumber ?? []), ...(o.sumber_ids ?? [])]) if (typeof s === 'string' && !kamus[s]) gal(`${j} menunjuk sumber ${s}`);
    if (typeof o.id === 'string' && typeof o.en === 'string' && /[—·→]/.test(o.id + o.en)) gal(`${j} memuat tanda baca terlarang`);
    if ('lat' in o && o.lat != null && !(Math.abs(o.lat) <= 90 && Math.abs(o.lng) <= 180)) gal(`${j} koordinat tidak sah`);
    if (typeof o.nilai === 'number' && ((o.min != null && o.min > o.nilai) || (o.maks != null && o.maks < o.nilai))) gal(`${j} nilai di luar rentang`);
  }
  return g;
}

/** Syarat isi supaya model jalan_terbarukan.js dan gantiEnergi menerima masukan yang benar. */
export function periksaUruguay(isi) {
  const g = [];
  const { uruguay: u, model: m, dampak: e } = isi;
  for (const b of u?.bauran ?? []) { const n = jumlah([b.hidro, b.bayu, b.surya, b.biomassa, b.fosil]); /* impor dibagi produksi, bukan bagian dari 100 persen */ if (n < 98 || n > 102) g.push(`uruguay: bauran ${b.tahun} berjumlah ${n}`); }
  if (m) {
    if (SISTEM.some((s) => m.sistem.filter((x) => x.id === s).length !== 1)) g.push('model: enam sistem tidak lengkap');
    if (m.profil_beban.length !== 24 || Math.abs(jumlah(m.profil_beban) / 24 - 1) > 0.01) g.push('model: profil beban tidak berata-rata 1');
    if (m.profil_surya.length !== 24 || Math.abs(jumlah(m.profil_surya) - 1) > 0.01) g.push('model: profil surya tidak berjumlah 1');
    for (const k of ['surya', 'bayu', 'hidro', 'panas_bumi', 'bioenergi', 'baterai']) if (!(m.teknologi.find((t) => t.id === k)?.capex?.nilai > 0)) g.push(`model: biaya ${k} kosong`);
    for (const k of ['bayu', 'hidro', 'panas_bumi', 'bioenergi']) if (!(m.teknologi.find((t) => t.id === k)?.faktor_kapasitas > 0)) g.push(`model: faktor kapasitas ${k} kosong`);
  }
  for (const s of e?.energi_akhir?.sektor ?? []) if (s.listrik > s.energi) g.push(`dampak: listrik ${s.id} melebihi energinya`);
  return g;
}

/** Risiko: nilai 1 sampai 5, persen cocok dengan n dan dari, kode sektor unik. */
export function periksaRisiko(daftar) {
  const g = [];
  const kode = daftar.map((s) => s.kode);
  if (new Set(kode).size !== kode.length) g.push('risiko: kode sektor ganda');
  for (const s of daftar) {
    for (const r of s.risiko) if (![r.peluang, r.dampak].every((x) => Number.isInteger(x) && x >= 1 && x <= 5)) g.push(`risiko ${s.kode}/${r.id}: nilai di luar 1 sampai 5`);
    for (const k of s.keberhasilan) if (k.n != null && k.dari != null && Math.abs((k.n / k.dari) * 100 - k.persen) > 1) g.push(`risiko ${s.kode}/${k.id}: persen tidak cocok`);
    for (const t of s.trivia ?? []) if (!(t.n === null && t.dari === null) && !(t.n >= 0 && t.dari > 0 && t.n <= t.dari)) g.push(`risiko ${s.kode}: trivia keliru`);
  }
  return g;
}

/** Empat berkas laut jadi satu objek; tiap bagian mempertahankan kuncinya, sumber dan celah digabung. */
export function gabungLaut(isi) {
  const o = { sumber: [], celah: [], beda_dengan_platform: [] };
  for (const n of LAUT) {
    const { sumber, celah, beda_dengan_platform: beda, ...x } = isi[n];
    for (const k of Object.keys(x)) if (k in o) throw new Error(`kunci ${k} ganda di ${n}`);
    Object.assign(o, x);
    o.sumber.push(...sumber);
    o.celah.push(...(celah ?? []));
    o.beda_dengan_platform.push(...(beda ?? []));
  }
  const id = o.sumber.map((s) => s.id);
  if (new Set(id).size !== id.length) throw new Error('id sumber energi laut ganda');
  return o;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const tanggal = process.argv.find((a) => a.startsWith('--tanggal='))?.slice(10) ?? new Date().toISOString().slice(0, 10);
  const kepala = { lapis: 'publik', dibangun_pada: tanggal };
  const galat = [];
  const terbit = [];
  const muat = (map, daftar) => {
    const isi = {};
    for (const n of daftar) {
      const f = `data/${map}/${n}.json`;
      if (!ada(f)) { galat.push(`${map}/${n}: bahan belum ada`); continue; }
      isi[n] = baca(f);
      galat.push(...periksaUmum(`${map}/${n}`, isi[n]));
    }
    return isi;
  };
  const uru = muat('uruguay', URUGUAY);
  galat.push(...periksaUruguay(uru));
  for (const [n, d] of Object.entries(uru)) terbit.push([`uruguay/${n}`, d]);
  const laut = muat('laut', LAUT);
  if (LAUT.every((n) => laut[n])) terbit.push(['energi_laut', gabungLaut(laut)]);
  const alam = muat('laut', ['berbasis-alam'])['berbasis-alam'];
  if (alam) terbit.push(['potensi/berbasis_alam', alam]);
  const gabungKunci = (isi, k) => { // larik digabung, sumber diberi awalan nama berkas
    const x = Object.entries(isi).map(([n, d]) => awali(d, n));
    return { [k]: x.flatMap((d) => d[k]), celah: x.flatMap((d) => d.celah ?? []), sumber: Object.assign({}, ...x.map((d) => d.sumber)) };
  };
  const risiko = muat('risiko_sektor', RISIKO);
  if (Object.keys(risiko).length) { const r = gabungKunci(risiko, 'sektor'); galat.push(...periksaRisiko(r.sektor)); terbit.push(['risiko_sektor', r]); }
  const tekno = muat('inovasi_terapan', ['teknologi-1', 'teknologi-2']);
  if (Object.keys(tekno).length) terbit.push(['inovasi_terapan', gabungKunci(tekno, 'teknologi')]);
  const hibrida = muat('inovasi_terapan', ['hibrida']).hibrida;
  if (hibrida) terbit.push(['hibrida', hibrida]);
  const spi = ada('data/keunggulan/spirulina.json') ? muat('keunggulan', ['spirulina']).spirulina : null; // boleh belum ada
  if (spi) terbit.push(['potensi/spirulina', Array.isArray(spi.sumber) ? spi : awali(spi, 'spi')]);
  if (galat.length) { console.error(galat.join('\n')); process.exitCode = 1; }
  if (!galat.length || process.argv.includes('--paksa')) {
    for (const [n, d] of terbit) {
      const f = path.join(AKAR, 'public/data', n + '.json');
      fs.mkdirSync(path.dirname(f), { recursive: true });
      fs.writeFileSync(f, JSON.stringify({ ...kepala, ...d }) + '\n');
    }
    console.log(terbit.length, 'berkas terbit');
  }
}
