// Papan pribadi (public/inti/papan.js) dan XLSX berlembar banyak untuk paket data provinsi.
import test from "node:test";
import assert from "node:assert/strict";
import { muat, simpan, aktif, tambah, hapus, pindah, kueriBagi, bacaBagi, KUNCI, KUNCI_BINTANG } from "../public/inti/papan.js";
import { buatXlsx } from "../public/inti/xlsx.js";

const gudang = (awal = {}) => { const m = new Map(Object.entries(awal)); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) }; };

test("papan: bintang lama jadi papan pertama, papan aktif mengikuti daftar bintang", () => {
  const s = gudang({ [KUNCI_BINTANG]: '["a","b"]' });
  const k = muat(s);
  assert.deepEqual(aktif(k).isi, ["a", "b"]);
  tambah(k, ["c"], "Kedua");
  assert.ok(simpan(k, s));
  assert.equal(s.getItem(KUNCI_BINTANG), '["c"]');
  s.setItem(KUNCI_BINTANG, '["c","d"]'); // bintang ditekan di halaman lain
  const k2 = muat(s);
  assert.deepEqual(aktif(k2).isi, ["c", "d"]);
  assert.deepEqual(k2.daftar[0].isi, ["a", "b"]);
  hapus(k2, k2.aktif);
  hapus(k2, k2.aktif);
  assert.equal(k2.daftar.length, 1);
  assert.deepEqual(aktif(k2).isi, []);
});

test("papan: simpanan rusak tidak menjatuhkan halaman", () => {
  assert.equal(muat(gudang({ [KUNCI]: "{", [KUNCI_BINTANG]: "7" })).daftar.length, 1);
});

test("papan: urutan dan tautan bagikan hanya id", () => {
  assert.deepEqual(pindah(["a", "b", "c"], "c", 0), ["c", "a", "b"]);
  assert.deepEqual(pindah(["a", "b"], "a", 9), ["b", "a"]);
  assert.deepEqual(pindah(["a"], "x", 0), ["a"]);
  assert.equal(kueriBagi(["a-1", "b"]), "bagi=a-1,b");
  assert.deepEqual(bacaBagi("b,zzz,b,a-1,<x>", new Set(["a-1", "b"])), ["b", "a-1"]);
});

test("xlsx: beberapa lembar, tiap lembar terdaftar di workbook", () => {
  const teks = new TextDecoder().decode(buatXlsx({ lembar: [{ nama: "Satu", kol: ["a"], baris: [[1]] }, { nama: "Dua", kol: ["b"], baris: [[null]] }] }));
  for (const x of ['<sheet name="Satu" sheetId="1" r:id="rId1"/>', '<sheet name="Dua" sheetId="2" r:id="rId2"/>', "worksheets/sheet2.xml", 'Id="rId3"']) assert.ok(teks.includes(x), x);
  assert.ok(!teks.includes("<v>null"));
});
