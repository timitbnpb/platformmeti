// Pustaka laporan lembaga: daftar dan rinciannya lengkap, tiap angka bernomor halaman, topik dan kelompok penerbit punya label, tidak ada PDF di repo.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { execFileSync } from "node:child_process";
import { periksa, kunciJudul } from "../scripts/pipa/pustaka_laporan.mjs";

const R = new URL("../", import.meta.url), baca = (f) => JSON.parse(fs.readFileSync(new URL(f, R)));
const D = baca("public/data/pustaka_laporan.json").dokumen, I = baca("public/i18n/id.json");

test("mesin: selftest", () => { assert.match(execFileSync("node", ["scripts/pipa/pustaka_laporan.mjs", "--selftest"], { cwd: R, encoding: "utf8" }), /ok/); });
test("sumber: tiap laporan lolos pemeriksaan dan tidak membawa potongan teks asli", () => {
  for (const f of fs.readdirSync(new URL("data/pustaka/laporan/", R))) for (const r of baca("data/pustaka/laporan/" + f).laporan) {
    assert.deepEqual(periksa(r), [], r.id);
    assert.doesNotMatch(JSON.stringify(r), /"cari":/, r.id);
  }
});
test("daftar: id dan judul tidak kembar, topik berlabel, tautan https atau kosong, rincian ada", () => {
  assert.ok(D.length >= 300);
  assert.equal(new Set(D.map((d) => d.id)).size, D.length); assert.equal(new Set(D.map((d) => kunciJudul(d.judul))).size, D.length);
  assert.equal(fs.readdirSync(new URL("public/data/laporan/", R)).length, D.length);
  for (const d of D) {
    for (const k of d.kepakaran) assert.ok(I["pu.topik." + k], `${d.id}: topik ${k}`);
    assert.ok(d.url === null || d.url.startsWith("https://"), d.id);
    const r = baca(`public/data/laporan/${d.id}.json`);
    for (const a of [...r.angka, ...r.temuan]) assert.ok(a.hlm >= 1 && a.hlm <= d.halaman + 12, `${d.id}: hlm ${a.hlm} dari ${d.halaman}`);
  }
});
test("PDF laporan tidak pernah masuk repo", () => {
  assert.equal(execFileSync("git", ["ls-files", "-co", "--exclude-standard", "data/pustaka/laporan", "public/data/laporan"], { cwd: R, encoding: "utf8" }).split("\n").filter((f) => f && !f.endsWith(".json")).join(), "");
});
