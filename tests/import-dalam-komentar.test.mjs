// Pernyataan import yang tersisip di dalam komentar blok lolos node --check dan uji murni, tetapi halamannya mati (ReferenceError) di peramban.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, globSync } from "node:fs";

test("tidak ada import di awal baris di dalam komentar blok", () => {
  const salah = globSync("public/**/*.js").filter((f) => !f.includes("/vendor/")).flatMap((f) => {
    const kepala = /^\s*\/\*[\s\S]*?\*\//.exec(readFileSync(f, "utf8"))?.[0] || "";
    return /^import [^\n]* from "/m.test(kepala) ? [f] : [];
  });
  assert.deepEqual(salah, []);
});
