// Gerbang MECE (KEPUTUSAN-METI E-05): tiap halaman tepat satu rumah, semua berlabel tiga bahasa, ikon menu unik dan ada.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { SITUS, SEMUA, induk, kodeHal, rumah, saudara } from "../public/inti/peta_situs.js";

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
test("S-1: menu paling banyak 50 pintu, keluarga halaman paling banyak enam tab, dan pintunya halaman menu", () => {
  const tampil = (x) => x[2]?.menu !== 0, menu = SITUS.filter((g) => g.k !== "akun").flatMap((g) => g.sub.map((s) => (s.satu ? 1 : s.hal.filter(tampil).length)));
  assert.ok(menu.reduce((a, n) => a + n, 0) <= 50, "butir menu bertambah: gabungkan ke keluarga yang ada");
  for (const s of SITUS.flatMap((g) => g.sub).filter((s) => s.satu)) { assert.ok(tampil(s.hal[0]), s.k); assert.ok(s.hal.filter(tampil).length <= 6, s.k + ": lebih dari enam tab"); }
  assert.deepEqual(induk("/atlas").keluarga, { sub: "daerah", jalur: "/wilayah" }); assert.equal(induk("/wilayah").keluarga, null);
  assert.deepEqual(saudara("/saya").map((x) => x.jalur).slice(0, 2), ["/saya", "/kta"], "ruang saya bertab tanpa masuk menu utama");
});
test("S-2: halaman bertanda publik memang lolos gerbang tamu di Worker", () => {
  const PUBLIK = new RegExp(/^const PUBLIK = \/(.+)\/[a-z]*;/m.exec(readFileSync("src/worker.js", "utf8"))[1]);
  // cangkang verifikasi dibuka lewat /kta/v/<token>, bukan jalurnya sendiri
  assert.deepEqual(SEMUA.filter((x) => x.publik && x.sub !== "verifikasi" && !PUBLIK.test(x.jalur)).map((x) => x.jalur), []);
});
