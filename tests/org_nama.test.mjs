// Pemakai nama organisasi memakai indeks ringkas (organisasi_nama.json, diuji segar di potong-data), bukan organisasi.json.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const baca = (p) => readFileSync(new URL(`../public/${p}`, import.meta.url), "utf8");

test("tautan_org, kerja, dan profil-saya memakai indeks ringkas", () => {
  assert.ok(baca("inti/tautan_org.js").includes('"/data/organisasi_nama.json"'));
  for (const f of ["inti/tautan_org.js", "kerja.js", "profil-saya.js"]) {
    if (f !== "inti/tautan_org.js") assert.ok(/namaOrganisasi\(\)/.test(baca(f)), f);
    assert.ok(!baca(f).includes('/data/organisasi.json"'), f);
  }
});
