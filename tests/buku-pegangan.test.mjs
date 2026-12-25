// Buku Pegangan (docs/buku-pegangan) tidak boleh basi: halaman, modul, rute, dan bukti butir selera dicocokkan dengan kode yang berjalan.
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { SEMUA } from "../public/inti/peta_situs.js";

const D = "docs/buku-pegangan/", baca = (f) => readFileSync(f, "utf8");
const bp = readdirSync(D).filter((f) => /^bp-\d\d-.*\.md$/.test(f)).sort();
const isi = Object.fromEntries(bp.map((f) => [f.slice(0, 5), baca(D + f)]));

test("BP-00 sampai BP-10 lengkap dan disebut di BP-00", () => {
  assert.deepEqual(Object.keys(isi), Array.from({ length: 11 }, (_, i) => "bp-" + String(i).padStart(2, "0")));
  assert.deepEqual(bp.slice(1).filter((f) => !isi["bp-00"].includes("| " + f.slice(0, 5).toUpperCase() + " |")), []);
});
test("BP-03 memuat tiap halaman di peta situs tepat sekali, tanpa halaman yang sudah tidak ada", () => {
  const ada = [...isi["bp-03"].matchAll(/^### `([^`]+)`/gm)].map((m) => m[1]), nyata = SEMUA.map((x) => x.jalur);
  assert.deepEqual(nyata.filter((j) => !ada.includes(j)), [], "tambahkan bloknya di bp-03");
  assert.deepEqual(ada.filter((j, i) => !nyata.includes(j) || ada.indexOf(j) !== i), [], "hapus dari bp-03");
  assert.match(isi["bp-03"], new RegExp(`\\| Total \\|\\s*\\| ${nyata.length} \\|`), "perbarui tabel jumlah");
});
test("BP-10 memuat tiap modul src/ dan tiap skrip npm", () => {
  assert.deepEqual(readdirSync("src").filter((f) => f.endsWith(".js") && !isi["bp-10"].includes("src/" + f)), []);
  assert.deepEqual(Object.keys(JSON.parse(baca("package.json")).scripts).filter((k) => !isi["bp-10"].includes(k)), []);
});
test("butir selera BP-00 bernomor urut dan tiap butir punya gerbang, bukti uji, atau alasan diperiksa mata", () => {
  const t = isi["bp-00"], sel = t.slice(t.indexOf("## Selera tampilan"), t.indexOf("## Resep halaman baru")), peta = JSON.parse(baca("tests/buku-peta.json"));
  const butir = [...sel.matchAll(/^(\d+)\. (.*)$/gm)].map((m) => [m[1], m[2]]);
  assert.deepEqual(butir.map(([n]) => +n), butir.map((_, i) => i + 1));
  assert.deepEqual(butir.filter(([n, x]) => !/Gerbang: /.test(x) && !peta.uji[n] && !peta.mata[n]).map(([n]) => n), []);
  const rusak = [];
  for (const [n, x] of butir) if (/Gerbang: /.test(x)) for (const [, f] of x.slice(x.indexOf("Gerbang: ")).matchAll(/`(tests\/[^`]+\.mjs)`/g)) if (!existsSync(f)) rusak.push(`${n}: ${f}`);
  for (const [n, [f, teks]] of Object.entries(peta.uji)) if (!existsSync(f) || !baca(f).includes(teks)) rusak.push(`${n}: ${f} tanpa "${teks}"`);
  assert.deepEqual(rusak, []);
});
test("berkas yang dirujuk buku ada, dan tulisannya tanpa garis panjang", () => {
  const hilang = [];
  for (const [k, t] of Object.entries(isi)) {
    assert.doesNotMatch(t, /[\u2013\u2014\u00b7]/, k);
    // baris temuan ("tidak ada", "tidak ditemukan") dan nama contoh (x.html) memang menyebut berkas yang tidak ada
    for (const [, f] of t.split("\n").filter((b) => !/tidak (ada|ditemukan|dibuat|dipakai|pernah)/.test(b)).join("\n").matchAll(/`((?:public|src|tests|scripts|docs|migrations)\/[\w./-]+\.(?:js|mjs|css|html|md|sql|sh))`/g)) if (!existsSync(f) && !/\/(admin_)?x\.\w+$/.test(f)) hilang.push(`${k}: ${f}`);
  }
  assert.deepEqual([...new Set(hilang)], []);
});
