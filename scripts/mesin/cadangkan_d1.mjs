#!/usr/bin/env node
// Cadangan D1 yang terbukti bisa dipulihkan. `wrangler d1 export` penuh ditolak karena ada tabel virtual FTS5, jadi:
// ekspor data per tabel biasa, skema diambil dari sqlite_master, indeks pencarian dibangun ulang dari tabel asalnya.
// Sebelum dinyatakan jadi, berkasnya dipulihkan ke SQLite di memori dan jumlah baris tiap tabel dicocokkan dengan produksi.
// Isinya data pribadi: yang dicetak hanya jumlah, tidak pernah isi.
//
//   node scripts/mesin/cadangkan_d1.mjs --keluar=<berkas.sql di luar repo> [--db=jaringan-meti]
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, rmSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve, relative, isAbsolute } from 'node:path';
import { fileURLToPath } from 'node:url';

// Tiap tabel FTS5 wajib punya cara isi ulang di sini; tabel FTS5 baru tanpa isian membuat cadangan GAGAL, bukan diam-diam hilang.
export const ISI_ULANG = {
  entitas_cari: `INSERT INTO entitas_cari (rowid, nama, nama_en, ringkas, alias)
SELECT e.id, e.nama, COALESCE(e.nama_en, ''), COALESCE(e.ringkas, ''), COALESCE((SELECT group_concat(nama, ' ') FROM alias WHERE entitas_id = e.id), '') FROM entitas e;`,
  hukum_fts: `INSERT INTO hukum_fts (rowid, teks, label, judul)
SELECT s.id, s.teks, s.label, d.judul FROM hukum_segmen s JOIN hukum_dok d ON d.id = s.dok;`,
};
const kutip = (n) => `"${n.replaceAll('"', '""')}"`;
const nilai = (s) => `'${String(s).replaceAll("'", "''")}'`;

// baris: isi sqlite_master [{ type, name, sql }]
export function pilahSkema(baris) {
  const virtual = baris.filter((b) => b.type === 'table' && /^\s*CREATE\s+VIRTUAL\s+TABLE/i.test(b.sql ?? ''));
  const asing = virtual.filter((v) => !ISI_ULANG[v.name]).map((v) => v.name);
  if (asing.length) throw new Error(`tabel virtual tanpa cara isi ulang: ${asing.join(', ')}`);
  const bayangan = new Set(virtual.flatMap((v) => ['', '_config', '_content', '_data', '_docsize', '_idx'].map((a) => v.name + a)));
  const tabel = baris.filter((b) => b.type === 'table' && b.sql && !bayangan.has(b.name) && !/^(sqlite_|_cf_)/.test(b.name));
  const lain = (t) => baris.filter((b) => b.type === t && b.sql);
  return { virtual, tabel, indeks: lain('index'), pemicu: lain('trigger'), tampilan: lain('view') };
}

// Pemicu paling akhir: kalau dipasang lebih dulu, isi pencarian ganda dan penolak ubahan ikut jalan saat pulih.
export function susun(skema, data, urutan = []) {
  const tutup = (b) => `${b.sql.trim().replace(/;$/, '')};`;
  return [
    'PRAGMA defer_foreign_keys=TRUE;',
    ...skema.tabel.map(tutup), data.trim(),
    'DELETE FROM sqlite_sequence;',
    ...urutan.map((u) => `INSERT INTO sqlite_sequence (name, seq) VALUES (${nilai(u.name)}, ${Number(u.seq)});`),
    ...skema.virtual.map(tutup), ...skema.virtual.map((v) => ISI_ULANG[v.name]),
    ...skema.indeks.map(tutup), ...skema.tampilan.map(tutup), ...skema.pemicu.map(tutup), '',
  ].join('\n');
}

