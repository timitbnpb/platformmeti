// Satu sumber kurs: public/data/pasar.json kurs.terakhir. Modul rumus dan asumsi kalkulator adalah turunannya (scripts/pipa/pasar.mjs).
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { KURS_USD_IDR, KURS_TANGGAL } from "../public/inti/kurs.js";
import { KURS_RP } from "../public/inti/kelayakan_rumus.js";
import { ASUMSI } from "../public/radar_rumus.js";

const baca = (f) => JSON.parse(fs.readFileSync(new URL("../public/data/" + f, import.meta.url), "utf8"));

test("kurs di rumus dan data sama dengan pasar.json", () => {
  const { tanggal, nilai } = baca("pasar.json").kurs.terakhir;
  assert.deepEqual([KURS_USD_IDR, KURS_TANGGAL, KURS_RP, ASUMSI.kurs], [nilai, tanggal, nilai, nilai]);
  const [, k, t] = fs.readFileSync(new URL("../public/direktori.js", import.meta.url), "utf8").match(/KURS_USD = (\d+), KURS_TGL = "([^"]+)"/);
  assert.deepEqual([+k, t], [nilai, new Date(tanggal).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })]);
  assert.equal(baca("alat_asumsi.json").asumsi.kurs.nilai, nilai);
  assert.equal(baca("pendanaan.json").kurs.usd_idr, nilai);
  assert.equal(baca("biaya_bangun.json").kurs_rp_usd.nilai, nilai);
});
