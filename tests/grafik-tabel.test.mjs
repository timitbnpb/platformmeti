// REKOMENDASI-150 no 140: tiap grafik grafik.js punya "Lihat angka" (details asli, papan ketik) yang membuka tabel dari data yang sama, disusun saat dibuka.
import { test } from "node:test";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { pathToFileURL, fileURLToPath } from "node:url";

const PUBLIK = fileURLToPath(new URL("../public", import.meta.url));
registerHooks({ resolve: (s, c, lanjut) => lanjut(/^\/(i18n|inti\/)/.test(s) ? pathToFileURL(PUBLIK + s).href : s, c) });
class El {
  constructor(tag = "") { this.tag = tag; this.anak = []; this.html = ""; this.dataset = {}; this.pasang = {}; }
  set innerHTML(v) { this.html = v; this.anak = []; }
  get innerHTML() { return this.html; }
  append(...x) { for (const a of x) this.anak = [...this.anak.filter((b) => b !== a), a]; }
  addEventListener(j, f) { this.pasang[j] = f; }
  insertAdjacentHTML(_, h) { this.html += h; }
  querySelector(s) { return this.html.includes("<" + s) ? {} : null; }
}
let Grafik, ubahLebar;
globalThis.document = { body: {}, addEventListener() {}, querySelectorAll: () => [], createElement: (t) => new El(t) };
globalThis.addEventListener = () => {};
globalThis.MutationObserver = class { observe() {} };
globalThis.ResizeObserver = class { constructor(f) { ubahLebar = f; } observe() {} disconnect() {} };
globalThis.HTMLElement = El;
globalThis.customElements = { get: () => Grafik, define: (_, K) => { Grafik = K; } };
globalThis.innerWidth = 1280;
const g = await import("../public/grafik.js");

function pasang(html) {
  const el = new Grafik();
  el.dataset.g = html.match(/data-g="(\d+)"/)[1];
  el.connectedCallback();
  return el;
}
const buka = (d) => { d.open = true; d.pasang.toggle(); return d.html; };
const sel = (h) => [...h.matchAll(/<t[hd][^>]*>([^<]*)<\/t[hd]>/g)].map((m) => m[1]);

test("tabel disusun hanya saat dibuka, sekali, dan bertahan saat grafik digambar ulang", () => {
  const el = pasang(g.kolom([{ label: "<b>2024</b>", v: 1500 }, { label: "2025", v: 2 }]));
  const [d] = el.anak;
  assert.equal(d.tag, "details");
  assert.equal(d.anak[0].tag, "summary", "summary = tombol yang bisa difokus dan ditekan dengan papan ketik");
  assert.ok(!d.html.includes("<table"), "belum dibuka: belum ada tabel");
  d.open = false; d.pasang.toggle();
  assert.ok(!d.html.includes("<table"));
  const h = buka(d);
  assert.deepEqual(sel(h).slice(2), ["&lt;b&gt;2024&lt;/b&gt;", "1.500", "2025", "2"]);
  assert.equal(buka(d).match(/<table/g).length, 1);
  ubahLebar([{ contentRect: { width: 400 } }]);
  assert.equal(el.anak[0], d, "tombol tidak hilang saat digambar ulang");
});

test("semua jenis grafik menghasilkan tabel dari datanya", () => {
  const kasus = [
    [g.batang([{ label: "a", v: 3, v0: 4 }]), ["a", "4", "3"]],
    [g.dumbbell([{ label: "a", a: 1, b: 2 }], { kepA: "2023", kepB: "2024" }), ["a", "1", "2"]],
    [g.garis(["2023", "2024"], [{ nama: "s", v: [5, null] }]), ["2023", "5", "2024", "-"]],
    [g.treemap([{ label: "kecil", v: 1 }, { label: "nol", v: 0 }, { label: "besar", v: 9 }]), ["besar", "9", "kecil", "1"]],
    [g.sebar([{ label: "a", x: 1, y: 2 }, { label: "rusak", x: null, y: 2 }]), ["a", "1,0", "2,0"]],
    [g.gantt([{ label: "a", rentang: [{ mulai: 2019.5, selesai: 2021 }] }, { label: "kosong", rentang: [] }], { dari: 2018, sampai: 2026 }), ["a", "2019-2021"]],
  ];
  for (const [html, harap] of kasus) {
    const isi = sel(buka(pasang(html).anak[0]));
    assert.deepEqual(isi.slice(-harap.length), harap);
    assert.ok(!isi.includes("rusak") && !isi.includes("nol") && !isi.includes("kosong"));
  }
});

test("grafik kosong tidak diberi tombol", () => assert.equal(g.sebar([]), ""));
