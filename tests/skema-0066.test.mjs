// Skema 0066 (pemungutan suara rahasia) di D1 LOKAL nyata: migrasi dua kali tanpa galat dan tanpa hilang baris, kolom, dan penolakan.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { buatEnv, pecahSql } from "./_bantu.mjs";
import { buatAkun } from "./fixture/gelombang4.mjs";

let E, tutup;
before(async () => { ({ env: E, tutup } = await buatEnv()); });
after(async () => { await tutup?.(); });
const q = (s, ...p) => E.DB.prepare(s).bind(...p);
const ulang = async () => { for (let i = 0; i < 2; i++) for (const s of pecahSql(readFileSync(new URL("../migrations/0066_suara.sql", import.meta.url), "utf8"))) await q(s).run(); };
const n = async (t) => (await q(`SELECT COUNT(*) AS n FROM ${t}`).first()).n;
const kolom = async (t) => (await q(`SELECT name FROM pragma_table_info('${t}')`).all()).results.map((r) => r.name).join(" ");
const tolak = async (...ss) => { for (const s of ss) await assert.rejects(() => q(s).run(), /constraint|tidak boleh|malformed/i, s); };

test("0066 idempoten; dua kunci; kertas tidak bisa diubah atau dihapus dan tanpa jejak pemilih; isi beku", async () => {
  const a = await buatAkun(E, "admin"), b = await buatAkun(E, "admin"), c = await buatAkun(E), d = await buatAkun(E);
  const kini = Math.floor(Date.now() / 1000);
  const id = (await q("INSERT INTO suara_acara (jenis, judul, uraian, pemilih, mulai, selesai, dibuat_oleh) VALUES ('pemilu', 'Pemilu uji', 'Uraian pemilu uji', 'anggota', ?, ?, ?)", kini - 60, kini + 3600, a.id).run()).meta.last_row_id;
  const calon = (await q("INSERT INTO suara_calon (acara_id, urut, nama) VALUES (?, 1, 'Calon A')", id).run()).meta.last_row_id;
  const pemilih = (akun, kunci) => `INSERT INTO suara_pemilih (acara_id, akun_id, anggota_kunci) VALUES (${id}, ${akun}, '${kunci}')`;
  const kertas = (huruf, pilihan = `[${calon}]`) => `INSERT INTO suara_kertas (kode, acara_id, pilihan) VALUES ('${huruf.repeat(24)}', ${id}, '${pilihan}')`;
  await q(pemilih(c.id, "ang-1")).run();
  await q(pemilih(d.id, "ang-2")).run();
  await tolak(pemilih(b.id, "ang-1"), kertas("a"));
  const sah = (oleh) => `UPDATE suara_acara SET status = 'sah', disahkan_oleh = ${oleh}, disahkan_pada = ${kini}, dpt_pada = ${kini} WHERE id = ${id}`;
  await tolak(sah(a.id));
  await q(sah(b.id)).run();
  await tolak(kertas("a")); // belum ada yang ditandai memilih
  await q("UPDATE suara_pemilih SET sudah = 1 WHERE akun_id = ?", c.id).run();
  await tolak(kertas("a", "[999]"), kertas("a", `[${calon},${calon}]`), kertas("z"));
  await q(kertas("a")).run();
  await ulang();
  for (const [t, jml] of [["suara_acara", 1], ["suara_calon", 1], ["suara_pemilih", 2], ["suara_kertas", 1]]) assert.equal(await n(t), jml, t);
  assert.equal(await kolom("suara_kertas"), "kode acara_id pilihan");
  assert.equal(await kolom("suara_pemilih"), "acara_id akun_id anggota_kunci sudah");
  for (const t of ["suara_kertas", "suara_pemilih"]) await assert.rejects(() => q(`SELECT rowid FROM ${t}`).all(), /rowid/i);
  await tolak(kertas("b"), "UPDATE suara_kertas SET pilihan = '[]'", "DELETE FROM suara_kertas",
    "UPDATE suara_pemilih SET sudah = 0", `DELETE FROM suara_pemilih WHERE akun_id = ${d.id}`, pemilih(b.id, "ang-3"),
    `INSERT INTO suara_calon (acara_id, urut, nama) VALUES (${id}, 2, 'Calon B')`, "UPDATE suara_calon SET nama = 'x'", "DELETE FROM suara_calon",
    "UPDATE suara_acara SET judul = 'Judul diganti'", "UPDATE suara_acara SET status = 'draf'", "DELETE FROM suara_acara");
});
