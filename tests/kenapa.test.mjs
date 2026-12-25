// /kenapa: hitungan "di mana surya lebih murah" (dihitung tangan) dan kejujuran datanya: tiap butir bersumber, ada yang disebut lebih mahal, angka searah dengan simpulannya.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fpm, biayaSurya, lokasi, menang } from "../public/kenapa_lokasi.js";
import { periksa } from "./_butir.mjs";

const J = (f) => JSON.parse(readFileSync(new URL("../public/data/" + f, import.meta.url), "utf8"));
const dekat = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) <= Math.abs(b) * e, `${a} bukan ${b}`);
const p = { capex: 1000, opex: 0, umur: 20, bateraiKwh: 365, bateraiUmur: 10, dod: 1, efisiensi: 0.5, kurs: 10000, bunga: 0, simpan: 0 };

test("biaya surya: 1.000 USD dibagi 20 tahun dan 1.000 kWh = 5 sen = Rp500", () => {
  dekat(biayaSurya(1000, p), 500);
  dekat(fpm(0.1, 10), 0.16274539488); // tabel anuitas
  // semua disimpan: panel 5 sen + baterai 365/10/365 = 10 sen, separuh hilang: (5 + 10) / 0,5 = 30 sen = Rp3.000
  dekat(biayaSurya(1000, { ...p, simpan: 1 }), 3000);
  assert.ok(biayaSurya(1000, { ...p, bunga: 0.1 }) > biayaSurya(1000, p));
});
test("lokasi: BPP tahun terbaru, terurut dari paling hemat, provinsi tanpa data dibuang", () => {
  const a = lokasi([{ nama: "A (x)", kunci: "a", provinsi: ["1"], rp_kwh: { 2016: 9999, 2020: 400 } }, { nama: "B", kunci: "b", provinsi: ["1"], rp_kwh: { 2020: 900 } }, { nama: "C", kunci: "c", provinsi: ["9"], rp_kwh: { 2020: 900 } }], [{ kode: "1", pvout_kwh_per_kwp_tahun: 1000 }], p);
  assert.deepEqual(a.map((x) => [x.nama, x.hemat]), [["B", 400], ["A", -100]]);
});
test("pemenang kriteria mengikuti arah; tanpa angka tidak ada pemenang", () => {
  const k = { arah: "rendah", nilai: { a: { angka: 1 }, b: { angka: 2 }, c: { angka: null }, d: { angka: 1 } } };
  assert.deepEqual([menang(k, "a", "b"), menang(k, "b", "a"), menang({ ...k, arah: "tinggi" }, "a", "b"), menang(k, "a", "c"), menang(k, "a", "d")], ["a", "b", "b", null, "sama"]);
});

for (const k of ["sejarah", "iklim", "biaya", "unggul", "hidup"]) test(`data /kenapa ${k}: bersumber, tiga bahasa, tautan hidup`, () => assert.deepEqual(periksa(J(`kenapa/${k}.json`)), []));
test("jujur: ada yang disebut lebih mahal, ada bukti yang disebut lemah, ada batasnya", () => {
  assert.ok(J("kenapa/biaya.json").banding.some((x) => x.hasil === "lebih-mahal"));
  assert.ok(new Set(J("kenapa/hidup.json").jalur.map((x) => x.kuat)).size > 1);
  assert.ok(J("kenapa/unggul.json").batas.length >= 6);
});
test("yang salah DITOLAK", () => {
  const T = { id: "a", en: "a", zh: "a" }, s = [{ nama: "x", url: "https://x.id", tanggal: "2025" }];
  assert.deepEqual(periksa({ a: [{ judul: T, sumber: s }] }), []);
  for (const x of [{ judul: { ...T, zh: "" }, sumber: s }, { judul: T, sumber: [] }, { judul: T, sumber: s, href: "/tak-ada" }, { x: ["1"], seri: [{ y: [1, 2] }], sumber: s }, { hasil: "lebih-murah", angka: [{ rendah: 5, tinggi: 6 }, { rendah: 1, tinggi: 2 }], sumber: s }]) assert.equal(periksa({ a: [x] }).length, 1, JSON.stringify(x));
});
