// Figur dari laporan lembaga: katalog lengkap tiga bahasa, menyebut laporan dan halamannya, bentuk data sah, angka platform disisipkan hidup.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { rumah } from "../public/inti/peta_situs.js";
import { hitung, sisipkan } from "../public/analisis/paket_laporan.js";

const R = new URL("../public/", import.meta.url), D = new URL("data/", R);
const baca = (f) => JSON.parse(fs.readFileSync(new URL(f, D)));
const KEL = fs.readdirSync(D).filter((f) => /^ruang_analisis_laporan_.+\.json$/.test(f)).map((f) => f.slice(23, -5));
const AK = baca("angka_kunci.json"), DOK = new Set(fs.existsSync(new URL("pustaka_laporan.json", D)) ? baca("pustaka_laporan.json").dokumen.map((d) => d.id) : []);
const num = Number.isFinite, tiga = (x, j) => { for (const l of ["id", "en", "zh"]) assert.ok(typeof x?.[l] === "string" && x[l].trim(), `${j}.${l}`); };
const label = (x, j) => (typeof x === "string" ? assert.ok(x && !/[a-z]{4,} (dan|di|dari|yang|untuk) /i.test(x), `${j}: kalimat Indonesia tanpa terjemahan: ${x}`) : tiga(x, j));
const seri = (h, j, maks) => { assert.ok(h.seri?.length && h.seri.length <= maks, `${j}: seri`); for (const s of h.seri) label(s.nama, j); for (const r of h.baris) assert.ok(h.seri.some((s) => num(r[s.k])), `${j}: baris kosong`); for (const r of h.baris) for (const s of h.seri) assert.ok(r[s.k] == null || num(r[s.k]), `${j}.${s.k}`); };
const CEK = {
  batang: (h, j) => h.baris.forEach((r) => assert.ok(num(r.v), j)), kolom: (h, j) => h.baris.forEach((r) => assert.ok(num(r.v), j)),
  tumpuk: (h, j) => { seri(h, j, 7); h.baris.forEach((r) => h.seri.forEach((s) => assert.ok((r[s.k] ?? 0) >= 0, j))); }, garis: (h, j) => seri(h, j, 6), panel: (h, j) => seri(h, j, 9),
  peringkat: (h, j) => { seri(h, j, 10); assert.ok(h.baris.length >= 2, j); }, mekko: (h, j) => { seri(h, j, 6); assert.ok(h.baris.length <= 8, j); },
  dumbbell: (h, j) => { label(h.kepA, j); label(h.kepB, j); h.baris.forEach((r) => assert.ok(num(r.a) && num(r.b), j)); },
  rentang: (h, j) => h.baris.forEach((r) => assert.ok(r.a <= r.b && (r.t == null || (r.t >= r.a && r.t <= r.b)), j)),
  tabel: (h, j) => { assert.ok(h.kolom?.length && h.kolom.length <= 6, j); h.kolom.forEach((k) => label(k.judul, j)); h.baris.forEach((r) => assert.ok(num(r[h.kolom[0].k]), `${j}: kolom pertama wajib angka`)); },
  jembatan: (h, j) => { assert.ok(h.baris.length <= 9 && h.baris[0].total && h.baris.at(-1).total, j); const n = h.baris.slice(1, -1).reduce((x, r) => x + r.v, h.baris[0].v), z = h.baris.at(-1).v; assert.ok(Math.abs(n - z) <= Math.max(1, Math.abs(z) * 0.01), `${j}: langkah ${n} bukan ${z}`); },
  biaya: (h, j) => h.baris.forEach((r) => assert.ok(r.lebar > 0 && num(r.v), j)), gelembung: (h, j) => { assert.ok(h.sumbu?.x && h.sumbu.y && h.sumbu.r, j); h.baris.forEach((r) => assert.ok(num(r.x) && num(r.y) && r.r >= 0, j)); },
  harvey: (h, j) => { assert.equal(h.skala?.length, 2, j); h.baris.forEach((r) => assert.ok(r.kolom && (r.v == null || (r.v >= 0 && r.v <= 4)), j)); },
  aliran: (h, j) => h.baris.forEach((r) => assert.ok(r.v > 0 && r.dari && r.ke && num(r.lapis ?? 0), j)),
  susut: (h, j) => { for (const k of ["a", "b"]) assert.ok(Math.abs(h.baris.reduce((x, r) => x + r[k], 0) - 100) < 1.5, j); },
  linimasa: (h, j) => h.baris.forEach((r) => assert.ok(num(r.v) && r.titik.length && r.titik.every((q) => num(q.x)), j)),
  wafel: (h, j) => { assert.ok(h.baris.length >= 2 && h.baris.length <= 6, j); h.baris.forEach((r) => assert.ok(r.v > 0, j)); },
};

