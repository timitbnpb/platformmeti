import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { namaProyek } from "../public/inti/nama_proyek.js";

test("tidak ada nama proyek dengan kata berulang di layar", () => {
  const { baris } = JSON.parse(readFileSync(new URL("../public/data/proyek.json", import.meta.url), "utf8"));
  assert.deepEqual(baris.map(namaProyek).filter((n) => /\b([\p{L}\d]+)\s+\1\b/iu.test(n)), []);
  assert.equal(namaProyek({ nama: "PLTSa PLTSa Palembang" }), "PLTSa Palembang");
});
