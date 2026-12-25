// Jejaring: jalur perkenalan dan calon mitra. Graf kecil dihitung tangan, lalu data nyata: tiap peneliti dan karya tersambung ke sesuatu.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { jalur, calon } from "../public/jejaring_jalur.js";
import { bangun } from "../scripts/pipa/jejaring_riset.mjs";

const N = {}, T = new Map(), n = (k, info) => (N[k] = { k, j: k.split(":")[0], id: k.split(":")[1], nama: k, info });
const s = (a, b) => { for (const [x, y] of [[a, b], [b, a]]) (T.get(x) ?? T.set(x, []).get(x)).push({ n: N[y] }); };
for (const k of ["org:a", "org:b", "pendana:x", "pakar:p", "teknologi:surya", "provinsi:35", "org:sendiri"]) n(k);
n("proyek:1", "surya"); n("proyek:2", "surya"); n("proyek:3", "hidro");
s("org:a", "proyek:1"); s("proyek:1", "org:b"); s("org:b", "proyek:2"); s("proyek:2", "pendana:x"); s("org:a", "teknologi:surya"); s("pendana:x", "teknologi:surya"); s("org:a", "provinsi:35"); s("pakar:p", "teknologi:surya"); s("org:b", "proyek:3");

test("jalur terpendek lewat proyek dan organisasi, bukan lewat teknologi", () => {
  assert.deepEqual(jalur(T, N["org:a"], N["pendana:x"]).map((x) => x.map((y) => y.k)), [["org:a", "proyek:1", "org:b", "proyek:2", "pendana:x"]]);
  assert.equal(jalur(T, N["org:a"], N["proyek:1"])[0].length, 2);
});
test("yang salah DITOLAK: tak tersambung, ujung sama, ujung kosong", () => {
  for (const [a, b] of [["org:a", "org:sendiri"], ["org:a", "org:a"], ["org:a", "pakar:p"], ["org:a", "tak-ada"]]) assert.deepEqual(jalur(T, N[a], N[b]), [], b);
});
test("calon mitra: yang di provinsi itu lebih dulu, alasan tercatat, teknologi lain tidak ikut", () => {
  const c = calon(Object.values(N), T, "surya", "35");
  assert.deepEqual(c.org.map((x) => x.n.k), ["org:a", "org:b"]);
  assert.deepEqual(c.org[0].alasan, { tek: true, prov: true, proyek: 1 });
  assert.equal(c.org[1].alasan.proyek, 2);
  assert.deepEqual(c.proyek.map((x) => x.n.k), ["proyek:1", "proyek:2"]);
  assert.ok(!c.org.some((x) => x.n.k === "org:sendiri"));
});
test("data riset jejaring: sejalan dengan sumbernya, tanpa simpul yatim", () => {
  const J = (f) => JSON.parse(readFileSync(new URL("../public/data/" + f, import.meta.url), "utf8"));
  const d = J("jejaring_riset.json"), { pakar, riset } = bangun(J("pakar_riset.json"), J("riset.json"), J("organisasi.json").baris);
  assert.deepEqual([d.pakar, d.riset], [pakar, riset], "jalankan node scripts/pipa/jejaring_riset.mjs");
  const id = new Set(pakar.map((p) => p.id));
  assert.ok(riset.every((r) => r.pakar.length && r.pakar.every((p) => id.has(p)) && /^https:\/\//.test(r.url)));
  assert.ok(pakar.every((p) => p.tek.length || riset.some((r) => r.pakar.includes(p.id))));
});
