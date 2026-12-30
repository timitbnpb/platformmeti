// Draf formulir (public/inti/borang.js pasangDraf): pulih sesudah dibuka lagi; rahasia, berkas, dan persetujuan tidak disimpan; akun lain tidak melihatnya.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

// borang.js memakai impor jalur mutlak (peramban): muat sumbernya dengan impor itu dibuang
const sumber = readFileSync(new URL("../public/inti/borang.js", import.meta.url), "utf8").replace(/^import .*$/gm, "");
const { pasangDraf } = await import("data:text/javascript," + encodeURIComponent(sumber));

const toko = new Map();
globalThis.sessionStorage = { getItem: (k) => toko.get(k) ?? null, setItem: (k, v) => toko.set(k, v), removeItem: (k) => toko.delete(k) };
const masukSebagai = (id) => toko.set("jm-saya", JSON.stringify({ masuk: true, id }));
const el = (name, type = "text", extra = {}) => ({ name, id: "", type, value: "", checked: false, readOnly: false, autocomplete: "off", hasAttribute: () => false, closest: () => null, ...extra });
const wadah = () => {
  const medan = [el("judul"), el("isi", "textarea"), el("sandi_baru"), el("kode", "text", { autocomplete: "one-time-code" }), el("kata", "password"), el("berkas", "file"), el("setuju", "checkbox", { value: "1" })];
  const dengar = {};
  return { medan, querySelectorAll: () => medan, addEventListener: (n, f) => { dengar[n] = f; }, removeEventListener: (n) => { delete dengar[n]; }, ketik: () => dengar.input?.() };
};

test("isian pulih untuk akun yang sama; rahasia, berkas, dan persetujuan tidak disimpan; hapus membuangnya", () => {
  masukSebagai(1);
  const a = wadah();
  assert.equal(pasangDraf(a, "berita").pulih, false);
  for (const e of a.medan) { if (e.type === "checkbox") e.checked = true; else e.value = "x-" + e.name; }
  a.ketik();
  const simpanan = [...toko].find(([k]) => k.startsWith("jm-draf:1:"))[1];
  assert.deepEqual(Object.keys(JSON.parse(simpanan)), ["judul", "isi"]);

  const b = wadah(), d = pasangDraf(b, "berita");
  assert.equal(d.pulih, true);
  assert.deepEqual(b.medan.map((e) => e.value).slice(0, 3), ["x-judul", "x-isi", ""]);
  assert.equal(b.medan.at(-1).checked, false);

  assert.equal(pasangDraf(wadah(), "kas").pulih, false, "formulir lain");
  masukSebagai(2);
  assert.equal(pasangDraf(wadah(), "berita").pulih, false, "akun lain");
  masukSebagai(1);
  d.buang();
  assert.equal(pasangDraf(wadah(), "berita").pulih, false);
});
test("kotak cari lembaga pulih walau id-nya berganti tiap kali formulir dibuka", () => {
  masukSebagai(3);
  const buka = (n) => { const w = wadah(), k = { dataset: { medan: "lembaga" } }; w.medan.push(el("lembaga", "hidden", { closest: () => k }), el("", "search", { id: "is" + n, closest: () => k })); return w; };
  const a = buka(7), d = pasangDraf(a, "proyek");
  a.medan.at(-2).value = "p_1"; a.medan.at(-1).value = "PT Contoh"; a.ketik();
  const b = buka(31);
  assert.equal(pasangDraf(b, "proyek").pulih, true);
  assert.deepEqual(b.medan.slice(-2).map((e) => e.value), ["p_1", "PT Contoh"]);
  d.buang();
});
