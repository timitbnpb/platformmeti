import test from "node:test";
import assert from "node:assert/strict";
import { jarangkanLabel, delapan, dasarPanas } from "../public/inti/analisis_sumbu.js";

test("label sumbu datar: tidak bertumpuk, tidak keluar tepi, label terakhir selalu ada", () => {
  const W = 300, label = Array.from({ length: 13 }, (_, i) => [40 + i * 21, String(2012 + i)]).concat([[300, "2025-2029"]]);
  const out = jarangkanLabel(label, W);
  assert.equal(out.at(-1)[1], "2025-2029");
  assert.ok(out.length > 2 && out.length < label.length);
  const tepi = out.map(([x, s]) => [x - s.length * 3.6, x + s.length * 3.6]);
  tepi.forEach(([a, b], i) => { assert.ok(a >= 0 && b <= W, out[i][1]); if (i) assert.ok(a >= tepi[i - 1][1] + 6, `${out[i - 1][1]} menabrak ${out[i][1]}`); });
});

test("kartu ringkas memuat baris yang dibicarakan, dan skala panas tidak dipaksa dari nol", () => {
  const rows = Array.from({ length: 20 }, (_, i) => i);
  assert.deepEqual(delapan(rows, 16), [0, 1, 2, 3, 4, 5, 6, 16]);
  assert.deepEqual(delapan(rows, 2), rows.slice(0, 8));
  assert.equal(dasarPanas([3.6, 4.8, 5.9]), 3.6);
  assert.equal(dasarPanas([0, 4, 9]), 0);
  assert.equal(dasarPanas([1, 4, 90]), 0);
});
