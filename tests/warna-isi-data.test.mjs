// Isi grafik dan peta memakai --isi-data; --brand di tema gelap hampir sama dengan warna kartu sehingga data tidak terlihat.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
test("fill dan stroke tidak memakai --brand", () => {
  const salah = readdirSync("public", { recursive: true }).filter((f) => f.endsWith(".css")).flatMap((f) =>
    (readFileSync("public/" + f, "utf8").match(/\b(fill|stroke):(color-mix\(in srgb, ?)?var\(--brand\)/g) || []).map(() => f));
  assert.deepEqual([...new Set(salah)], []);
});
test("--isi-data terdefinisi di tema terang dan kedua blok gelap", () => assert.equal((readFileSync("public/inti/tema.css", "utf8").match(/--isi-data:/g) || []).length, 3));
