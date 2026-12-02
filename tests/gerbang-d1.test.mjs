// Gerbang: akses D1 HANYA di src/hak.js dan src/hak/** (KP D7, KPV 2.1, DT 5.7; butir 41 memecah hak.js ke src/hak/).
// Pemindai punya fixture jahat yang harus memerahkannya. Modul di luar pintu hanya boleh mengimpor ./hak.js, bukan src/hak/**.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const POLA = [/\benv\s*\.\s*DB\b/, /\bDB\s*\.\s*(prepare|batch|exec|dump)\b/, /\.\s*prepare\s*\(/, /\.\s*batch\s*\(/, /\.\s*exec\s*\(/, /\[\s*["'`](DB|prepare|batch|exec)["'`]\s*\]/];

// Buang komentar dan isi string agar teks penjelasan tak memicu; kode nyata tetap diperiksa.
export function bersihkan(kode) {
  return kode.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:])\/\/.*$/gm, "$1");
}
export function temuan(kode) {
  const b = bersihkan(kode);
  return POLA.filter((p) => p.test(b)).map(String);
}
function berkas(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((d) => d.isDirectory() ? berkas(path.join(dir, d.name)) : /\.(js|mjs)$/.test(d.name) ? [path.join(dir, d.name)] : []);
}

// Pintu D1: tepat src/hak.js atau berkas di bawah folder src/hak/. Jalur dinormalkan; src/hakx/, src/hak2.js, src/lain/hak.js bukan pintu.
export function pintuD1(f) {
  const r = path.relative("src", path.normalize(f)).split(path.sep);
  return r[0] !== ".." && ((r.length === 1 && r[0] === "hak.js") || (r.length > 1 && r[0] === "hak"));
}

test("src/** selain hak.js dan src/hak/** tidak menyentuh D1", () => {
  const liar = berkas("src").filter((f) => !pintuD1(f))
    .map((f) => [f, temuan(fs.readFileSync(f, "utf8"))]).filter(([, t]) => t.length);
  assert.deepEqual(liar, [], "akses D1 liar di luar src/hak.js dan src/hak/**");
});

test("pintu D1 sempit: hanya src/hak.js dan src/hak/**", () => {
  for (const ok of ["src/hak.js", "src/hak/inti.js", "src/hak/pesan.js"]) assert.ok(pintuD1(ok), ok);
  for (const no of ["src/hak2.js", "src/hakx/a.js", "src/lain/hak.js", "src/lain/hak/a.js", "src/hak/../worker.js", "hak.js", "public/hak/a.js", "src/hak"]) assert.ok(!pintuD1(no), no);
});

test("src/hak/** memang memegang D1 (pemindai tidak buta)", () => {
  assert.ok(temuan(fs.readFileSync("src/hak/inti.js", "utf8")).length > 0);
  assert.ok(berkas("src/hak").filter((f) => temuan(fs.readFileSync(f, "utf8")).length).length > 1);
});

test("hanya src/hak.js yang mengimpor src/hak/**: modul lain lewat pintu ./hak.js", () => {
  const liar = berkas("src").filter((f) => !pintuD1(f))
    .filter((f) => /(?:from|import)\s*["'][^"']*\/hak\/[^"']*["']/.test(fs.readFileSync(f, "utf8")));
  assert.deepEqual(liar, [], "impor langsung ke src/hak/** dari luar pintu");
});

test("fixture jahat memerahkan pemindai", () => {
  const jahat = [
    "const r = await env.DB.prepare('SELECT 1').first();",
    "const { DB } = env; await DB.prepare('x').run();",
    "const s = db.prepare(`DELETE FROM akun`);",
    "await env['DB'].batch([a, b]);",
    "await x.exec('DROP TABLE akun');",
    "env\n  .DB\n  .prepare('x')",
    "/* aman */ const d = env.DB; // bukan komentar penuh",
  ];
  for (const k of jahat) assert.ok(temuan(k).length > 0, `lolos tanpa terdeteksi: ${k}`);
  for (const aman of ["// env.DB.prepare ada di hak.js", "/* .batch( */ const x = 1;", "await hak.baca(env, akun, 'akun', {});"]) {
    assert.deepEqual(temuan(aman), [], aman);
  }
});
