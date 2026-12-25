// Skema 0087 di D1 lokal nyata: aman dijalankan dua kali dan aturan utamanya ditegakkan basis data. Data karangan.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { buatEnv, pecahSql } from "./_bantu.mjs";

let E, tutup;
before(async () => { ({ env: E, tutup } = await buatEnv()); });
after(async () => { await tutup?.(); });
const q = (s, ...v) => E.DB.prepare(s).bind(...v).run();

test("0087 aman dijalankan dua kali", async () => {
  for (const s of pecahSql(readFileSync(new URL("../migrations/0087_pengurus_jabatan.sql", import.meta.url), "utf8"))) await E.DB.prepare(s).run();
});
test("jabatan wajib menunjuk SK bernomor; keputusan anggota tidak dihapus dan satu yang terbuka", async () => {
  await assert.rejects(q("INSERT INTO pengurus_jabatan (sk_id, unit, jabatan, mulai) VALUES (999, 'pusat', 'Ketua karangan', '2027-01-01')"), /tanpa SK/);
  const p = () => q("INSERT INTO anggota_putusan (anggota_id, jenis, asal, alasan, batas_keberatan) VALUES ('x1', 'nonaktif', 'admin', 'Alasan karangan panjang', '2027-01-01')");
  await p();
  await assert.rejects(p(), /UNIQUE/);
  await assert.rejects(q("DELETE FROM anggota_putusan"), /tidak boleh/);
});
