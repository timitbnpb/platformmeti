// Skema 0080 di D1 LOKAL nyata, tanpa lewat rute: jalan ulang aman; CHECK dan trigger sendiri menolak yang salah.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { buatEnv, pecahSql } from "./_bantu.mjs";
import { buatAkun } from "./fixture/gelombang4.mjs";

let E, tutup, admin;
before(async () => { ({ env: E, tutup } = await buatEnv()); admin = await buatAkun(E, "admin"); });
after(async () => { await tutup?.(); });
const q = (s, ...p) => E.DB.prepare(s).bind(...p);
const tolak = (s, ...p) => assert.rejects(() => q(s, ...p).run(), /CHECK|constraint|NOT NULL|boleh|UNIQUE/i, s);

test("0080 jalan ulang; deret bawaan; nomor tidak mundur dan tidak terhapus", async () => {
  for (const s of pecahSql(readFileSync(new URL("../migrations/0080_persuratan.sql", import.meta.url), "utf8"))) await q(s).run();
  assert.equal((await q("SELECT COUNT(*) AS n FROM srt_deret").first()).n, 7);
  await q("INSERT INTO srt_nomor (kode, tahun, terakhir) VALUES ('KU', 2030, 9)").run();
  await tolak("UPDATE srt_nomor SET terakhir = 8 WHERE kode = 'KU'");
  await tolak("DELETE FROM srt_nomor WHERE kode = 'KU'");
});

test("surat bernomor beku, batal final, tanpa hapus; nomor unik", async () => {
  const S = "INSERT INTO srt_keluar (deret, jenis, perihal, pembuat, penyunting) VALUES ('KU', 'surat', 'Perihal karangan', ?1, ?1)";
  const id = (await q(S, admin.id).run()).meta.last_row_id;
  await tolak("UPDATE srt_keluar SET status = 'bernomor' WHERE id = ?", id);
  await tolak("UPDATE srt_keluar SET status = 'batal' WHERE id = ?", id);
  await q("UPDATE srt_keluar SET status = 'bernomor', nomor = '0001/UJI/I/2030', tanggal = '2030-01-02' WHERE id = ?", id).run();
  for (const k of ["nomor = 'x'", "perihal = 'lain'", "tanggal = '2030-01-03'", "kepada = '[\"a\"]'", "isi = '{\"badan\":\"a\"}'", "status = 'draf'"]) await tolak(`UPDATE srt_keluar SET ${k} WHERE id = ?`, id);
  await tolak("UPDATE srt_keluar SET status = 'terkirim' WHERE id = ?", id);
  await q("UPDATE srt_keluar SET status = 'terkirim', tgl_kirim = '2030-01-03', cara_kirim = 'pos' WHERE id = ?", id).run();
  await q("UPDATE srt_keluar SET status = 'batal', alasan_batal = 'salah alamat' WHERE id = ?", id).run();
  await tolak("UPDATE srt_keluar SET status = 'terkirim' WHERE id = ?", id);
  await tolak("DELETE FROM srt_keluar WHERE id = ?", id);
  const lain = (await q(S, admin.id).run()).meta.last_row_id;
  await tolak("UPDATE srt_keluar SET status = 'bernomor', nomor = '0001/UJI/I/2030', tanggal = '2030-01-02' WHERE id = ?", lain);
});
