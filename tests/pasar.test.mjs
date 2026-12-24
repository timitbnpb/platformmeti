// /pasar: hitungan murni pipa dan kesesuaian potret yang terbit dengan sumbernya.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { perProvinsi, rataBulan, resmi } from "../scripts/pipa/pasar.mjs";

const baca = (f) => JSON.parse(readFileSync(new URL("../public/data/" + f, import.meta.url)));
test("rata-rata kurs per bulan", () => assert.deepEqual(rataBulan({ "2026-01-02": { IDR: 10 }, "2026-01-03": { IDR: 20 }, "2026-02-01": { IDR: 7 } }), [{ bulan: "2026-01", nilai: 15 }, { bulan: "2026-02", nilai: 7 }]));
test("provinsi tanpa angka resmi tidak ditulis sebagai nol", () => {
  const r = resmi([{ kode: "11", nama: "A", terpasang_mw: { nilai: 5, tahun: 2025 } }, { kode: "12", nama: "B", terpasang_mw: { nilai: null } }]);
  assert.deepEqual(r.terpasang.per_prov, { 11: { nama: "A", mw: 5 } }); assert.deepEqual(r.panas_bumi.per_prov, {});
});
test("potret terbit sama dengan sumbernya; tiap kelompok bersumber https dan bertanggal", () => {
  const d = baca("pasar.json");
  assert.deepEqual(d.proyek.per_prov, perProvinsi(baca("proyek_terpadu.json"))); assert.deepEqual(d.resmi, resmi(baca("wilayah.json").baris));
  assert.equal(d.bauran[0].kini, baca("angka_kunci.json").angka.find((x) => x.id === "bauran_energi_primer").nilai, "bauran memakai angka utama situs");
  for (const s of [d.modul, d.baterai, d.karbon, d.kurs, d.kapasitas_gw, d.resmi.terpasang]) assert.match(s.sumber.url, /^https:\/\//);
  assert.match(d.kurs.terakhir.tanggal, /^\d{4}-\d\d-\d\d$/); assert.ok(d.kurs.bulanan.length > 60);
});
test("jawaban kebutuhan: tiap fakta bersumber https dan bertanggal; yang belum lengkap menyebut kekurangannya", () => {
  const d = baca("kebutuhan.json"), K = new Set(d.kelompok.map((g) => g.k));
  for (const g of d.kelompok) for (const b of g.butir) {
    for (const f of b.fakta) { assert.match(f.url, /^(https:\/\/|\/)/, g.k + "/" + b.k); assert.ok(f.sumber && f.tanggal, g.k + "/" + b.k); }
    assert.ok(b.status === "lengkap" || b.kurang?.id, g.k + "/" + b.k + ": sebutkan yang belum ada");
  }
  for (const p of d.praktik) { assert.match(p.url, /^https:\/\//); assert.ok(p.tanggal && p.indonesia.id && p.kelompok.every((k) => K.has(k)), p.k); }
});
