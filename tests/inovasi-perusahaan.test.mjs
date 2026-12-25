// /inovasi: tiap inovasi bersumber https bertanggal, tahapnya dikenal, dua bahasa, dan tidak ada perusahaan ganda.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const d = JSON.parse(readFileSync(new URL("../public/data/inovasi_perusahaan.json", import.meta.url), "utf8"));
const semua = d.kelompok.flatMap((k) => k.perusahaan);
const dua = (o, di) => { for (const b of ["id", "en"]) assert.ok(o?.[b]?.trim(), `${di}.${b} kosong`); assert.doesNotMatch(o.id + o.en, /[\u2013\u2014\u00b7]/, di); };
const sumber = (s, di) => { assert.match(s.url, /^https:\/\/[^/]+\/./, `${di}: sumber harus halaman, bukan beranda`); assert.ok(s.penerbit && s.judul, di); assert.match(s.tanggal, /^20\d\d(-\d\d(-\d\d)?)?$/, di); };

test("bidang dan perusahaan cukup, tanpa ganda", () => {
  assert.ok(d.kelompok.length >= 5 && semua.length >= 20, `${d.kelompok.length} bidang, ${semua.length} perusahaan`);
  assert.equal(new Set(semua.map((p) => p.id)).size, semua.length);
});
test("tiap inovasi punya tahap, tahun, dan satu sumber", () => {
  for (const k of d.kelompok) { dua(k.nama, k.id); dua(k.lead, k.id); }
  for (const p of semua) {
    dua(p.ringkas, p.id); assert.match(p.negara, /^[A-Z]{2}$/); assert.match(p.situs, /^https:\/\//); assert.ok(p.inovasi.length, p.id);
    for (const [i, x] of p.inovasi.entries()) {
      const di = `${p.id}[${i}]`; dua(x.judul, di); dua(x.isi, di); sumber(x.sumber, di);
      assert.ok(["riset", "uji", "dijual"].includes(x.tahap), di); assert.ok(x.tahun >= 2010 && x.tahun <= 2026, di);
      if (x.angka) { dua(x.angka.label, di); assert.match(x.angka.nilai, /\d/, di); }
    }
    if (p.indonesia) { dua(p.indonesia.isi, p.id); sumber(p.indonesia.sumber, p.id + ".indonesia"); }
  }
});
