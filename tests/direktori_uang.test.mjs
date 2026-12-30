// Paket ponsel-muat: uang direktori per bahasa, galat tab + Ulang, fokus tabel, dan aturan CSS ponsel.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import { pathToFileURL, fileURLToPath } from "node:url";

const PUBLIK = fileURLToPath(new URL("../public", import.meta.url));
registerHooks({ resolve: (s, c, lanjut) => lanjut(/^\/(i18n|inti\/)/.test(s) ? pathToFileURL(PUBLIK + s).href : s, c) });
const baca = (p) => readFileSync(`${PUBLIK}/${p}`, "utf8");
globalThis.document = { addEventListener() {} }; // inti/umum.js memasang pendengar saat diimpor

const { angka } = await import("../public/i18n.js");
const sumber = baca("direktori.js").split("\n").filter((b) => /^\s*const (SATUAN|ringkasUang|fmt1|angka) = /.test(b)).join("\n");
const ringkas = (b) => {
  const kamus = JSON.parse(baca(`i18n/${b}.json`));
  const JM = { angka: (n, o) => angka(n, { ...o, bahasa: b }) };
  return new Function("globalThis", "JM", "t", `${sumber}\nreturn ringkasUang;`)({ JM }, JM, (k) => kamus[k] ?? k);
};

test("uang: satu desimal bila tidak bulat, satuan mengikuti bahasa", () => {
  assert.equal(ringkas("id")(6.4e9, "Rp"), "Rp 6,4 miliar");
  assert.equal(ringkas("en")(6.4e9, "Rp"), "Rp 6.4 billion");
  assert.equal(ringkas("en")(2e12, "US$"), "US$ 2 trillion");
  assert.equal(ringkas("id")(999_999_999, "Rp"), "Rp 1 miliar");
  assert.equal(ringkas("id")("salah", "Rp"), "Rp 0");
});

/* ---------- tab gagal muat ---------- */
const dengar = () => ({ addEventListener(n, f) { this["on" + n] = f; } });
/* Panel tiruan: isi asli tetap, galat disisipkan di depannya (seperti insertAdjacentHTML "afterbegin"). */
const panel = (isi) => {
  const p = {
    isi, galat: null, hidden: false, setAttribute() {}, kerangka: 0, previousElementSibling: null,
    get textContent() { return p.isi.replace(/<[^>]*>/g, ""); },
    querySelectorAll: () => (p.isi.includes("jm-hantu") ? [{ remove() { p.isi = ""; } }] : []),
    querySelector: (s) => (s === ":scope > .jm-galat-tab" ? p.galat : null),
    insertAdjacentHTML(di, html) {
      if (di === "beforebegin") { p.kerangka++; p.previousElementSibling = { remove() { p.previousElementSibling = null; } }; return; }
      const tombol = dengar(); p.galat = { html, classList: { add() {} }, tombol, querySelector: () => tombol, remove() { p.galat = null; } };
    },
    get firstElementChild() { return p.galat; },
  };
  return p;
};

test("tab: muat ditolak menampilkan galat, juga di pembungkus kosong; Ulang memuat ulang halaman", async () => {
  const pn = { p1: panel('<div id="rdKabIsi"></div>'), p2: panel('<div class="jm-hantu"></div>') };
  const wadah = { ...dengar(), setAttribute() {}, querySelectorAll: () => [] };
  let ulang = 0, hash = null;
  Object.assign(globalThis, { document: { getElementById: (id) => pn[id], addEventListener() {} }, location: { hash: "", pathname: "/x", search: "", reload() { ulang++; } }, history: { replaceState(a, b, u) { hash = u; } }, addEventListener() {}, dispatchEvent() {}, requestAnimationFrame: (f) => setTimeout(f, 0) });
  const { tabHalaman } = await import("../public/inti/tab_halaman.js");
  const galatAsli = console.error; console.error = () => {};
  let n = 0;
  const gagal = async () => { n++; throw new Error("putus"); };
  const { buka } = tabHalaman(wadah, { label: "x", tab: [{ k: "a", ikon: "cari", teks: "y", panel: "p1", muat: gagal }, { k: "b", ikon: "cari", teks: "y", panel: "p2", muat: gagal }] });
  await buka("a");
  assert.match(pn.p1.galat.html, /role="alert"/);
  assert.equal(pn.p1.isi, '<div id="rdKabIsi"></div>'); // isi panel tidak diganti
  await buka("b");
  assert.ok(pn.p2.galat);
  assert.equal(pn.p2.isi, ""); // kerangka dibuang
  n = 0;
  await buka("a"); // penanda "sudah dimuat" di pemanggil tidak boleh membuat panel tampak beres
  assert.ok(pn.p1.galat);
  assert.equal(n, 0);
  pn.p2.galat.tombol.onclick();
  assert.equal(hash, "/x#b"); // halaman dimuat ulang di tab yang gagal
  assert.equal(ulang, 1);
  // kerangka: tampil di panel kosong selama memuat, hilang sesudahnya; panel yang sudah berisi tidak diberi kerangka
  let lepas; const tunggu = new Promise((r) => { lepas = r; });
  Object.assign(pn, { p3: panel("<div></div>"), p4: panel("<p>isi</p>") });
  const dua = tabHalaman(wadah, { label: "x", tab: [{ k: "c", ikon: "cari", teks: "y", panel: "p3", muat: () => tunggu }, { k: "d", ikon: "cari", teks: "y", panel: "p4", muat: async () => {} }] });
  const jalan = dua.buka("c");
  await new Promise((r) => setTimeout(r, 50));
  assert.ok(pn.p3.previousElementSibling);
  lepas(); await jalan;
  assert.equal(pn.p3.previousElementSibling, null);
  await dua.buka("d");
  assert.equal(pn.p4.kerangka, 0);
  console.error = galatAsli;
});

/* ---------- fokus tabel ---------- */
test("urut: fokus kembali ke tombol kolom yang sama sesudah gambar ulang", async () => {
  const { jagaFokus } = await import("../public/sistem_umum.js");
  const tombol = (dataset) => ({ dataset, classList: { contains: () => false }, focus() { document.activeElement = this; } });
  const lama = tombol({ kol: "nama" }), baru = tombol({ kol: "nama" });
  globalThis.document = { activeElement: lama };
  const akar = { isi: lama, contains(x) { return x === this.isi; }, querySelector(s) { return s === '.jm-urut[data-kol="nama"]' ? this.isi : null; }, querySelectorAll: () => [] };
  jagaFokus(akar, () => { akar.isi = baru; });
  assert.equal(document.activeElement, baru);
  const luar = tombol({});
  document.activeElement = luar;
  jagaFokus(akar, () => {});
  assert.equal(document.activeElement, luar); // fokus di luar tabel tidak dicuri
});

test("CSS ponsel: label kartu tidak ditimpa, urut tampil, batang membungkus", () => {
  const jm = baca("inti/jm.css"), an = baca("analisis.css");
  assert.match(jm, /:has\(td\[data-label\]\),:has\(td\[data-l\]\)\) td\{display:flex;[^}]*width:auto;[^}]*white-space:normal/);
  assert.ok(jm.includes("thead:has(.jm-urut) th:not(:has(.jm-urut)){display:none}"));
  assert.ok(an.includes(".jm-bar-val{position:static;transform:none;flex:0 0 100%;color:var(--ink);white-space:normal}"));
});