// Pulihkan ke memori; kembalikan jumlah baris tiap tabel. Melempar bila SQL rusak, relasi putus, atau ada objek yang hilang.
export async function cobaPulih(sql, skema) {
  const { DatabaseSync } = await import('node:sqlite');
  const db = new DatabaseSync(':memory:', { enableForeignKeyConstraints: false });
  try {
    db.exec(`BEGIN;\n${sql}\nCOMMIT;`);
    const putus = db.prepare('PRAGMA foreign_key_check').all().length;
    if (putus) throw new Error(`${putus} relasi putus sesudah dipulihkan`);
    const ada = new Set(db.prepare('SELECT type, name FROM sqlite_master').all().map((b) => `${b.type}:${b.name}`));
    const hilang = Object.values(skema).flat().filter((b) => !ada.has(`${b.type}:${b.name}`));
    if (hilang.length) throw new Error(`objek hilang: ${hilang.map((b) => b.name).join(', ')}`);
    return Object.fromEntries([...skema.tabel, ...skema.virtual].map((t) => [t.name, db.prepare(`SELECT count(*) n FROM ${kutip(t.name)}`).get().n]));
  } finally { db.close(); }
}

// Situs tetap menerima tulisan selama ekspor, jadi jumlahnya cukup berada di antara hitungan sebelum dan sesudah.
export const selisih = (pulih, sebelum, sesudah) => Object.keys(pulih).filter((t) =>
  !(pulih[t] >= Math.min(sebelum[t], sesudah[t]) && pulih[t] <= Math.max(sebelum[t], sesudah[t])));

async function utama() {
  const arg = (n, b) => (process.argv.find((a) => a.startsWith(`--${n}=`)) ?? '').slice(n.length + 3) || b;
  const db = arg('db', 'jaringan-meti'), keluar = arg('keluar');
  const akar = fileURLToPath(new URL('../../', import.meta.url));
  const rel = keluar && relative(akar, resolve(keluar));
  if (!keluar || (!rel.startsWith('..') && !isAbsolute(rel))) throw new Error('wajib: --keluar=<berkas.sql di luar repo> (isinya data pribadi)');
  const wrangler = (...a) => execFileSync('npx', ['wrangler', ...a], { encoding: 'utf8', maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'ignore'] });
  const tanya = (sql) => JSON.parse(wrangler('d1', 'execute', db, '--remote', '--json', '--command', sql))[0].results;

  const skema = pilahSkema(tanya('SELECT type, name, sql FROM sqlite_master'));
  const nama = [...skema.tabel, ...skema.virtual].map((t) => t.name);
  const hitung = () => { // D1 membatasi 100 kolom per hasil
    const h = {};
    for (let i = 0; i < nama.length; i += 90) Object.assign(h, tanya(`SELECT ${nama.slice(i, i + 90).map((n) => `(SELECT count(*) FROM ${kutip(n)}) AS ${kutip(n)}`).join(', ')}`)[0]);
    return h;
  };
  const dir = mkdtempSync(join(tmpdir(), 'cadang-d1-')); // 0700
  try {
    const sebelum = hitung(), urutan = tanya('SELECT name, seq FROM sqlite_sequence');
    const mentah = join(dir, 'data.sql');
    wrangler('d1', 'export', db, '--remote', '--no-schema', `--output=${mentah}`, ...skema.tabel.flatMap((t) => ['--table', t.name]));
    const sesudah = hitung();
    const sql = susun(skema, readFileSync(mentah, 'utf8'), urutan);
    const pulih = await cobaPulih(sql, skema);
    const beda = selisih(pulih, sebelum, sesudah);
    if (beda.length) throw new Error(`jumlah baris tidak cocok: ${beda.join(', ')}`);
    writeFileSync(keluar, sql, { mode: 0o600 });
    console.log(`Cadangan teruji: ${skema.tabel.length} tabel, ${Object.values(pulih).reduce((a, b) => a + b, 0)} baris, ${skema.virtual.length} indeks pencarian, ${skema.pemicu.length} pemicu.`);
  } finally { rmSync(dir, { recursive: true, force: true }); }
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) utama().catch((e) => { console.error(`GAGAL: ${e.message.split('\n')[0].slice(0, 300)}`); process.exit(1); });
