// Skema 0063 (surat) di D1 LOKAL nyata: migrasi dua kali tanpa galat dan tanpa hilang baris, kolom, dan penolakan.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { buatEnv, pecahSql } from "./_bantu.mjs";
import { buatAkun } from "./fixture/gelombang4.mjs";

let E, tutup;
before(async () => { ({ env: E, tutup } = await buatEnv()); });
after(async () => { await tutup?.(); });
const q = (s, ...p) => E.DB.prepare(s).bind(...p);
const ulang = async () => { for (let i = 0; i < 2; i++) for (const s of pecahSql(readFileSync(new URL("../migrations/0063_surat.sql", import.meta.url), "utf8"))) await q(s).run(); };
const n = async (t) => (await q(`SELECT COUNT(*) AS n FROM ${t}`).first()).n;
const kolom = async (t) => (await q(`SELECT name FROM pragma_table_info('${t}')`).all()).results.map((r) => r.name).join(" ");
const tolak = async (...ss) => { for (const s of ss) await assert.rejects(() => q(s).run(), /constraint|tidak boleh|malformed/i, s); };

test("0063 idempoten, tanpa kolom kontak, pasangan unik, CHECK menolak", async () => {
  const a = await buatAkun(E), b = await buatAkun(E);
  const cakap = (p, akun, org = "NULL") => `INSERT INTO surat_percakapan (pembuat, tujuan_akun, tujuan_org) VALUES (${p}, ${akun}, ${org})`;
  const id = (await q(cakap(a.id, b.id)).run()).meta.last_row_id;
  const pesan = (await q("INSERT INTO surat_pesan (percakapan_id, akun_id, sisi, isi) VALUES (?, ?, 'pembuat', 'halo')", id, a.id).run()).meta.last_row_id;
  await q("INSERT INTO surat_lapor (pesan_id, percakapan_id, pelapor, alasan) VALUES (?, ?, ?, 'spam')", pesan, id, b.id).run();
  await ulang();
  for (const t of ["surat_percakapan", "surat_pesan", "surat_lapor"]) assert.equal(await n(t), 1, t);
  assert.equal(await kolom("surat_percakapan"), "id pembuat tujuan_akun tujuan_org status pemutus dibuat diubah");
  assert.equal(await kolom("surat_pesan"), "id percakapan_id akun_id sisi isi lampiran waktu");
  assert.equal(await kolom("surat_keadaan"), "percakapan_id akun_id dibaca arsip");
  assert.equal(await kolom("surat_pilihan"), "akun_id terima diubah");
  assert.equal(await kolom("surat_henti"), "akun_id sampai oleh");
  assert.equal(await kolom("surat_lapor"), "id pesan_id percakapan_id pelapor alasan status diputus_oleh diputus_pada dibuat");
  await tolak(cakap(b.id, a.id), cakap(a.id, a.id), cakap(a.id, "NULL"), cakap(a.id, b.id, "'org-1'"),
    `INSERT INTO surat_pesan (percakapan_id, sisi, isi) VALUES (${id}, 'lain', 'x')`,
    `INSERT INTO surat_pesan (percakapan_id, sisi, isi) VALUES (${id}, 'tujuan', '')`,
    `INSERT INTO surat_pesan (percakapan_id, sisi, isi, lampiran) VALUES (${id}, 'tujuan', 'x', 'bukan json')`,
    `INSERT INTO surat_lapor (pesan_id, percakapan_id, pelapor, alasan) VALUES (${pesan}, ${id}, ${b.id}, 'lagi')`,
    `INSERT INTO surat_pilihan (akun_id, terima) VALUES (${a.id}, 'x')`);
});
