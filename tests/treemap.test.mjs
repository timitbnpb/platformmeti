/* GM-18 susun treemap (grafik.js) dan GM-19 hitungan kematangan (tek_kematangan.js), data nyata. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import { pathToFileURL, fileURLToPath } from "node:url";

const PUBLIK = fileURLToPath(new URL("../public", import.meta.url));
registerHooks({ resolve: (s, c, lanjut) => lanjut(/^\/(i18n|inti\/)/.test(s) ? pathToFileURL(PUBLIK + s).href : s, c) });
/* grafik.js menarik tip_grafik.js yang memasang pendengar dokumen: tiruan sekecil mungkin */
globalThis.document = { body: {}, addEventListener() {}, querySelectorAll: () => [] };
globalThis.addEventListener = () => {};
globalThis.MutationObserver = class { observe() {} };
globalThis.innerWidth = 1280;
const { susunTreemap, treemap, itemKapasitas } = await import("../public/grafik.js");
const { kematangan, TAHAP } = await import("../public/tek_kematangan.js");
const baca = (n) => JSON.parse(readFileSync(new URL(`../public/data/${n}.json`, import.meta.url), "utf8"));

test("treemap wilayah: luas sebanding nilai, mengisi bidang, tanpa tumpang tindih", () => {
  const items = baca("wilayah").baris.map((p) => ({ label: p.nama, v: p.terpasang_mw?.nilai }));
  const W = 680, H = 360, k = susunTreemap(items, W, H), total = k.reduce((a, x) => a + x.v, 0);
  assert.equal(k.length, items.filter((x) => x.v > 0).length);
  for (const x of k) {
    assert.ok(Math.abs(x.w * x.h - (x.v / total) * W * H) < 1e-6, x.label);
    assert.ok(x.x >= -1e-6 && x.y >= -1e-6 && x.x + x.w <= W + 1e-6 && x.y + x.h <= H + 1e-6, x.label);
  }
  for (let i = 0; i < k.length; i++) for (let j = i + 1; j < k.length; j++) {
    const a = k[i], b = k[j];
    assert.ok(Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x) < 1e-6 || Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y) < 1e-6, `${a.label} menimpa ${b.label}`);
  }
});

test("treemap menolak nilai kosong, nol, negatif, NaN, dan bidang nol", () => {
  assert.deepEqual(susunTreemap([{ v: null }, { v: 0 }, { v: -3 }, { v: NaN }, { v: "5" }], 100, 100), []);
  assert.deepEqual(susunTreemap([{ v: 1 }], 0, 100), []);
  assert.deepEqual(susunTreemap([{ v: 1 }], 10, 20), [{ v: 1, x: 0, y: 0, w: 10, h: 20 }]);
});

test("kematangan: tiap butir terhitung sekali, tahap = status paling maju, tertunda tanpa tahap", () => {
  const baris = baca("energi_baru").baris, H = kematangan(baris);
  assert.equal(H.reduce((a, r) => a + r.butir, 0), baris.length);
  for (const r of H) {
    const milik = baris.filter((b) => b.bagian === r.bagian);
    assert.equal(r.tahap, milik.some((b) => TAHAP.includes(b.status)) ? Math.max(...milik.map((b) => TAHAP.indexOf(b.status))) : null);
    assert.ok(r.proyek <= r.butir);
  }
  assert.equal(H.find((r) => r.bagian === "dme").tahap, null);
  assert.deepEqual(kematangan(null), []);
  assert.deepEqual(kematangan([{ status: "beroperasi" }, null]), []);
});

test("treemap kapasitas per teknologi: jumlah sama dengan wilayah.json, petak bertautan provinsi, nol tidak digambar", () => {
  const baris = baca("wilayah").baris;
  for (const tek of ["", "hidro", "panas-bumi", "surya", "bayu", "bioenergi"]) {
    const items = itemKapasitas(baris, tek), harap = baris.reduce((a, p) => a + ((tek ? p.per_teknologi_mw[tek] : p.terpasang_mw?.nilai) || 0), 0);
    assert.ok(Math.abs(items.reduce((a, x) => a + x.v, 0) - harap) < 1e-6, tek);
    assert.ok(items.every((x) => x.v > 0 && x.href === `/wilayah/${x.kode}`), tek);
    const svg = treemap(items);
    assert.equal((svg.match(/<a href="\/wilayah\/\d+"/g) ?? []).length, items.length, tek);
    assert.equal((svg.match(/<title>/g) ?? []).length, items.length, tek);
    assert.match(svg, /role="group"/);
    assert.doesNotMatch(svg, /<rect/); // tip_grafik membandingkan sisi rect: petak harus path
  }
  assert.deepEqual(itemKapasitas(null), []);
});

test("treemap menolak href berbahaya", () => {
  for (const href of ["javascript:alert(1)", "//jahat.example", undefined]) assert.doesNotMatch(treemap([{ label: "a", v: 1, href }]), /<a /);
});
