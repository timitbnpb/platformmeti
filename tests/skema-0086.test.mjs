// Skema 0086 di D1 lokal nyata: aman dijalankan dua kali dan aturan utamanya ditegakkan basis data. Data karangan.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { buatEnv, pecahSql } from "./_bantu.mjs";

let E, tutup;
before(async () => { ({ env: E, tutup } = await buatEnv()); });
after(async () => { await tutup?.(); });
const q = (s, ...v) => E.DB.prepare(s).bind(...v).run();

test("0086 aman dijalankan dua kali", async () => {
  for (const s of pecahSql(readFileSync(new URL("../migrations/0086_sekretariat.sql", import.meta.url), "utf8"))) await E.DB.prepare(s).run();
});
test("stok tidak minus, penerima wajib, mutasi tetap", async () => {
  const a = (await q("INSERT INTO akun (surel, nama, peran, status) VALUES ('a@contoh.example.org', 'Admin Karangan', 'admin', 'nonaktif')")).meta.last_row_id;
  const b = (await q("INSERT INTO sek_barang (nama, satuan) VALUES ('Plakat karangan', 'buah')")).meta.last_row_id;
  const m = (jenis, n, penerima = null) => q("INSERT INTO sek_mutasi (barang_id, jenis, jumlah, penerima, tanggal, oleh) VALUES (?, ?, ?, ?, '2026-12-25', ?)", b, jenis, n, penerima, a);
  await assert.rejects(m("keluar", 1, "Tamu"), /minus/);
  await m("masuk", 2);
  await assert.rejects(m("keluar", 1), /CHECK/);
  await m("keluar", 2, "Tamu karangan");
  await assert.rejects(m("keluar", 1, "Tamu"), /minus/);
  await assert.rejects(q("UPDATE sek_mutasi SET jumlah = 9"), /tidak boleh/);
  await assert.rejects(q("DELETE FROM sek_mutasi"), /tidak boleh/);
});
