/* Gerbang: tiap public/**\/*.js (selain vendor) bersintaks sah. Tanpa build step, satu berkas rusak mematikan halaman diam-diam.
   Satu proses node untuk semua berkas: vm.SourceTextModule hanya mengurai, tidak menjalankan. */
import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const PUBLIK = fileURLToPath(new URL("../public/", import.meta.url));
const berkas = readdirSync(PUBLIK, { recursive: true }).filter((f) => f.endsWith(".js") && !f.startsWith("vendor/")).sort();

const PENGURAI = `const vm=require("node:vm");let s="";process.stdin.on("data",(d)=>s+=d).on("end",()=>{const r=[];
for(const [n,k] of JSON.parse(s)){try{new vm.SourceTextModule(k,{identifier:n})}catch(e){r.push(n+": "+e.message)}}process.stdout.write(JSON.stringify(r))});`;
function rusak(pasangan) {
  const r = spawnSync(process.execPath, ["--experimental-vm-modules", "--no-warnings", "-e", PENGURAI], { input: JSON.stringify(pasangan), encoding: "utf8", maxBuffer: 1 << 24 });
  assert.equal(r.status, 0, r.stderr);
  return JSON.parse(r.stdout);
}

test("sintaks: berkas rusak ditolak, berkas sah diterima", () => {
  const r = rusak([["sah.js", "import x from './y.js'; export const a = await x?.b;"], ["kurung.js", "function f( {"], ["ganda.js", "const a = 1; const a = 2;"]]);
  assert.deepEqual(r.map((x) => x.split(":")[0]), ["kurung.js", "ganda.js"]);
});

test("sintaks: semua public/**/*.js selain vendor sah", () => {
  assert.ok(berkas.length > 300, `hanya ${berkas.length} berkas JS terbaca; jalur public/ salah?`);
  assert.deepEqual(rusak(berkas.map((f) => [f, readFileSync(PUBLIK + f, "utf8")])), []);
});

/* Fungsi bersama /inti yang dipanggil tanpa impor lolos pemeriksa sintaks tetapi mematikan halaman ("estPil is not defined").
   Berkas ditolak bila nama itu hanya pernah muncul sebagai panggilan: tidak diimpor, tidak dideklarasikan, tidak jadi parameter. */
const EKSPOR = new Set(berkas.filter((f) => f.startsWith("inti/")).flatMap((f) => [...readFileSync(PUBLIK + f, "utf8").matchAll(/^export (?:async )?(?:function|const) (\w{4,})/gm)].map((m) => m[1])));
const tanpaKomentar = (k) => k.replace(/<!--[\s\S]*?-->/g, "").replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|\s)\/\/.*$/gm, "$1");
function takDiimpor(kode) {
  const k = tanpaKomentar(kode), r = [];
  for (const n of new Set([...k.matchAll(/(?<![.\w$])(\w{4,})\(/g)].map((m) => m[1]))) {
    if (!EKSPOR.has(n) || new RegExp(`function\\*?\\s+${n}\\b`).test(k)) continue;
    if (!new RegExp(`(?<![.\\w$])${n}(?![\\w$(])`).test(k)) r.push(n);
  }
  return r;
}
test("impor: fungsi bersama yang dipanggil harus diimpor atau dideklarasikan", () => {
  assert.deepEqual(takDiimpor("const a = `${estPil()}`;"), ["estPil"]);
  assert.deepEqual(takDiimpor('import { estPil } from "/inti/bukti.js"; estPil();'), []);
  assert.deepEqual(berkas.map((f) => [f, takDiimpor(readFileSync(PUBLIK + f, "utf8"))]).filter(([, r]) => r.length), []);
});
