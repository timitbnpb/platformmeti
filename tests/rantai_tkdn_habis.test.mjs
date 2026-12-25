import test from "node:test";
import assert from "node:assert/strict";
import { habisTkdn } from "../public/rantai_tkdn_habis.js";

const r = (berlaku_sampai, kategori = "kabel") => ({ berlaku_sampai, kategori });
test("sertifikat lewat, segera, dan per kuartal dipisah; tanggal kosong ditolak", () => {
  const h = habisTkdn([r("2026-12-24"), r("2026-12-25"), r("2027-06-24", "trafo"), r("2027-06-25"), r("2028-01-01"), r(""), r(null)], "2026-12-25");
  assert.equal(h.batas, "2027-06-25");
  assert.equal(h.lewat, 1);
  assert.deepEqual(h.segera.map((x) => x.berlaku_sampai), ["2026-12-25", "2027-06-24"]);
  assert.deepEqual(h.kolom.map((c) => `${c.y}-${c.q}`), ["2026-4", "2027-1", "2027-2", "2027-3", "2027-4"]);
  assert.equal(h.kolom.reduce((a, c) => a + Object.values(c.n).reduce((x, y) => x + y, 0), 0), 3);
});
