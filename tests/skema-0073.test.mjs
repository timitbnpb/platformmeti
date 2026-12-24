// Skema 0073 (dir_profil, dir_sertifikat) di D1 LOKAL nyata: migrasi dua kali tanpa galat dan tanpa hilang baris, kolom, dan penolakan.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { buatEnv, pecahSql } from "./_bantu.mjs";
import { buatAkun } from "./fixture/gelombang4.mjs";

let E, tutup;
before(async () => { ({ env: E, tutup } = await buatEnv()); });
after(async () => { await tutup?.(); });
const q = (s, ...p) => E.DB.prepare(s).bind(...p);
const ulang = async () => { for (let i = 0; i < 2; i++) for (const s of pecahSql(readFileSync(new URL("../migrations/0073_direktori_anggota.sql", import.meta.url), "utf8"))) await q(s).run(); };
const n = async (t) => (await q(`SELECT COUNT(*) AS n FROM ${t}`).first()).n;
const kolom = async (t) => (await q(`SELECT name FROM pragma_table_info('${t}')`).all()).results.map((r) => r.name).join(" ");
const tolak = async (...ss) => { for (const s of ss) await assert.rejects(() => q(s).run(), /constraint|tidak boleh|malformed/i, s); };

test("0073 idempoten, direktori bawaan mati, sertifikat bawaan belum diperiksa, CHECK menolak", async () => {
  const a = await buatAkun(E);
  const profil = `INSERT INTO dir_profil (akun_id) VALUES (${a.id})`;
  await q(profil).run();
  await q("INSERT INTO dir_sertifikat (akun_id, nama, penerbit, nomor) VALUES (?, 'Sertifikat uji', 'Lembaga', '1')", a.id).run();
  await ulang();
  assert.equal(await n("dir_profil"), 1);
  assert.equal(await n("dir_sertifikat"), 1);
  assert.equal(await kolom("dir_profil"), "akun_id ikut subsektor keahlian provinsi peran cari_peran cari_subsektor cari diubah");
  assert.equal(await kolom("dir_sertifikat"), "id akun_id nama penerbit nomor berlaku_sampai status diperiksa_oleh diperiksa_pada dibuat");
  assert.equal((await q("SELECT ikut FROM dir_profil").first()).ikut, 0);
  assert.equal((await q("SELECT status FROM dir_sertifikat").first()).status, "belum");
  await tolak(profil, "UPDATE dir_profil SET ikut = 2", "UPDATE dir_profil SET provinsi = 'DKI'", "UPDATE dir_sertifikat SET status = 'x'", "UPDATE dir_sertifikat SET nomor = ''", "UPDATE dir_sertifikat SET berlaku_sampai = 'besok'");
});
