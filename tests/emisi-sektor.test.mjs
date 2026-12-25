// Hitungan seksi "Emisi per sektor" profil provinsi: urutan, jumlah lima sektor, dan total yang lebih kecil dari jumlahnya.
import { registerHooks } from "node:module";
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
globalThis.document ??= { documentElement: { lang: "id", dataset: {} }, querySelectorAll: () => [], querySelector: () => null, addEventListener() {}, getElementById: () => null, createElement: () => ({ style: {}, dataset: {} }), head: { append() {} } };
globalThis.window ??= globalThis;
for (const k of ["MutationObserver", "IntersectionObserver", "ResizeObserver"]) globalThis[k] ??= class { observe() {} disconnect() {} };
globalThis.addEventListener ??= () => {};
globalThis.location ??= { hash: "", search: "", pathname: "/", href: "http://localhost/" };
globalThis.matchMedia ??= () => ({ matches: false, addEventListener() {} });
globalThis.fetch = async () => ({ ok: true, json: async () => ({}) });
registerHooks({ resolve: (s, c, n) => n(s.startsWith("/") && !s.includes("/public/") ? new URL("../public" + s, import.meta.url).href : s, c) });
const { hitungSektor } = await import("../public/wilayah_emisi_sektor.js");
const P = JSON.parse(readFileSync(new URL("../public/data/emisi_provinsi.json", import.meta.url), "utf8")).provinsi;

test("Jakarta: lima sektor terurut dan jumlahnya sama dengan kolom sumber", () => {
  const b = P.find((x) => x.kode === "31"), h = hitungSektor(b);
  assert.equal(h.baris.length, 5);
  assert.equal(h.jumlah, b.energi_tanpa_manufaktur_tco2e + b.manufaktur_tco2e_termasuk_proses);
  assert.ok(h.baris.every((x, i, a) => !i || a[i - 1].v >= x.v));
});
test("total bersih boleh lebih kecil dari jumlah sektor; nilai kosong tidak dihitung nol", () => {
  assert.ok(P.some((b) => hitungSektor(b).lain < 0));
  assert.deepEqual(hitungSektor({ listrik_tco2e: 5 }), { baris: [{ k: "listrik", v: 5 }], jumlah: 5, total: null, lain: null });
});
