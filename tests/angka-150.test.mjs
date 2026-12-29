// Temuan angka REKOMENDASI-150: tabel grafik, batas tahun B24, pembulatan REC, pesan bea masuk, dan direktori pendanaan.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { registerHooks } from "node:module";
import { pathToFileURL, fileURLToPath } from "node:url";

const PUBLIK = fileURLToPath(new URL("../public", import.meta.url));
registerHooks({ resolve: (s, c, lanjut) => lanjut(/^\/(i18n|inti\/)/.test(s) ? pathToFileURL(PUBLIK + s).href : s, c) });
const teks = (f) => fs.readFileSync(PUBLIK + "/" + f, "utf8");
let Grafik;
class El {
  constructor() { this.anak = []; this.html = ""; this.dataset = {}; this.pasang = {}; }
  set innerHTML(v) { this.html = v; this.anak = []; }
  get innerHTML() { return this.html; }
  append(x) { this.anak.push(x); }
  addEventListener(j, f) { this.pasang[j] = f; }
  insertAdjacentHTML(_, h) { this.html += h; }
  querySelector() { return null; }
}
Object.assign(globalThis, { document: { body: {}, addEventListener() {}, querySelectorAll: () => [], createElement: () => new El() }, addEventListener() {}, innerWidth: 1280, HTMLElement: El,
  MutationObserver: class { observe() {} }, ResizeObserver: class { observe() {} disconnect() {} }, customElements: { get: () => Grafik, define: (_, K) => { Grafik = K; } } });
const g = await import("../public/grafik.js");
const sel = (html) => {
  const el = new Grafik(); el.dataset.g = html.match(/data-g="(\d+)"/)[1]; el.connectedCallback();
  const [d] = el.anak; d.open = true; d.pasang.toggle();
  return [...d.html.matchAll(/<t[hd][^>]*>([^<]*)<\/t[hd]>/g)].map((m) => m[1]);
};

test("tabel kolom memakai nama walau label sumbu dikosongkan", () => {
  assert.ok(sel(g.kolom([{ nama: "Sep 2026", label: "", v: 2 }])).includes("Sep 2026"));
  assert.match(teks("transisi.js"), /\(\{ nama: BLN\(x\.periode\), label:/);
});

test("tabel garis bisa menampilkan satuan utuh, tidak 0,0", () => {
  const h = sel(g.garis(["Feb"], [{ nama: "pensiun", v: [0.011] }], { d: 1, satuan: "tCO2e", sel: (v) => String(Math.round(v * 1000)) }));
  assert.deepEqual(h.slice(-3), ["pensiun (tCO2e)", "Feb", "11"]);
  assert.match(teks("karbon.js"), /satuan: "tCO2e", sel: \(v\) => num\(v == null \? v : v \* 1000\)/);
});

test("B24 tidak menerima tahun di bawah minimum /hitung; tautan REC membulatkan ke atas", () => {
  assert.match(teks("alat/usaha.js"), /nilai: t\?\.tahun \?\? null, min: 2030,/);
  assert.match(teks("pasar_hijau_jalur.js"), /mwh: Math\.ceil\(isi\.kwh \/ 1000\)/);
});

test("pesan isi bea hanya saat bea/PPN memang belum berpengaruh", () => {
  assert.match(teks("insentif_hitung.js"), /\|\| r\.tanpa\.capex !== r\.dengan\.capex \? "" :/);
});

test("direktori pendanaan: PPN panas bumi mengikuti Pasal 28", () => {
  const b = JSON.parse(teks("data/pendanaan.json")).pendanaan.find((x) => x.id === "sk_ins_ppn_panas_bumi");
  assert.match(b.nama, /tidak dipungut/i);
  assert.match(b.cara.join(" "), /Pasal 28/);
});
