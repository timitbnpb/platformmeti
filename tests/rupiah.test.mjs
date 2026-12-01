/* Uji helper rupiah() di public/inti/umum.js: satu pintu format uang layar (butir 37). */
import { test } from "node:test";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { pathToFileURL, fileURLToPath } from "node:url";

// impor "/i18n.js" di modul peramban = akar public/
const PUBLIK = fileURLToPath(new URL("../public", import.meta.url));
registerHooks({ resolve: (s, c, lanjut) => lanjut(/^\/(i18n|inti\/)/.test(s) ? pathToFileURL(PUBLIK + s).href : s, c) });
const { rupiah } = await import("../public/inti/umum.js");

test("rupiah: nol, ribuan, spasi sesudah Rp", () => {
  assert.equal(rupiah(0), "Rp 0");
  assert.equal(rupiah(1234), "Rp 1.234");
  assert.equal(rupiah(1234.5), "Rp 1.235");
  assert.equal(rupiah(1444.7, { desimal: 2 }), "Rp 1.444,70");
});
test("rupiah: negatif di depan Rp, tanpa minus nol", () => {
  assert.equal(rupiah(-1234), "-Rp 1.234");
  assert.equal(rupiah(-0.4), "Rp 0");
  assert.match(rupiah(-2.5e9, { ringkas: true }), /^-Rp 2,5 /);
});
test("rupiah ringkas: juta, miliar, triliun; di bawah sejuta tetap utuh", () => {
  assert.equal(rupiah(999999, { ringkas: true }), "Rp 999.999");
  assert.equal(rupiah(1.5e6, { ringkas: true }), "Rp 1,5 mk.u.juta"); // kamus tidak dimuat di uji: kunci satuan tampil apa adanya
  assert.equal(rupiah(2.5e9, { ringkas: true }), "Rp 2,5 mk.u.miliar");
  assert.equal(rupiah(3e12, { ringkas: true, desimal: 0 }), "Rp 3 mk.u.triliun");
});
test("rupiah: null, undefined, NaN, teks -> tanda hubung", () => {
  for (const v of [null, undefined, NaN, Infinity, "12"]) assert.equal(rupiah(v), "-");
});
