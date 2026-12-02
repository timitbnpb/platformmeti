// G45-1102: skema 0048 (klub_anggota) di D1 LOKAL nyata: CHECK diterima dan DITOLAK, satu organisasi hidup sekali, riwayat boleh berulang.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { buatEnv, pecahSql } from "./_bantu.mjs";
import { buatAkun } from "./fixture/gelombang4.mjs";

const MIG = join(dirname(fileURLToPath(import.meta.url)), "..", "migrations");
let E, tutup, DB, a, adm;
before(async () => { ({ env: E, tutup } = await buatEnv()); DB = E.DB; a = await buatAkun(E, "anggota"); adm = await buatAkun(E, "admin"); });
after(async () => { await tutup?.(); });
const q = (s, ...p) => DB.prepare(s).bind(...p);
const tolak = (s, ...p) => assert.rejects(() => q(s, ...p).run(), undefined, "harus ditolak: " + s.slice(0, 90));
const baru = (org) => q("INSERT INTO klub_anggota (organisasi_id, akun_id) VALUES (?, ?)", org, a.id).run();

test("0048 jalan dua kali tanpa galat", async () => {
  const f = readdirSync(MIG).find((x) => x.startsWith("0048_"));
  for (let i = 0; i < 2; i++) for (const s of pecahSql(readFileSync(join(MIG, f), "utf8"))) await q(s).run();
});

test("baris menunggu diterima; nilai bawaan tampil_nama 0 dan syarat_versi 0", async () => {
  await baru("org_a");
  const r = await q("SELECT status, tampil_nama, syarat_versi FROM klub_anggota WHERE organisasi_id = 'org_a'").first();
  assert.deepEqual({ ...r }, { status: "menunggu", tampil_nama: 0, syarat_versi: 0 });
});

test("satu organisasi hidup sekali (menunggu atau aktif); sesudah keluar atau ditolak boleh lagi", async () => {
  await tolak("INSERT INTO klub_anggota (organisasi_id, akun_id) VALUES ('org_a', ?)", a.id);
  await q("UPDATE klub_anggota SET status = 'aktif', diputus_oleh = ?, diputus_pada = unixepoch() WHERE organisasi_id = 'org_a'", adm.id).run();
  await tolak("INSERT INTO klub_anggota (organisasi_id, akun_id) VALUES ('org_a', ?)", a.id);
  await q("UPDATE klub_anggota SET status = 'keluar' WHERE organisasi_id = 'org_a'").run();
  await baru("org_a");
  await q("UPDATE klub_anggota SET status = 'ditolak', alasan = 'belum memenuhi syarat', diputus_oleh = ?, diputus_pada = unixepoch() WHERE organisasi_id = 'org_a' AND status = 'menunggu'", adm.id).run();
  await baru("org_a");
});

test("CHECK: ditolak tanpa alasan, aktif tanpa putusan, tampil_nama dan status di luar daftar, id organisasi jelek DITOLAK", async () => {
  await tolak("UPDATE klub_anggota SET status = 'ditolak', diputus_pada = unixepoch() WHERE organisasi_id = 'org_a' AND status = 'menunggu'");
  await tolak("UPDATE klub_anggota SET status = 'aktif' WHERE organisasi_id = 'org_a' AND status = 'menunggu'");
  await tolak("INSERT INTO klub_anggota (organisasi_id, akun_id, tampil_nama) VALUES ('org_b', ?, 2)", a.id);
  await tolak("INSERT INTO klub_anggota (organisasi_id, akun_id, status) VALUES ('org_b', ?, 'lain')", a.id);
  await tolak("INSERT INTO klub_anggota (organisasi_id, akun_id) VALUES ('x y', ?)", a.id);
  await tolak("INSERT INTO klub_anggota (organisasi_id, akun_id) VALUES ('x', ?)", a.id);
  await tolak("INSERT INTO klub_anggota (organisasi_id, akun_id, alasan) VALUES ('org_b', ?, 'x')", a.id);
});

test("hapus akun menghapus baris klubnya (CASCADE)", async () => {
  const b = await buatAkun(E, "anggota");
  await q("INSERT INTO klub_anggota (organisasi_id, akun_id) VALUES ('org_z', ?)", b.id).run();
  await q("DELETE FROM akun WHERE id = ?", b.id).run();
  assert.equal((await q("SELECT COUNT(*) n FROM klub_anggota WHERE organisasi_id = 'org_z'").first()).n, 0);
});
