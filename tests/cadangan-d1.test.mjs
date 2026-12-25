// Cadangan D1: skema produksi dari migrasi nyata disusun jadi berkas, dipulihkan, lalu isinya dicocokkan. Yang salah harus DITOLAK.
import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { DatabaseSync } from "node:sqlite";
import { buatEnv } from "./_bantu.mjs";
import { pilahSkema, susun, cobaPulih, selisih } from "../scripts/mesin/cadangkan_d1.mjs";

const SUMBER = "INSERT INTO sumber (url, domain, jenis, diperiksa) VALUES ('https://sumber.example/a', 'sumber.example', 'dokumen-resmi', '2026-11-01')";
let E, tutup, skema, data, urutan;
const semua = async (s) => (await E.DB.prepare(s).all()).results;
const q = (v) => (v === null ? "NULL" : typeof v === "number" ? v : `'${String(v).replaceAll("'", "''")}'`);

before(async () => {
  ({ env: E, tutup } = await buatEnv());
  await E.DB.prepare("INSERT INTO akun (surel, nama) VALUES ('a@uji.test', 'A; O''Neil')").run();
  const sumber = (await semua("SELECT id FROM sumber LIMIT 1"))[0]?.id ?? (await E.DB.prepare(SUMBER).run()).meta.last_row_id;
  await E.DB.prepare("INSERT INTO entitas (kunci, slug, jenis, kategori, nama, sumber_id) VALUES ('lembaga:uji-angin', 'uji-angin', 'lembaga', 'swasta', 'Uji Angin', ?)").bind(sumber).run();
  await E.DB.prepare("INSERT INTO alias (entitas_id, nama, norm) SELECT id, 'Kincirku', 'kincirku' FROM entitas WHERE slug = 'uji-angin'").run();
  skema = pilahSkema(await semua("SELECT type, name, sql FROM sqlite_master"));
  urutan = await semua("SELECT name, seq FROM sqlite_sequence");
  const baris = [];
  for (const t of skema.tabel) for (const b of await semua(`SELECT * FROM "${t.name}"`)) baris.push(`INSERT INTO "${t.name}" (${Object.keys(b).map((k) => `"${k}"`).join(",")}) VALUES(${Object.values(b).map(q).join(",")});`);
  data = baris.join("\n");
});
after(async () => { await tutup?.(); });

test("tabel pencarian dan bayangannya tidak ikut diekspor, tabel biasa ikut semua", () => {
  const n = skema.tabel.map((t) => t.name);
  assert.ok(n.includes("akun") && n.includes("jejak") && n.includes("d1_migrations") === false);
  assert.ok(!n.some((x) => /^(entitas_cari|hukum_fts|sqlite_|_cf_)/.test(x)));
  assert.deepEqual(skema.virtual.map((v) => v.name).sort(), ["entitas_cari", "hukum_fts"]);
});
test("cadangan pulih utuh: jumlah baris sama, pencarian hidup, pemicu terpasang", async () => {
  const sql = susun(skema, data, urutan), n = await cobaPulih(sql, skema);
  for (const t of [...skema.tabel, ...skema.virtual]) assert.equal(n[t.name], (await semua(`SELECT count(*) n FROM "${t.name}"`))[0].n, t.name);
  const db = new DatabaseSync(":memory:", { enableForeignKeyConstraints: false });
  db.exec(sql);
  assert.equal(db.prepare("SELECT count(*) n FROM entitas_cari WHERE entitas_cari MATCH 'kincirku'").get().n, 1);
  assert.equal(db.prepare("SELECT nama FROM akun WHERE surel = 'a@uji.test'").get().nama, "A; O'Neil");
  assert.throws(() => db.exec("DELETE FROM jejak; INSERT INTO kas (id) VALUES (1)"));
  db.close();
});
test("cadangan rusak DITOLAK: baris hilang, relasi putus, SQL terpotong, tabel pencarian tak dikenal", async () => {
  const kurang = await cobaPulih(susun(skema, data.split("\n").filter((l) => !l.startsWith('INSERT INTO "akun"')).join("\n"), urutan), skema);
  const asli = { ...kurang, akun: kurang.akun + 1 };
  assert.deepEqual(selisih(kurang, asli, asli), ["akun"]);
  await assert.rejects(cobaPulih(susun(skema, data.split("\n").filter((l) => !l.startsWith('INSERT INTO "entitas"')).join("\n"), urutan), skema), /relasi putus/);
  await assert.rejects(cobaPulih(susun(skema, data.slice(0, -20), urutan), skema));
  assert.throws(() => pilahSkema([{ type: "table", name: "baru_fts", sql: "CREATE VIRTUAL TABLE baru_fts USING fts5(x)" }]), /baru_fts/);
});
test("tulisan yang masuk selama ekspor bukan kesalahan", () => {
  assert.deepEqual(selisih({ jejak: 11 }, { jejak: 10 }, { jejak: 12 }), []);
});
test("berkas keluaran di dalam repo ditolak", () => {
  for (const a of [[], ["--keluar=cadangan.sql"]]) {
    const r = spawnSync(process.execPath, ["scripts/mesin/cadangkan_d1.mjs", ...a], { encoding: "utf8" });
    assert.equal(r.status, 1); assert.match(r.stderr, /di luar repo/);
  }
});
