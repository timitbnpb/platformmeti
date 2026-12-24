// Daftar periksa /pengetahuan: bentuk data per buku dan hitungan tenggat. BUKU=<k> memeriksa satu buku.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { geserHari } from "../public/inti/geser_hari.js";

const BUKU = ["rumah-tangga", "usaha", "investor", "kebijakan", "talenta", "teknisi", "desa", "pemasok"];
const LARANG = /[\u2014\u2013\u00b7]|\p{Extended_Pictographic}/u;
const tiga = (o, di) => { for (const b of ["id", "en", "zh"]) assert.ok(typeof o?.[b] === "string" && o[b].trim(), `${di}.${b}`); assert.doesNotMatch(o.id + o.en, LARANG, di); };

test("tenggat: maju, mundur, tahun kabisat, dan isian tidak sah", () => {
  assert.equal(geserHari("2026-12-25", 30), "2027-01-24");
  assert.equal(geserHari("2026-12-25", 30, "mundur"), "2026-11-25");
  assert.equal(geserHari("2028-02-28", 1), "2028-02-29");
  assert.equal(geserHari("2026-12-25", 0), "2026-12-25");
  for (const x of ["", "2026-02-30", "25/12/2026", null]) assert.equal(geserHari(x, 5), "", String(x));
  assert.equal(geserHari("2026-12-25", 1.5), "");
});

const semuaId = new Set();
for (const k of process.env.BUKU ? [process.env.BUKU] : BUKU) test(`daftar periksa ${k}`, () => {
  const d = JSON.parse(fs.readFileSync(new URL(`../public/data/pengetahuan/periksa/${k}.json`, import.meta.url), "utf8"));
  assert.ok(d.daftar.length >= 2 && d.daftar.length <= 3);
  for (const x of d.daftar) {
    assert.match(x.id, /^[a-z0-9-]{3,60}$/); assert.ok(!semuaId.has(x.id), x.id + " kembar"); semuaId.add(x.id);
    tiga(x.judul, x.id); tiga(x.ringkas, x.id);
    if (x.acuan) { tiga(x.acuan.label, x.id); assert.ok(["maju", "mundur"].includes(x.acuan.arah), x.id); }
    assert.ok(x.butir.length >= 6 && x.butir.length <= 12, `${x.id}: ${x.butir.length} butir`);
    assert.equal(new Set(x.butir.map((b) => b.k)).size, x.butir.length, x.id);
    for (const b of x.butir) {
      const di = `${x.id}/${b.k}`; tiga(b.teks, di); if (b.ket) tiga(b.ket, di);
      assert.ok(["aturan", "saran"].includes(b.dasar), di);
      assert.ok(b.hari === null || (x.acuan && Number.isInteger(b.hari) && b.hari >= 0), di + ": hari tanpa acuan");
    }
    if (x.butir.some((b) => b.dasar === "aturan")) assert.ok(x.sumber.length, x.id + ": aturan tanpa sumber");
    if (x.butir.some((b) => b.dasar === "saran" && b.hari !== null)) assert.ok(x.catatan, x.id + ": durasi saran tanpa catatan");
    if (x.catatan) tiga(x.catatan, x.id);
    for (const s of x.sumber) assert.match(s.url, /^(https:\/\/|\/(?!\/))/, x.id);
  }
});
