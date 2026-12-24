// Skema 0062 (halaman_draf, halaman_terbit, halaman_berkas) di D1 LOKAL nyata: migrasi dua kali tanpa galat dan tanpa hilang baris, kolom, dan penolakan.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { buatEnv, pecahSql } from "./_bantu.mjs";

let E, tutup;
before(async () => { ({ env: E, tutup } = await buatEnv()); });
after(async () => { await tutup?.(); });
const q = (s, ...p) => E.DB.prepare(s).bind(...p);
const ulang = async () => { for (let i = 0; i < 2; i++) for (const s of pecahSql(readFileSync(new URL("../migrations/0062_halaman_lembaga.sql", import.meta.url), "utf8"))) await q(s).run(); };
const n = async (t) => (await q(`SELECT COUNT(*) AS n FROM ${t}`).first()).n;
const kolom = async (t) => (await q(`SELECT name FROM pragma_table_info('${t}')`).all()).results.map((r) => r.name).join(" ");
const tolak = async (...ss) => { for (const s of ss) await assert.rejects(() => q(s).run(), /constraint|tidak boleh|malformed/i, s); };

const draf = (ref, jenis = "organisasi", isi = "{}") => `INSERT INTO halaman_draf (jenis, ref, isi) VALUES ('${jenis}', '${ref}', '${isi}')`;

test("0062 idempoten, kolom, CHECK dan UNIQUE menolak", async () => {
  await q(draf("org-1")).run();
  await q("INSERT INTO halaman_terbit (jenis, ref, isi) VALUES ('wilayah', '31', '{}')").run();
  await q("INSERT INTO halaman_berkas (jenis, ref, kunci, tipe, ukuran, nama) VALUES ('wilayah', '31', 'kunci-berkas-1', 'image/png', 1, 'a')").run();
  await ulang();
  for (const t of ["halaman_draf", "halaman_terbit", "halaman_berkas"]) assert.equal(await n(t), 1, t);
  assert.equal(await kolom("halaman_draf"), "id jenis ref isi status versi catatan penyunting pengirim dikirim_pada diputus_pada diputus_oleh diubah");
  assert.equal(await kolom("halaman_terbit"), "jenis ref isi terbit_pada disetujui_oleh");
  assert.equal(await kolom("halaman_berkas"), "id jenis ref akun_id kunci tipe ukuran nama dibuat");
  await tolak(draf("org-1"), draf("a/b"), draf("org-2", "lain"), draf("org-3", "organisasi", "x".repeat(40961)),
    "UPDATE halaman_draf SET status = 'terbit'", "INSERT INTO halaman_terbit (jenis, ref, isi) VALUES ('wilayah', '31', '{}')",
    "INSERT INTO halaman_berkas (jenis, ref, kunci, tipe, ukuran, nama) VALUES ('wilayah', '31', 'kunci-berkas-2', 'text/html', 1, 'a')");
});
