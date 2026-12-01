/* Gerbang aksesibilitas dasar: kontras teks di atas isian aksen (WCAG AA 4,5:1) di kedua tema,
   tautan "Lewati ke isi" di kepala situs, dan lembar direktori memakai <dialog> bawaan. */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";

const baca = (p) => readFileSync(new URL("../" + p, import.meta.url), "utf8");

const luminans = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const rasio = (a, b) => { const [x, y] = [luminans(a), luminans(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

test("rumus kontras: hitam di putih 21:1", () => assert.equal(Math.round(rasio("#000000", "#FFFFFF")), 21));

test("--on-accent di atas --accent-isi >= 4,5:1 di terang dan kedua blok gelap", () => {
  const css = baca("public/inti/tema.css");
  const pasangan = [...css.matchAll(/--accent-isi:(#[0-9A-Fa-f]{6});\s*--on-accent:(#[0-9A-Fa-f]{6})/g)];
  assert.equal(pasangan.length, 3, "harus ada tiga blok: terang, @media gelap, [data-theme=dark]");
  for (const [, isi, teks] of pasangan) assert.ok(rasio(isi, teks) >= 4.5, `${teks} di ${isi} = ${rasio(isi, teks).toFixed(2)}:1`);
});

test("kepala situs punya tautan Lewati ke isi dengan teks di tiga bahasa", () => {
  const js = baca("public/inti/kepala.js");
  assert.match(js, /class="jm-lewati"[^>]*data-i18n="jm\.lewati"/);
  assert.ok(js.indexOf("jm-lewati") < js.indexOf('id="burger"'), "tautan lewati harus elemen pertama yang bisa difokus di kepala");
  for (const b of ["id", "en", "zh"]) assert.ok(JSON.parse(baca(`public/i18n/${b}.json`))["jm.lewati"], `jm.lewati kosong di ${b}.json`);
  assert.match(baca("public/inti/gaya.css"), /\.jm-lewati:focus-visible\{transform:none\}/);
});

test("lembar direktori memakai <dialog> + showModal, tanpa role/aria-modal dan tanpa kunci gulir di body", () => {
  // inti + modul malas public/direktori/*.js (lembar dan laci dibangun di modul)
  const html = baca("public/direktori.html"), js = [baca("public/direktori.js"), ...readdirSync(new URL("../public/direktori", import.meta.url)).filter((f) => f.endsWith(".js")).sort().map((f) => baca("public/direktori/" + f))].join("\n");
  for (const id of ["akLembar", "akSheet"]) assert.match(html, new RegExp(`<dialog id="${id}"[^>]*aria-labelledby=`));
  assert.doesNotMatch(html, /aria-modal|role="dialog"/);
  assert.match(js, /\.showModal\(\)/);
  assert.match(js, /<dialog class="ak-drawer" id="akDrawer" aria-labelledby=/);
  assert.doesNotMatch(js, /body\.style\.overflow|\$\("ak(Lembar|Sheet|Drawer)"\)\.hidden/);
});
