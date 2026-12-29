// Nomor 101: contoh cari Mandarin harus menemukan data nyata di /data/cari, dan tersimpan di riwayat.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { norm, jerami, cari, layakRiwayat } from "../public/inti/cari_rumus.js";

const AKAR = new URL("../public/", import.meta.url);
const baca = (p) => JSON.parse(readFileSync(new URL(p, AKAR), "utf8"));
const indeks = readdirSync(new URL("data/cari/", AKAR)).flatMap((f) => { const a = baca("data/cari/" + f); return Array.isArray(a) ? a.map((e) => ({ g: f.split(".")[0], j: norm(e.j ?? e.k ?? ""), h: jerami(e.j ?? "", e.s, e.x) })) : []; });
const jumlah = (q) => [...cari(indeks, q).values()].reduce((n, a) => n + a.length, 0);

test("setiap contoh cari Mandarin membuka minimal satu hasil", () => {
  const zh = baca("i18n/zh.json");
  for (const k of ["cari.c1", "cari.c2", "cari.c3", "cari.c4", "cari.c5"]) assert.ok(jumlah(zh[k]) > 0, `${k} ${zh[k]} tanpa hasil`);
});
test("provinsi Mandarin dengan dan tanpa 省; kata Han asal tidak menemukan apa pun", () => {
  for (const q of ["西爪哇省", "西爪哇", "地热", "风电"]) assert.ok(jumlah(q) > 0, q);
  assert.equal(jumlah("鲸鱼"), 0);
});
test("riwayat: satu huruf Han disimpan, satu huruf Latin tidak", () => {
  assert.equal(layakRiwayat("氢"), true); assert.equal(layakRiwayat("地热"), true);
  assert.equal(layakRiwayat("a"), false); assert.equal(layakRiwayat("  "), false);
});
