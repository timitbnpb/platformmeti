// Skema 0067 (rk_*) di D1 LOKAL nyata: migrasi dua kali tanpa galat dan tanpa hilang baris, kolom, dan penolakan.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { buatEnv, pecahSql } from "./_bantu.mjs";
import { buatAkun } from "./fixture/gelombang4.mjs";

let E, tutup;
before(async () => { ({ env: E, tutup } = await buatEnv()); });
after(async () => { await tutup?.(); });
const q = (s, ...p) => E.DB.prepare(s).bind(...p);
const ulang = async () => { for (let i = 0; i < 2; i++) for (const s of pecahSql(readFileSync(new URL("../migrations/0067_ruang_kerja.sql", import.meta.url), "utf8"))) await q(s).run(); };
const n = async (t) => (await q(`SELECT COUNT(*) AS n FROM ${t}`).first()).n;
const kolom = async (t) => (await q(`SELECT name FROM pragma_table_info('${t}')`).all()).results.map((r) => r.name).join(" ");
const tolak = async (...ss) => { for (const s of ss) await assert.rejects(() => q(s).run(), /constraint|tidak boleh|malformed/i, s); };

test("0067 idempoten; pengesah harus orang lain; catatan tidak diubah; pendataan tertutup menolak isian", async () => {
  const a = await buatAkun(E), b = await buatAkun(E, "admin");
  const id = async (s) => (await q(s).run()).meta.last_row_id;
  const kpi = await id(`INSERT INTO rk_kpi (nama, akun_id, satuan, sasaran, mulai, tenggat, cara_ukur, dibuat_oleh) VALUES ('KPI uji', ${a.id}, 'unit', 10, '2026-01-01', '2026-12-31', 'dihitung manual', ${b.id})`);
  const tugas = await id(`INSERT INTO rk_tugas (judul, akun_id, kpi_id, mulai, tenggat, dibuat_oleh) VALUES ('Tugas uji', ${a.id}, ${kpi}, '2026-01-01', '2026-02-01', ${b.id})`);
  await q(`INSERT INTO rk_catatan (tugas_id, akun_id, status, kemajuan) VALUES (${tugas}, ${a.id}, 'jalan', 50)`).run();
  await q(`INSERT INTO rk_capaian (kpi_id, akun_id, tanggal, nilai, bukti_url) VALUES (${kpi}, ${a.id}, '2026-02-01', 1, 'https://example.org')`).run();
  const data = await id(`INSERT INTO rk_data (judul, petunjuk, kolom, tenggat, dibuat_oleh) VALUES ('Data uji', 'Isi data', '[{"nama":"a"}]', '2026-12-31', ${b.id})`);
  const isian = `INSERT INTO rk_isian (data_id, akun_id, isi, sumber_url) VALUES (${data}, ${a.id}, '["x"]', 'https://example.org')`;
  await q(isian).run();
  await ulang();
  for (const t of ["rk_kpi", "rk_tugas", "rk_catatan", "rk_capaian", "rk_data", "rk_isian"]) assert.equal(await n(t), 1, t);
  assert.equal(await kolom("rk_kpi"), "id nama akun_id satuan sasaran arah mulai tenggat cara_ukur aktif dibuat dibuat_oleh");
  assert.equal(await kolom("rk_capaian"), "id kpi_id akun_id tanggal nilai bukti_url status catatan diputus_oleh diputus_pada dibuat");
  assert.equal(await kolom("rk_tugas"), "id judul uraian bidang akun_id kpi_id prioritas mulai tenggat status kemajuan dibuat diubah dibuat_oleh");
  assert.equal(await kolom("rk_catatan"), "id tugas_id akun_id status kemajuan isi bukti_url dibuat");
  assert.equal(await kolom("rk_data"), "id judul petunjuk kolom sasaran tenggat terbuka dibuat dibuat_oleh");
  assert.equal(await kolom("rk_isian"), "id data_id akun_id isi sumber_url status catatan diputus_oleh diputus_pada dibuat");
  for (const t of ["rk_capaian", "rk_isian"]) await tolak(`UPDATE ${t} SET status = 'sah'`, `UPDATE ${t} SET status = 'sah', diputus_oleh = ${a.id}`, `UPDATE ${t} SET status = 'tolak', diputus_oleh = ${b.id}`);
  await tolak("UPDATE rk_catatan SET isi = 'x'", "DELETE FROM rk_catatan", "UPDATE rk_kpi SET sasaran = 0", "UPDATE rk_tugas SET kemajuan = 101", "UPDATE rk_tugas SET tenggat = '2025-01-01'", "UPDATE rk_data SET kolom = '[]'");
  await q("UPDATE rk_data SET terbuka = 0").run();
  await tolak(isian);
});
