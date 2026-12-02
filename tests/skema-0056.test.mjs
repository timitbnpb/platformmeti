// Skema 0056 (koreksi_usul menerima dataset + koreksi_dataset) di D1 LOKAL nyata: bangun ulang mempertahankan id dan isi, jalan dua kali, CHECK tetap.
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

test("0056 jalan dua kali: baris lama tetap (id sama), pendamping tidak ter-cascade, AUTOINCREMENT berlanjut, indeks antrean ada", async () => {
  const id = (await q("INSERT INTO koreksi_usul (entitas, entitas_id, kolom, nilai_usulan, alasan) VALUES ('dataset', 'air_energi.json', 'mw', '160', 'uji')").run()).meta.last_row_id;
  await q("INSERT INTO koreksi_dataset (koreksi_id, nilai_tampil) VALUES (?, '156')", id).run();
  const f = readdirSync(MIG).find((x) => x.startsWith("0056_"));
  for (let i = 0; i < 2; i++) for (const s of pecahSql(readFileSync(join(MIG, f), "utf8"))) await q(s).run();
  assert.equal((await q("SELECT entitas FROM koreksi_usul WHERE id = ?", id).first()).entitas, "dataset");
  assert.equal((await q("SELECT nilai_tampil FROM koreksi_dataset WHERE koreksi_id = ?", id).first()).nilai_tampil, "156");
  const baru = (await q("INSERT INTO koreksi_usul (entitas, entitas_id, kolom, nilai_usulan, alasan) VALUES ('proyek', 'pj_1', 'mw', '1', 'uji')").run()).meta.last_row_id;
  assert.ok(baru > id);
  assert.ok(await q("SELECT 1 AS x FROM sqlite_master WHERE type = 'index' AND name = 'koreksi_usul_status'").first(), "indeks antrean");
});

test("CHECK: entitas asing, sumber bukan https, status putus tanpa pemutus, nilai_tampil kosong DITOLAK", async () => {
  await tolak("INSERT INTO koreksi_usul (entitas, entitas_id, kolom, nilai_usulan, alasan) VALUES ('akun', 'x', 'k', 'v', 'a')");
  await tolak("INSERT INTO koreksi_usul (entitas, entitas_id, kolom, nilai_usulan, alasan, sumber_url) VALUES ('dataset', 'x.json', 'k', 'v', 'a', 'http://x')");
  await tolak("INSERT INTO koreksi_usul (entitas, entitas_id, kolom, nilai_usulan, alasan, status) VALUES ('dataset', 'x.json', 'k', 'v', 'a', 'setuju')");
  await tolak("INSERT INTO koreksi_dataset (koreksi_id, nilai_tampil) VALUES (99999, '')");
});
