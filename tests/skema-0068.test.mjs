// Skema 0068 (saran, saran_dukung) di D1 LOKAL nyata: migrasi dua kali tanpa galat dan tanpa hilang baris, kolom, dan penolakan.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { buatEnv, pecahSql } from "./_bantu.mjs";
import { buatAkun } from "./fixture/gelombang4.mjs";

let E, tutup;
before(async () => { ({ env: E, tutup } = await buatEnv()); });
after(async () => { await tutup?.(); });
const q = (s, ...p) => E.DB.prepare(s).bind(...p);
const ulang = async () => { for (let i = 0; i < 2; i++) for (const s of pecahSql(readFileSync(new URL("../migrations/0068_saran.sql", import.meta.url), "utf8"))) await q(s).run(); };
const n = async (t) => (await q(`SELECT COUNT(*) AS n FROM ${t}`).first()).n;
const kolom = async (t) => (await q(`SELECT name FROM pragma_table_info('${t}')`).all()).results.map((r) => r.name).join(" ");
const tolak = async (...ss) => { for (const s of ss) await assert.rejects(() => q(s).run(), /constraint|tidak boleh|malformed/i, s); };

test("0068 idempoten, kolom, satu dukungan per akun, selesai wajib bertanggapan", async () => {
  const a = await buatAkun(E);
  const id = (await q("INSERT INTO saran (akun_id, jenis, topik, judul, isi) VALUES (?, 'saran', 'data', 'Judul saran', 'Isi saran yang cukup')", a.id).run()).meta.last_row_id;
  const dukung = `INSERT INTO saran_dukung (saran_id, akun_id) VALUES (${id}, ${a.id})`;
  await q(dukung).run();
  await ulang();
  assert.equal(await n("saran"), 1);
  assert.equal(await n("saran_dukung"), 1);
  assert.equal(await kolom("saran"), "id akun_id jenis topik judul isi tampil_nama status tayang tanggapan ditanggapi_pada ditanggapi_oleh dibuat");
  assert.equal(await kolom("saran_dukung"), "saran_id akun_id");
  await tolak(dukung, "UPDATE saran SET status = 'selesai'", "UPDATE saran SET status = 'tidak'", "UPDATE saran SET jenis = 'x'", "UPDATE saran SET tayang = 2", "UPDATE saran SET judul = 'x'");
});
