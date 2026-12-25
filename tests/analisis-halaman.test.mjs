import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { SISIP } from "../public/inti/analisis_halaman.js";
import { JALUR_ANALISIS } from "../public/inti/analisis_jalur.js";
import { susun, daftar, teksCari, BAHASA } from "../scripts/pipa/indeks_analisis.mjs";

const id = new Set(readdirSync("public/data").filter((f) => /^ruang_analisis.*\.json$/.test(f)).flatMap((f) => JSON.parse(readFileSync(`public/data/${f}`)).baris.map((b) => b.id)));
const peta = readFileSync("public/inti/peta_situs.js", "utf8");
test("analisis di kaki halaman: id ada, tidak kembar, paling banyak 6, jalurnya halaman terdaftar", () => {
  for (const [jalur, ids] of Object.entries(SISIP)) {
    assert.ok(peta.includes(`["${jalur}"`), jalur);
    assert.ok(ids.length && ids.length <= 6 && new Set(ids).size === ids.length, jalur);
    for (const x of ids) assert.ok(id.has(x), `${jalur}: ${x}`);
  }
});
test("indeks grafik segar dan id tidak kembar antarkatalog", () => {
  const d = susun();
  assert.deepEqual(JSON.parse(readFileSync("public/data/indeks_grafik.json")), d, "jalankan node scripts/pipa/indeks_analisis.mjs");
  assert.equal(Object.keys(d.id).length, d.berkas.reduce((n, f) => n + JSON.parse(readFileSync(`public/data/${f}.json`)).baris.length, 0));
});
test("daftar ringan per bahasa segar (yang dimuat /ruang-analisis)", () => {
  for (const b of BAHASA) {
    const d = JSON.parse(readFileSync(`public/data/analisis_indeks_${b}.json`)), { teks } = JSON.parse(readFileSync(`public/data/analisis_teks_${b}.json`));
    assert.deepEqual(d, JSON.parse(JSON.stringify(daftar(b))), "jalankan node scripts/pipa/indeks_analisis.mjs");
    assert.deepEqual(teks, teksCari(b).teks, "jalankan node scripts/pipa/indeks_analisis.mjs");
    assert.deepEqual(Object.keys(teks).sort(), d.baris.map((a) => a.id).sort());
    assert.ok(d.baris.every((a) => a.sumber.length && a.sumber.every((i) => d.berkas[i])), "sumber menunjuk berkas yang ada");
  }
});

test("daftar jalur di kepala situs sama dengan kunci SISIP", () => {
  assert.deepEqual([...JALUR_ANALISIS].sort(), Object.keys(SISIP).sort());
});
