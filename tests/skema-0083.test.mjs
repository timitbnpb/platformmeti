// 0083_forum_unit: forum untuk enam unit baru. Data forum lama, indeks, trigger, dan kunci asing bertahan; sebelum migrasi jalan jawabannya 503.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import worker from "../src/worker.js";
import { buatEnv, pecahSql } from "./_bantu.mjs";
import { panggil, semuaPeran } from "./fixture/gelombang4.mjs";

const DIR = new URL("../migrations/", import.meta.url);
const jalan = async (db, f) => { for (const s of pecahSql(readFileSync(new URL(f, DIR), "utf8"))) await db.prepare(s).run(); };

test("migrasi 0083 atas forum berisi: data utuh, unit baru diterima, aman diulang", async () => {
  const { env, tutup } = await buatEnv({ migrasi: false });
  try {
    for (const f of readdirSync(DIR).filter((x) => x.endsWith(".sql") && x < "0083").sort()) await jalan(env.DB, f);
    const P = await semuaPeran(env);
    const forum = (bidang) => panggil(env, P.anggota.cookie, "/api/forum", { metode: "POST", badan: { bidang, judul: "Utas karangan", isi: "Isi utas karangan untuk uji." } });
    const q = async (s) => (await env.DB.prepare(s).all()).results;
    const lama = (await forum("data")).json.id, hapus = (await forum("data")).json.id;
    assert.equal((await panggil(env, P.anggota.cookie, `/api/forum/utas/${lama}/balasan`, { metode: "POST", badan: { isi: "Balasan lama" } })).status, 201);
    await env.DB.prepare("DELETE FROM forum_utas WHERE id = ?").bind(hapus).run();
    assert.equal((await forum("institute")).status, 503, "belum dimigrasi");

    await jalan(env.DB, "0083_forum_unit.sql");
    await jalan(env.DB, "0083_forum_unit.sql");
    assert.deepEqual(await q("SELECT id, bidang FROM forum_utas"), [{ id: lama, bidang: "data" }]);
    assert.deepEqual(await q("SELECT utas_id, isi FROM forum_balasan"), [{ utas_id: lama, isi: "Balasan lama" }]);
    for (const unit of ["institute", "energi-muda", "wilayah", "sdu", "dewan-pakar", "komite"]) {
      const r = await forum(unit);
      assert.equal(r.status, 201, unit + r.teks);
      assert.ok(r.json.id > hapus, "nomor utas tidak dipakai ulang");
      assert.equal((await panggil(env, P.anggota.cookie, "/api/forum?bidang=" + unit)).json.total, 1);
    }
    assert.equal((await forum("karangan")).status, 422);
    assert.deepEqual((await q("SELECT name FROM sqlite_master WHERE name IN ('forum_utas_bidang','forum_balasan_utas','forum_balasan_sah','forum_utas_baru','forum_balasan_baru') ORDER BY name")).map((x) => x.name),
      ["forum_balasan_sah", "forum_balasan_utas", "forum_utas_bidang"]);
    await assert.rejects(env.DB.prepare("INSERT INTO forum_balasan (utas_id, akun_id, isi) VALUES (999, ?, 'yatim')").bind(P.anggota.id).run(), /utas tidak ada/);
    await env.DB.prepare("DELETE FROM forum_utas WHERE id = ?").bind(lama).run();
    assert.deepEqual(await q("SELECT id FROM forum_balasan"), [], "kunci asing berjenjang masih hidup");
  } finally { await tutup(); }
});
