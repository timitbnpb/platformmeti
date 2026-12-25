// Gerbang MECE (KEPUTUSAN-METI E-05): tiap halaman tepat satu rumah, semua berlabel tiga bahasa, ikon menu unik dan ada.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { SITUS, SEMUA, kodeHal, rumah, saudara } from "../public/inti/peta_situs.js";

const html = readdirSync("public").filter((f) => f.endsWith(".html") && !f.startsWith("_")).map((f) => (f === "index.html" ? "/" : "/" + f.slice(0, -5)));
test("tiap public/*.html punya tepat satu rumah, tanpa entri fiktif", () => {
  const j = SEMUA.map((x) => x.jalur);
  assert.deepEqual(j.filter((x, i) => j.indexOf(x) !== i), [], "halaman berumah ganda");
  assert.deepEqual(html.filter((x) => !j.includes(x)), [], "halaman tanpa rumah: daftarkan di public/inti/peta_situs.js");
  assert.deepEqual(j.filter((x) => !html.includes(x)), [], "entri tanpa berkas");
});
test("label kelompok, subkelompok, dan halaman ada di tiga bahasa", () => {
  for (const b of ["id", "en", "zh"]) {
    const d = JSON.parse(readFileSync(`public/i18n/${b}.json`, "utf8"));
    const perlu = [...SITUS.map((g) => "ps.g." + g.k), ...SITUS.flatMap((g) => g.sub.map((s) => "ps.s." + s.k)), ...SEMUA.map((x) => "ps.h." + kodeHal(x.jalur))];
    assert.deepEqual(perlu.filter((k) => !d[k]), [], b);
  }
});
test("ikon menu unik dan ada di sprite", () => {
  const svg = readFileSync("public/img/ikon.svg", "utf8");
  const ik = [...SITUS.filter((g) => g.k !== "pintu" && g.k !== "akun").map((g) => g.ikon), ...SEMUA.filter((x) => x.menu).map((x) => x.ikon)];
  assert.deepEqual(ik.filter((k, i) => ik.indexOf(k) !== i), [], "ikon ganda");
  assert.deepEqual([...ik, ...SEMUA.map((x) => x.ikon)].filter((k) => !svg.includes(`id="i-${k}"`)), [], "ikon tidak ada");
});
test("rute turunan ikut induknya", () => {
  assert.equal(rumah("/wilayah/35").jalur, "/wilayah");
  assert.equal(rumah("/event/abc").jalur, "/kalender");
  assert.equal(rumah("/tidak-ada"), null);
  assert.ok(saudara("/surya").some((x) => x.jalur === "/angin"));
  assert.ok(!saudara("/surya").some((x) => x.jalur === "/gas"));
});
