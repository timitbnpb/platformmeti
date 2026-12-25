// GM-13: kontras tinggi dan ukuran huruf. atur() menolak nilai asing; tema.js (dijalankan sungguhan) memasang atribut sebelum cat.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { UKURAN, atur, bacaHtml } from "../public/inti/baca.js";

const baca = (f) => readFileSync(new URL("../public/" + f, import.meta.url), "utf8");
const gudang = (awal = {}) => ({ m: new Map(Object.entries(awal)), getItem(k) { return this.m.get(k) ?? null; }, setItem(k, v) { this.m.set(k, v); }, removeItem(k) { this.m.delete(k); } });
function tema(localStorage) {
  const d = { dataset: {} }, sisip = [];
  vm.runInNewContext(baca("tema.js"), { localStorage, document: { documentElement: d, head: { insertAdjacentHTML: (_, h) => sisip.push(h) } } });
  return { d: { ...d.dataset }, sisip: sisip.join("") };
}

test("atur: tiga ukuran, nilai asing kembali ke bawaan, penyimpan menolak tidak melempar", () => {
  const akar = { dataset: {} }, p = gudang();
  assert.equal(UKURAN.length, 3);
  atur(akar, "huruf", "sangat", p); atur(akar, "kontras", "tinggi", p);
  assert.deepEqual(akar.dataset, { huruf: "sangat", kontras: "tinggi" });
  assert.equal(atur(akar, "huruf", "raksasa", p), "");
  atur(akar, "kontras", "", p);
  assert.deepEqual(akar.dataset, {});
  assert.equal(p.m.size, 0);
  assert.equal(atur(akar, "huruf", "besar", { setItem() { throw new Error("x"); } }), "besar");
});
test("tema.js memasang atribut dan lembar gaya sebelum cat; nilai asing dan localStorage terblokir diabaikan", () => {
  const a = tema(gudang({ "jm-kontras": "tinggi", "jm-huruf": "besar" }));
  assert.deepEqual(a.d, { kontras: "tinggi", huruf: "besar" });
  assert.match(a.sisip, /href="\/inti\/baca\.css" blocking="render"/);
  assert.deepEqual(tema(gudang({ "jm-huruf": "<x>" })).d, {});
  const c = tema({ getItem() { throw new Error("SecurityError"); } });
  assert.deepEqual(c.d, {});
  assert.equal(c.sisip + tema(gudang({ "jm-huruf": "<x>" })).sisip, "", "tanpa pilihan: lembar gaya tidak diunduh");
});
test("lembar baca.css hanya berisi aturan beratribut, dan dimuat sekali saat pilihan dinyalakan", () => {
  const css = baca("inti/baca.css").replace(/\/\*[\s\S]*?\*\//g, "").replace(/@media[^{]*\{/g, "");
  for (const [, pilih] of css.matchAll(/([^{}]+)\{[^{}]*\}/g)) for (const x of pilih.split(/,(?![^(]*\))/)) if (x.trim()) assert.match(x, /data-(kontras|huruf)|\.jm-baca/, x);
  const sisip = [], akar = { dataset: {}, querySelector: () => sisip[0] || null, ownerDocument: { head: { insertAdjacentHTML: (_, h) => sisip.push(h) } } };
  atur(akar, "huruf", "", gudang()); assert.equal(sisip.length, 0);
  atur(akar, "huruf", "besar", gudang()); atur(akar, "kontras", "tinggi", gudang());
  assert.equal(sisip.length, 1); assert.match(sisip[0], /href="\/inti\/baca\.css"/);
});
test("tombol kaki mencerminkan keadaan; CSS punya blok terang dan gelap untuk kontras", () => {
  const h = bacaHtml((k) => k, { dataset: { huruf: "besar" } });
  assert.equal([...h.matchAll(/aria-pressed="true"/g)].length, 1);
  assert.match(h, /data-nilai="besar" aria-pressed="true"/);
  assert.doesNotMatch(h, /data-i18n=""/); // kunci kosong membuat ganti bahasa menghapus label A, A+, A++
  for (const x of ["A", "A+", "A++"]) assert.ok(h.includes(`<span>${x}</span>`), x);
  const css = baca("inti/baca.css");
  for (const s of ['html:root[data-kontras="tinggi"]{', ':not([data-theme="light"])', '[data-theme="dark"]', 'data-huruf="besar"', 'data-huruf="sangat"']) assert.ok(css.includes(s), s);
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
