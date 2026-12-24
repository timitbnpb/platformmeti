// Skema 0057 di D1 LOKAL nyata: jalan ulang aman, constraint dan trigger menolak yang salah.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { buatEnv, pecahSql } from "./_bantu.mjs";

let E, tutup, id;
before(async () => {
  ({ env: E, tutup } = await buatEnv());
  id = (await q("INSERT INTO akun (surel, nama) VALUES ('s@uji.test', 'S')").run()).meta.last_row_id;
});
after(async () => { await tutup?.(); });
const q = (s, ...p) => E.DB.prepare(s).bind(...p);
const tolak = (s, ...p) => assert.rejects(() => q(s, ...p).run(), /CHECK|constraint|UNIQUE/i, s);

test("0057 jalan ulang; status asing, surel rusak, dua pengajuan aktif, IP mentah DITOLAK", async () => {
  await q("INSERT INTO ganti_surel (akun_id, surel_baru, alasan) VALUES (?, 'baru@uji.test', 'alasan')", id).run();
  for (const s of pecahSql(readFileSync(new URL("../migrations/0057_akun_kelola.sql", import.meta.url), "utf8"))) await q(s).run();
  await tolak("INSERT INTO ganti_surel (akun_id, surel_baru, alasan) VALUES (?, 'lagi@uji.test', 'alasan')", id);
  await tolak("UPDATE ganti_surel SET status = 'retas' WHERE akun_id = ?", id);
  await tolak("UPDATE ganti_surel SET status = 'setuju' WHERE akun_id = ?", id);
  await tolak("UPDATE ganti_surel SET surel_baru = 'x y@uji.test' WHERE akun_id = ?", id);
  await tolak("INSERT INTO masuk_gagal_akun (akun_id, ip_hash) VALUES (?, '203.0.113.7')", id);
});
