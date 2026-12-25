// Skema 0072 (acara_tarif, acara_bayar, acara_materi) di D1 LOKAL nyata: migrasi dua kali tanpa galat dan tanpa hilang baris, kolom, dan penolakan.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { buatEnv, pecahSql } from "./_bantu.mjs";
import { buatAkun } from "./fixture/gelombang4.mjs";

let E, tutup;
before(async () => { ({ env: E, tutup } = await buatEnv()); });
after(async () => { await tutup?.(); });
const q = (s, ...p) => E.DB.prepare(s).bind(...p);
const ulang = async () => { for (let i = 0; i < 2; i++) for (const s of pecahSql(readFileSync(new URL("../migrations/0072_acara_materi.sql", import.meta.url), "utf8"))) await q(s).run(); };
const n = async (t) => (await q(`SELECT COUNT(*) AS n FROM ${t}`).first()).n;
const kolom = async (t) => (await q(`SELECT name FROM pragma_table_info('${t}')`).all()).results.map((r) => r.name).join(" ");
const tolak = async (...ss) => { for (const s of ss) await assert.rejects(() => q(s).run(), /constraint|tidak boleh|malformed/i, s); };

test("0072 idempoten, kolom, satu bukti menunggu per peserta, CHECK menolak", async () => {
  const a = await buatAkun(E);
  const bayar = (jumlah = 1) => `INSERT INTO acara_bayar (event_id, akun_id, jumlah, kunci, tipe) VALUES ('e1', ${a.id}, ${jumlah}, 'k', 'image/png')`;
  const materi = (jenis, kunci, url) => `INSERT INTO acara_materi (event_id, judul, jenis, akses, kunci, url) VALUES ('e1', 'Materi', '${jenis}', 'peserta', ${kunci}, ${url})`;
  await q("INSERT INTO acara_tarif (event_id, tarif_anggota) VALUES ('e1', 0)").run();
  await q(bayar()).run();
  await q(materi("berkas", "'k'", "NULL")).run();
  await ulang();
  for (const t of ["acara_tarif", "acara_bayar", "acara_materi"]) assert.equal(await n(t), 1, t);
  assert.equal(await kolom("acara_tarif"), "event_id tarif_anggota tarif_umum oleh diubah");
  assert.equal(await kolom("acara_bayar"), "id event_id akun_id jumlah kunci tipe status alasan dibuat diputus_pada diputus_oleh");
  assert.equal(await kolom("acara_materi"), "id event_id judul jenis akses kunci nama tipe url oleh dibuat");
  await tolak(bayar(), bayar(0), "UPDATE acara_tarif SET tarif_umum = -1", "UPDATE acara_bayar SET status = 'x'",
    materi("berkas", "NULL", "NULL"), materi("video", "'k'", "'https://example.org'"), materi("video", "NULL", "'http://example.org'"));
  await q("UPDATE acara_bayar SET status = 'tolak'").run();
  await q(bayar()).run();
});
