#!/usr/bin/env node
// Latihan pulih: unduh SATU cadangan dari R2 dan terapkan ke D1 PRATINJAU. Dijalankan pemilik, bukan CI atau agent.
// Target produksi ditolak keras: nama basis data terkunci pada konstanta, dan id-nya dicocokkan dengan wrangler.jsonc.
// Cadangan berisi data pribadi: berkas sementara dibuat di folder 0700 dan selalu dihapus; isinya tidak dicetak.
//
//   node scripts/mesin/pulih_d1.mjs --kunci=d1/jaringan-meti-2026-12-01T194500Z.sql.gz [--bucket=jaringan-meti-cadangan]
//
// Basis pratinjau harus KOSONG (ekspor D1 memuat CREATE TABLE tanpa DROP). Kosongkan atau buat ulang dulu bila perlu.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';

const PRATINJAU = 'jaringan-meti-pratinjau';
const PRODUKSI = 'jaringan-meti';
const arg = (n, b) => (process.argv.find((a) => a.startsWith(`--${n}=`)) ?? '').slice(n.length + 3) || b;
const kunci = arg('kunci');
const bucket = arg('bucket', 'jaringan-meti-cadangan');
const db = arg('db', PRATINJAU);

if (db !== PRATINJAU) {
  console.error(`DITOLAK: skrip ini hanya memulihkan ke ${PRATINJAU} (diminta: ${db}).`);
  process.exit(1);
}
if (!kunci || !/^d1\/[A-Za-z0-9._-]+\.sql\.gz$/.test(kunci)) {
  console.error('wajib: --kunci=d1/<nama>.sql.gz (lihat daftar objek di dasbor R2)');
  process.exit(1);
}
// Pengaman kedua: id basis pratinjau di wrangler.jsonc tidak boleh sama dengan id produksi.
const cfg = readFileSync(new URL('../../wrangler.jsonc', import.meta.url), 'utf8');
const ids = [...cfg.matchAll(/"database_name":\s*"([^"]+)",\s*"database_id":\s*"([^"]+)"/g)].map((m) => [m[1], m[2]]);
const idProd = ids.find(([n]) => n === PRODUKSI)?.[1], idPrat = ids.find(([n]) => n === PRATINJAU)?.[1];
if (!idProd || !idPrat || idProd === idPrat) {
  console.error('DITOLAK: id basis pratinjau/produksi di wrangler.jsonc tidak jelas atau sama.');
  process.exit(1);
}

const wrangler = (...a) => execFileSync('npx', ['wrangler', ...a], { stdio: ['ignore', 'ignore', 'inherit'] });
const dir = mkdtempSync(join(tmpdir(), 'pulih-d1-'), { mode: 0o700 });
try {
  const gz = join(dir, 'cadangan.sql.gz'), sql = join(dir, 'cadangan.sql');
  wrangler('r2', 'object', 'get', `${bucket}/${kunci}`, `--file=${gz}`, '--remote');
  writeFileSync(sql, gunzipSync(readFileSync(gz)), { mode: 0o600 });
  wrangler('d1', 'execute', PRATINJAU, '--remote', `--file=${sql}`, '-y');
  console.log(`Pulih ke ${PRATINJAU} dari ${kunci}. Periksa jumlah baris tabel inti, lalu catat hasil latihan.`);
} finally {
  rmSync(dir, { recursive: true, force: true });
}
