// GM-12: simpan dan hitung centang panduan, dengan data panduan nyata dan penyimpan yang rusak.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { kunciCentang, muatCentang, simpanCentang, hitungCentang } from "../public/inti/centang.js";

const g = JSON.parse(readFileSync(new URL("../public/data/panduan.json", import.meta.url), "utf8")).panduan[0];
const butir = [...g.langkah.map((l) => "l:" + l.judul.id), ...g.dokumen.map((x) => "d:" + x.id)];
const gudang = (awal = {}) => ({ m: new Map(Object.entries(awal)), getItem(k) { return this.m.get(k) ?? null; }, setItem(k, v) { this.m.set(k, v); } });
const tolak = { getItem() { throw new Error("SecurityError"); }, setItem() { throw new Error("QuotaExceededError"); } };

test("kunci butir tiap panduan unik (kalau kembar, satu centang menandai dua butir)", () => assert.equal(new Set(butir).size, butir.length));
test("simpan lalu muat, dan hitung", () => {
  const p = gudang(), set = new Set(butir.slice(0, 2));
  assert.equal(simpanCentang(g.id, set, p), true);
  assert.deepEqual(muatCentang(g.id, p), set);
  assert.deepEqual(hitungCentang(set, butir), { n: 2, total: butir.length });
  assert.equal(muatCentang("lain", p).size, 0);
});
test("simpanan rusak, asing, atau penyimpan menolak: kosong, tidak melempar", () => {
  for (const v of ["{", '{"a":1}', "null", "7"]) assert.equal(muatCentang(g.id, gudang({ [kunciCentang(g.id)]: v })).size, 0, v);
  assert.deepEqual(muatCentang(g.id, gudang({ [kunciCentang(g.id)]: '[1,null,"x"]' })), new Set(["x"]));
  assert.equal(muatCentang(g.id, tolak).size, 0);
  assert.equal(muatCentang(g.id, null).size, 0);
  assert.equal(simpanCentang(g.id, new Set(), tolak), false);
  assert.equal(hitungCentang(new Set(["butir-lama"]), butir).n, 0);
});
test("layar /panduan tidak bilang tersimpan bila penyimpanan menolak, juga saat panel digambar ulang", () => {
  const src = readFileSync(new URL("../public/panduan.js", import.meta.url), "utf8").replace(/^import .*$/gm, "").replace(/\(async \(\) => \{\n  await mulaiHalaman[\s\S]*$/, "");
  for (const boleh of [true, false]) {
    const el = { addEventListener(j, fn) { this[j] = fn; } };
    const ctx = { document: { getElementById: () => el, querySelectorAll: () => [] }, addEventListener() {}, tt: (k) => k, num: String, muatCentang: () => new Set(), simpanCentang: () => boleh, hitungCentang };
    vm.runInNewContext(src + '\nsel = "x"; d = { panduan: [{ id: "x", langkah: [], dokumen: [] }] }; pasang(); this.ulang = () => hitungTeks(d.panduan[0]);', ctx);
    el.change({ target: { closest: () => ({ checked: true, dataset: { cek: "l:a" } }) } });
    const kunci = boleh ? "cek.hitung" : "cek.hitung_gagal";
    assert.equal(el.textContent, kunci);
    assert.equal(ctx.ulang(), kunci);
  }
  const teks = JSON.parse(readFileSync(new URL("../public/data/teks_panduan.json", import.meta.url), "utf8"));
  assert.ok(teks.id["cek.hitung_gagal"] && teks.en["cek.hitung_gagal"]);
});
