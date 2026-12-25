import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

test("rued_capaian: satu baris per provinsi", () => {
  const { baris, jumlah } = JSON.parse(readFileSync(new URL("../public/data/rued_capaian.json", import.meta.url), "utf8"));
  assert.equal(new Set(baris.map((b) => b.kode)).size, baris.length);
  assert.equal(jumlah, baris.length);
  assert.equal(baris.find((b) => b.kode === "65").perda, "8/2025");
});
