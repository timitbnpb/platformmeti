// Skema 0088 di D1 LOKAL nyata: jalan ulang aman; riwayat percontohan berurutan dan hanya bertambah; jawaban pakar beku sesudah ditulis.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { buatEnv, pecahSql } from "./_bantu.mjs";
import { buatAkun } from "./fixture/gelombang4.mjs";

let E, tutup, a, b;
before(async () => { ({ env: E, tutup } = await buatEnv()); a = await buatAkun(E, "anggota"); b = await buatAkun(E, "admin"); });
after(async () => { await tutup?.(); });
const q = (s, ...p) => E.DB.prepare(s).bind(...p);

test("0088 jalan ulang; urutan status percontohan, tolak beralasan, riwayat tetap", async () => {
  for (const s of pecahSql(readFileSync(new URL("../migrations/0088_tindak_lanjut.sql", import.meta.url), "utf8"))) await q(s).run();
  const id = (await q("INSERT INTO percontohan (unit, judul, uraian, akun_id) VALUES ('esg', 'Atap surya sekolah', 'Uraian singkat percontohan', ?)", a.id).run()).meta.last_row_id;
  const maju = (status, alasan = null) => q("INSERT INTO percontohan_riwayat (percontohan_id, status, alasan) VALUES (?, ?, ?)", id, status, alasan).run();
  await assert.rejects(maju("dinilai"), "harus mulai dari diterima");
  await maju("diterima");
  await assert.rejects(maju("selesai"), "tidak boleh melompat");
  await assert.rejects(maju("ditolak"), "tolak wajib beralasan");
  await maju("dinilai");
  await maju("ditolak", "Belum ada lokasi");
  await assert.rejects(maju("dicoba"), "yang ditolak sudah tutup");
  await assert.rejects(q("UPDATE percontohan_riwayat SET status = 'dicoba'").run());
  await assert.rejects(q("DELETE FROM percontohan_riwayat").run());
});

test("0088 tanya pakar: pakar bukan penanya, satu jawaban aktif, isi jawaban beku", async () => {
  await assert.rejects(q("INSERT INTO pakar_tanya (penanya, isi, pakar) VALUES (?1, 'Pertanyaan yang cukup panjang', ?1)", a.id).run());
  const t = (await q("INSERT INTO pakar_tanya (penanya, isi, pakar) VALUES (?, 'Pertanyaan yang cukup panjang', ?)", a.id, b.id).run()).meta.last_row_id;
  const jawab = () => q("INSERT INTO pakar_jawab (tanya_id, pakar, isi) VALUES (?, ?, 'Jawaban yang cukup panjang')", t, b.id).run();
  const j = (await jawab()).meta.last_row_id;
  await assert.rejects(jawab(), "jawaban kedua ditolak selama yang pertama menunggu");
  await assert.rejects(q("UPDATE pakar_jawab SET isi = 'Isi pengganti yang panjang' WHERE id = ?", j).run());
  await assert.rejects(q("UPDATE pakar_jawab SET putusan = 'tolak' WHERE id = ?", j).run());
  await q("UPDATE pakar_jawab SET putusan = 'tolak', alasan = 'Tanpa sumber' WHERE id = ?", j).run();
  await assert.rejects(q("UPDATE pakar_jawab SET putusan = 'setuju' WHERE id = ?", j).run());
  await jawab();
});
