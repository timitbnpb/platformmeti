// G45-102: skema 0045 (org_anggota, org_undangan, org_atur) di D1 LOKAL nyata. Terima + DITOLAK tiap CHECK dan trigger, isian awal, FK, indeks (RU gelombang-4 §2).
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { buatEnv, pecahSql } from "./_bantu.mjs";
import { buatAkun } from "./fixture/gelombang4.mjs";

const MIG = join(dirname(fileURLToPath(import.meta.url)), "..", "migrations");
const HEX = (c) => c.repeat(64);
let E, tutup, DB;
before(async () => { ({ env: E, tutup } = await buatEnv()); DB = E.DB; });
after(async () => { await tutup?.(); });

const q = (s, ...p) => DB.prepare(s).bind(...p);
const ok = (s, ...p) => q(s, ...p).run();
const tolakSql = (s, ...p) => assert.rejects(() => q(s, ...p).run(), undefined, "harus ditolak: " + s.slice(0, 80));
const anggota = (org, akun, peran = "anggota", status = "aktif") => ok("INSERT INTO org_anggota (organisasi_id, akun_id, peran_org, status) VALUES (?,?,?,?)", org, akun, peran, status);

test("0045 jalan dua kali tanpa galat dan tanpa baris ganda", async () => {
  const f = readdirSync(MIG).find((x) => x.startsWith("0045_"));
  const a = await buatAkun(E, "anggota"), adm = await buatAkun(E, "admin");
  await ok("INSERT INTO org_klaim (akun_id, organisasi_id, status, diputus_pada, diputus_oleh) VALUES (?, 'org-dua-kali', 'setuju', unixepoch(), ?)", a.id, adm.id);
  const jalan = async () => { for (const s of pecahSql(readFileSync(join(MIG, f), "utf8"))) await q(s).run(); };
  await jalan(); // klaim setuju yang belum punya baris ikut diisi
  const sesudahSatu = (await q("SELECT COUNT(*) AS n FROM org_anggota").first()).n;
  await jalan(); await jalan();
  assert.equal((await q("SELECT COUNT(*) AS n FROM org_anggota").first()).n, sesudahSatu, "jalan ulang tidak menambah baris");
  assert.equal((await q("SELECT COUNT(*) AS n FROM org_anggota WHERE organisasi_id = 'org-dua-kali'").first()).n, 1);
});

test("org_anggota: peran, status, pola organisasi, selesai_pada", async () => {
  const a = await buatAkun(E), b = await buatAkun(E), c = await buatAkun(E), d = await buatAkun(E);
  await ok("INSERT INTO org_atur (organisasi_id, kursi) VALUES ('org-cek', 10)");
  await anggota("org-cek", a.id, "pemilik"); // terima
  await anggota("org-cek", b.id, "pengelola"); // terima
  await anggota("org-cek", c.id, "anggota"); // terima
  await tolakSql("INSERT INTO org_anggota (organisasi_id, akun_id, peran_org) VALUES ('org-cek', ?, 'bos')", d.id);
  await tolakSql("INSERT INTO org_anggota (organisasi_id, akun_id, peran_org, status) VALUES ('org-cek', ?, 'anggota', 'hilang')", d.id);
  await tolakSql("INSERT INTO org_anggota (organisasi_id, akun_id, peran_org) VALUES ('x', ?, 'anggota')", d.id); // terlalu pendek
  await tolakSql("INSERT INTO org_anggota (organisasi_id, akun_id, peran_org) VALUES ('org cek', ?, 'anggota')", d.id); // spasi
  await tolakSql("INSERT INTO org_anggota (organisasi_id, akun_id, peran_org, status) VALUES ('org-cek', ?, 'anggota', 'dicabut')", d.id); // tanpa selesai_pada
  await ok("INSERT INTO org_anggota (organisasi_id, akun_id, peran_org, status, selesai_pada) VALUES ('org-cek', ?, 'anggota', 'keluar', unixepoch())", d.id); // terima
  await tolakSql("INSERT INTO org_anggota (organisasi_id, akun_id, peran_org) VALUES ('org-cek', ?, 'anggota')", c.id); // dua baris hidup untuk pasangan sama
  await ok("INSERT INTO org_anggota (organisasi_id, akun_id, peran_org, status, selesai_pada) VALUES ('org-cek', ?, 'anggota', 'dicabut', unixepoch())", c.id); // riwayat boleh ganda
});

