// Gerbang P12 dan P13: 300 nomor lengkap, tiap jawaban punya halaman atau sumber bertanggal, yang lain ditandai terbuka; peta dokumen sama dengan data.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";

const baca = (f) => readFileSync(new URL("../" + f, import.meta.url), "utf8");
const d = JSON.parse(baca("public/data/poin300.json"));
const kode = (p) => `${d.seksi[p.s].k + 1}-${p.n}`;
const status = (p) => (p.h ? "halaman" : p.r ? "sumber" : "terbuka");
const harus = [1, 2, 3].flatMap((k) => Array.from({ length: 100 }, (_, i) => `${k}-${i + 51}`));

test("300 nomor lengkap: tiap kategori 51 sampai 150, tanpa ganda", () => {
  assert.deepEqual(d.poin.map(kode), harus);
  assert.equal(d.seksi.length, 30);
  for (const p of d.poin) assert.ok(p.j.id && p.j.en && p.a.id && p.a.en, kode(p));
});
test("halaman yang dirujuk ada; catatan punya sumber https dan tanggal periksa", () => {
  assert.match(d.diperiksa, /^\d{4}-\d{2}-\d{2}$/);
  for (const p of d.poin) {
    if (p.h) assert.ok(existsSync(new URL(`../public${p.h.split(/[#?]/)[0]}.html`, import.meta.url)), `${kode(p)} ${p.h}`);
    assert.equal(!!p.r, !!p.c, `${kode(p)}: catatan dan sumber harus berpasangan`);
    if (p.r) { assert.ok(p.c.id && p.c.en, kode(p)); assert.match(d.sumber[p.r]?.url ?? "", /^https:\/\//, kode(p)); }
  }
});
test("PETA-300-POIN.md memuat 300 baris dengan status yang sama dengan data", () => {
  const baris = [...baca("docs/perencanaan/PETA-300-POIN.md").matchAll(/^\| (\d-\d+) \| .+? \| (halaman|sumber|terbuka) \|/gm)];
  assert.deepEqual(baris.map((m) => [m[1], m[2]]), d.poin.map((p) => [kode(p), status(p)]));
});
test("buku: kolom wajib terisi, ISBN sah bila ada, tautan perpustakaan atau penerbit", () => {
  const b = JSON.parse(baca("public/data/buku_ebt.json"));
  assert.ok(b.buku.length >= 15 && /^\d{4}-\d{2}-\d{2}$/.test(b.diperiksa));
  for (const x of b.buku) {
    assert.ok(x.judul && x.penulis && x.tahun && x.penerbit && x.bidang.id && x.bidang.en, x.judul);
    if (x.isbn) { const n = x.isbn.replaceAll("-", ""); assert.ok(n.length === 13 && [...n].reduce((a, c, i) => a + +c * (i % 2 ? 3 : 1), 0) % 10 === 0, x.judul); }
    assert.match(x.url, /^https:\/\/(openlibrary\.org\/isbn|penerbit\.brin\.go\.id)\//, x.judul);
  }
});
test("teks antarmuka ID dan EN setara, berkas tanpa style= dan tanpa em dash", () => {
  const [id, en] = ["id", "en"].map((l) => JSON.parse(baca(`public/i18n/${l}.json`)));
  for (const f of ["public/langkah300.js", "public/buku_ebt.js"]) {
    for (const m of baca(f).matchAll(/\bt\("((?:l3|pu\.bk)\.[\w.]+)"/g)) if (!m[1].endsWith(".")) assert.ok(id[m[1]] && en[m[1]], m[1]);
    assert.ok(!/\sstyle=/.test(baca(f)), f);
  }
  for (const f of ["public/langkah300.js", "public/buku_ebt.js", "public/data/poin300.json", "public/data/buku_ebt.json"]) assert.ok(!/[–—]/.test(baca(f)), f);
});
