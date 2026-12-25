// Formulir berisi sandi atau kode: tanpa skrip, peramban mengirim sendiri. method="post" menjaga isian tidak masuk ke alamat halaman
// (riwayat, log), dan tombol kirim terkunci di HTML sampai masuk.js memasang penangannya. Perilaku di peramban: e2e-browser/alur.spec.mjs 2b.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
const dir = new URL("../public/", import.meta.url), baca = (f) => readFileSync(new URL(f, dir), "utf8");
const RAHASIA = /type="password"|autocomplete="(one-time-code|current-password|new-password)"/;

export const langgar = (html) => [...html.matchAll(/<form\b([^>]*)>([\s\S]*?)<\/form>/g)].filter(([, a, isi]) => RAHASIA.test(isi)
  && !(/\bmethod="post"/.test(a) && [...isi.matchAll(/<button\b[^>]*type="submit"[^>]*>/g)].every(([b]) => /\sdisabled\b/.test(b)))).length;

test("formulir rahasia di semua halaman statis memakai POST dan tombol terkunci", () => {
  const berkas = readdirSync(dir).filter((f) => f.endsWith(".html")), rahasia = berkas.filter((f) => /<form\b/.test(baca(f)) && RAHASIA.test(baca(f)));
  assert.deepEqual(rahasia.sort(), ["aktivasi.html", "ganti-sandi.html", "masuk.html"]);
  assert.deepEqual(berkas.filter((f) => langgar(baca(f))), []);
});
test("pemeriksa menolak formulir tanpa POST atau dengan tombol terbuka", () => {
  const f = (a, b) => `<form ${a}><input type="password"><button type="submit" ${b}>x</button></form>`;
  assert.deepEqual([langgar(f("", "disabled")), langgar(f('method="post"', "")), langgar(f('method="post"', "disabled"))], [1, 1, 0]);
});
test("masuk.js membuka tombol hanya sesudah penangan submit terpasang", () => {
  const cabang = baca("masuk.js").split(/halaman === "(?:masuk|aktivasi|ganti-sandi)"\) \{/).slice(1);
  assert.equal(cabang.length, 3);
  for (const c of cabang) { const p = c.indexOf('form.addEventListener("submit"'), b = c.indexOf("  kirim.disabled = "); assert.ok(p >= 0 && b > p); }
});
