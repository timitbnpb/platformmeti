// Skema 0091 di D1 LOKAL nyata: jalan ulang aman; CHECK dan indeks unik sendiri menolak yang salah.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { buatEnv, pecahSql } from "./_bantu.mjs";
import { buatAkun } from "./fixture/gelombang4.mjs";

let E, tutup, admin;
before(async () => { ({ env: E, tutup } = await buatEnv()); admin = await buatAkun(E, "admin"); });
after(async () => { await tutup?.(); });
const q = (s, ...p) => E.DB.prepare(s).bind(...p);
const tolak = (s, ...p) => assert.rejects(() => q(s, ...p).run(), /CHECK|constraint|NOT NULL|UNIQUE/i, s);

test("0091 jalan ulang; bawaan akses admin; SK resmi wajib nomor dan tanda tangan; kode resmi unik", async () => {
  for (const s of pecahSql(readFileSync(new URL("../migrations/0091_arsip.sql", import.meta.url), "utf8"))) await q(s).run();
  const id = (await q("INSERT INTO arsip (judul, jenis, oleh) VALUES ('SK uji', 'sk', ?)", admin.id).run()).meta.last_row_id;
  assert.equal((await q("SELECT akses FROM arsip WHERE id = ?", id).first()).akses, "admin");
  await tolak("UPDATE arsip SET resmi = 1 WHERE id = ?", id);
  await tolak("UPDATE arsip SET resmi = 1, kode_resmi = 'sk-uji', nomor = '1' WHERE id = ?", id);
  await q("UPDATE arsip SET resmi = 1, kode_resmi = 'sk-uji', nomor = '1', ditandatangani = '2026-01-02' WHERE id = ?", id).run();
  await tolak("INSERT INTO arsip (judul, jenis, resmi, kode_resmi, oleh) VALUES ('Logo uji', 'logo', 1, 'sk-uji', ?)", admin.id);
  await tolak("INSERT INTO arsip (judul, jenis, akses, oleh) VALUES ('Salah', 'laporan', 'publik', ?)", admin.id);
  await tolak("INSERT INTO arsip (judul, jenis, oleh) VALUES ('Salah', 'ktp', ?)", admin.id);
  const V = "INSERT INTO arsip_versi (arsip_id, versi, kunci, nama, tipe, ukuran, sha256, oleh) VALUES (?,?,?, 'a.pdf', 'pdf', 1, ?, ?)";
  await q(V, id, 1, "k1", "a".repeat(64), admin.id).run();
  await tolak(V, id, 2, "k2", "b".repeat(64), admin.id); // dua versi berlaku
  await q("UPDATE arsip_versi SET berlaku = 0").run();
  await tolak(V, id, 2, "k2", "a".repeat(64), admin.id); // isi sama persis
});
