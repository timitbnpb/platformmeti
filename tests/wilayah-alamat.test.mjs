// /wilayah/35 dan /wilayah?prov=35 membuka profil yang sama (24 Des 2026: alamat pertama jatuh ke daftar provinsi).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
test("alamat provinsi dibaca dari query dan dari jalur", () => {
  const baris = readFileSync(new URL("../public/wilayah.js", import.meta.url), "utf8").match(/const param = (.*?); \/\*/)[1];
  const baca = (location) => new Function("location", "return " + baris)(location);
  assert.equal(baca({ search: "?prov=35", pathname: "/wilayah" }), "35");
  assert.equal(baca({ search: "", pathname: "/wilayah/35" }), "35");
  assert.ok(!baca({ search: "", pathname: "/wilayah" }));
});
