// G45-1402: skema 0049 (rilis_catatan, baru_lihat, tur_selesai) di D1 LOKAL nyata: terima dan DITOLAK tiap CHECK (tautan luar ditolak), hapus akun menghapus miliknya.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { buatEnv, pecahSql } from "./_bantu.mjs";
import { buatAkun } from "./fixture/gelombang4.mjs";

const MIG = join(dirname(fileURLToPath(import.meta.url)), "..", "migrations");
let E, tutup, DB, a;
before(async () => { ({ env: E, tutup } = await buatEnv()); DB = E.DB; a = await buatAkun(E, "admin"); });
after(async () => { await tutup?.(); });
const q = (s, ...p) => DB.prepare(s).bind(...p);
const tolak = (s, ...p) => assert.rejects(() => q(s, ...p).run(), undefined, "harus ditolak: " + s.slice(0, 100));
const rilis = (kolom, ...p) => q(`INSERT INTO rilis_catatan (jenis, judul, isi, ${kolom.split("|")[0]}) VALUES ('fitur', 'Judul uji', 'Isi uji', ${kolom.split("|")[1]})`, ...p).run();

test("0049 jalan dua kali tanpa galat", async () => {
  const f = readdirSync(MIG).find((x) => x.startsWith("0049_"));
  for (let i = 0; i < 2; i++) for (const s of pecahSql(readFileSync(join(MIG, f), "utf8"))) await q(s).run();
});

test("rilis_catatan: draf minimal diterima; jenis, panjang, status di luar daftar DITOLAK", async () => {
  await q("INSERT INTO rilis_catatan (jenis, judul, isi) VALUES ('data', 'Judul', 'Isi')").run();
  await tolak("INSERT INTO rilis_catatan (jenis, judul, isi) VALUES ('lain', 'Judul', 'Isi')");
  await tolak("INSERT INTO rilis_catatan (jenis, judul, isi) VALUES ('fitur', 'ab', 'Isi')");
  await tolak("INSERT INTO rilis_catatan (jenis, judul, isi) VALUES ('fitur', ?, 'Isi')", "x".repeat(121));
  await tolak("INSERT INTO rilis_catatan (jenis, judul, isi) VALUES ('fitur', 'Judul', '')");
  await tolak("INSERT INTO rilis_catatan (jenis, judul, isi) VALUES ('fitur', 'Judul', ?)", "x".repeat(601));
  await tolak("INSERT INTO rilis_catatan (jenis, judul, isi, status) VALUES ('fitur', 'Judul', 'Isi', 'arsip')");
});

test("terbit wajib terbit_pada; judul_en dan isi_en harus berpasangan", async () => {
  await tolak("INSERT INTO rilis_catatan (jenis, judul, isi, status) VALUES ('fitur', 'Judul', 'Isi', 'terbit')");
  await q("INSERT INTO rilis_catatan (jenis, judul, isi, status, terbit_pada) VALUES ('fitur', 'Judul', 'Isi', 'terbit', unixepoch())").run();
  await tolak("INSERT INTO rilis_catatan (jenis, judul, isi, judul_en) VALUES ('fitur', 'Judul', 'Isi', 'Title')");
  await q("INSERT INTO rilis_catatan (jenis, judul, isi, judul_en, isi_en) VALUES ('fitur', 'Judul', 'Isi', 'Title', 'Body')").run();
});

test("tautan: jalur dalam situs diterima; URL luar, protokol, //, huruf besar, spasi, kutip DITOLAK", async () => {
  for (const t of ["/baru", "/pasar-listrik-hijau#klub", "/proyek?id=pj_0001".toLowerCase(), "/kalender"]) await rilis("tautan|?", t);
  for (const t of ["https://jahat.example/x", "http://a.id", "//jahat.example", "javascript:alert(1)", "baru", "/Baru", "/a b", "/a\"b", "/a<b", "/a'b", "/"]) {
    await assert.rejects(() => rilis("tautan|?", t), undefined, "harus ditolak: " + t);
  }
});

test("baru_lihat: satu baris per akun; tur_selesai: kunci (akun, tur), versi dan hasil dibatasi, tur berpola", async () => {
  await q("INSERT INTO baru_lihat (akun_id, waktu) VALUES (?, 1)", a.id).run();
  await tolak("INSERT INTO baru_lihat (akun_id, waktu) VALUES (?, 2)", a.id);
  await q("INSERT INTO tur_selesai (akun_id, tur, versi, hasil) VALUES (?, 'dasar', 1, 'selesai')", a.id).run();
  await tolak("INSERT INTO tur_selesai (akun_id, tur, versi, hasil) VALUES (?, 'dasar', 2, 'lewati')", a.id);
  await q("INSERT INTO tur_selesai (akun_id, tur, versi, hasil) VALUES (?, 'admin', 1, 'lewati')", a.id).run();
  await tolak("INSERT INTO tur_selesai (akun_id, tur, versi, hasil) VALUES (?, 'x1', 0, 'selesai')", a.id);
  await tolak("INSERT INTO tur_selesai (akun_id, tur, versi, hasil) VALUES (?, 'x1', 1001, 'selesai')", a.id);
  await tolak("INSERT INTO tur_selesai (akun_id, tur, versi, hasil) VALUES (?, 'x1', 1, 'tunda')", a.id);
  await tolak("INSERT INTO tur_selesai (akun_id, tur, versi, hasil) VALUES (?, 'Besar', 1, 'selesai')", a.id);
  await tolak("INSERT INTO tur_selesai (akun_id, tur, versi, hasil) VALUES (?, '', 1, 'selesai')", a.id);
});

test("hapus akun menghapus baru_lihat dan tur_selesai miliknya; hapus pembuat rilis tidak menghapus catatannya", async () => {
  const b = await buatAkun(E, "admin");
  await q("INSERT INTO baru_lihat (akun_id, waktu) VALUES (?, 1)", b.id).run();
  await q("INSERT INTO tur_selesai (akun_id, tur, versi, hasil) VALUES (?, 'dasar', 1, 'selesai')", b.id).run();
  await q("INSERT INTO rilis_catatan (jenis, judul, isi, oleh) VALUES ('fitur', 'Judul oleh b', 'Isi', ?)", b.id).run();
  await q("DELETE FROM akun WHERE id = ?", b.id).run();
  for (const t of ["baru_lihat", "tur_selesai"]) assert.equal((await q(`SELECT COUNT(*) AS n FROM ${t} WHERE akun_id = ?`, b.id).first()).n, 0, t);
  const r = await q("SELECT oleh FROM rilis_catatan WHERE judul = 'Judul oleh b'").first();
  assert.equal(r.oleh, null);
});
