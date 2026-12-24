// Skema 0057 (ai_log) di D1 LOKAL nyata: jalan dua kali, CHECK menolak, dan tanpa kolom isi pertanyaan atau akun.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { buatEnv, pecahSql } from "./_bantu.mjs";

let DB, tutup;
before(async () => { const e = await buatEnv(); DB = e.env.DB; tutup = e.tutup; });
after(async () => { await tutup?.(); });
const q = (s, ...p) => DB.prepare(s).bind(...p);

test("0057 jalan dua kali; baris lama tetap; kolom hanya metrik; CHECK menolak", async () => {
  await q("INSERT INTO ai_log (fitur, model, ok, sidik) VALUES ('tanya', 'm', 1, '0123456789abcdef')").run();
  for (const s of pecahSql(readFileSync(new URL("../migrations/0057_ai_log.sql", import.meta.url), "utf8"))) await q(s).run();
  assert.equal((await q("SELECT COUNT(*) AS n FROM ai_log").first()).n, 1);
  assert.deepEqual((await q("SELECT name FROM pragma_table_info('ai_log')").all()).results.map((r) => r.name),
    ["id", "waktu", "fitur", "model", "ms", "ok", "sidik", "panjang", "sah", "dibuang"]);
  assert.ok(await q("SELECT 1 AS x FROM sqlite_master WHERE type = 'index' AND name = 'ai_log_waktu'").first());
  for (const s of ["INSERT INTO ai_log (fitur, model, ok) VALUES ('', 'm', 1)", "INSERT INTO ai_log (fitur, model, ok) VALUES ('f', 'm', 2)", "INSERT INTO ai_log (fitur, model, ok, sidik) VALUES ('f', 'm', 1, 'pertanyaan utuh')"])
    await assert.rejects(() => q(s).run(), /CHECK|constraint/i, s);
});
