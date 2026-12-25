// P22/P23: olahan jalur dagang dan sepuluh besar. Yang salah ditolak: mitra ganda, angka tanpa sumber, teks tak setara.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { ringkas, sepuluh, BARANG } from "../scripts/pipa/rantai_dunia.mjs";

const baca = (f) => JSON.parse(readFileSync(new URL("../public/data/" + f, import.meta.url), "utf8"));

test("ringkas: total dunia, mitra terurut, sisanya di lain, HS digabung, HS lain diabaikan", () => {
  const b = (hs, mitra, usd) => ({ hs, alir: "ekspor", tahun: 2025, mitra, usd });
  const r = ringkas([b("a", 0, 100), b("b", 0, 50), b("a", 156, 60), b("b", 156, 10), b("a", 490, 20), b("z", 0, 999)], ["a", "b"]);
  assert.deepEqual(r, { ekspor: { 2025: { usd: 150, m: [["cn", 70], ["x490", 20]], lain: 60 } } });
});

test("sepuluh: urut menurut 2025, menjumlah teknologi, Indonesia dengan peringkatnya", () => {
  const negara = { AAA: 0, IDN: 1 }, tek = Object.fromEntries(["3", "4", "5", "8", "10", "12", "15", "21"].map((k, i) => [k, i]));
  const d = (v) => ({ dimension: { "Country/area": { category: { index: negara } }, Technology: { category: { index: tek } } }, value: v });
  const angin = sepuluh(d(Array(16).fill(1)), d([...Array(8).fill(5), ...Array(8).fill(2)]), new Map([["AAA", "aa"], ["IDN", "id"]])).find((t) => t.k === "angin");
  assert.deepEqual(angin.baris, [[1, "aa", 2, 10], [2, "id", 2, 4]]);
  assert.deepEqual(angin.id, [2, "id", 2, 4]);
});

test("jalur_dagang.json: hanya olahan, jumlah cocok, bersumber", () => {
  const j = baca("jalur_dagang.json");
  assert.deepEqual(j.barang.map((b) => b.k), BARANG.map((b) => b.k));
  assert.ok(j.sumber.every((s) => /^https:/.test(s.url) && /^\d{4}-\d{2}-\d{2}$/.test(s.tanggal)));
  for (const b of j.barang) {
    assert.ok(Object.keys(b.data).length, b.k);
    for (const alir of Object.values(b.data)) for (const t of Object.values(alir)) {
      assert.ok(t.m.length <= 12 && new Set(t.m.map((x) => x[0])).size === t.m.length, b.k);
      assert.ok(Math.abs(t.m.reduce((a, x) => a + x[1], 0) + t.lain - t.usd) <= Math.max(20, t.usd * 0.001), b.k);
    }
  }
});

test("dunia10 dan praktik: sepuluh baris urut, tiap praktik bersumber, id dan en setara", () => {
  for (const t of baca("dunia10.json").tek) {
    assert.equal(t.baris.length, 10, t.k);
    assert.ok(t.baris.every((r, i) => r[0] === i + 1 && (!i || r[3] <= t.baris[i - 1][3])), t.k);
  }
  const x = baca("teks_dunia10.json");
  assert.deepEqual(Object.keys(x.id).sort(), Object.keys(x.en).sort());
  const jalur = baca("teks_jalur.json");
  assert.deepEqual(Object.keys(jalur.id).sort(), Object.keys(jalur.en).sort());
  for (const p of x.praktik) {
    assert.match(p.diperiksa, /^\d{4}-\d{2}-\d{2}$/);
    assert.ok(p.sumber.length && p.sumber.every((s) => /^https:/.test(s.sumber_url)), p.k);
    for (const f of ["judul", "kebijakan", "hasil", "tiru", "syarat"]) assert.ok(x.id[`p.${p.k}.${f}`], `${p.k}.${f}`);
  }
});

test("praktik surya: proyeksi IEA tidak ditaruh sebagai hasil terukur; ubin impor bertahun", () => {
  const x = baca("teks_dunia10.json");
  for (const b of ["id", "en"]) for (const p of x.praktik) assert.doesNotMatch(x[b][`p.${p.k}.hasil`], /proyeksi|forecast/i, p.k);
  for (const b of ["id", "en"]) assert.match(JSON.parse(readFileSync(new URL(`../public/i18n/${b}.json`, import.meta.url), "utf8"))["rg3.u.cn"], /\{th\}/);
});
