// Skema 0069 (trafik_sesi) di D1 LOKAL nyata: migrasi dua kali tanpa galat dan tanpa hilang baris, kolom, dan penolakan.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { buatEnv, pecahSql } from "./_bantu.mjs";

let E, tutup;
before(async () => { ({ env: E, tutup } = await buatEnv()); });
after(async () => { await tutup?.(); });
const q = (s, ...p) => E.DB.prepare(s).bind(...p);
const ulang = async () => { for (let i = 0; i < 2; i++) for (const s of pecahSql(readFileSync(new URL("../migrations/0069_trafik.sql", import.meta.url), "utf8"))) await q(s).run(); };
const n = async (t) => (await q(`SELECT COUNT(*) AS n FROM ${t}`).first()).n;
const kolom = async (t) => (await q(`SELECT name FROM pragma_table_info('${t}')`).all()).results.map((r) => r.name).join(" ");
const tolak = async (...ss) => { for (const s of ss) await assert.rejects(() => q(s).run(), /constraint|tidak boleh|malformed/i, s); };

const isi = (o = {}) => {
  const x = { s: "a".repeat(16), tgl: "2026-12-01", h: "b".repeat(16), jenis: "orang", mulai: 1, akhir: 2, ...o };
  return `INSERT INTO trafik_sesi (${Object.keys(x)}) VALUES (${Object.values(x).map((v) => `'${v}'`)})`;
};

test("0069 idempoten, tanpa kolom data pribadi, CHECK menolak", async () => {
  await q(isi()).run();
  await ulang();
  assert.equal(await n("trafik_sesi"), 1);
  // daftar persis: tidak ada akun, IP, user agent, atau alamat halaman
  assert.equal(await kolom("trafik_sesi"), "s tgl h jenis nama mulai akhir tampilan aktif total ruas");
  const s = "c".repeat(16);
  await tolak(isi(), isi({ s: "pendek" }), isi({ s, h: "203.0.113.7" }), isi({ s, jenis: "x" }), isi({ s, tgl: "kemarin" }), isi({ s, nama: "x".repeat(41) }), isi({ s, tampilan: 5001 }), isi({ s, total: 86401 }), isi({ s, ruas: "h".repeat(601) }));
});
