// Skema 0060 (koreksi_bukti) di D1 LOKAL nyata: migrasi dua kali tanpa galat dan tanpa hilang baris, kolom, dan penolakan.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { buatEnv, pecahSql } from "./_bantu.mjs";

let E, tutup;
before(async () => { ({ env: E, tutup } = await buatEnv()); });
after(async () => { await tutup?.(); });
const q = (s, ...p) => E.DB.prepare(s).bind(...p);
const ulang = async () => { for (let i = 0; i < 2; i++) for (const s of pecahSql(readFileSync(new URL("../migrations/0060_koreksi_bukti.sql", import.meta.url), "utf8"))) await q(s).run(); };
const n = async (t) => (await q(`SELECT COUNT(*) AS n FROM ${t}`).first()).n;
const kolom = async (t) => (await q(`SELECT name FROM pragma_table_info('${t}')`).all()).results.map((r) => r.name).join(" ");
const tolak = async (...ss) => { for (const s of ss) await assert.rejects(() => q(s).run(), /constraint|tidak boleh|malformed/i, s); };

const isi = (id, kunci, tipe = "image/png", ukuran = 1, nama = "a") => `INSERT INTO koreksi_bukti (koreksi_id, kunci, nama, tipe, ukuran) VALUES (${id}, '${kunci}', '${nama}', '${tipe}', ${ukuran})`;

test("0060 idempoten, kolom, CHECK dan UNIQUE menolak, tanpa FK ke koreksi_usul", async () => {
  await q(isi(999, "kunci-bukti-1")).run();
  await ulang();
  assert.equal(await n("koreksi_bukti"), 1);
  assert.equal(await kolom("koreksi_bukti"), "koreksi_id akun_id kunci nama tipe ukuran");
  await tolak(isi(2, "kunci-bukti-1"), isi(999, "kunci-bukti-2"), isi(3, "pendek"), isi(4, "kunci-bukti-4", "text/html"), isi(5, "kunci-bukti-5", "image/png", 5242881), isi(6, "kunci-bukti-6", "image/png", 0), isi(7, "kunci-bukti-7", "image/png", 1, ""));
  assert.equal((await q("SELECT COUNT(*) AS n FROM pragma_foreign_key_list('koreksi_bukti') WHERE \"table\" = 'koreksi_usul'").first()).n, 0);
});
