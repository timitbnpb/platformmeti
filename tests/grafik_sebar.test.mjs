/* sebar() dan gantt() grafik.js, dumbbell desa, dengan data nyata dan masukan salah. */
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
globalThis.innerWidth = 375;
const { sebar, gantt, titikDesa, barisMandiri, median } = await import("../public/grafik.js");
const baca = (n) => JSON.parse(readFileSync(new URL(`../public/data/${n}.json`, import.meta.url), "utf8"));
const hitung = (s, re) => (s.match(re) ?? []).length;

test("sebar desa: 37 titik bertooltip, satu provinsi tanpa data disebut", () => {
  const prov = baca("desa_akses").provinsi, h = titikDesa(prov);
  assert.equal(h.titik.length, 37);
  assert.deepEqual(h.kosong, ["DKI Jakarta"]);
  assert.equal(h.medX, median(h.titik.map((p) => p.x)));
  const s = sebar(h.titik);
  assert.equal(hitung(s, /<circle [^>]*><title>/g), 37);
  assert.equal(hitung(s, /<text class="jm-gf-t1"/g), 6);
});

test("sebar menolak angka kosong, NaN, negatif", () => {
  assert.equal(sebar([{ label: "a", x: null, y: 1 }, { label: "b", x: NaN, y: 2 }, { label: "c", x: -1, y: 2 }]), "");
  assert.equal(median([]), null);
});

test("dumbbell desa: 36 dari 37 provinsi, urut selisih", () => {
  const h = barisMandiri(baca("desa_energi").baris);
  assert.equal(h.rows.length, 36);
  assert.equal(h.kosong.length, 1);
  assert.ok(h.rows.every((r, i) => !i || r.beda > h.rows[i - 1].beda || (r.beda === h.rows[i - 1].beda && r.b - r.a <= h.rows[i - 1].b - h.rows[i - 1].a)));
  assert.deepEqual(h.rows.filter((r) => r.beda).map((r) => r.label).sort(), ["Papua", "Papua Barat", "Papua Pegunungan", "Papua Selatan", "Papua Tengah", "Sumatera Utara"]);
  assert.ok(h.rows.every((r) => r.a >= 0 && r.a <= 100 && r.b >= 0 && r.b <= 100));
  assert.deepEqual(barisMandiri([{ provinsi: "x", mandiri: 1 }]).kosong, ["x"]);
});

test("gantt: satu <title> per rentang, rentang tanpa mulai atau di luar jendela dibuang", () => {
  const s = gantt([{ label: "A", rentang: [{ mulai: 2020, selesai: 2022 }, { mulai: 2023, selesai: null }] }, { label: "B", rentang: [{ mulai: NaN, selesai: 2022 }] }, { label: "C", rentang: [{ mulai: 2000, selesai: 2001 }] }], { dari: 2019, sampai: 2027 });
  assert.equal(hitung(s, /<path [^>]*><title>/g), 2);
  assert.ok(!s.includes(">B<") && !s.includes(">C<"));
  assert.equal(gantt([], { dari: 2019, sampai: 2027 }), "");
  assert.equal(gantt([{ label: "A", rentang: [{ mulai: 2020 }] }], { dari: 2027, sampai: 2019 }), "");
});
