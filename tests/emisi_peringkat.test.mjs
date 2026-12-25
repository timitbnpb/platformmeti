/* Potret public/data/emisi_peringkat.json = keluaran scripts/pipa/emisi_peringkat.mjs; tanpa data bukan nol. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { rangkum, baca } from "../scripts/pipa/emisi_peringkat.mjs";

const potret = JSON.parse(readFileSync(new URL("../public/data/emisi_peringkat.json", import.meta.url), "utf8"));

test("potret sama dengan keluaran skrip", () => assert.deepEqual(potret, rangkum(baca())));

test("33 provinsi berbaris, 5 tanpa data, tak ada nol karangan", () => {
  assert.equal(potret.baris.length + potret.tanpa_data.length, 38);
  assert.equal(potret.baris.length, 33); // pembangkit pesisir kini masuk provinsinya
  assert.ok(potret.baris.every((x) => x.total_tco2e > 0 && !potret.tanpa_data.includes(x.kode)));
});

test("masukan salah masuk tanpa_data", () => {
  const r = rangkum([{ kode: "1" }, { kode: "2", emisi: { total_tco2e: "7" } }, { kode: "3", emisi: { total_tco2e: -1 } }, { kode: "4", emisi: { total_tco2e: 5 } }]);
  assert.deepEqual([r.baris.map((x) => x.kode), r.tanpa_data], [["4"], ["1", "2", "3"]]);
});
