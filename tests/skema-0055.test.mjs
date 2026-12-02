// Skema 0055 (survei_tahunan) di D1 LOKAL nyata: satu baris per akun per tahun, CHECK nilai dan larik pilihan, hapus akun meng-cascade, jalan dua kali.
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
const ISI = (o = {}) => ({ tahun: 2026, kepuasan: 4, rekomendasi: 8, tantangan: "perizinan", manfaat: '["data"]', prioritas: '["advokasi","esg"]', ...o });
const tambah = (akun, o) => { const x = ISI(o); return q("INSERT INTO survei_tahunan (akun_id, tahun, kepuasan, rekomendasi, tantangan, manfaat, prioritas) VALUES (?, ?, ?, ?, ?, ?, ?)", akun, x.tahun, x.kepuasan, x.rekomendasi, x.tantangan, x.manfaat, x.prioritas).run(); };

test("0055 jalan dua kali; satu jawaban per akun per tahun", async () => {
  await tambah(a.id);
  const f = readdirSync(MIG).find((x) => x.startsWith("0055_"));
  for (let i = 0; i < 2; i++) for (const s of pecahSql(readFileSync(join(MIG, f), "utf8"))) await q(s).run();
  await assert.rejects(() => tambah(a.id), /UNIQUE|constraint/i);
  await tambah(a.id, { tahun: 2027 });
  assert.equal((await q("SELECT COUNT(*) AS n FROM survei_tahunan WHERE akun_id = ?", a.id).first()).n, 2);
});

test("CHECK menolak nilai di luar skala, tantangan berpola salah, larik kosong atau lebih dari 3, bukan larik", async () => {
  const b = await buatAkun(E, "anggota");
  for (const o of [{ kepuasan: 0 }, { kepuasan: 6 }, { rekomendasi: 11 }, { tahun: 2023 }, { tantangan: "Teks Bebas" }, { manfaat: "[]" }, { manfaat: '["a","b","c","d"]' }, { prioritas: '{"a":1}' }, { prioritas: "bukan json" }]) {
    await assert.rejects(() => tambah(b.id, o), /CHECK|constraint|malformed/i, JSON.stringify(o));
  }
});

test("hapus akun menghapus jawabannya", async () => {
  const b = await buatAkun(E, "anggota");
  await tambah(b.id);
  await q("DELETE FROM akun WHERE id = ?", b.id).run();
  assert.equal((await q("SELECT COUNT(*) AS n FROM survei_tahunan WHERE akun_id = ?", b.id).first()).n, 0);
});
