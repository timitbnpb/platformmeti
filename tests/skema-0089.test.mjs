// Skema 0089 di D1 LOKAL nyata: jalan ulang aman; masa simpan dan ukuran dibatasi; catatan akses hanya bertambah.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { buatEnv, pecahSql } from "./_bantu.mjs";
import { buatAkun } from "./fixture/gelombang4.mjs";

let E, tutup, a;
before(async () => { ({ env: E, tutup } = await buatEnv()); a = await buatAkun(E, "anggota"); });
after(async () => { await tutup?.(); });
const q = (s, ...p) => E.DB.prepare(s).bind(...p);

test("0089 jalan ulang; id, jenis, ukuran, dan masa simpan dijaga; akses tetap", async () => {
  for (const s of pecahSql(readFileSync(new URL("../migrations/0089_kotak_aman.sql", import.meta.url), "utf8"))) await q(s).run();
  const isi = (id, jenis, ukuran, hari, perlu = "Syarat rekening") => q("INSERT INTO kotak_aman (id, akun_id, jenis, keperluan, tipe, ukuran, hapus_pada) VALUES (?, ?, ?, ?, 'pdf', ?, unixepoch() + ?)", id, a.id, jenis, perlu, ukuran, hari * 86400).run();
  const id = "a".repeat(32);
  await isi(id, "ktp", 10, 90);
  await assert.rejects(isi("xyz", "ktp", 10, 30));
  await assert.rejects(isi("b".repeat(32), "sim", 10, 30));
  await assert.rejects(isi("b".repeat(32), "ktp", 5242881, 30));
  await assert.rejects(isi("b".repeat(32), "ktp", 10, 91));
  await assert.rejects(isi("b".repeat(32), "ktp", 10, 0));
  await assert.rejects(isi("b".repeat(32), "ktp", 10, 30, null));
  await q("INSERT INTO kotak_aman_akses (berkas_id, oleh, aksi) VALUES (?, ?, 'simpan')", id, a.id).run();
  await q("INSERT INTO kotak_aman_akses (berkas_id, aksi) VALUES (?, 'kedaluwarsa')", id).run();
  await assert.rejects(q("INSERT INTO kotak_aman_akses (berkas_id, aksi) VALUES (?, 'buka')", id).run());
  await assert.rejects(q("UPDATE kotak_aman_akses SET aksi = 'hapus'").run());
  await assert.rejects(q("DELETE FROM kotak_aman_akses").run());
});
