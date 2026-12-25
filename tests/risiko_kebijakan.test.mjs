import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { register } from "node:module";

// modul layar mengimpor jalur akar situs ("/keb_pantau_hitung.js"): petakan ke public/
register("data:text/javascript," + encodeURIComponent(`export const resolve = (s, c, next) => next(s.startsWith("/keb_") ? ${JSON.stringify(new URL("../public", import.meta.url).href)} + s : s, c);`));
const { panas, isuSel, tingkat, KOLOM } = await import("../public/risiko_kebijakan_hitung.js");

const J = (f) => JSON.parse(readFileSync(new URL("../public/data/" + f, import.meta.url), "utf8"));
const isu = J("isu.json").baris, reg = J("regulasi.json").baris, pj = J("proyek.json").baris;

test("peta panas data nyata: hitungan cocok dengan daftar isu dan rumus skor", () => {
  const h = panas(isu, reg, pj);
  assert.ok(h.baris.length >= 3);
  for (const b of h.baris) {
    assert.equal(b.n.isu, isuSel(b, "isu").length);
    assert.equal(b.skor, Math.round((100 * KOLOM.reduce((s, k) => s + (h.maks[k] ? b.n[k] / h.maks[k] : 0), 0)) / 3));
    assert.ok(b.skor > 0 && b.skor <= 100);
    assert.ok(isuSel(b, "reg").every((i) => i.reg.length) && isuSel(b, "proyek").every((i) => i.proyek.length));
  }
});

test("isu selesai dan tautan tak dikenal tidak dihitung; kosong tidak meledak", () => {
  const r = [{ id: "r1", topik: ["surya"] }];
  const h = panas([{ id: "a", status: "selesai", regulasi_ids: ["r1"] }, { id: "b", status: "aktif", regulasi_ids: ["hantu"], proyek_ids: ["hantu"] }], r, []);
  assert.deepEqual(h.baris, []);
  assert.equal(h.tanpa, 1);
  const s = panas([{ id: "c", status: "mereda", regulasi_ids: ["r1"] }], r, []).baris[0];
  assert.deepEqual([s.tek, s.n.isu, s.n.reg, s.n.proyek, s.skor], ["surya", 1, 1, 0, 67]);
  assert.equal(tingkat(0, 10), 0);
  assert.equal(tingkat(10, 10), 4);
});

test("teks peta panas: kunci id dan en sama", () => {
  const t = J("teks_risiko_kebijakan.json");
  assert.deepEqual(Object.keys(t.id).sort(), Object.keys(t.en).sort());
});
