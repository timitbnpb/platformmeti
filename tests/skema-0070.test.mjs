// Skema 0070 (pokja_*) di D1 LOKAL nyata: migrasi dua kali tanpa galat dan tanpa hilang baris, kolom, dan penolakan.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { buatEnv, pecahSql } from "./_bantu.mjs";
import { buatAkun } from "./fixture/gelombang4.mjs";

let E, tutup;
before(async () => { ({ env: E, tutup } = await buatEnv()); });
after(async () => { await tutup?.(); });
const q = (s, ...p) => E.DB.prepare(s).bind(...p);
const ulang = async () => { for (let i = 0; i < 2; i++) for (const s of pecahSql(readFileSync(new URL("../migrations/0070_pokja.sql", import.meta.url), "utf8"))) await q(s).run(); };
const n = async (t) => (await q(`SELECT COUNT(*) AS n FROM ${t}`).first()).n;
const kolom = async (t) => (await q(`SELECT name FROM pragma_table_info('${t}')`).all()).results.map((r) => r.name).join(" ");
const tolak = async (...ss) => { for (const s of ss) await assert.rejects(() => q(s).run(), /constraint|tidak boleh|malformed/i, s); };

test("0070 idempoten, kolom, CHECK menolak, notulen sah beku", async () => {
  const a = await buatAkun(E), b = await buatAkun(E, "admin");
  const id = (await q("INSERT INTO pokja (nama, uraian, bidang, dibuat_oleh) VALUES ('Pokja uji', 'Uraian uji', 'surya', ?)", b.id).run()).meta.last_row_id;
  const anggota = `INSERT INTO pokja_anggota (pokja_id, akun_id) VALUES (${id}, ${a.id})`;
  const dok = `INSERT INTO pokja_dok (pokja_id, akun_id, judul, kunci, tipe, ukuran) VALUES (${id}, ${a.id}, 'Dokumen', 'k1', 'pdf', 1)`;
  await q(anggota).run();
  await q(dok).run();
  await q(`INSERT INTO pokja_rapat (pokja_id, tanggal, hadir, isi, penulis) VALUES (${id}, '2026-12-01', 'semua', 'isi rapat', ${a.id})`).run();
  await ulang();
  for (const t of ["pokja", "pokja_anggota", "pokja_dok", "pokja_rapat"]) assert.equal(await n(t), 1, t);
  assert.equal(await kolom("pokja"), "id nama uraian bidang aktif dibuat dibuat_oleh");
  assert.equal(await kolom("pokja_anggota"), "pokja_id akun_id peran status dibuat diputus_oleh");
  assert.equal(await kolom("pokja_dok"), "id pokja_id akun_id judul kunci tipe ukuran dibuat");
  assert.equal(await kolom("pokja_rapat"), "id pokja_id tanggal hadir isi keputusan penulis sah_oleh sah_pada dibuat");
  await tolak(anggota, dok, "UPDATE pokja SET bidang = 'batubara'", "UPDATE pokja_anggota SET peran = 'ketua'", "UPDATE pokja_dok SET ukuran = 10485761", `UPDATE pokja_rapat SET sah_oleh = ${b.id}`);
  await q("UPDATE pokja_rapat SET sah_oleh = ?, sah_pada = 1", b.id).run();
  await tolak("UPDATE pokja_rapat SET isi = 'diganti'", "UPDATE pokja_rapat SET sah_oleh = NULL, sah_pada = NULL", "DELETE FROM pokja_rapat");
});
