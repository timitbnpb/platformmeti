// Skema 0054 (regulasi_status) di D1 LOKAL nyata: status_lama dan berubah_pada berpasangan, ref berpola, jalan dua kali.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { buatEnv, pecahSql } from "./_bantu.mjs";

const MIG = join(dirname(fileURLToPath(import.meta.url)), "..", "migrations");
let E, tutup, DB;
before(async () => { ({ env: E, tutup } = await buatEnv()); DB = E.DB; });
after(async () => { await tutup?.(); });
const q = (s, ...p) => DB.prepare(s).bind(...p);
const tolak = async (s) => { await assert.rejects(() => q(s).run(), /CHECK|constraint/i, s); };

test("0054 jalan dua kali; CHECK pasangan status_lama/berubah_pada dan ref", async () => {
  await q("INSERT INTO regulasi_status (ref, status) VALUES ('permen-1', 'berlaku')").run();
  const f = readdirSync(MIG).find((x) => x.startsWith("0054_"));
  for (let i = 0; i < 2; i++) for (const s of pecahSql(readFileSync(join(MIG, f), "utf8"))) await q(s).run();
  assert.equal((await q("SELECT COUNT(*) AS n FROM regulasi_status").first()).n, 1);
  await tolak("INSERT INTO regulasi_status (ref, status, status_lama) VALUES ('permen-2', 'dicabut', 'berlaku')");
  await tolak("INSERT INTO regulasi_status (ref, status, berubah_pada) VALUES ('permen-3', 'dicabut', 1)");
  await tolak("INSERT INTO regulasi_status (ref, status) VALUES ('permen 4', 'berlaku')");
  await q("UPDATE regulasi_status SET status_lama = status, status = 'dicabut', berubah_pada = 1 WHERE ref = 'permen-1'").run();
  assert.equal((await q("SELECT status_lama FROM regulasi_status WHERE ref = 'permen-1'").first()).status_lama, "berlaku");
});
