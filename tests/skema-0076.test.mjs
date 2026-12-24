// Skema 0076 di D1 LOKAL nyata, tanpa lewat rute: jalan ulang aman; CHECK dan trigger sendiri menolak yang salah.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { buatEnv, pecahSql } from "./_bantu.mjs";
import { buatAkun } from "./fixture/gelombang4.mjs";

let E, tutup, penulis, kurator, kurator2, admin, anggota;
before(async () => {
  ({ env: E, tutup } = await buatEnv());
  [penulis, kurator, kurator2, admin, anggota] = await Promise.all(["kurator", "kurator", "kurator", "admin", "anggota"].map((p) => buatAkun(E, p)));
});
after(async () => { await tutup?.(); });
const q = (s, ...p) => E.DB.prepare(s).bind(...p);
const tolak = (s, ...p) => assert.rejects(() => q(s, ...p).run(), /CHECK|constraint|UNIQUE|boleh|harus ke/i, s);
let n = 0;
const baru = async (rubrik = "opini", kepentingan = "tidak ada") => (await q("INSERT INTO tulisan (slug, judul, ringkasan, rubrik, isi, kepentingan, oleh) VALUES (?, 'Judul yang cukup panjang', ?, ?, '[]', ?, ?)", `uji-${++n}`, "r".repeat(40), rubrik, kepentingan, penulis.id).run()).meta.last_row_id;
const kirim = (id) => q("UPDATE tulisan SET status = 'dikirim', versi = versi + 1 WHERE id = ?", id).run();
const PUTUS = "UPDATE tulisan SET status = ?, diputus_oleh = ?, alasan = ?, terbit_pada = unixepoch() WHERE id = ?";

test("0076 jalan ulang; CHECK menolak isian rusak; baris baru hanya draf", async () => {
  await baru();
  for (const s of pecahSql(readFileSync(new URL("../migrations/0076_media.sql", import.meta.url), "utf8"))) await q(s).run();
  const sisip = (kolom, nilai) => tolak(`INSERT INTO tulisan (slug, judul, ringkasan, rubrik, isi, oleh${kolom}) VALUES ('x-${++n}', 'Judul yang cukup panjang', '${"r".repeat(40)}', 'opini', '[]', ${penulis.id}${nilai})`);
  await sisip(", status", ", 'terbit'");
  await sisip(", bantuan_ai", ", 2");
  await sisip(", topik", ", 'DROP TABLE'");
  await tolak("INSERT INTO tulisan (slug, judul, ringkasan, rubrik, isi, oleh) VALUES ('pendek', 'x', 'y', 'opini', '[]', ?)", penulis.id);
  await tolak("INSERT INTO tulisan (slug, judul, ringkasan, rubrik, isi, oleh) VALUES ('besar', 'Judul yang cukup panjang', ?, 'opini', ?, ?)", "r".repeat(40), JSON.stringify(["x".repeat(61500)]), penulis.id);
  const id = await baru();
  await tolak("INSERT INTO tulisan_sumber (tulisan_id, judul, penerbit, url, tanggal) VALUES (?, 'Judul', 'Penerbit', 'http://a.example', '2026-01-01')", id);
  await tolak("INSERT INTO tulisan_sumber (tulisan_id, judul, penerbit, url, tanggal) VALUES (?, 'Judul', 'Penerbit', 'javascript:alert(1)', '2026-01-01')", id);
});

test("transisi salah, pemutus salah, dan tanpa alasan DITOLAK trigger", async () => {
  const id = await baru();
  for (const s of ["terbit", "perbaikan", "ditolak", "ditarik"]) await tolak(PUTUS, s, kurator.id, "alasan panjang", id);
  await tolak("UPDATE tulisan SET status = 'dikirim' WHERE id = ?", id); // versi tidak naik
  await tolak("UPDATE tulisan SET status = 'dikirim', versi = versi + 1, kepentingan = NULL WHERE id = ?", id);
  await assert.rejects(() => kirim(1e9).then(async () => kirim(await baru("kabar"))), /sumber/);
  await kirim(id);
  await tolak("UPDATE tulisan SET status = 'draf' WHERE id = ?", id);
  await tolak("UPDATE tulisan SET status = 'ditarik' WHERE id = ?", id);
  await tolak(PUTUS, "terbit", penulis.id, null, id);
  await tolak(PUTUS, "terbit", admin.id, null, id);
  await tolak(PUTUS, "terbit", anggota.id, null, id);
  await tolak(PUTUS, "terbit", null, null, id);
  for (const s of ["ditolak", "perbaikan"]) await tolak(PUTUS, s, kurator.id, null, id);
  await tolak(PUTUS, "ditolak", admin.id, "alasan panjang", id);
  await q(PUTUS, "terbit", kurator.id, null, id).run();
  await tolak(PUTUS, "ditarik", kurator.id, null, id);
  await tolak("UPDATE tulisan SET status = 'dikirim', versi = versi + 1 WHERE id = ?", id);
  await q(PUTUS, "ditarik", kurator.id, "alasan panjang", id).run();
  await tolak("UPDATE tulisan SET status = 'terbit' WHERE id = ?", id);
});

