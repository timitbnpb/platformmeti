// Paket strategi energi: katalog, jalan dengan data asli, dan syarat tiap bentuk.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { rumah, SEMUA } from "../public/inti/peta_situs.js";
import { hitung } from "../public/analisis/paket_strategi_energi.js";

const R = new URL("../public/", import.meta.url);
const baca = (f) => JSON.parse(fs.readFileSync(new URL("data/" + f, R)));
const K = baca("ruang_analisis_strategi_energi.json").baris;
const lain = fs.readdirSync(new URL("data/", R)).filter((f) => /^ruang_analisis.*\.json$/.test(f) && f !== "ruang_analisis_strategi_energi.json").flatMap((f) => baca(f).baris);
const jalankan = (id) => { const a = K.find((x) => x.id === id); return hitung[id](Object.fromEntries(a.sumber.map((f) => [f, baca(f)])), { kini: "2026-12-25" }); };
const tanpaNaN = (x, j) => {
  if (typeof x === "number") assert.ok(Number.isFinite(x), j);
  else if (x && typeof x === "object") for (const [k, v] of Object.entries(x)) tanpaNaN(v, `${j}.${k}`);
  else assert.notEqual(x, undefined, j);
};
const jml = (a) => a.reduce((s, x) => s + x, 0);
const dekat = (a, b) => assert.ok(Math.abs(a - b) < 0.01, `${a} != ${b}`);

test("katalog lengkap, unik, tiga bahasa, kamus dan tautan nyata", () => {
  assert.deepEqual(K.map((a) => a.id).toSorted(), Object.keys(hitung).toSorted());
  const kamus = ["id", "en", "zh"].map((b) => JSON.parse(fs.readFileSync(new URL(`i18n/${b}.json`, R))));
  for (const a of K) {
    assert.ok(a.id.startsWith("st-") && a.modul === "paket_strategi_energi", a.id);
    assert.ok(![...lain].some((x) => x.id === a.id || x.judul.id === a.judul.id), a.id);
    for (const k of ["judul", "tanya", "inti", "satuan", "metode"]) for (const b of ["id", "en", "zh"]) assert.ok(a[k]?.[b], `${a.id}.${k}.${b}`);
    for (const f of a.sumber) assert.ok(fs.existsSync(new URL("data/" + f, R)), f);
    for (const t of a.tautan) assert.ok(rumah(t) && SEMUA.some((x) => x.jalur === t), `${a.id}: ${t}`);
    const h = jalankan(a.id);
    tanpaNaN(h, a.id);
    assert.ok(Number.isFinite(h.ringkas.nilai) && h.baris.length >= 3 && h.baris.every((r) => r.label), a.id);
    for (const l of JSON.stringify(h).matchAll(/"k":"(ra\.st_energi\.[a-z_]+)"/g)) for (const d of kamus) assert.ok(d[l[1]], l[1]);
  }
});

test("mekko: total cocok dengan sumber provinsi", () => {
  const h = jalankan("st-pulau-teknologi");
  assert.ok(h.baris.length <= 8 && h.seri.length <= 6);
  dekat(jml(h.baris.flatMap((r) => h.seri.map((s) => r[s.k]))), jml(baca("banding_provinsi.json").baris.map((p) => p.ebt?.terpasang_mw ?? 0)));
});

test("jembatan: langkah berjumlah total akhir", () => {
  for (const id of ["st-jembatan-kapasitas", "st-jembatan-rencana"]) {
    const b = jalankan(id).baris;
    assert.ok(b.length <= 9 && b[0].total && b.at(-1).total, id);
    dekat(b[0].v + jml(b.slice(1, -1).map((r) => r.v)), b.at(-1).v);
    assert.ok(b.every((r) => r.v >= 0), id);
  }
  /* surya, hidro, bayu, panas bumi harus terbaca dari judul dokumen; sisanya kecil */
  const r = jalankan("st-jembatan-rencana").baris;
  assert.equal(r.length, 7);
  assert.ok(r.at(-2).v < 2000);
});

test("kipas, peringkat, wafel, kurung, panel", () => {
  const k = jalankan("st-kipas-bauran");
  assert.ok(k.baris[0].v === k.baris[0].tengah && k.baris[0].bawah === k.baris[0].atas);
  assert.ok(k.baris.every((r) => r.bawah <= r.tengah && r.tengah <= r.atas));
  assert.deepEqual(k.target.map((t) => [t.label, t.v]), [["2030", 19], ["2030", 23]]);
  const p = jalankan("st-peringkat-asean");
  assert.ok(p.seri.length === 10 && p.baris.every((r) => p.seri.every((s) => Number.isFinite(r[s.k]))));
  const w = jalankan("st-seratus-kwh");
  assert.ok(w.baris.length <= 6);
  dekat(jml(w.baris.map((r) => r.v)), 100);
  const s = jalankan("st-surya-kurung");
  assert.ok(s.kurung && s.baris[0].v > 0);
  assert.ok(jalankan("st-kapasitas-teknologi").skalaSendiri);
});
