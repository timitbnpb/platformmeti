import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { gabung, periksa } from "../scripts/mesin/gabung_i18n.mjs";

test("gabung i18n: menambah, menghapus per awalan, menolak yang tidak setara", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "i18n-"));
  for (const b of ["id", "en", "zh"]) fs.writeFileSync(path.join(dir, b + ".json"), '{"a.x":"satu"}\n');
  gabung({ id: { "b.y": "Dua {n}" }, en: { "b.y": "Two {n}" } }, { dir });
  const baca = (b) => JSON.parse(fs.readFileSync(path.join(dir, b + ".json"), "utf8"));
  assert.deepEqual(baca("id"), { "a.x": "satu", "b.y": "Dua {n}" });
  assert.deepEqual(baca("zh"), { "a.x": "satu" });
  gabung(null, { dir, hapus: "b." });
  assert.deepEqual(baca("en"), { "a.x": "satu" });
  assert.throws(() => gabung({ id: { "c.z": "x" }, en: {} }, { dir }), /kosong/);
  assert.equal(periksa({ id: { k: "a {n}" }, en: { k: "b" } }).length, 1);
  assert.equal(fs.existsSync(path.join(dir, ".kunci")), false);
});