test("org_anggota: pemilik aktif terakhir tidak boleh diturunkan, dicabut, atau keluar; dengan pemilik lain boleh", async () => {
  const a = await buatAkun(E), b = await buatAkun(E);
  await anggota("org-pemilik", a.id, "pemilik");
  await tolakSql("UPDATE org_anggota SET peran_org = 'anggota' WHERE organisasi_id = 'org-pemilik' AND akun_id = ?", a.id);
  await tolakSql("UPDATE org_anggota SET status = 'dicabut', selesai_pada = unixepoch() WHERE organisasi_id = 'org-pemilik' AND akun_id = ?", a.id);
  await tolakSql("UPDATE org_anggota SET status = 'keluar', selesai_pada = unixepoch() WHERE organisasi_id = 'org-pemilik' AND akun_id = ?", a.id);
  await anggota("org-pemilik", b.id, "pemilik"); // pemilik kedua (pemilik tidak kena kursi)
  await ok("UPDATE org_anggota SET peran_org = 'anggota' WHERE organisasi_id = 'org-pemilik' AND akun_id = ?", a.id); // sekarang boleh
  await tolakSql("UPDATE org_anggota SET status = 'keluar', selesai_pada = unixepoch() WHERE organisasi_id = 'org-pemilik' AND akun_id = ?", b.id); // b kini terakhir
});

test("org_anggota: kursi tidak boleh terlampaui; naik kursi atau keluar membuka tempat; aktivasi ulang ikut dijaga", async () => {
  const p = await buatAkun(E), x = await buatAkun(E), y = await buatAkun(E);
  await anggota("org-kursi", p.id, "pemilik");
  await tolakSql("INSERT INTO org_anggota (organisasi_id, akun_id, peran_org) VALUES ('org-kursi', ?, 'anggota')", x.id); // kursi bawaan 1 sudah terisi pemilik
  await ok("INSERT INTO org_atur (organisasi_id, kursi) VALUES ('org-kursi', 2)");
  await anggota("org-kursi", x.id, "anggota"); // batas tepat 2
  await tolakSql("INSERT INTO org_anggota (organisasi_id, akun_id, peran_org) VALUES ('org-kursi', ?, 'anggota')", y.id); // ketiga ditolak
  await ok("UPDATE org_anggota SET status = 'keluar', selesai_pada = unixepoch() WHERE organisasi_id = 'org-kursi' AND akun_id = ?", x.id);
  await anggota("org-kursi", y.id, "pengelola"); // tempat terbuka
  await tolakSql("UPDATE org_anggota SET status = 'aktif', selesai_pada = NULL WHERE organisasi_id = 'org-kursi' AND akun_id = ? AND status = 'keluar'", x.id); // kursi penuh lagi
});

test("org_undangan: terima dan DITOLAK tiap CHECK; hanya hash tersimpan", async () => {
  const a = await buatAkun(E);
  const kolom = (await q("SELECT name FROM pragma_table_info('org_undangan')").all()).results.map((r) => r.name);
  assert.ok(!kolom.includes("surel"), "tidak ada kolom surel mentah");
  assert.ok(kolom.includes("surel_hash") && kolom.includes("token_hash"));
  const ins = (peran, surel, token, kedal = "unixepoch() + 259200") => ok(`INSERT INTO org_undangan (organisasi_id, surel_hash, peran_org, token_hash, dibuat_oleh, kedaluwarsa) VALUES ('org-und', ?, ?, ?, ?, ${kedal})`, surel, peran, token, a.id);
  await ins("anggota", HEX("a"), HEX("1")); // terima
  await ins("pengelola", HEX("b"), HEX("2")); // terima
  await tolakSql("INSERT INTO org_undangan (organisasi_id, surel_hash, peran_org, token_hash, kedaluwarsa) VALUES ('org-und', ?, 'pemilik', ?, unixepoch() + 10)", HEX("a"), HEX("3")); // pemilik hanya lewat pemindahan
  await assert.rejects(() => ins("anggota", "pendek", HEX("4")));
  await assert.rejects(() => ins("anggota", HEX("a"), "tokenpendek"));
  await assert.rejects(() => ins("anggota", HEX("A"), HEX("5"))); // huruf besar bukan hex kecil
  await assert.rejects(() => ins("anggota", HEX("a"), HEX("1"))); // token ganda
  await assert.rejects(() => ins("anggota", HEX("a"), HEX("6"), "unixepoch() - 5")); // kedaluwarsa sebelum dibuat
  await tolakSql("INSERT INTO org_undangan (organisasi_id, surel_hash, peran_org, token_hash, kedaluwarsa, status) VALUES ('org-und', ?, 'anggota', ?, unixepoch() + 10, 'diterima')", HEX("a"), HEX("7")); // diterima tanpa penerima
  await tolakSql("INSERT INTO org_undangan (organisasi_id, surel_hash, peran_org, token_hash, kedaluwarsa, status) VALUES ('org-und', ?, 'anggota', ?, unixepoch() + 10, 'aneh')", HEX("a"), HEX("8"));
});

test("org_atur: kategori enam kode atau NULL; kursi 1 sampai 100", async () => {
  for (const k of ["pelajar", "individu", "ngo", "usaha_kecil", "usaha_besar", "utama"]) await ok("INSERT INTO org_atur (organisasi_id, kategori, kursi) VALUES (?, ?, 2)", "atur-" + k, k);
  await ok("INSERT INTO org_atur (organisasi_id) VALUES ('atur-kosong')");
  assert.equal((await q("SELECT kursi FROM org_atur WHERE organisasi_id = 'atur-kosong'").first()).kursi, 1);
  await tolakSql("INSERT INTO org_atur (organisasi_id, kategori) VALUES ('atur-salah', 'perusahaan')");
  await tolakSql("INSERT INTO org_atur (organisasi_id, kursi) VALUES ('atur-nol', 0)");
  await tolakSql("INSERT INTO org_atur (organisasi_id, kursi) VALUES ('atur-besar', 101)");
});

