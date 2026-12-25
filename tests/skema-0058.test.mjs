// Skema 0058 (pantau_galat, pantau_cepat, tugas_jalan) di D1 LOKAL nyata: jalan dua kali, CHECK menolak, tanpa kolom akun atau IP.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { buatEnv, pecahSql } from "./_bantu.mjs";

let DB, tutup;
before(async () => { const e = await buatEnv(); DB = e.env.DB; tutup = e.tutup; });
after(async () => { await tutup?.(); });
const q = (s) => DB.prepare(s);
const kolom = async (t) => (await q(`SELECT name FROM pragma_table_info('${t}')`).all()).results.map((r) => r.name);

test("0058 jalan dua kali; baris lama tetap; kolom hanya metrik; CHECK menolak", async () => {
  await q("INSERT INTO tugas_jalan (nama, mulai, ok) VALUES ('sapu', 1, 1)").run();
  for (const s of pecahSql(readFileSync(new URL("../migrations/0058_kesehatan.sql", import.meta.url), "utf8"))) await q(s).run();
  assert.equal((await q("SELECT COUNT(*) AS n FROM tugas_jalan").first()).n, 1);
  assert.deepEqual(await kolom("pantau_galat"), ["sidik", "hari", "pesan", "berkas", "baris", "halaman", "versi", "peramban", "jumlah", "terakhir"]);
  assert.deepEqual(await kolom("pantau_cepat"), ["hari", "halaman", "metrik", "n", "baik", "buruk", "jumlah"]);
  for (const s of ["INSERT INTO pantau_cepat (hari, halaman, metrik) VALUES ('2026-12-24', '/', 'ttfb')",
    "INSERT INTO pantau_galat (sidik, hari, pesan, halaman, versi, peramban) VALUES ('pendek', '2026-12-24', 'x', '/', 'dev', 'lain')",
    "INSERT INTO tugas_jalan (nama, mulai, ok) VALUES ('sapu', 1, 2)"]) await assert.rejects(() => q(s).run(), /CHECK|constraint/i, s);
});
