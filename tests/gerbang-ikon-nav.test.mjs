// Pemilik 8 Nov 2026: tiap item navigasi (grup dan anaknya) wajib ikon berbeda, dan ikonnya ada di ikon.svg.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const svg = readFileSync("public/img/ikon.svg", "utf8");
// Ikon menu unik dan ada di sprite: tests/gerbang-peta-situs.test.mjs.
test("sprite ikon: id tidak ganda, tidak dicache panjang (ikon baru harus langsung tampil di peramban lama)", () => {
  const id = [...svg.matchAll(/<symbol id="([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(id.filter((k, i) => id.indexOf(k) !== i), []);
  assert.match(readFileSync("public/_headers", "utf8"), /\/img\/ikon\.svg\n\s+! Cache-Control\n\s+Cache-Control: public, max-age=0, must-revalidate/);
});
