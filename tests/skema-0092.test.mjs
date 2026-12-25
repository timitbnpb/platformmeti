// Skema 0092 di D1 LOKAL nyata, tanpa lewat rute: jalan ulang aman; CHECK dan trigger sendiri menolak yang salah.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { buatEnv, pecahSql } from "./_bantu.mjs";
import { buatAkun } from "./fixture/gelombang4.mjs";

let E, tutup, admin, anggota, lain;
before(async () => {
  ({ env: E, tutup } = await buatEnv());
  [admin, anggota, lain] = await Promise.all(["admin", "anggota", "anggota"].map((p) => buatAkun(E, p)));
});
after(async () => { await tutup?.(); });
const q = (s, ...p) => E.DB.prepare(s).bind(...p);
const tolak = (s, ...p) => assert.rejects(() => q(s, ...p).run(), /CHECK|constraint|boleh/i, s);
const SISIP = "INSERT INTO isian (jenis, cara, sasaran, isi, sumber_url, oleh) VALUES (?,?,?,?,?,?)";
const baru = async (oleh = anggota) => (await q(SISIP, "proyek", "baru", null, "{}", "https://a.example/x", oleh.id).run()).meta.last_row_id;
const PUTUS = "UPDATE isian SET status = ?, alasan = ?, pemutus = ?, diputus = unixepoch(), revisi = revisi + 1 WHERE id = ?";

test("0092 jalan ulang; CHECK menolak isian rusak", async () => {
  const id = await baru();
  for (const s of pecahSql(readFileSync(new URL("../migrations/0092_isian.sql", import.meta.url), "utf8"))) await q(s).run();
  assert.equal((await q("SELECT bukti FROM isian WHERE id = ?", id).first()).bukti, "klaim");
  const o = anggota.id, u = "https://a.example/x";
  await tolak(SISIP, "proyek", "ubah", null, "{}", u, o); // ubah tanpa sasaran
  await tolak(SISIP, "proyek", "baru", "pj_1", "{}", u, o); // baru bersasaran
  await tolak(SISIP, "proyek", "hapus", null, "{}", u, o);
  await tolak(SISIP, "Pro-yek", "baru", null, "{}", u, o);
  await tolak(SISIP, "proyek", "baru", null, "[]", u, o);
  await tolak(SISIP, "proyek", "baru", null, "bukan json", u, o);
  await tolak(SISIP, "proyek", "baru", null, JSON.stringify({ a: "x".repeat(33000) }), u, o);
  for (const s of ["http://a.example", "javascript:alert(1)", "https://a b.example", ""]) await tolak(SISIP, "proyek", "baru", null, "{}", s, o);
  await tolak("INSERT INTO isian (jenis, cara, isi, sumber_url, oleh, status, pemutus, diputus) VALUES ('proyek','baru','{}','https://a.example',?,'terbit',?,1)", admin.id, admin.id);
});

test("transisi, pemutus, alasan, revisi, beku, dan hapus dijaga trigger", async () => {
  const id = await baru();
  for (const s of ["ditolak", "ditarik"]) { await tolak(PUTUS, s, null, admin.id, id); await tolak(PUTUS, s, "abc", admin.id, id); }
  for (const a of [anggota, lain]) for (const s of ["terbit", "ditolak"]) await tolak(PUTUS, s, "alasan panjang", a.id, id);
  await tolak(PUTUS, "ditarik", "alasan panjang", lain.id, id);
  await tolak("UPDATE isian SET status = 'terbit', pemutus = ?, diputus = 1 WHERE id = ?", admin.id, id); // revisi tidak naik
  await tolak("UPDATE isian SET oleh = ?, revisi = revisi + 1 WHERE id = ?", admin.id, id);
  await q(PUTUS, "terbit", null, admin.id, id).run();
  await tolak("UPDATE isian SET isi = '{\"a\":1}', revisi = revisi + 1 WHERE id = ?", id);
  await tolak("UPDATE isian SET bukti = 'resmi', revisi = revisi + 1 WHERE id = ?", id);
  await tolak(PUTUS, "ditolak", "alasan panjang", admin.id, id);
  await tolak(PUTUS, "ditarik", "alasan panjang", anggota.id, id); // yang terbit hanya ditarik admin
  await q(PUTUS, "ditarik", "alasan panjang", admin.id, id).run();
  await tolak(PUTUS, "terbit", null, admin.id, id);
  await tolak("DELETE FROM isian WHERE id = ?", id);
  const b = await baru();
  await q(PUTUS, "ditarik", "batal kirim", anggota.id, b).run();
});

test("30 menunggu per akun biasa, admin bebas; 4 berkas per isian selagi menunggu", async () => {
  for (let n = (await q("SELECT COUNT(*) AS n FROM isian WHERE oleh = ? AND status = 'menunggu'", lain.id).first()).n; n < 30; n++) await baru(lain);
  await assert.rejects(() => baru(lain), /lebih dari 30/);
  for (let n = 0; n < 31; n++) await baru(admin);
  const id = await baru(admin), foto = (n, i = id) => q("INSERT INTO isian_berkas (isian_id, kunci, tipe, ukuran) VALUES (?,?, 'png', 10)", i, "isian/f" + n).run();
  for (let n = 0; n < 4; n++) await foto(n);
  await assert.rejects(() => foto(5), /lebih dari 4/);
  await tolak("DELETE FROM isian_berkas WHERE isian_id = ?", id);
  await tolak("UPDATE isian_berkas SET ukuran = 1 WHERE isian_id = ?", id);
  const t = await baru(admin);
  await q(PUTUS, "terbit", null, admin.id, t).run();
  await assert.rejects(() => foto(6, t), /boleh/);
});
