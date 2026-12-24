/* Remah roti: tiap halaman punya jalur induk yang bisa diklik, dan induknya halaman yang terdaftar. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { SEMUA, induk, rumah } from "../public/inti/peta_situs.js";

test("tiap halaman di peta situs punya induk yang terdaftar", () => {
  for (const h of SEMUA) {
    if (h.jalur === "/") continue;
    const r = induk(h.jalur);
    assert.ok(r, h.jalur + " tanpa induk");
    assert.ok(rumah(r.awal), h.jalur + ": halaman awal grup tidak terdaftar, " + r.awal);
    if (r.daftar) assert.ok(rumah(r.daftar.jalur), h.jalur);
  }
});

test("halaman rincian ikut halaman daftarnya", () => {
  for (const [jalur, daftar] of [["/wilayah/35", "/wilayah"], ["/program/plts-100gw", "/program"]]) {
    const r = induk(jalur);
    assert.equal(r?.rinci, true, jalur);
    assert.equal(r.daftar?.jalur ?? r.awal, daftar, jalur);
  }
  assert.equal(induk("/tidak-ada-halaman-ini"), null);
});
