// Paket strategi_proyek: katalog, lalu syarat tiap bentuk dengan data asli.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { rumah } from "../public/inti/peta_situs.js";
import { kanonik } from "../public/inti/agregat_proyek.js";
import { hitung } from "../public/analisis/paket_strategi_proyek.js";

const R = new URL("../public/", import.meta.url);
const baca = (f) => JSON.parse(fs.readFileSync(new URL(f, R)));
const K = baca("data/ruang_analisis_strategi_proyek.json").baris;
const lain = fs.readdirSync(new URL("data/", R)).filter((f) => /^ruang_analisis.*\.json$/.test(f) && !f.includes("strategi_proyek")).flatMap((f) => baca("data/" + f).baris);
const kamus = Object.fromEntries(["id", "en", "zh"].map((l) => [l, baca(`i18n/${l}.json`)]));
const H = Object.fromEntries(K.map((a) => [a.id, hitung[a.id](Object.fromEntries(a.sumber.map((f) => [f, baca("data/" + f)])), { kini: "2026-12-25" })]));
const jml = (a, f) => a.reduce((s, x) => s + f(x), 0);
const dekat = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, `${a} != ${b}`);
const periksa = (x, j) => {
  if (typeof x === "number") assert.ok(Number.isFinite(x), j);
  else if (x && typeof x === "object") {
    if (x.k && String(x.k).startsWith("ra.")) for (const l in kamus) assert.ok(kamus[l][x.k], `${l}: ${x.k}`);
    for (const [k, v] of Object.entries(x)) periksa(v, `${j}.${k}`);
  } else assert.notEqual(x, undefined, j);
};
const hidup = kanonik(baca("data/proyek_terpadu.json")).filter((x) => x.status !== "dibatalkan" && x.mw > 0);
const total = jml(hidup, (x) => x.mw);

test("katalog: id dan judul unik, lengkap, sumber dan tautan nyata", () => {
  assert.deepEqual(K.map((a) => a.id).toSorted(), Object.keys(hitung).toSorted());
  for (const a of K) {
    assert.ok(a.id.startsWith("st-") && a.modul === "paket_strategi_proyek", a.id);
    assert.equal([...K, ...lain].filter((b) => b.id === a.id || b.judul.id === a.judul.id).length, 1, a.id);
    for (const f of ["judul", "tanya", "inti", "satuan", "metode"]) for (const l of ["id", "en", "zh"]) assert.ok(a[f][l], `${a.id}.${f}.${l}`);
    assert.doesNotMatch(JSON.stringify(a), /[\u2014\u2013\u00b7]|\bEBET\b|\.json"[^\]]*"judul|\p{Extended_Pictographic}/u, a.id);
    for (const f of a.sumber) assert.ok(fs.existsSync(new URL("data/" + f, R)), f);
    for (const j of a.tautan) assert.equal(rumah(j)?.jalur, j, `${a.id}: ${j}`);
  }
});

test("data asli: tanpa NaN, minimal 3 baris, kunci kamus ada", () => {
  for (const a of K) { periksa(H[a.id], a.id); assert.ok(H[a.id].baris.length >= 3 && Number.isFinite(H[a.id].ringkas.nilai), a.id); }
});

test("gelembung: x di atas 0 bila log, pemekaran tanpa angka dilewati, pangsa 100", () => {
  const p = H["st-provinsi-kuadran"], t = H["st-teknologi-kuadran"];
  assert.ok(p.logX && p.baris.every((r) => r.x > 0 && r.y >= 0 && r.r >= 0 && r.kel < 4));
  assert.equal(p.baris.length, 34);
  /* Kaltim: bioenergi tanpa angka potensi tidak boleh masuk pembilang */
  const kt = baca("data/peluang.json").baris.find((x) => x.kode === "64"), c = ["surya", "bayu", "panas_bumi"];
  dekat(p.baris.find((r) => r.label === kt.nama).y, (jml(c, (t) => kt.terpasang[t].mw) / jml(c, (t) => kt.potensi[t].mw)) * 100);
  assert.ok(Math.abs(jml(t.baris, (r) => r.x) - 100) < 0.01); /* total IRENA dibulatkan */
});

test("susut: tiap sisi 100 persen; MW proyek cocok dengan sumber", () => {
  for (const id of ["st-susut-proyek", "st-susut-pengembang"]) for (const s of ["a", "b"]) dekat(jml(H[id].baris, (r) => r[s]), 100);
  dekat(jml(H["st-susut-proyek"].baris, (r) => r.mw), total);
  dekat(jml(H["st-susut-pengembang"].baris, (r) => r.mw), jml(hidup.filter((x) => x.pemilik?.nama), (x) => x.mw));
});

test("linimasa: 10 provinsi urut, titik mulai tahun ini, nilai = jumlah titik", () => {
  const h = H["st-linimasa-provinsi"];
  assert.equal(h.baris.length, 10);
  for (const r of h.baris) { dekat(r.v, jml(r.titik, (q) => q.r)); assert.ok(r.titik.every((q) => q.x >= 2026 && h.kelompok.some((g) => g.w === q.k))); }
});

test("mekko dan aliran: total cocok dengan sumber, maks 8 simpul", () => {
  const m = H["st-mekko-tahap"], a = H["st-aliran-pulau"];
  assert.ok(m.baris.length <= 8 && m.seri.length <= 6);
  dekat(jml(m.baris, (r) => jml(m.seri, (s) => r[s.k] ?? 0)), total);
  for (const l of [0, 1]) dekat(jml(a.baris.filter((r) => r.lapis === l), (r) => r.v), total / 1000);
  for (const [l, sisi] of [[0, "dari"], [0, "ke"], [1, "ke"]]) assert.ok(new Set(a.baris.filter((r) => r.lapis === l).map((r) => JSON.stringify(r[sisi]))).size <= 8);
});

test("harvey 0 sampai 4; jembatan: langkah berjumlah total akhir, himpunan sepadan", () => {
  assert.ok(H["st-harvey-siap"].baris.every((r) => Number.isInteger(r.v) && r.v >= 0 && r.v <= 4));
  const b = H["st-jembatan-ruptl"].baris;
  assert.ok(b.length <= 9 && b[0].total && b.at(-1).total && b.at(-1).v > 0 && b.slice(1, -1).every((r) => r.v <= 0));
  dekat(jml(b.slice(0, -1), (r) => r.v), b.at(-1).v);
});