test("isian awal: tiap org_klaim setuju = tepat satu pemilik; baru dan tolak tidak (jalur produksi: klaim ada dulu, 0045 menyusul)", async () => {
  // D1 baru TANPA migrasi, terapkan 0001..0044, isi klaim, baru jalankan 0045 (jalur produksi)
  const { env, tutup: t2 } = await buatEnv({ migrasi: false });
  try {
    const sebelum = readdirSync(MIG).filter((f) => f.endsWith(".sql") && f < "0045").sort();
    for (const f of sebelum) for (const s of pecahSql(readFileSync(join(MIG, f), "utf8"))) await env.DB.prepare(s).run();
    const mk = async (surel) => (await env.DB.prepare("INSERT INTO akun (surel, nama, peran, status, garam, sandi, iterasi) VALUES (?, 'Fiktif', 'anggota', 'aktif', ?, ?, 100000)").bind(surel, "a".repeat(32), "a".repeat(64)).run()).meta.last_row_id;
    const [u1, u2, u3, u4, adm] = [await mk("s1@example.org"), await mk("s2@example.org"), await mk("s3@example.org"), await mk("s4@example.org"), await mk("s5@example.org")];
    const klaim = (u, org, st) => env.DB.prepare("INSERT INTO org_klaim (akun_id, organisasi_id, status, diputus_pada, diputus_oleh) VALUES (?,?,?, ?, ?)").bind(u, org, st, st === "baru" ? null : 1700000000, st === "baru" ? null : adm).run();
    await klaim(u1, "seed-a", "setuju"); await klaim(u2, "seed-a", "setuju"); await klaim(u3, "seed-b", "baru"); await klaim(u4, "seed-c", "tolak");
    const f45 = readdirSync(MIG).find((f) => f.startsWith("0045_"));
    for (const s of pecahSql(readFileSync(join(MIG, f45), "utf8"))) await env.DB.prepare(s).run();
    const baris = (await env.DB.prepare("SELECT organisasi_id, akun_id, peran_org, status FROM org_anggota ORDER BY organisasi_id, akun_id").all()).results;
    assert.deepEqual(baris.map((r) => [r.organisasi_id, r.akun_id, r.peran_org, r.status]), [["seed-a", u1, "pemilik", "aktif"], ["seed-a", u2, "pemilik", "aktif"]]);
  } finally { await t2(); }
});

test("kunci asing: hapus akun menghapus org_anggota, mengosongkan pembuat undangan", async () => {
  const p = await buatAkun(E), q2 = await buatAkun(E);
  await anggota("org-fk", p.id, "pemilik");
  await ok("INSERT INTO org_undangan (organisasi_id, surel_hash, peran_org, token_hash, dibuat_oleh, kedaluwarsa) VALUES ('org-fk', ?, 'anggota', ?, ?, unixepoch() + 100)", HEX("c"), HEX("d"), q2.id);
  await ok("DELETE FROM akun WHERE id = ?", p.id);
  assert.equal((await q("SELECT COUNT(*) AS n FROM org_anggota WHERE akun_id = ?", p.id).first()).n, 0);
  await ok("DELETE FROM akun WHERE id = ?", q2.id);
  assert.equal((await q("SELECT dibuat_oleh FROM org_undangan WHERE token_hash = ?", HEX("d")).first()).dibuat_oleh, null);
});

test("EXPLAIN QUERY PLAN: pencarian hak organisasi memakai indeks", async () => {
  const rencana = async (sql, ...p) => (await q("EXPLAIN QUERY PLAN " + sql, ...p).all()).results.map((r) => r.detail).join(" | ");
  assert.match(await rencana("SELECT organisasi_id FROM org_anggota WHERE akun_id = ? AND status = 'aktif'", 1), /USING (COVERING )?INDEX org_anggota_akun/);
  assert.match(await rencana("SELECT COUNT(*) FROM org_anggota WHERE organisasi_id = ? AND status = 'aktif'", "x"), /USING (COVERING )?INDEX org_anggota_(org|hidup)/);
  assert.match(await rencana("SELECT 1 FROM org_undangan WHERE token_hash = ?", HEX("1")), /USING (COVERING )?INDEX/);
});

test("PERWAKILAN di hak.js selaras dengan public/data/keanggotaan.json (enam kategori, kapasitas perwakilan)", async () => {
  const hak = await import("../src/hak.js");
  const k = JSON.parse(readFileSync(join(MIG, "..", "public", "data", "keanggotaan.json"), "utf8")).kategori;
  assert.deepEqual(Object.fromEntries(k.map((x) => [x.kode, x.perwakilan])), hak.PERWAKILAN);
});
