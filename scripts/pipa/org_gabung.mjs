// Gabungkan organisasi ganda dan koreksi peran (data/direktori/gabung_org.json). Tanpa jaringan, idempoten.
//   node scripts/pipa/org_gabung.mjs          terapkan ke public/data/organisasi.json
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
export const kurasi = () => JSON.parse(fs.readFileSync(path.join(ROOT, 'data/direktori/gabung_org.json'), 'utf8'));
const unik = (a) => [...new Map(a.map((x) => [typeof x === 'string' ? x : JSON.stringify(x), x])).values()];
const DAFTAR = ['nama_lain', 'kepakaran', 'peran_rantai', 'proyek_ids', 'berita_ids', 'sumber', 'keanggotaan', 'anggota', 'pengurus', 'relasi'];

/** baris -> { baris, alias }. Baris tujuan menang; daftar disatukan, isian kosong diisi dari baris lama, nama lama ke nama_lain. */
export function gabungOrg(baris, k = kurasi()) {
  const per = new Map(baris.map((o) => [o.id, o])), buang = new Set();
  for (const { dari, ke } of k.gabung) {
    const a = per.get(dari), b = per.get(ke);
    if (!a || !b) continue;
    for (const [f, v] of Object.entries(a)) {
      if (DAFTAR.includes(f)) b[f] = unik([...(b[f] || []), ...v]);
      else if (b[f] === undefined) b[f] = v;
    }
    b.nama_lain = unik([...(b.nama_lain || []), a.nama]).filter((n) => n !== b.nama);
    b.kepakaran &&= b.kepakaran.slice(0, 3);
    buang.add(dari);
  }
  for (const [id, peran] of Object.entries(k.peran || {})) if (per.has(id)) per.get(id).peran_rantai = peran;
  for (const id of new Set([...k.gabung.map((g) => g.ke), ...Object.keys(k.peran || {})])) rapikanRingkasan(per.get(id));
  const alias = Object.fromEntries(k.gabung.filter((g) => per.has(g.ke)).map((g) => [g.dari, g.ke]));
  // rujukan baris lain (relasi, induk, anggota) ikut pindah ke id yang dipakai
  const sisa = baris.filter((o) => !buang.has(o.id)).map((o) => JSON.parse(JSON.stringify(o), (_, v) => (typeof v === 'string' && Object.hasOwn(alias, v) ? alias[v] : v)));
  return { baris: sisa, alias };
}

/** Kalimat peran dan jumlah proyek pada ringkasan yang sudah tersusun ikut disesuaikan. */
function rapikanRingkasan(o) {
  if (!o?.profil?.ringkasan) return;
  o.profil.ringkasan = o.profil.ringkasan
    .replace(/(peran )[^.]*?(?=\.)/, (m, p) => (o.peran_rantai?.length ? p + o.peran_rantai.join(', ') : m))
    .replace(/(Terhubung dengan )\d+( proyek)/, (m, a, b) => a + (o.proyek_ids || []).length + b);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const f = path.join(ROOT, 'public/data/organisasi.json'), d = JSON.parse(fs.readFileSync(f, 'utf8'));
  const { baris, alias } = gabungOrg(d.baris);
  const sebelum = d.baris.length;
  fs.writeFileSync(f, JSON.stringify({ ...d, jumlah: baris.length, alias, baris }) + (fs.readFileSync(f, 'utf8').endsWith('\n') ? '\n' : ''));
  console.log(`organisasi: ${sebelum} -> ${baris.length}, alias ${Object.keys(alias).length}`);
}
