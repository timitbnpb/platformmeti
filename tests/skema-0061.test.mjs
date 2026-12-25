// Skema 0061 (setoran) di D1 LOKAL nyata: migrasi dua kali tanpa galat dan tanpa hilang baris, kolom, dan penolakan.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { buatEnv, pecahSql } from "./_bantu.mjs";
import { buatAkun } from "./fixture/gelombang4.mjs";

let E, tutup;
before(async () => { ({ env: E, tutup } = await buatEnv()); });
after(async () => { await tutup?.(); });
const q = (s, ...p) => E.DB.prepare(s).bind(...p);
const ulang = async () => { for (let i = 0; i < 2; i++) for (const s of pecahSql(readFileSync(new URL("../migrations/0061_setoran.sql", import.meta.url), "utf8"))) await q(s).run(); };
const n = async (t) => (await q(`SELECT COUNT(*) AS n FROM ${t}`).first()).n;
const kolom = async (t) => (await q(`SELECT name FROM pragma_table_info('${t}')`).all()).results.map((r) => r.name).join(" ");
const tolak = async (...ss) => { for (const s of ss) await assert.rejects(() => q(s).run(), /constraint|tidak boleh|malformed/i, s); };

let a;
const tambah = (o = {}) => {
  const x = { akun_id: a.id, judul: "Judul uji", jenis: "data", topik: "surya", prov: "31", tahun: 2026, penerbit: "Uji", uraian: "Uraian uji coba", kunci: "kunci-setor-1", tipe: "pdf", ukuran: 10, hak: 1, berbagi: "meti", ...o };
  return q(`INSERT INTO setoran (${Object.keys(x)}) VALUES (${Object.keys(x).map(() => "?")})`, ...Object.values(x)).run();
};

test("0061 idempoten, kolom, CHECK dan UNIQUE menolak", async () => {
  a = await buatAkun(E);
  await tambah();
  await ulang();
  assert.equal(await n("setoran"), 1);
  assert.equal(await kolom("setoran"), "id akun_id judul jenis topik prov tahun penerbit tautan uraian kunci tipe ukuran hak berbagi tampil_nama status alasan dibuat diputus_pada diputus_oleh");
  await assert.rejects(() => tambah(), /UNIQUE/i);
  for (const o of [{ hak: 0 }, { berbagi: "publik" }, { jenis: "x" }, { topik: "batubara" }, { prov: "3a" }, { tipe: "exe" }, { ukuran: 20971521 }, { status: "ditolak" }, { status: "x" }]) await assert.rejects(() => tambah({ kunci: "kunci-setor-2", ...o }), /constraint/i, JSON.stringify(o));
});
