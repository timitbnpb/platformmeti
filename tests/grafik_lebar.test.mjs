// grafik.js: viewBox selebar wadah nyata, teks minimal 12px, label panjang di atas batang.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

test("grafik digambar ulang menurut lebar wadah, teks minimal 12px", () => {
  const s = readFileSync(new URL("../public/grafik.js", import.meta.url), "utf8");
  assert.match(s, /new ResizeObserver/);
  for (const n of ["kolom", "batang", "dumbbell", "garis"]) assert.ok(s.includes(`export const ${n} = (...a) => bungkus(`), n);
  assert.match(s, /fs: 13/);
  assert.doesNotMatch(s, /fs - [2-9]|fs: (\d|1[01])\b|fs = (\d|1[01])\b/);
  assert.match(s, /tumpuk/);
});
