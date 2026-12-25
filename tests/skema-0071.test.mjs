// Skema 0071 (kas) di D1 LOKAL nyata: migrasi dua kali tanpa galat dan tanpa hilang baris, kolom, dan penolakan.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { buatEnv, pecahSql } from "./_bantu.mjs";
import { buatAkun } from "./fixture/gelombang4.mjs";

let E, tutup;
before(async () => { ({ env: E, tutup } = await buatEnv()); });
after(async () => { await tutup?.(); });
const q = (s, ...p) => E.DB.prepare(s).bind(...p);
const ulang = async () => { for (let i = 0; i < 2; i++) for (const s of pecahSql(readFileSync(new URL("../migrations/0071_kas.sql", import.meta.url), "utf8"))) await q(s).run(); };
const n = async (t) => (await q(`SELECT COUNT(*) AS n FROM ${t}`).first()).n;
const kolom = async (t) => (await q(`SELECT name FROM pragma_table_info('${t}')`).all()).results.map((r) => r.name).join(" ");
const tolak = async (...ss) => { for (const s of ss) await assert.rejects(() => q(s).run(), /constraint|tidak boleh|malformed/i, s); };

test("0071 idempoten, append-only, baris balik harus cocok dan hanya sekali", async () => {
  const a = await buatAkun(E, "admin");
  const isi = (o = {}) => {
    const x = { tanggal: "2026-12-01", arah: "masuk", kategori: "iuran", jumlah: 100, uraian: "uji kas", dibuat_oleh: a.id, ...o };
    return `INSERT INTO kas (${Object.keys(x)}) VALUES (${Object.values(x).map((v) => `'${v}'`)})`;
  };
  const id = (await q(isi()).run()).meta.last_row_id;
  await ulang();
  assert.equal(await n("kas"), 1);
  assert.equal(await kolom("kas"), "id tanggal arah kategori jumlah uraian bukti_kunci bukti_tipe balik_dari alasan dibuat dibuat_oleh");
  const balik = { arah: "keluar", balik_dari: id, alasan: "salah catat" };
  await tolak("UPDATE kas SET jumlah = 1", "DELETE FROM kas", isi({ jumlah: 0 }), isi({ jumlah: 1.5 }), isi({ jumlah: 1000000000001 }), isi({ arah: "x" }), isi({ kategori: "x" }),
    isi({ bukti_kunci: "k" }), isi({ alasan: "tanpa balik" }), isi({ balik_dari: id, arah: "keluar" }), isi({ ...balik, arah: "masuk" }), isi({ ...balik, jumlah: 99 }), isi({ ...balik, kategori: "donasi" }));
  const b = (await q(isi(balik)).run()).meta.last_row_id;
  await tolak(isi(balik), isi({ ...balik, arah: "masuk", balik_dari: b }));
});