test("id unik lintas katalog, paling banyak 14 figur per laporan", () => {
  const id = fs.readdirSync(D).filter((f) => /^ruang_analisis.*\.json$/.test(f)).flatMap((f) => baca(f).baris.map((b) => b.id));
  assert.equal(new Set(id).size, id.length, id.filter((x, i) => id.indexOf(x) !== i).join());
  const per = Map.groupBy(KEL.flatMap((k) => baca(`ruang_analisis_laporan_${k}.json`).baris), (a) => a.laporan);
  for (const [l, a] of per) assert.ok(a.length <= 14, `${l}: ${a.length}`);
});
for (const k of KEL) test(`figur laporan: ${k}`, () => {
  const K = baca(`ruang_analisis_laporan_${k}.json`).baris, F = baca(`figur_laporan_${k}.json`).figur;
  assert.deepEqual(K.map((a) => a.id).toSorted(), Object.keys(F).toSorted());
  for (const a of K) {
    const j = a.id;
    assert.match(j, /^lp-[a-z0-9-]+$/); assert.ok(CEK[a.bentuk], j); assert.equal(a.modul, "paket_laporan", j);
    assert.ok(["teknologi", "wilayah", "proyek", "kebijakan", "pelaku", "data"].includes(a.grup), j); assert.equal(a.bukti, "kajian", j);
    for (const x of ["judul", "tanya", "inti", "satuan", "metode"]) tiga(a[x], `${j}.${x}`);
    if (a.satuanNilai) tiga(a.satuanNilai, j);
    assert.doesNotMatch(JSON.stringify([a, F[j]]), /[—–·]|\bEBE?T\b|\p{Extended_Pictographic}/u, j);
    assert.ok(a.laporan && Number.isInteger(a.hlm) && a.hlm > 0, j); if (DOK.size) assert.ok(DOK.has(a.laporan), `${j}: ${a.laporan} tidak ada di pustaka`);
    assert.ok(a.sumber.includes(`figur_laporan_${k}.json`) && a.sumber.every((f) => fs.existsSync(new URL(f, D))), j);
    for (const h of a.tautan) assert.equal(rumah(h)?.jalur, h, j);
    if (F[j].kita) { assert.ok(a.sumber.includes("angka_kunci.json") && AK.angka.some((x) => x.id === F[j].kita.id), `${j}: kita`); tiga(F[j].kita.label, j); }
    const h = hitung[j](Object.fromEntries(a.sumber.map((f) => [f, baca(f)])), { kini: "2026-12-25" });
    assert.ok(num(h.ringkas.nilai) && h.baris.length >= 2 && h.baris.length <= 40, j);
    h.baris.forEach((r, i) => label(r.label, `${j}[${i}]`));
    CEK[a.bentuk](h, j);
  }
});
test("angka platform mengikuti angka utama", () => {
  const f = { baris: [{ label: "a", v: 1 }], ringkas: { nilai: 1 } }, ak = { angka: [{ id: "x", nilai: 2000 }] }, l = { id: "i", en: "e", zh: "z" };
  assert.equal(sisipkan(f, { id: "x", label: l, faktor: 0.001 }, ak).baris.at(-1).v, 2);
  assert.equal(sisipkan(f, { id: "x", label: l, sebagai: "ref" }, ak).ref, 2000);
  assert.deepEqual(sisipkan(f, { id: "tiada", label: l }, ak), f);
});
