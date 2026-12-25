// Skema 0064 (diskusi) di D1 LOKAL nyata: migrasi dua kali tanpa galat dan tanpa hilang baris, kolom, dan penolakan.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { buatEnv, pecahSql } from "./_bantu.mjs";
import { buatAkun } from "./fixture/gelombang4.mjs";

let E, tutup;
before(async () => { ({ env: E, tutup } = await buatEnv()); });
after(async () => { await tutup?.(); });
const q = (s, ...p) => E.DB.prepare(s).bind(...p);
const ulang = async () => { for (let i = 0; i < 2; i++) for (const s of pecahSql(readFileSync(new URL("../migrations/0064_diskusi.sql", import.meta.url), "utf8"))) await q(s).run(); };
const n = async (t) => (await q(`SELECT COUNT(*) AS n FROM ${t}`).first()).n;
const kolom = async (t) => (await q(`SELECT name FROM pragma_table_info('${t}')`).all()).results.map((r) => r.name).join(" ");
const tolak = async (...ss) => { for (const s of ss) await assert.rejects(() => q(s).run(), /constraint|tidak boleh|malformed/i, s); };

test("0064 idempoten, kolom, satu suka dan satu laporan per akun, CHECK menolak", async () => {
  const a = await buatAkun(E);
  const id = (await q("INSERT INTO diskusi_komentar (jenis, sasaran_id, akun_id, isi) VALUES ('berita', 'b1', ?, 'halo')", a.id).run()).meta.last_row_id;
  const suka = `INSERT INTO diskusi_suka (jenis, sasaran_id, akun_id) VALUES ('berita', 'b1', ${a.id})`;
  const sukaK = `INSERT INTO diskusi_suka_komentar (komentar_id, akun_id) VALUES (${id}, ${a.id})`;
  const lapor = `INSERT INTO diskusi_lapor (komentar_id, akun_id, alasan) VALUES (${id}, ${a.id}, 'alasan')`;
  for (const s of [suka, sukaK, lapor]) await q(s).run();
  await ulang();
  for (const t of ["diskusi_komentar", "diskusi_suka", "diskusi_suka_komentar", "diskusi_lapor"]) assert.equal(await n(t), 1, t);
  assert.equal(await kolom("diskusi_komentar"), "id jenis sasaran_id akun_id induk_id isi tersembunyi alasan dihapus dibuat diubah");
  assert.equal(await kolom("diskusi_suka"), "jenis sasaran_id akun_id dibuat");
  assert.equal(await kolom("diskusi_lapor"), "komentar_id akun_id alasan selesai dibuat");
  await tolak(suka, sukaK, lapor, "UPDATE diskusi_komentar SET tersembunyi = 3", "UPDATE diskusi_komentar SET isi = 'x'", "UPDATE diskusi_komentar SET jenis = 'akun'");
});
