// Status aturan: yang sudah dibatalkan MK atau dicabut tidak boleh tampil "berlaku"; UU Energi ada.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const d = JSON.parse(readFileSync(new URL("../public/data/regulasi.json", import.meta.url), "utf8"));
const by = new Map(d.baris.map((r) => [r.id, r]));

test("status aturan lama dan UU 30/2007", () => {
  assert.equal(by.get("uu-20-2002").status, "dicabut");
  assert.equal(by.get("perpres-5-2006").status, "dicabut");
  assert.equal(by.get("uu-30-2007").status, "berlaku");
  assert.equal(d.jumlah, d.baris.length);
});

test("aturan yang dicabut oleh aturan lain di basis tidak berstatus berlaku", () => {
  const salah = d.baris.flatMap((r) => (r.ikatan || []).filter((i) => i.jenis === "mencabut" && by.get(i.ke)?.status === "berlaku").map((i) => `${i.ke} dicabut ${r.id}`));
  assert.deepEqual(salah, []);
});

test("ringkasan yang berkata dicabut atau digantikan tidak berstatus berlaku", () => {
  const salah = d.baris.filter((r) => r.status === "berlaku" && /(telah digantikan|dicabut oleh|digantikan oleh|dibatalkan)/i.test(r.ringkasan || "")).map((r) => r.id);
  assert.deepEqual(salah, []);
});
