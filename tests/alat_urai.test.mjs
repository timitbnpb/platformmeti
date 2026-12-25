/* Urai 3D: tiap jenis pembangkit dan denah punya jarak urai yang nyata, dan pembungkus terangkat dari isinya. */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import * as THREE from "../public/vendor/three/three.module.min.js";
import { uraiOtomatis } from "../public/alat-3d/urai.js";

const kotak = (x, y, z, s) => new THREE.Box3(new THREE.Vector3(x - s, y, z - s), new THREE.Vector3(x + s, y + 2 * s, z + s));

test("pembungkus terangkat di atas isinya, bagian di pinggir menjauh dari pusat", () => {
  const { geser } = uraiOtomatis(THREE, { gedung: kotak(0, 0, 0, 3), teras: kotak(0, 1, 0, 0.5), trafo: kotak(9, 0, 0, 1) });
  assert.ok(geser.gedung[1] >= 2 + geser.teras[1], "alas gedung harus di atas puncak teras");
  assert.ok(geser.trafo[0] > 0 && geser.gedung[0] < 0);
  for (const v of Object.values(geser)) assert.ok(v[1] >= 0, "tidak ada yang turun ke bawah lantai");
});

test("kotak kosong dilewati, bukan jadi NaN", () => {
  const { geser } = uraiOtomatis(THREE, { a: kotak(0, 0, 0, 1), kosong: new THREE.Box3() });
  assert.deepEqual(Object.keys(geser), ["a"]);
  assert.ok(geser.a.every(Number.isFinite));
});

test("tiga layar 3D menyediakan penggeser urai tanpa syarat", () => {
  for (const f of ["alat-3d.js", "jenis-pembangkit.js", "alat-3d/denah.js"]) {
    const s = fs.readFileSync(new URL("../public/" + f, import.meta.url), "utf8");
    assert.match(s, /^\s*<label class="alat-urai">/m, f);
  }
});
