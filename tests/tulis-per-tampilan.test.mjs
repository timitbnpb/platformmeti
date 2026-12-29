// REKOMENDASI-150 89: baris D1 yang ditulis untuk satu tampilan halaman orang (hitung server + dua beacon). D1 lokal nyata, rows_written dari meta.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import worker from "../src/worker.js";
import { catatHit } from "../src/lalin.js";
import { sha, acak } from "../src/util.js";
import { buatEnv, minta } from "./_bantu.mjs";

let env, tutup, kue, ukur = [];
const UA = "Mozilla/5.0 (Macintosh) AppleWebKit/537.36 Chrome/140 Safari/537.36";
// pembungkus D1: semua jalur (run, all, first, batch) dicatat rows_written per pernyataan
function hitung(DB) {
  const catat = (sql, r) => { if (r.meta?.rows_written) ukur.push([sql.slice(0, 60), r.meta.rows_written]); return r; };
  const bungkus = (s, sql) => ({ asli: s, sql, bind: (...a) => bungkus(s.bind(...a), sql), run: async () => catat(sql, await s.run()), all: async () => catat(sql, await s.all()), first: async () => catat(sql, await s.all()).results[0] ?? null });
  return { prepare: (sql) => bungkus(DB.prepare(sql), sql), batch: async (d) => (await DB.batch(d.map((x) => x.asli))).map((r, i) => catat(d[i].sql, r)) };
}
before(async () => {
  ({ env, tutup } = await buatEnv());
  const id = (await env.DB.prepare("INSERT INTO akun (surel, nama, peran, status, garam, sandi, iterasi) VALUES ('a@uji.test', 'A', 'anggota', 'aktif', ?, ?, 100000)").bind("a".repeat(32), "a".repeat(64)).run()).meta.last_row_id;
  const token = acak(32);
  await env.DB.prepare("INSERT INTO sesi (id_hash, akun_id, sampai) VALUES (?, ?, unixepoch() + 3600)").bind(await sha(token), id).run();
  kue = "sesi=" + token;
  env = { ...env, DB: hitung(env.DB) };
});
after(() => tutup());

const tampilan = async (jalur, kini) => {
  ukur = [];
  const header = { "user-agent": UA, "accept-language": "id", "sec-fetch-dest": "document", "cf-connecting-ip": "203.0.113.9" };
  await catatHit(env, minta(jalur, { header, ip: "203.0.113.9" }), 200, kini);
  const server = ukur.reduce((n, x) => n + x[1], 0);
  for (const [j, badan] of [["/api/trafik", { s: "0123456789abcdef", r: "h5", v: 1, a: 3, t: 3, w: 0, k: 0, p: jalur }]])
    assert.equal((await worker.fetch(minta(j, { metode: "POST", badan, cookie: kue, header, ip: "203.0.113.9" }), env, { waitUntil() {} })).status, 204, j);
  return { server, semua: ukur.reduce((n, x) => n + x[1], 0), rinci: ukur };
};

/* Sebelum 29 Des 2026: 15 baris per tampilan menetap (9 hitung server, 6 dua beacon). Sesudah beacon statistik menumpang beacon trafik: 14.
   Target 4 (REKOMENDASI-150 89) tidak tercapai tanpa migrasi: laju (1) dan trafik_sesi dengan dua indeksnya (3), lalin_kini berindeks (2),
   dan lima dimensi lalin masing-masing satu baris. Batas ini hanya boleh turun. */
test("baris ditulis per tampilan tidak bertambah, angka halaman tetap tercatat", async () => {
  const t = Date.now();
  await tampilan("/direktori", t);
  const r = await tampilan("/peta", t + 20000);
  assert.ok(r.semua <= 14, `${r.semua} baris: ${JSON.stringify(r.rinci)}`);
  const n = (await env.DB.prepare("SELECT kunci, jumlah FROM statistik_harian WHERE jenis = 'halaman' ORDER BY kunci").all()).results;
  assert.deepEqual(n.map((x) => [x.kunci, x.jumlah]), [["/direktori", 1], ["/peta", 1]]);
});

test("beacon: halaman tak dikenal tidak dicatat, bentuk salah ditolak", async () => {
  const kirim = (p) => worker.fetch(minta("/api/trafik", { metode: "POST", badan: { s: "f".repeat(16), r: "h5", v: 1, a: 3, t: 3, w: 0, k: 0, p }, cookie: kue, header: { "user-agent": UA } }), env, { waitUntil() {} });
  assert.equal((await kirim("/admin/rahasia")).status, 204);
  assert.equal((await kirim({ a: 1 })).status, 422);
  assert.equal((await kirim("/".repeat(121))).status, 422);
  assert.equal((await env.DB.prepare("SELECT COUNT(*) AS n FROM statistik_harian WHERE jenis = 'halaman'").first()).n, 2);
});
