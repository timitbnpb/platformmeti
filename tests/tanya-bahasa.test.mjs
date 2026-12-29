// REKOMENDASI-150 148: contoh dan saran Tanya dalam tiga bahasa menghasilkan jawaban berdata atas berkas data nyata, tanpa model.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { jawabAlat, jawabHalaman, konteksHalaman } from "../src/tanya_alat.js";
import { keIndonesia, masihHan, saranBahasa } from "../src/tanya_bahasa.js";

const baca = (f) => JSON.parse(readFileSync(new URL(`../public/${f}.json`, import.meta.url), "utf8"));
const D = { angka: baca("data/angka_kunci").angka, lembar: baca("data/lembar_fakta").lembar, wilayah: baca("data/wilayah").baris, proyek: baca("data/proyek_terpadu").baris, regulasi: baca("data/regulasi").baris };
const K = Object.fromEntries(["id", "en", "zh"].map((b) => [b, baca("i18n/" + b)]));
const jawab = (q) => (masihHan(keIndonesia(q)) ? null : jawabAlat(D, keIndonesia(q)));
const DATA = Object.keys(K.id).filter((k) => /^tny\.q\.(?!lain)/.test(k));

test("tiap contoh data dalam tiga bahasa dijawab alat yang sama dengan jawaban yang sama", () => {
  for (const k of DATA) {
    const dasar = jawab(K.id[k]);
    assert.ok(dasar, "id " + k);
    for (const b of ["en", "zh"]) {
      assert.notEqual(K[b][k], K.id[k], `${b} ${k} belum diterjemahkan`);
      assert.equal(jawab(K[b][k])?.jawaban, dasar.jawaban, `${b} ${k}: ${K[b][k]} -> ${keIndonesia(K[b][k])}`);
    }
  }
});

test("contoh pencarian (lain) menjadi kata kunci Indonesia", () => {
  for (const b of ["en", "zh"]) {
    for (const [k, kata] of [["tny.q.lain1", ["isu", "harga batubara", "pembangkit", "pln"]], ["tny.q.lain2", ["pemasok", "modul", "surya", "terbesar", "dunia"]]]) {
      const s = keIndonesia(K[b][k]);
      assert.ok(!masihHan(s), s);
      for (const w of kata) assert.ok(s.includes(w), `${b} ${k}: ${s}`);
    }
  }
});

test("contoh halaman (thal.q) dipahami dalam tiga bahasa", () => {
  const p = D.proyek.find((x) => x.id.startsWith("pj_") && !x.ragu), r = D.regulasi[0];
  const hal = { p: { jalur: "/p/" + p.id }, r: { jalur: "/regulasi", saringan: { id: r.id } }, w: { jalur: "/wilayah/32" } };
  for (const [k, h] of [["thal.q.p1", hal.p], ["thal.q.p2", hal.p], ["thal.q.p3", hal.p], ["thal.q.r1", hal.r], ["thal.q.r2", hal.r], ["thal.q.r3", hal.r], ["thal.q.wil1", hal.w], ["thal.q.wil2", hal.w], ["thal.q.wil3", hal.w]]) {
    const ktx = konteksHalaman(h, D), isi = (b) => jawabHalaman(D, keIndonesia(K[b][k].replace("{prov}", "Jawa Barat")), "", ktx)?.jawaban;
    assert.ok(isi("id"), "id " + k);
    for (const b of ["en", "zh"]) assert.equal(isi(b), isi("id"), `${b} ${k}: ${keIndonesia(K[b][k])}`);
  }
});

test("saran lanjutan diterjemahkan dan tetap terjawab", () => {
  const asal = new Set(DATA.flatMap((k) => jawab(K.id[k]).saran));
  for (const b of ["en", "zh"]) for (const s of asal) {
    const [t] = saranBahasa([s], b);
    assert.notEqual(t, s, "tak diterjemahkan: " + s);
    assert.equal(!!jawab(t), !!jawab(s), `${b}: ${s} -> ${t} -> ${keIndonesia(t)}`);
  }
  assert.deepEqual(saranBahasa(["Proyek di Bali"], "id"), ["Proyek di Bali"]);
});

test("yang tidak dipahami atau diingkari: alat diam, bukan menjawab terbalik; Indonesia tidak diubah", () => {
  for (const q of ["Solar projects not in West Java", "Geothermal projects outside Java", "Renewable capacity except solar", "西爪哇以外的太阳能项目", "不在建的地热项目", "西爪哇的太阳能项目谁出钱", "What is the price of rice in Aceh?"]) assert.equal(jawab(q), null, q + " -> " + keIndonesia(q));
  for (const k of Object.keys(K.id).filter((x) => /^(tny|thal)\.q\./.test(x))) assert.equal(keIndonesia(K.id[k]), K.id[k]);
});
