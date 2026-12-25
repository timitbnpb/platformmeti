import test from "node:test";
import assert from "node:assert/strict";
import { register } from "node:module";

// modul layar mengimpor jalur akar situs ("/i18n.js"): petakan ke public/
register("data:text/javascript," + encodeURIComponent(`export const resolve = (s, c, n) => n(s.startsWith("/") && !s.startsWith("//") && !s.startsWith(${JSON.stringify(new URL("..", import.meta.url).pathname)}) ? new URL("../public" + s, ${JSON.stringify(import.meta.url)}).href : s, c);`));

test("mode zh memakai zh per kunci, jatuh ke en lalu id", async () => {
  globalThis.addEventListener = () => {};
  globalThis.MutationObserver = class { observe() {} };
  globalThis.window = { addEventListener() {}, matchMedia: () => ({ matches: false, addEventListener() {} }) };
  globalThis.document = { documentElement: { dataset: {} }, querySelectorAll: () => [], dispatchEvent() {}, addEventListener() {} };
  const i18n = await import("../public/i18n.js");
  const { muatTeks, tt, L } = await import("../public/info_kerangka.js");
  const asli = globalThis.fetch;
  globalThis.fetch = async (u) => Response.json(String(u).startsWith("/data/teks_uji") ? { id: { a: "satu", b: "dua", c: "tiga" }, en: { a: "one", b: "two" }, zh: { a: "一 {n}" } } : {});
  try {
    await muatTeks("uji");
    await i18n.gantiBahasa("zh");
    assert.equal(tt("a", { n: 1 }), "一 1");
    assert.equal(tt("b"), "two");
    assert.equal(tt("c"), "tiga");
    assert.equal(L({ id: "x", en: "y", zh: "z" }), "z");
    assert.equal(L({ id: "x", en: "y" }), "y");
  } finally { globalThis.fetch = asli; }
});
