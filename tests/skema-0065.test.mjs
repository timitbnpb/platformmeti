// Skema 0065 (pengumuman) di D1 LOKAL nyata: migrasi dua kali tanpa galat dan tanpa hilang baris, kolom, dan penolakan.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { buatEnv, pecahSql } from "./_bantu.mjs";
import { buatAkun } from "./fixture/gelombang4.mjs";

let E, tutup;
before(async () => { ({ env: E, tutup } = await buatEnv()); });
after(async () => { await tutup?.(); });
const q = (s, ...p) => E.DB.prepare(s).bind(...p);
const ulang = async () => { for (let i = 0; i < 2; i++) for (const s of pecahSql(readFileSync(new URL("../migrations/0065_pengumuman.sql", import.meta.url), "utf8"))) await q(s).run(); };
const n = async (t) => (await q(`SELECT COUNT(*) AS n FROM ${t}`).first()).n;
const kolom = async (t) => (await q(`SELECT name FROM pragma_table_info('${t}')`).all()).results.map((r) => r.name).join(" ");
const tolak = async (...ss) => { for (const s of ss) await assert.rejects(() => q(s).run(), /constraint|tidak boleh|malformed/i, s); };

test("0065 idempoten, kolom, WA hanya untuk semua, terbit tidak disunting, cabut sekali", async () => {
  const a = await buatAkun(E, "admin");
  const isi = (sasaran = "semua", wa = 1, selesai = 2) => `INSERT INTO pengumuman (judul, isi, sasaran, wa, mulai, selesai, dibuat_oleh) VALUES ('Judul uji', 'Isi pengumuman uji', '${sasaran}', ${wa}, 1, ${selesai}, ${a.id})`;
  const id = (await q(isi()).run()).meta.last_row_id;
  await q("INSERT INTO pengumuman_baca (pengumuman_id, akun_id) VALUES (?, ?)", id, a.id).run();
  await ulang();
  assert.equal(await n("pengumuman"), 1);
  assert.equal(await n("pengumuman_baca"), 1);
  assert.equal(await kolom("pengumuman"), "id judul isi tautan tingkat sasaran wa mulai selesai dicabut_pada dibuat dibuat_oleh");
  await tolak(isi("anggota", 1), isi("semua", 0, 1), isi("publik", 0), "UPDATE pengumuman SET judul = 'Judul lain'", "UPDATE pengumuman SET isi = 'Isi yang diganti'", "UPDATE pengumuman SET tautan = '/x'", "UPDATE pengumuman SET wa = 0", `INSERT INTO pengumuman_baca (pengumuman_id, akun_id) VALUES (${id}, ${a.id})`);
  await q("UPDATE pengumuman SET dicabut_pada = 1 WHERE id = ?", id).run();
  await tolak("UPDATE pengumuman SET dicabut_pada = NULL");
});
