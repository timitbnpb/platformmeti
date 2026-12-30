// Alat uji basis (tests/_bantu.mjs, RANJAU-DEPLOY.md R-29): salinan basis harus setara dengan menjalankan migrasinya, dan tidak bocor antaruji.
import test from "node:test";
import assert from "node:assert/strict";
import { buatEnv, terapkanMigrasi } from "./_bantu.mjs";
import { bacaSesiTahan } from "../src/hak.js";

const skema = async (db) => (await db.prepare("SELECT type, name, sql FROM sqlite_master WHERE name NOT LIKE '\\_cf\\_%' ESCAPE '\\' ORDER BY type, name").all()).results;

test("salinan basis sama dengan migrasi yang dijalankan langsung, dan tulisan satu uji tidak terlihat uji lain", async () => {
  const [a, b, c] = [await buatEnv(), await buatEnv(), await buatEnv({ migrasi: false })];
  try {
    await terapkanMigrasi(c.env.DB);
    const s = await skema(a.env.DB);
    assert.ok(s.filter((x) => x.type === "table").length > 200, "salinannya berisi tabel");
    assert.deepEqual(s, await skema(c.env.DB));
    await a.env.DB.prepare("INSERT INTO akun (surel, nama, peran, status, garam, sandi, iterasi) VALUES ('a@uji.test', 'A', 'anggota', 'aktif', ?, ?, 100000)").bind("a".repeat(32), "a".repeat(64)).run();
    const n = (e) => e.DB.prepare("SELECT count(*) AS n FROM akun WHERE surel = 'a@uji.test'").first("n");
    assert.deepEqual([await n(a.env), await n(b.env)], [1, 0]);
  } finally { for (const x of [a, b, c]) await x.tutup(); }
});

test("batas waktu baca sesi mengikuti D1_BATAS_MS: D1 yang lebih lambat dari batasnya dianggap mati, yang masih di dalamnya tidak", async () => {
  const env = (batas) => ({ D1_BATAS_MS: batas, DB: { prepare: () => ({ bind: () => ({ first: () => new Promise((r) => setTimeout(() => r(null), 80)) }) }) } });
  await assert.rejects(bacaSesiTahan(env(10), "a".repeat(64)), /terlalu lama/);
  assert.equal(await bacaSesiTahan(env(30_000), "a".repeat(64)), null);
});
