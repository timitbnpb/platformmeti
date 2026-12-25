// tema.js (dijalankan sungguhan) memasang tema sebelum cat dan membersihkan setelan tampilan baca yang sudah dihapus; pemasangan pendengar di layar lain.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const baca = (f) => readFileSync(new URL("../public/" + f, import.meta.url), "utf8");
const gudang = (awal = {}) => ({ m: new Map(Object.entries(awal)), getItem(k) { return this.m.get(k) ?? null; }, setItem(k, v) { this.m.set(k, v); }, removeItem(k) { this.m.delete(k); } });
function tema(localStorage) {
  const d = { dataset: {} }, sisip = [];
  vm.runInNewContext(baca("tema.js"), { localStorage, addEventListener() {}, document: { documentElement: d, head: { insertAdjacentHTML: (_, h) => sisip.push(h) } } });
  return { d: { ...d.dataset }, sisip: sisip.join("") };
}

test("tema.js membersihkan setelan kontras dan huruf lama, dan tidak gagal saat localStorage terblokir", () => {
  const p = gudang({ "jm-kontras": "tinggi", "jm-huruf": "besar", "jm-tema": "dark" });
  const a = tema(p);
  assert.deepEqual(a.d, { theme: "dark" });
  assert.deepEqual([...p.m.keys()], ["jm-tema"]);
  assert.deepEqual(tema({ getItem() { throw new Error("SecurityError"); }, removeItem() { throw new Error("SecurityError"); } }).d, {});
});

/* Pemasangan pendengar dan gagal muat di layar lain. Modulnya mengimpor jalur mutlak (/inti/...), jadi dijalankan di vm
   dengan semua impor diganti fungsi kosong; yang diuji disuntik lewat `ganti`. */
function jalankan(berkas, ganti) {
  const src = baca(berkas), ctx = {};
  for (const [, nama] of src.matchAll(/^import \{([^}]+)\} from .*$/gm)) for (const n of nama.split(",")) ctx[n.trim().split(" as ").pop()] = () => "";
  Object.assign(ctx, { console: { error() {} }, location: { search: "" }, window: {}, document: { addEventListener() {}, getElementById: () => null }, URLSearchParams }, ganti);
  vm.runInNewContext(src.replace(/^import .*$/gm, "").replace(/^export /gm, ""), ctx);
  return ctx;
}
const unsur = () => ({ pendengar: [], innerHTML: "", addEventListener(j, fn) { this.pendengar.push([j, fn]); }, querySelector: () => null, querySelectorAll: () => [] });
const jeda = () => new Promise((r) => setImmediate(r));

test("asean banding: tombol Coba lagi memuat ulang", async () => {
  let n = 0;
  const el = unsur(), c = jalankan("asean_banding.js", { fetch: async () => { n++; return { ok: false }; }, muatTeks: async () => {} });
  c.pasangBanding(el); await jeda();
  const awal = n;
  el.pendengar.find(([j]) => j === "click")[1]({ target: { closest: (s) => (s === "[data-aksi=ulang]" ? {} : null) } });
  await jeda();
  assert.equal(n, awal * 2);
});
test("jalur investasi: coba lagi tidak menumpuk pendengar", async () => {
  const el = unsur(); let ulang, bahasa = 0;
  const c = jalankan("inv_jalur.js", { document: { getElementById: () => el }, muatData: async () => { throw new Error("x"); }, muatTeks: async () => {}, tampilGalat: (_, fn) => { ulang = fn; }, saatBahasa: () => { bahasa++; } });
  c.mulai(); await jeda(); ulang(); await jeda(); ulang(); await jeda();
  assert.deepEqual(el.pendengar.map(([j]) => j), ["click", "change"]);
  assert.equal(bahasa, 1);
});
test("rantai global: kamus gagal dimuat tampil sebagai galat, bagian lain tetap ada", async () => {
  const D = { pabrik: { baris: [{ negara_iso2: "ID" }] }, neraca: {}, kebijakan: { baris: [] } };
  for (const berkas of ["rg3_pabrik.js", "rg3_kebijakan.js"]) {
    const el = unsur();
    const c = jalankan(berkas, { document: { getElementById: () => ({}) }, D, berisi: (k) => k === "pabrik" || k === "kebijakan", urlGet: () => "", muatTeks: async () => { throw new Error("teks"); }, fetch: async () => ({ ok: false }),
      galatHtml: () => "[galat]", ex: (o) => `[${o.id}]`, tt: (k) => assert.fail("kunci mentah " + k) });
    await c.mulai(el);
    assert.ok(el.innerHTML.includes("[galat]"), berkas);
    assert.ok(el.innerHTML.includes(berkas === "rg3_pabrik.js" ? "[rg3-b-daftar]" : "[rg3-k-dagang]"), berkas);
  }
});
