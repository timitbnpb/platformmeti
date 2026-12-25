// Skema 0082 di D1 lokal nyata: idempoten, riwayat append-only, satu versi AD/ART berlaku, CHECK utama. Data karangan.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { buatEnv, pecahSql } from "./_bantu.mjs";

let E, tutup;
before(async () => { ({ env: E, tutup } = await buatEnv()); });
after(async () => { await tutup?.(); });
const q = (s, ...v) => E.DB.prepare(s).bind(...v).run();

test("0082 aman dijalankan dua kali", async () => {
  for (const s of pecahSql(readFileSync(new URL("../migrations/0082_unit.sql", import.meta.url), "utf8"))) await E.DB.prepare(s).run();
});
test("proker: status awal usulan, rentang dan kemajuan dijaga; riwayat tidak bisa diubah atau dihapus", async () => {
  const id = (await q("INSERT INTO proker (unit, judul) VALUES ('data', 'Program karangan')")).meta.last_row_id;
  assert.equal((await E.DB.prepare("SELECT status FROM proker WHERE id = ?").bind(id).first()).status, "usulan");
  await assert.rejects(q("UPDATE proker SET kemajuan = 101 WHERE id = ?", id));
  await assert.rejects(q("UPDATE proker SET mulai = '2027-02-01', selesai = '2027-01-01' WHERE id = ?", id));
  await q("INSERT INTO proker_riwayat (proker_id, ke, kemajuan) VALUES (?, 'usulan', 0)", id);
  await assert.rejects(q("UPDATE proker_riwayat SET ke = 'selesai'"), /tidak boleh/);
  await assert.rejects(q("DELETE FROM proker_riwayat"), /tidak boleh/);
  await assert.rejects(q("INSERT INTO proker_bukti (proker_id, jenis, nama) VALUES (?, 'tautan', 'tanpa url')", id));
});
test("adart: hanya satu versi berlaku", async () => {
  await q("INSERT INTO adart_versi (judul, status) VALUES ('Naskah karangan satu', 'berlaku')");
  await assert.rejects(q("INSERT INTO adart_versi (judul, status) VALUES ('Naskah karangan dua', 'berlaku')"), /UNIQUE/);
});
