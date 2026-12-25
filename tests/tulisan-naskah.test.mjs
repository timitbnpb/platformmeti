// Naskah penyunting <-> blok (public/tulisan_isi.js): bolak-balik utuh, dan yang tidak sah tetap ditolak bersihIsi.
import test from "node:test";
import assert from "node:assert/strict";
import { bersihIsi, isiHtml, dariNaskah, keNaskah } from "../public/tulisan_isi.js";

test("bolak-balik semua jenis blok", () => {
  const n = "Paragraf satu.\nMasih satu.\n\n## Subjudul\n\n> Kutipan\n> -- Nama\n\n- a\n- b\n\n![Panel](/img/a.webp) | Foto: METI | milik METI\n\n[grafik:kapasitas-tren]\n";
  const isi = dariNaskah(n);
  assert.deepEqual(isi.map((b) => b.t), ["paragraf", "subjudul", "kutipan", "daftar", "gambar", "grafik"]);
  assert.equal(isi[2].oleh, "Nama");
  assert.deepEqual(bersihIsi(isi), isi);
  assert.deepEqual(dariNaskah(keNaskah(isi)), isi);
});

test("tautan javascript, gambar luar, dan grafik liar ditolak", () => {
  for (const n of ["[x](javascript:alert(1))", "![a](https://luar.example/x.png) | kredit | hak pakai", "[grafik:bebas]", ""]) assert.equal(bersihIsi(dariNaskah(n)), null, n);
});

test("tautan berkurung satu tingkat menjadi tautan; javascript: tetap ditolak", () => {
  const u = "https://en.wikipedia.org/wiki/A_(b)";
  assert.equal(isiHtml([{ t: "paragraf", teks: `[w](${u}) (lihat)` }]), `<p><a href="${u}" rel="noopener nofollow">w</a> (lihat)</p>`);
  assert.equal(bersihIsi([{ t: "paragraf", teks: "[x](javascript:alert((1)))" }]), null);
});