test("isi beku, identitas tetap, riwayat hanya bertambah, penyunting tidak menerbitkan", async () => {
  const id = await baru("kabar");
  await q("INSERT INTO tulisan_sumber (tulisan_id, judul, penerbit, url, tanggal) VALUES (?, 'Judul', 'Penerbit', 'https://a.example', '2026-01-01')", id).run();
  await tolak("INSERT INTO tulisan_catatan (tulisan_id, jenis, isi, oleh) VALUES (?, 'koreksi', 'koreksi dini', ?)", id, kurator.id);
  await kirim(id);
  await q(PUTUS, "perbaikan", admin.id, "perbaiki judulnya", id).run();
  await q("UPDATE tulisan SET judul = 'Judul hasil sunting redaksi', penyunting = ? WHERE id = ?", kurator2.id, id).run();
  await q("UPDATE tulisan SET penyunting = ? WHERE id = ?", admin.id, id).run(); // penyunting terakhir berganti; yang lama tetap tercatat
  await kirim(id);
  for (const ubah of ["judul = 'Judul diganti diam-diam'", "isi = '[1]'", "versi = 9", "penyunting = NULL", "status = status", "slug = 'lain'", "oleh = 1"]) await tolak(`UPDATE tulisan SET ${ubah} WHERE id = ?`, id);
  await tolak("INSERT INTO tulisan_sumber (tulisan_id, judul, penerbit, url, tanggal) VALUES (?, 'Lain', 'Penerbit', 'https://b.example', '2026-01-01')", id);
  await tolak("DELETE FROM tulisan_sumber WHERE tulisan_id = ?", id);
  await tolak("UPDATE tulisan_sumber SET url = 'https://b.example' WHERE tulisan_id = ?", id);
  await tolak(PUTUS, "terbit", kurator2.id, null, id);
  await q(PUTUS, "terbit", kurator.id, null, id).run();
  await tolak("UPDATE tulisan SET judul = 'Judul diganti diam-diam' WHERE id = ?", id);
  await tolak("UPDATE tulisan SET terbit_pada = 1 WHERE id = ?", id);
  await tolak("DELETE FROM tulisan WHERE id = ?", id);
  for (const t of ["tulisan_versi", "tulisan_catatan", "tulisan_penyunting"]) {
    await tolak(`UPDATE ${t} SET waktu = 0`);
    await tolak(`DELETE FROM ${t}`);
  }
  await tolak("INSERT INTO tulisan_catatan (tulisan_id, jenis, isi, oleh) VALUES (?, 'koreksi', 'koreksi sendiri', ?)", id, penulis.id);
  await tolak("INSERT INTO tulisan_catatan (tulisan_id, jenis, isi, oleh) VALUES (?, 'koreksi', 'koreksi admin', ?)", id, admin.id);
  await q("INSERT INTO tulisan_catatan (tulisan_id, jenis, isi, oleh) VALUES (?, 'koreksi', 'koreksi sah', ?)", id, kurator.id).run();
  assert.deepEqual((await q("SELECT versi, status FROM tulisan_versi WHERE tulisan_id = ? ORDER BY id", id).all()).results.map((v) => v.versi + v.status), ["1dikirim", "2dikirim", "2terbit"]);
});

test("kiriman menunggu keenam DITOLAK trigger", async () => {
  await q("UPDATE tulisan SET status = 'perbaikan', diputus_oleh = ?, alasan = 'dikosongkan' WHERE status = 'dikirim'", kurator.id).run();
  for (let i = 0; i < 5; i++) await kirim(await baru());
  const enam = await baru();
  await assert.rejects(() => kirim(enam), /5 kiriman/);
});
