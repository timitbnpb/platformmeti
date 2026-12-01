// G45-504: skema 0050 (macet_tinjau) di D1 LOKAL nyata. Terima dan DITOLAK tiap CHECK (RU gelombang-4 §2).
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { buatEnv, pecahSql } from "./_bantu.mjs";
import { buatAkun } from "./fixture/gelombang4.mjs";

const MIG = join(dirname(fileURLToPath(import.meta.url)), "..", "migrations");
let E, tutup, DB, kur;
before(async () => { ({ env: E, tutup } = await buatEnv()); DB = E.DB; kur = await buatAkun(E, "kurator"); });
after(async () => { await tutup?.(); });
const q = (s, ...p) => DB.prepare(s).bind(...p);
const tolakSql = (s, ...p) => assert.rejects(() => q(s, ...p).run(), undefined, "harus ditolak: " + s.slice(0, 90));

test("0050 jalan dua kali tanpa galat", async () => {
  const f = readdirSync(MIG).find((x) => x.startsWith("0050_"));
  for (let i = 0; i < 2; i++) for (const s of pecahSql(readFileSync(join(MIG, f), "utf8"))) await q(s).run();
});

test("abaikan: terima dengan alasan dan sampai; DITOLAK tanpa alasan, tanpa sampai, atau alasan pendek", async () => {
  await q("INSERT INTO macet_tinjau (proyek_id, putusan, alasan, sampai, oleh) VALUES ('pj_0001', 'abaikan', 'Data sumber keliru, menunggu koreksi', '2027-01-31', ?)", kur.id).run();
  await tolakSql("INSERT INTO macet_tinjau (proyek_id, putusan, sampai) VALUES ('pj_0002', 'abaikan', '2027-01-31')");
  await tolakSql("INSERT INTO macet_tinjau (proyek_id, putusan, alasan) VALUES ('pj_0003', 'abaikan', 'Alasan cukup panjang')");
  await tolakSql("INSERT INTO macet_tinjau (proyek_id, putusan, alasan, sampai) VALUES ('pj_0004', 'abaikan', 'pdk', '2027-01-31')"); // 3 karakter
  await tolakSql("INSERT INTO macet_tinjau (proyek_id, putusan, alasan, sampai) VALUES ('pj_0005', 'abaikan', ?, '2027-01-31')", "x".repeat(301));
  await q("INSERT INTO macet_tinjau (proyek_id, putusan, alasan, sampai) VALUES ('pj_0006', 'abaikan', ?, '2027-01-31')", "x".repeat(300)).run(); // batas tepat 300
  await q("INSERT INTO macet_tinjau (proyek_id, putusan, alasan, sampai) VALUES ('pj_0007', 'abaikan', 'lima!', '2027-01-31')").run(); // batas tepat 5
});

test("pantau dan selesai: terima tanpa alasan dan tanpa sampai; DITOLAK bila membawa sampai; putusan lain ditolak", async () => {
  await q("INSERT INTO macet_tinjau (proyek_id, putusan) VALUES ('pj_0010', 'pantau')").run();
  await q("INSERT INTO macet_tinjau (proyek_id, putusan, alasan) VALUES ('pj_0011', 'selesai', 'Proyek sudah beroperasi')").run();
  await tolakSql("INSERT INTO macet_tinjau (proyek_id, putusan, sampai) VALUES ('pj_0012', 'pantau', '2027-01-31')");
  await tolakSql("INSERT INTO macet_tinjau (proyek_id, putusan) VALUES ('pj_0013', 'hapus')");
  await tolakSql("INSERT INTO macet_tinjau (proyek_id, putusan) VALUES (NULL, 'pantau')");
});

test("tanggal sampai harus tanggal nyata; pola id proyek; satu baris per proyek", async () => {
  await tolakSql("INSERT INTO macet_tinjau (proyek_id, putusan, alasan, sampai) VALUES ('pj_0020', 'abaikan', 'Alasan cukup panjang', '2027-02-30')");
  await tolakSql("INSERT INTO macet_tinjau (proyek_id, putusan, alasan, sampai) VALUES ('pj_0021', 'abaikan', 'Alasan cukup panjang', '31-01-2027')");
  await tolakSql("INSERT INTO macet_tinjau (proyek_id, putusan) VALUES ('p', 'pantau')");
  await tolakSql("INSERT INTO macet_tinjau (proyek_id, putusan) VALUES ('pj 0022', 'pantau')");
  await tolakSql("INSERT INTO macet_tinjau (proyek_id, putusan) VALUES ('pj_0010', 'pantau')"); // ganda
  await q("INSERT INTO macet_tinjau (proyek_id, putusan) VALUES ('pj_0010', 'selesai') ON CONFLICT (proyek_id) DO UPDATE SET putusan = excluded.putusan").run(); // ganti = upsert
  assert.equal((await q("SELECT putusan FROM macet_tinjau WHERE proyek_id = 'pj_0010'").first()).putusan, "selesai");
});

test("mengubah ke abaikan tanpa alasan atau sampai DITOLAK; pemutus yang dihapus menjadi NULL (FK SET NULL)", async () => {
  await tolakSql("UPDATE macet_tinjau SET putusan = 'abaikan' WHERE proyek_id = 'pj_0010'");
  const pemutus = await buatAkun(E, "kurator");
  await q("INSERT INTO macet_tinjau (proyek_id, putusan, oleh) VALUES ('pj_0030', 'pantau', ?)", pemutus.id).run();
  await q("DELETE FROM akun WHERE id = ?", pemutus.id).run();
  assert.equal((await q("SELECT oleh FROM macet_tinjau WHERE proyek_id = 'pj_0030'").first()).oleh, null);
});

test("EXPLAIN QUERY PLAN: daftar aktif dan pencarian per proyek memakai indeks", async () => {
  const rencana = async (sql, ...p) => (await q("EXPLAIN QUERY PLAN " + sql, ...p).all()).results.map((r) => r.detail).join(" | ");
  assert.match(await rencana("SELECT proyek_id FROM macet_tinjau WHERE proyek_id = ?", "pj_0001"), /SEARCH macet_tinjau USING (PRIMARY KEY|INDEX)/);
  assert.match(await rencana("SELECT proyek_id FROM macet_tinjau WHERE putusan = 'abaikan' AND sampai >= ?", "2026-12-01"), /USING (COVERING )?INDEX macet_tinjau_aktif/);
});
