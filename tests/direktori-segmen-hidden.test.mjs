import test from "node:test"; import assert from "node:assert/strict"; import fs from "node:fs";
// Akar: .ak-kepala-nav>.ak-seg.ak-kelompok{display:grid!important} mengalahkan atribut hidden,
// sehingga segmen Orang (#akPkSeg) tetap tampil di tab Organisasi. Aturan [hidden] wajib ada.
test("segmen kepala direktori: [hidden] menang atas display:grid!important", () => {
  const c = fs.readFileSync(new URL("../public/direktori.css", import.meta.url), "utf8");
  assert.match(c, /\.ak-kepala-nav>\.ak-seg\[hidden\]\{display:none!important\}/);
  assert.match(c, /\.ak-seg\.ak-kelompok[^{]*\{[^}]*display:grid!important/);
  // Aturan [hidden] di atas masih kalah dari aturan segmen di inti/jm.css (dimuat sesudah direktori.css, display:grid!important,
  // spesifisitas lebih tinggi). Yang menang: aturan berspesifisitas id lewat :is(), dan jm.css tidak boleh memakai id di aturan itu.
  assert.match(c, /\.ak-kepala-nav>:is\(\.ak-seg,#akSubTab\)\[hidden\]\{display:none!important\}/);
  const jm = fs.readFileSync(new URL("../public/inti/jm.css", import.meta.url), "utf8");
  for (const [sel] of jm.matchAll(/[^{}]*\.ak-seg[^{}]*(?=\{[^}]*display:grid!important)/g)) assert.doesNotMatch(sel, /#/, "aturan segmen jm.css berspesifisitas id akan mengalahkan [hidden] lagi");
});
