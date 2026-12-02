// Skema 0052 (akun_totp, akun_totp_pulih, masuk_tiket) di D1 LOKAL nyata: CHECK menolak nilai salah, hapus akun meng-cascade, jalan dua kali.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { buatEnv, pecahSql } from "./_bantu.mjs";
import { buatAkun } from "./fixture/gelombang4.mjs";

const MIG = join(dirname(fileURLToPath(import.meta.url)), "..", "migrations");
let E, tutup, DB, a;
before(async () => { ({ env: E, tutup } = await buatEnv()); DB = E.DB; a = await buatAkun(E, "anggota"); });
after(async () => { await tutup?.(); });
const q = (s, ...p) => DB.prepare(s).bind(...p);
const tolak = async (s, ...p) => { await assert.rejects(() => q(s, ...p).run(), /CHECK|constraint|NOT NULL|FOREIGN/i, s); };
const ulang = async (no) => { const f = readdirSync(MIG).find((x) => x.startsWith(no + "_")); for (let i = 0; i < 2; i++) for (const s of pecahSql(readFileSync(join(MIG, f), "utf8"))) await q(s).run(); };
const H = (c) => c.repeat(64);

test("0052 jalan dua kali tanpa galat dan data tetap", async () => {
  await q("INSERT INTO akun_totp (akun_id, rahasia_enc) VALUES (?, ?)", a.id, "v1." + "A".repeat(64)).run();
  await ulang("0052");
  assert.equal((await q("SELECT COUNT(*) AS n FROM akun_totp WHERE akun_id = ?", a.id).first()).n, 1);
});

test("CHECK: rahasia terlalu pendek, aktif tanpa aktif_pada, hash bukan heksa, tiket lewat asing, ke luar situs DITOLAK", async () => {
  const b = await buatAkun(E, "anggota");
  await tolak("INSERT INTO akun_totp (akun_id, rahasia_enc) VALUES (?, 'pendek')", b.id);
  await tolak("INSERT INTO akun_totp (akun_id, rahasia_enc, aktif) VALUES (?, ?, 1)", b.id, "v1." + "A".repeat(64));
  await tolak("INSERT INTO akun_totp_pulih (akun_id, kode_hash) VALUES (?, ?)", b.id, H("z"));
  await tolak("INSERT INTO masuk_tiket (tiket_hash, akun_id, lewat, sampai) VALUES (?, ?, 'sms', 1)", H("a"), b.id);
  await tolak("INSERT INTO masuk_tiket (tiket_hash, akun_id, lewat, ke, sampai) VALUES (?, ?, 'google', '//jahat.example', 1)", H("b"), b.id);
  await tolak("INSERT INTO masuk_tiket (tiket_hash, akun_id, lewat, ke, sampai) VALUES (?, ?, 'google', 'https://jahat.example', 1)", H("c"), b.id);
  await q("INSERT INTO masuk_tiket (tiket_hash, akun_id, lewat, ke, sampai) VALUES (?, ?, 'google', '/peta', 1)", H("d"), b.id).run();
});

test("hapus akun menghapus TOTP, kode pemulihan, dan tiketnya", async () => {
  const b = await buatAkun(E, "anggota");
  await q("INSERT INTO akun_totp (akun_id, rahasia_enc, aktif, aktif_pada) VALUES (?, ?, 1, 1)", b.id, "v1." + "A".repeat(64)).run();
  await q("INSERT INTO akun_totp_pulih (akun_id, kode_hash) VALUES (?, ?)", b.id, H("e")).run();
  await q("INSERT INTO masuk_tiket (tiket_hash, akun_id, lewat, sampai) VALUES (?, ?, 'sandi', 1)", H("f"), b.id).run();
  await q("DELETE FROM akun WHERE id = ?", b.id).run();
  for (const t of ["akun_totp", "akun_totp_pulih", "masuk_tiket"]) assert.equal((await q(`SELECT COUNT(*) AS n FROM ${t} WHERE akun_id = ?`, b.id).first()).n, 0, t);
});
