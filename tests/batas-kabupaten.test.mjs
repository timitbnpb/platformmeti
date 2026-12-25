// Batas kabupaten/kota: lengkap 514, tetangga berbagi garis yang sama, dan titik pusat jatuh di kabupatennya.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { sederhanakan, tepi, petakDari, kunci } from "../scripts/pipa/batas_kabupaten.mjs";
import { dalamGeometri } from "../public/inti/geo_titik.js";
const J = (p) => JSON.parse(readFileSync(new URL("../public/" + p, import.meta.url), "utf8"));
const radar = J("data/radar_kabupaten.json").baris, titik = J("data/radar_titik.json"), jalur = J("geo/kabupaten_jalur.json");
const semua = readdirSync(new URL("../public/geo/kab/", import.meta.url)).flatMap((f) => J("geo/kab/" + f).kab.map((k) => ({ ...k, prov: f.slice(0, -5) })));

test("tiap kabupaten/kota di Radar punya poligon di berkas provinsinya dan jalur di peta", () => {
  assert.equal(radar.length, 514);
  assert.deepEqual(semua.map((k) => k.kode + k.prov).sort(), radar.map((b) => b.kode + b.prov).sort());
  assert.deepEqual(radar.filter((b) => !/^M[\d. L-]+/.test(jalur.jalur[b.kode] || "") && !jalur.kecil.includes(b.kode)).map((b) => b.kode), []); // kota kecil digambar titik
  assert.equal(Object.keys(jalur.provinsi).length, 38);
  assert.match(jalur.sumber.lisensi, /CC BY 3\.0 IGO/);
});
test("titik kota-kota yang dikenal jatuh di kabupaten yang benar, laut lepas tidak", () => {
  const di = (lat, lng) => semua.filter((k) => dalamGeometri(lng, lat, { type: "MultiPolygon", coordinates: k.poli })).map((k) => radar.find((b) => b.kode === k.kode).nama.toUpperCase());
  for (const [lat, lng, nama] of [[-6.9147, 107.6098, "KOTA BANDUNG"], [-7.7956, 110.3695, "KOTA YOGYAKARTA"], [3.5952, 98.6722, "KOTA MEDAN"], [-7.2106, 107.9067, "KABUPATEN GARUT"], [-4.0797, 138.9508, "KABUPATEN JAYAWIJAYA"]]) {
    const d = di(lat, lng); assert.equal(d.length, 1, nama); assert.equal(kunci(d[0]), kunci(nama));
  }
  assert.deepEqual(di(-9.5, 105), []);
});
test("dua petak bertetangga tetap berbagi garis sesudah disederhanakan; garis dalam hilang dari tepi gabungan", () => {
  const tengah = Array.from({ length: 21 }, (_, i) => [1 + (i % 2) * 0.001 + (i === 10 ? 0.3 : 0), i / 10]);
  const kiri = [[0, 0], ...tengah, [0, 2], [0, 0]], kanan = [[2, 0], [2, 2], ...tengah.toReversed(), [2, 0]];
  const [a, b] = sederhanakan([{ kode: "a", poli: [[kiri]] }, { kode: "b", poli: [[kanan]] }], 0.05, 0);
  const dalam = (p) => [...new Set(p.poli[0][0].filter(([x]) => x > 0.5 && x < 1.5).map(String))].sort();
  assert.deepEqual(dalam(a), dalam(b)); assert.ok(dalam(a).length < 10);
  assert.ok(!tepi([a, b]).flat(2).some(([x, y]) => x > 1.2 && x < 1.5 && y > 0.5 && y < 1.5));
});
test("nama yang tidak dikenal dilaporkan, bukan dipaksakan", () => {
  const f = (n) => ({ properties: { shapeName: n }, geometry: { type: "Polygon", coordinates: [] } });
  const { petak, lain } = petakDari({ features: [f("Aceh Barat"), f("Danau Toba")] }, [["1105", "11", "KABUPATEN ACEH BARAT"]]);
  assert.deepEqual([petak.map((p) => p.kode), lain], [["1105"], ["Danau Toba"]]);
});
