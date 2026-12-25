// Kontrak denah hidup /alat-3d/denah/<id> (ALAT-3D.md): simpul dan alur konsisten, model dipakai ulang, anggaran 250 ribu segitiga dan 200 panggilan, gambar diam.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, statSync } from "node:fs";
import * as THREE from "../public/vendor/three/three.module.min.js";
import { buatBahan } from "../public/alat-3d/bahan.js";
import { susun, WARNA } from "../public/alat-3d/denah3d.js";

const PUB = new URL("../public/", import.meta.url).pathname;
const baca = (p) => JSON.parse(readFileSync(PUB + p, "utf8"));
const denah = baca("data/alat_denah.json").baris;
const alat = new Set(baca("data/alat.json").baris.map((a) => a.id));
const dwibahasa = (o, ket) => assert.ok(o?.id && o?.en, `${ket}: teks id dan en wajib`);

test("empat belas denah sesuai brief, teks antarmuka tiap jenis aliran ada di id dan en", () => {
  assert.deepEqual(denah.map((d) => d.id), ["plts-bess", "pltb", "pltp", "plta", "biogas", "plts-desa", "pusat-data", "plts-atap", "plts-terapung", "pltmh", "pltbm", "psel", "hidrogen", "arus-laut"]);
  for (const lang of ["id", "en", "zh"]) for (const j of Object.keys(WARNA)) assert.ok(baca(`i18n/${lang}.json`)["alat3d.d.jenis." + j], `${lang} ${j}`);
  const hex = readFileSync(PUB + "alat-3d/denah.js", "utf8");
  for (const [j, w] of Object.entries(WARNA)) assert.ok(hex.includes(`${j}: "#${w.toString(16).padStart(6, "0")}"`), `legenda ${j} sama dengan warna adegan`);
});

test("klik di denah tidak naik ke penangan katalog (tanda langkah aktif tetap menyala)", () => {
  assert.match(readFileSync(PUB + "alat-3d/denah.js", "utf8"), /e\.stopPropagation\(\)/);
});

test("denah dengan sorot tak dikenal ditolak", () => {
  const d = { id: "uji", simpul: [{ k: "a", bentuk: "meter", pos: [0, 0] }], alur: [], langkah: [{ sorot: "tidak-ada" }] };
  assert.throws(() => susun(THREE, buatBahan(THREE), d, {}), /sorot tak dikenal: tidak-ada/);
});

for (const d of denah) {
  test(`denah ${d.id}: simpul, alur, anggaran, dan gambar`, async () => {
    dwibahasa(d.nama, "nama"); dwibahasa(d.ringkas, "ringkas");
    const kunci = d.simpul.map((x) => x.k);
    assert.equal(new Set(kunci).size, kunci.length);
    const tiga = (o, ket) => assert.ok(o?.id && o?.en && o?.zh, `${ket}: teks id, en, zh wajib`);
    tiga(d.ubah, "ubah");
    assert.ok(d.langkah?.length >= 4 && d.langkah.length <= 6, `langkah ${d.langkah?.length}`);
    for (const l of d.langkah) { tiga(l.teks, "langkah"); assert.ok(kunci.includes(l.sorot), `sorot ${l.sorot}`); }
    const model = {};
    for (const x of d.simpul) {
      dwibahasa(x.ket, x.k);
      if (x.nama) dwibahasa(x.nama, x.k); else assert.ok(x.alat, `${x.k}: tanpa nama`);
      if (!x.alat) continue;
      assert.ok(alat.has(x.alat), x.alat);
      model[x.alat] = (await import(`../public/alat-3d/model/${x.alat}.js`)).buat;
    }
    const tahu = new Set([...kunci, ...Object.keys(d.titik ?? {})]);
    for (const a of d.alur) {
      assert.ok(tahu.has(a.dari) && tahu.has(a.ke), `${a.dari} ke ${a.ke}`);
      assert.ok(a.jenis in WARNA, a.jenis); dwibahasa(a.label, "label alur");
    }
    for (const k of kunci) assert.ok(d.alur.some((a) => a.dari === k || a.ke === k), `${k} tidak tersambung`);

    const { akar, bagian, gerak } = susun(THREE, buatBahan(THREE), d, model);
    assert.deepEqual(Object.keys(bagian), kunci);
    for (const o of Object.values(bagian)) assert.equal(o.parent, akar);
    gerak(12.3);
    let segitiga = 0, panggilan = 0;
    akar.traverse((o) => {
      if (!o.isMesh) return;
      const g = o.geometry;
      panggilan++; segitiga += ((g.index?.count ?? g.attributes.position.count) / 3) * (o.isInstancedMesh ? o.count : 1);
      assert.ok(g.attributes.position.array.every(Number.isFinite), "NaN di geometri");
      if (o.isInstancedMesh) assert.ok(o.instanceMatrix.array.every(Number.isFinite), "NaN di butir");
    });
    assert.ok(segitiga <= 250_000, `segitiga ${segitiga}`);
    assert.ok(panggilan <= 200, `panggilan ${panggilan}`);
    const f = `${PUB}alat-3d/gambar/denah/${d.id}.webp`;
    assert.ok(statSync(f).size <= 40 * 1024, `${statSync(f).size} B`);
  });
}
