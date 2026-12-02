// org_peran (G45-106): tombol layar mengikuti ALUR gelombang 4 §1; server tetap hakimnya.
import test from "node:test";
import assert from "node:assert/strict";
import { bisaUndang, bisaCabut, bisaAtur, tokenUndangan } from "../public/inti/org_peran.js";

test("pengelola hanya mengundang dan mencabut anggota; anggota tidak keduanya", () => {
  assert.deepEqual(bisaUndang("pemilik"), ["pengelola", "anggota"]);
  assert.deepEqual(bisaUndang("pengelola"), ["anggota"]);
  assert.deepEqual(bisaUndang("anggota"), []);
  assert.equal(bisaCabut("pengelola", "pengelola"), false);
  assert.equal(bisaCabut("pengelola", "anggota"), true);
  assert.equal(bisaCabut("anggota", "anggota"), false);
  assert.equal(bisaAtur("pengelola"), false);
});

test("token undangan hanya 64 hex di fragmen", () => {
  const tk = "a".repeat(64);
  assert.equal(tokenUndangan("#undangan=" + tk), tk);
  assert.equal(tokenUndangan("#undangan=" + tk + "x"), null);
  assert.equal(tokenUndangan("#undangan=<script>"), null);
  assert.equal(tokenUndangan(""), null);
});
