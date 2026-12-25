// Mesin /hitung: bagian murni (nalar.js), daftar alat, pandu, dan teks bersama.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { TAHAP, buatD, periksa, batasLayak, urutkan } from "../public/hitung/nalar.js";

const P = new URL("../public/", import.meta.url);
const baca = (f) => readFileSync(new URL(f, P), "utf8");
const umum = JSON.parse(baca("data/hitung/_umum.json"));
const sumberGaleri = baca("hitung.js");
const literal = (nama) => Function("return " + sumberGaleri.match(new RegExp(`const ${nama} = (\\[[\\s\\S]*?\\]);`))[1])();
const ALAT = literal("ALAT"), SIAPA = literal("SIAPA"), TUJUAN = literal("TUJUAN");

test("21 alat bernama dan beringkasan dwibahasa; ikon ada; tiap modul alat terdaftar", () => {
  const svg = baca("img/ikon.svg");
  assert.equal(new Set(ALAT.map((a) => a.id)).size, 21);
  for (const a of ALAT) {
    for (const b of ["id", "en"]) for (const k of ["nama", "ringkas"]) assert.ok(umum[b][`alat.${a.id}.${k}`], `${b} ${a.id}.${k}`);
    assert.ok(svg.includes(`id="i-${a.ikon}"`), a.ikon);
    assert.ok(a.untuk.every((x) => SIAPA.includes(x)) && a.tujuan.every((x) => TUJUAN.includes(x)), a.id);
  }
  for (const f of readdirSync(new URL("hitung/alat/", P))) assert.ok(ALAT.some((a) => a.id + ".js" === f), f);
});

test("teks bersama: kunci id = en, tanpa em dash, semua kunci yang dipakai mesin ada", () => {
  assert.deepEqual(Object.keys(umum.id).sort(), Object.keys(umum.en).sort());
  assert.ok(!/[\u2013\u2014]/.test(baca("data/hitung/_umum.json")));
  const js = ["hitung.js", "hitung/mesin.js", "hitung.html"].map(baca).join("\n");
  for (const [, k] of js.matchAll(/(?:\btt\(|data-k=)"([\w.\-/#]+)"(?!\s*\+)/g)) if (!k.endsWith(".")) assert.ok(umum.id[k] || k === "dokumen", k);
  for (const t of TAHAP) assert.ok(umum.id["tahap." + t] && umum.id["tahap.ket." + t], t);
  for (const v of SIAPA) assert.ok(umum.id["pandu.siapa." + v], v);
  for (const v of TUJUAN) assert.ok(umum.id["pandu.tujuan." + v], v);
});

test("pandu: tujuan lebih berat daripada pelaku, urutan asal bila seri", () => {
  const u = urutkan(ALAT, "desa", "tanpa-pln");
  assert.equal(u.length, 21);
  assert.equal(u[0].skor, 3);
  assert.ok(u.every((a, i) => !i || u[i - 1].skor >= a.skor));
  assert.deepEqual(urutkan(ALAT, "", "").map((a) => a.id), ALAT.map((a) => a.id));
});

test("halaman /hitung terdaftar di rute, menu, dan indeks cari", () => {
  assert.ok(existsSync(new URL("hitung.html", P)));
  assert.match(readFileSync(new URL("../src/lalin.js", import.meta.url), "utf8"), /"hitung"/);
  assert.match(baca("inti/peta_situs.js"), /\["\/hitung",/);
  assert.match(baca("data/cari/halaman.json"), /"\/hitung"/);
});

test("D: asumsi tak dikenal melempar; penolakan bulanan; batas layak selalu atau tidak pernah", () => {
  assert.throws(() => buatD({}, { asumsi: {} }).asumsi("tidak_ada"), /tidak_ada/);
  const alat = { isian: [{ id: "b", jenis: "bulanan", min: 0, maks: 10 }, { id: "x", jenis: "angka", min: 1, maks: 2, asal: () => ({ nilai: 1 }) }], hitung: (m) => ({ ukuran: { npv: m.x } }) };
  assert.equal(periksa(alat, { b: Array(11).fill(1), x: 1 })[0].kunci, "tolak.bulanan");
  assert.deepEqual(batasLayak(alat, { b: Array(12).fill(1), x: 1 }, {}, { asumsi: {} }, "x"), { isian: "x", nilai: null, selalu: true });
});
