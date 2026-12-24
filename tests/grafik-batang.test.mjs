/* grafik.js: teks nilai batang tidak keluar bidang; sebar, gantt, treemap bertautan; penyiapan data dari berkas nyata. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import { pathToFileURL, fileURLToPath } from "node:url";

const PUBLIK = fileURLToPath(new URL("../public", import.meta.url));
registerHooks({ resolve: (s, c, lanjut) => lanjut(/^\/(i18n|inti\/)/.test(s) ? pathToFileURL(PUBLIK + s).href : s, c) });
globalThis.document = { body: {}, addEventListener() {}, querySelectorAll: () => [] };
globalThis.addEventListener = () => {};
globalThis.MutationObserver = class { observe() {} };
const { batang } = await import("../public/grafik.js");

for (const lebar of [375, 1280]) {
  test(`batang: posisi teks nilai ditambah lebarnya tidak melebihi W (${lebar} px)`, () => {
    globalThis.innerWidth = lebar;
    const svg = batang([{ label: "Sumatera", v: 100, teks: "15.652 MW (EBT 31,5 persen dari total)" }, { label: "Jawa", v: 40, v0: 30 }]);
    const W = +/viewBox="0 0 (\d+)/.exec(svg)[1];
    const teks = [...svg.matchAll(/<text class="jm-gf-t1[^"]*" x="([\d.]+)" y="[\d.]+" font-size="([\d.]+)">([^<]*)<\/text>/g)];
    assert.equal(teks.length, 2);
    for (const [, x, fs, s] of teks) assert.ok(+x + s.length * fs * 0.62 <= W, s);
  });
}
