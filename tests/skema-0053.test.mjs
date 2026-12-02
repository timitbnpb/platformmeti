// Skema 0053 (ikuti jenis teknologi) di D1 LOKAL nyata: bangun ulang mempertahankan baris dan trigger batas, jalan dua kali, jenis asing DITOLAK.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { buatEnv, pecahSql } from "./_bantu.mjs";
import { buatAkun } from "./fixture/gelombang4.mjs";

const MIG = join(dirname(fileURLToPath(import.meta.url)), "..", "migrations");
let E, tutup, DB, a;
before(async () => { ({ env: E, tutup } = await buatEnv()); DB = E.DB; a = await buatAkun(E, "anggota"); });
after(async () => { await tutup?.(); });
const q = (s, ...p) => DB.prepare(s).bind(...p);
const tolak = async (s, ...p) => { await assert.rejects(() => q(s, ...p).run(), /CHECK|constraint/i, s); };

test("0053 jalan dua kali: baris lama tetap, teknologi diterima, jenis asing ditolak, trigger batas 200 tetap ada", async () => {
  await q("INSERT INTO ikuti (akun_id, jenis, ref) VALUES (?, 'proyek', 'pj_0001')", a.id).run();
  const f = readdirSync(MIG).find((x) => x.startsWith("0053_"));
  for (let i = 0; i < 2; i++) for (const s of pecahSql(readFileSync(join(MIG, f), "utf8"))) await q(s).run();
  assert.equal((await q("SELECT COUNT(*) AS n FROM ikuti WHERE akun_id = ?", a.id).first()).n, 1);
  await q("INSERT INTO ikuti (akun_id, jenis, ref) VALUES (?, 'teknologi', 'panas-bumi')", a.id).run();
  await tolak("INSERT INTO ikuti (akun_id, jenis, ref) VALUES (?, 'batubara', 'x')", a.id);
  await tolak("INSERT INTO ikuti (akun_id, jenis, ref) VALUES (?, 'teknologi', 'a b')", a.id);
  assert.ok(await q("SELECT 1 AS x FROM sqlite_master WHERE type = 'trigger' AND name = 'ikuti_batas'").first(), "trigger batas");
});
