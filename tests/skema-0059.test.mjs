// Skema 0059 (ai_nilai) di D1 LOKAL nyata: jalan dua kali, CHECK menolak, dan tanpa kolom isi pertanyaan atau akun.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { buatEnv, pecahSql } from "./_bantu.mjs";

let E, tutup;
before(async () => { ({ env: E, tutup } = await buatEnv()); });
after(async () => { await tutup?.(); });

test("0059 jalan dua kali; kolom hanya pilihan tetap; CHECK menolak", async () => {
  const q = (s) => E.DB.prepare(s);
  await q("INSERT INTO ai_nilai (sidik, naik, alasan) VALUES ('0123456789abcdef', 0, 'salah')").run();
  for (const s of pecahSql(readFileSync(new URL("../migrations/0059_ai_nilai.sql", import.meta.url), "utf8"))) await q(s).run();
  assert.equal((await q("SELECT COUNT(*) AS n FROM ai_nilai").first()).n, 1);
  assert.deepEqual((await q("SELECT name FROM pragma_table_info('ai_nilai')").all()).results.map((r) => r.name), ["id", "waktu", "sidik", "naik", "alasan", "mode", "alat", "jalur"]);
  for (const s of ["INSERT INTO ai_nilai (sidik, naik) VALUES ('pendek', 1)", "INSERT INTO ai_nilai (sidik, naik) VALUES ('0123456789abcdef', 2)", "INSERT INTO ai_nilai (sidik, naik, alasan) VALUES ('0123456789abcdef', 0, 'bebas')"]) await assert.rejects(() => q(s).run(), s);
});
