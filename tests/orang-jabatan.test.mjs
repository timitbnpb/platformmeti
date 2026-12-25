// Satu orang tidak boleh punya dua jabatan kini yang setara di satu organisasi (gabungJabatan yang menentukan "setara").
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gabungJabatan } from "../scripts/pipa/orang_bersih.mjs";

test("orang: tidak ada jabatan kini ganda yang setara di satu organisasi", () => {
  const ganda = JSON.parse(readFileSync(new URL("../public/data/orang.json", import.meta.url), "utf8")).baris.flatMap((o) => {
    const kini = (o.jabatan || []).filter((j) => j.kini && j.organisasi);
    return gabungJabatan(kini, "2026-12-25").length < kini.length ? [o.nama] : [];
  });
  assert.deepEqual(ganda, []);
});

test("orang: ejaan Inggris dan alamat tanpa www menyatu; jabatan gabungan dipecah", () => {
  const j = (jabatan, sumber_url) => ({ organisasi: "PT PLN Nusantara Power", jabatan, kini: true, sumber_url });
  assert.equal(gabungJabatan([j("Direktur Manajemen Human Capital dan Administrasi", "https://www.a.id/d"), j("Direktur Sumber Daya Manusia dan Administrasi", "https://a.id/d")], "t").length, 1);
  assert.equal(gabungJabatan([j("Direktur Utama", "x"), j("Direktur Utama; Plt. Direktur Manajemen Proyek", "y")], "t").length, 2);
});

test("profil organisasi: satu bilah navigasi melayang (jm-rel menggantikan oj-loncat)", () => {
  assert.match(readFileSync(new URL("../public/o.css", import.meta.url), "utf8"), /html\.jm-ada-rel \.oj-loncat\{display:none\}/);
});
