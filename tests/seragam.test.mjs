// Gerbang keseragaman: utang CSS di tests/seragam.json hanya boleh turun, dan dua blok tema gelap harus kembar.
import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";

const AKAR = fileURLToPath(new URL("..", import.meta.url));
const baca = (f) => readFileSync(AKAR + f, "utf8");
const tanpaKomentar = (s) => s.replace(/\/\*[\s\S]*?\*\//g, "");
const CSS = readdirSync(AKAR + "public", { recursive: true })
  .filter((f) => f.endsWith(".css") && !f.startsWith("vendor") && f !== "inti/tema.css")
  .map((f) => ({ f, s: tanpaKomentar(baca("public/" + f)) }));
const { aturan } = JSON.parse(baca("tests/seragam.json"));

function hitung(a) {
  let n = 0;
  for (const { f, s } of CSS) {
    if (a.cakupan === "luar-inti" && f.startsWith("inti/")) continue;
    // "selektor": satu hit per aturan yang selektornya cocok; "isi": tiap kemunculan
    const bahan = a.jenis === "selektor" ? (s.match(/[^{}]+(?=\{)/g) || []).filter((x) => !x.trim().startsWith("@")) : [s];
    for (const x of bahan) n += a.jenis === "selektor" ? +new RegExp(a.pola).test(x) : (x.match(new RegExp(a.pola, "g")) || []).length;
  }
  return n;
}

for (const a of aturan) {
  test(`${a.id} ${a.judul}: tidak lebih dari ${a.batas}`, () => {
    const n = hitung(a);
    assert.ok(n <= a.batas, `${n} temuan, batas ${a.batas}. Pakai komponen inti atau token tema.css, jangan naikkan batas.`);
  });
}

test("batas tidak pernah dinaikkan dan aturan tidak dihapus", () => {
  for (const rev of ["HEAD", "HEAD^"]) {
    let lama;
    try { lama = JSON.parse(execFileSync("git", ["show", rev + ":tests/seragam.json"], { cwd: AKAR, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] })); } catch { continue; }
    for (const l of lama.aturan) {
      const a = aturan.find((x) => x.id === l.id);
      assert.ok(a, `${l.id} dihapus`);
      assert.ok(a.batas <= l.batas, `${l.id}: batas naik ${l.batas} -> ${a.batas}`);
    }
  }
});

test("tema kembar: blok gelap @media sama persis dengan [data-theme=dark]", () => {
  const s = tanpaKomentar(baca("public/inti/tema.css"));
  const blok = [...s.matchAll(/(:root:not\(\[data-theme="light"\]\)|:root\[data-theme="dark"\])\s*\{([^}]*)\}/g)].map((m) => m[2].replace(/\s+/g, ""));
  assert.equal(blok.length, 2);
  assert.equal(blok[0], blok[1]);
});

test("token hex: tiap token warna terang punya pasangan gelap berbentuk sama", () => {
  const s = tanpaKomentar(baca("public/inti/tema.css"));
  const hex = (b) => new Set([...b.matchAll(/(--[\w-]+)\s*:\s*#[0-9a-fA-F]{3,8}\b/g)].map((m) => m[1]));
  const gelap = s.match(/:root\[data-theme="dark"\]\s*\{([^}]*)\}/)[1], terang = hex(s.slice(0, s.indexOf("@media (prefers-color-scheme")));
  for (const k of hex(gelap)) assert.ok(terang.has(k), `${k} hanya ada di tema gelap`);
  for (const [, k, v] of gelap.matchAll(/(--(?:ink|ink2|head|card|paper|surface|line|accent|ok|warn|bad|info))\s*:\s*([^;]+)/g)) assert.match(v.trim(), /^#[0-9a-fA-F]{6}$/, k);
});
