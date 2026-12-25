// Profil atau halaman yang tidak ada dijawab halaman 404 situs berstatus 404, bukan teks polos; tanpa disimpan peramban.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
test("jalur halaman di worker memakai tidakAdaHalaman", () => {
  const s = readFileSync("src/worker.js", "utf8");
  assert.match(s, /async function tidakAdaHalaman[\s\S]{0,400}status: 404/);
  assert.equal((s.match(/(return|\?\?) TIDAK_ADA\(\)/g) || []).length, 2, "teks polos hanya untuk LANGSUNG_404 dan cadangan");
});
