// MW proyek: hanya angka bersatuan MW/MWp yang dijumlahkan (data nyata + masukan salah).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { mwProyek } from "../public/inti/mw.js";

const baca = (f) => JSON.parse(readFileSync(new URL("../public/data/" + f, import.meta.url), "utf8"));

test("data nyata: total MW layar sama dengan kartu kapasitas ringkas, ton/hari dan '25-40' tidak ikut", () => {
  const P = baca("proyek.json").baris, total = P.reduce((s, p) => s + (mwProyek(p) ?? 0), 0);
  assert.equal(Math.round(total), baca("ringkas.json").kartu.find((k) => k.kode === "kapasitas").nilai);
  const mentah = P.reduce((s, p) => s + (Number(p.kapasitas?.[0]?.nilai) || 0), 0);
  assert.ok(mentah > total, "penjaga: data memang memuat angka non-MW");
  for (const p of P.filter((p) => p.kapasitas?.[0]?.satuan === "ton/hari")) assert.equal(mwProyek(p), null);
});

test("masukan salah ditolak", () => {
  const k = (nilai, satuan) => ({ kapasitas: [{ nilai, satuan }] });
  assert.deepEqual([mwProyek(k(5, "MW")), mwProyek(k(2.5, "MWp"))], [5, 2.5]);
  for (const p of [k(100, "ton/hari"), k("25-40", "MW"), k("40", "MW"), k(NaN, "MW"), k(Infinity, "MW"), k(5), { kapasitas: [] }, {}, null]) assert.equal(mwProyek(p), null);
});

test("layar yang menjumlahkan kapasitas proyek memakai mwProyek", () => {
  for (const f of ["proyek.js", "beranda.js", "beranda_data.js", "beranda_bawah.js", "beranda_pelaku.js", "insight.js", "teknologi.js", "tek_ringkasan.js", "peluang.js", "pelacak.js"]) {
    assert.match(readFileSync(new URL("../public/" + f, import.meta.url), "utf8"), /from "\/inti\/mw\.js"/, f);
  }
});
