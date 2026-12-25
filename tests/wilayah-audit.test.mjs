// Perbaikan audit wilayah: emisi pesisir, klaim lahan hanya titik persis, PVOUT kabupaten, identitas BPS, titik impas solar, dan matriks tumpang tindih.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { provinsiTitik, emisiProvinsi, terapkanBps } from "../scripts/pipa/potret_wilayah.mjs";
import { bisaDinilai } from "../scripts/pipa/klaim_lahan.mjs";
import { komponen, hemat, hargaImpas } from "../public/radar_rumus.js";

const j = (f) => JSON.parse(readFileSync(new URL("../" + f, import.meta.url), "utf8"));
const kotak = (kode, x0) => ({ properties: { kode }, geometry: { type: "Polygon", coordinates: [[[x0, 0], [x0 + 1, 0], [x0 + 1, 1], [x0, 1], [x0, 0]]] } });

test("titik pesisir masuk provinsi terdekat; titik jauh di laut ditolak", () => {
  const geo = [kotak("1", 100), kotak("2", 105)];
  assert.equal(provinsiTitik(100.5, 0.5, geo), "1");
  assert.equal(provinsiTitik(101.02, 0.5, geo), "1");
  assert.equal(provinsiTitik(102.5, 0.5, geo), null);
  assert.equal(emisiProvinsi([{ lng: 102.5, lat: 0.5, emisi_tco2e: 9 }], geo).size, 0);
});
test("semua pembangkit karbon.json masuk tepat satu provinsi", () => {
  const n = j("public/data/karbon.json").baris.filter((x) => x.kelompok === "pembangkit" && x.lat != null).length;
  assert.equal(j("public/data/emisi_peringkat.json").baris.reduce((a, b) => a + b.jumlah, 0), n);
});
test("proyek berpresisi kabupaten tidak diberi klaim tumpang tindih", () => {
  assert.equal(bisaDinilai({ presisi: "kabupaten" }), false);
  const K = j("public/data/klaim_lahan.json"), presisi = new Map(j("public/data/proyek_terpadu.json").baris.map((b) => [b.id, b.presisi]));
  for (const p of K.proyek.filter((x) => x.jenis === "ebt")) {
    if (p.tak_dinilai) assert.deepEqual(p.hit, {}, p.nama);
    else assert.equal(presisi.get(p.id), "titik_persis", p.nama);
  }
  assert.equal(K.proyek.filter((x) => x.tak_dinilai).length, K.ebt_tak_dinilai);
});
test("PVOUT kabupaten menggantikan PVOUT provinsi", () => {
  const pn = { pvout: 0.2, celah: {} };
  assert.equal(komponen("semua", pn, { pvout: 0.9 }).pvout, 0.9);
  assert.equal(komponen("semua", pn, null).pvout, 0.2);
});
test("identitas dan penerangan wilayah.json sama dengan tabel BPS; baris tanpa data BPS ditolak", () => {
  const W = j("public/data/wilayah.json").baris, B = j("data/wilayah_bps.json");
  for (const b of W) {
    assert.equal(b.identitas.penduduk, B.baris[b.kode].penduduk, b.nama);
    assert.equal(b.penerangan.tanpa, B.baris[b.kode].rt_tanpa_listrik, b.nama);
    assert.doesNotMatch(b.identitas.pdrb.url, /wikipedia/);
  }
  assert.throws(() => terapkanBps([{ kode: "00", identitas: {} }], B), /tanpa baris BPS/);
});
test("titik impas: hemat bersih nol di harga impas, rugi di bawahnya", () => {
  const h = (hargaL) => hemat({ pltdGwh: 100, s: 0.5, hargaL }).bersih_miliar;
  assert.ok(Math.abs(h(hargaImpas())) < 1e-9);
  assert.ok(h(hargaImpas() - 100) < 0 && h(hargaImpas() + 100) > 0);
});
test("teks_wilayah: kunci id dan en sama", () => {
  const t = j("public/data/teks_wilayah.json");
  assert.deepEqual(Object.keys(t.id).sort(), Object.keys(t.en).sort());
  assert.doesNotMatch(JSON.stringify(t), /\u2014/);
});
