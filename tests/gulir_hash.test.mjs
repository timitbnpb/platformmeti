// Gulir ke seksi yang dimuat belakangan (public/inti/kepala.js gulirKeHash). kepala.js mengimpor jalur situs, jadi fungsinya diambil dari sumber.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const src = readFileSync("public/inti/kepala.js", "utf8");
const gulirKeHash = new Function("return " + src.match(/export (function gulirKeHash[\s\S]*?\n\})\n/)[1])();

function tiruan() {
  const s = { ada: null, gulir: 0, amat: false, jeda: null, pendengar: new Map() };
  const win = {
    location: { hash: "" },
    MutationObserver: class { constructor(f) { s.ubah = f; } observe() { s.amat = true; } disconnect() { s.amat = false; } },
    setTimeout: (f) => { s.jeda = f; return 1; }, clearTimeout: () => {},
    addEventListener: (n, f) => s.pendengar.set(n, f), removeEventListener: (n) => s.pendengar.delete(n),
  };
  const doc = { documentElement: {}, getElementById: (id) => (id === s.ada ? { scrollIntoView: () => s.gulir++ } : null) };
  s.mulai = (hash) => gulirKeHash({ doc, win, hash });
  return s;
}

test("elemen muncul belakangan atau sudah ada: digulir ulang tiap isi berubah", () => {
  const s = tiruan(); s.mulai("#pm-siaran");
  s.ubah(); assert.equal(s.gulir, 0);
  s.ada = "pm-siaran"; s.ubah(); s.ubah();
  assert.deepEqual([s.gulir, s.amat], [2, true]);
  const t = tiruan(); t.ada = "banding"; t.mulai("#banding"); // statis di HTML, isi di atasnya menyusul
  t.ubah(); assert.equal(t.gulir, 1);
});
test("berhenti bila pengguna bertindak atau waktu habis", () => {
  for (const sebab of ["wheel", "touchstart", "keydown", "pointerdown", "mousedown", "waktu"]) {
    const s = tiruan(); s.mulai("#x");
    if (sebab === "waktu") s.jeda(); else s.pendengar.get(sebab)();
    assert.deepEqual([s.amat, s.pendengar.size, s.gulir], [false, 0, 0], sebab);
  }
});
test("tidak mengamati: tanpa hash atau hash rusak", () => {
  for (const hash of ["", "#", "#%E0%A4%A"]) { const s = tiruan(); assert.equal(s.mulai(hash), null, hash); assert.equal(s.amat, false); }
});
test("pembungkus seksi yang digulir modul halaman tidak tertutup kepala tetap", () => {
  assert.match(readFileSync("public/inti/kepala.css", "utf8"), /\.jm-ex\[id\],div:has\(>\.jm-ex\[id\]:first-child\)\{scroll-margin-top:/);
});
