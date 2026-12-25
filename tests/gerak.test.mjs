import test from "node:test";
import assert from "node:assert/strict";
import { bentukAngka, bolehHitung } from "../public/inti/gerak.js";

test("angka yang bisa menyesatkan selagi bergerak tidak dianimasikan", () => {
  for (const t of ["2026", "1998", "0,85", "0", "7"]) assert.equal(bolehHitung(t), false, t);
  for (const t of ["15.180", "16,3", "835", "42.569"]) assert.equal(bolehHitung(t), true, t);
});
test("akhir gerak sama dengan angka aslinya", () => assert.equal(bentukAngka("1.234,5", 1), "1.234,5"));
