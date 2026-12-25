// Model 3D per jenis pembangkit (/jenis-pembangkit): anggaran, kesesuaian kunci bagian dengan datanya, dan data yang bersumber.
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { register } from "node:module";

register("data:text/javascript," + encodeURIComponent(`export async function resolve(s, c, n) { return s.startsWith("/") && !s.startsWith("/Users") && !s.startsWith("/home") ? n(new URL("../public" + s, ${JSON.stringify(import.meta.url)}).href, c) : n(s, c); }`));
const THREE = await import("../public/vendor/three/three.module.min.js");
const { buatBahan } = await import("../public/alat-3d/bahan.js");
const KELUARGA = ["gas", "angin", "surya", "nuklir"], M = {};
for (const k of KELUARGA) M[k] = (await import(`../public/alat-3d/jenis/${k}.js`)).JENIS;
const url = new URL("../public/data/jenis_pembangkit.json", import.meta.url), D = existsSync(url) ? JSON.parse(readFileSync(url, "utf8")) : null;

for (const k of KELUARGA) for (const [id, buat] of Object.entries(M[k])) test(`model ${id}: anggaran, alas di tanah, bagian urai ada, aliran bergerak`, () => {
  const { akar, bagian, urai, gerak } = buat(THREE, buatBahan(THREE));
  let segitiga = 0, panggilan = 0, rusak = 0;
  akar.traverse((o) => { if (!o.isMesh) return; panggilan++; const g = o.geometry, p = g.attributes.position; segitiga += ((g.index?.count ?? p.count) / 3) * (o.isInstancedMesh ? o.count : 1); for (const v of p.array) if (!Number.isFinite(v)) rusak++; });
  assert.equal(rusak, 0); assert.ok(segitiga <= 60000, `${segitiga} segitiga`); assert.ok(panggilan <= 60, `${panggilan} panggilan`);
  const kotak = new THREE.Box3().setFromObject(akar); assert.ok(kotak.min.y > -0.35 && kotak.min.y < 0.3, `alas ${kotak.min.y}`);
  for (const u of Object.keys(urai)) assert.ok(u in bagian, u);
  assert.doesNotThrow(() => gerak(3.7));
});

test("data: tiap model punya isinya dan sebaliknya, bagian sama, dan tiap angka bersumber", { skip: !D && "data belum dipasang" }, () => {
  for (const f of D.keluarga) {
    assert.deepEqual(f.jenis.map((j) => j.id), Object.keys(M[f.id]), f.id);
    for (const j of f.jenis) {
      const { bagian } = M[f.id][j.id](THREE, buatBahan(THREE)), punya = Object.keys(bagian).sort();
      assert.deepEqual(j.bagian.map((x) => x.k).sort(), punya, j.id);
      for (const l of j.langkah) { assert.ok(l.sorot.length, j.id); for (const s of l.sorot) assert.ok(punya.includes(s), `${j.id}: ${s}`); }
      for (const a of [j.angka, j.nyata].flat().filter(Boolean)) assert.ok(a.sumber.length && a.sumber.every((s) => D.sumber[s]), `${j.id} angka tanpa sumber`);
      for (const b of ["id", "en"]) for (const t of [j.nama, j.ringkas, ...j.unggul, ...j.kurang, j.cocok]) assert.ok(t[b], `${j.id} ${b}`);
    }
  }
  for (const s of Object.values(D.sumber)) assert.match(s.url, /^https:\/\//);
});
