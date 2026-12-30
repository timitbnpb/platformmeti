// Nomor 106 dan 109: bagian halaman ikut sesudah masuk (hanya jalur dalam situs), dan token aktivasi bertahan saat dimuat ulang.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import { pathToFileURL, fileURLToPath } from "node:url";
import { jalurAman } from "../src/util.js";

const PUBLIK = fileURLToPath(new URL("../public", import.meta.url));
registerHooks({ resolve: (s, c, lanjut) => lanjut(/^\/(i18n|inti\/)/.test(s) ? pathToFileURL(PUBLIK + s).href : s, c) });
const { tujuanKe } = await import("../public/inti/umum.js");

test("bagian halaman tersambung ke tujuan, termasuk untuk jalur Google di server", () => {
  assert.equal(tujuanKe("/regulasi", "#konsultasi"), "/regulasi#konsultasi");
  assert.equal(tujuanKe("/kta", "#kta-iuran"), "/kta#kta-iuran");
  assert.equal(tujuanKe("/regulasi#hukum", "#konsultasi"), "/regulasi#hukum");
  assert.equal(tujuanKe("/regulasi", ""), "/regulasi");
  assert.equal(tujuanKe("/peta", "#totp=" + "a".repeat(64)), "/peta");
  assert.equal(jalurAman("/regulasi#konsultasi"), "/regulasi#konsultasi");
});
test("alamat luar dan javascript: ditolak, dengan atau tanpa bagian halaman", () => {
  for (const jahat of ["https://jahat.example/x", "//jahat.example", "/\\jahat.example", "javascript:alert(1)", " /a"]) assert.equal(tujuanKe(jahat, "#x"), "/", jahat);
  assert.equal(tujuanKe("/a", "#x y"), "/a");
  assert.equal(tujuanKe("/a", "javascript:alert(1)"), "/a");
});

// Potongan cabang aktivasi masuk.js dijalankan apa adanya dengan peramban tiruan.
test("token aktivasi: tersimpan saat datang, terbaca saat muat ulang", () => {
  const sumber = readFileSync(PUBLIK + "/masuk.js", "utf8");
  const potongan = sumber.slice(sumber.indexOf("const hash = new URLSearchParams(location.hash"), sumber.indexOf("try { const u = new URL(location.href); u.searchParams.delete(\"token\")"));
  const jalankan = new Function("location", "params", "sessionStorage", "URLSearchParams", potongan + "return token;");
  const simpanan = new Map(), ss = { getItem: (k) => simpanan.get(k) ?? null, setItem: (k, v) => simpanan.set(k, v) };
  const t = "b".repeat(64);
  assert.equal(jalankan({ hash: "#t=" + t }, new URLSearchParams(), ss, URLSearchParams), t);
  assert.equal(jalankan({ hash: "" }, new URLSearchParams(), ss, URLSearchParams), t, "muat ulang");
  simpanan.clear();
  assert.equal(jalankan({ hash: "" }, new URLSearchParams(), ss, URLSearchParams), "");
  assert.match(sumber, /await api\("\/api\/aktivasi"[^\n]*\n\s*try \{ sessionStorage\.removeItem\(KT\)/, "dihapus sesudah berhasil");
});

const { salahLangkah, catatLangkah } = await import("../public/inti/daftar_draf.js");
test("daftar: surel salah menunjuk kolom surel saja; isian benar tidak ditandai", () => {
  const isi = { nama: "Siti", surel: "siti@@x", hp: "0812 345-678", alasan: "Ingin ikut berjejaring." }, nilai = (id) => isi[id] || "";
  const id = (o) => salahLangkah(2, nilai, o).map((x) => x[0]);
  assert.deepEqual(salahLangkah(2, nilai, { setuju: true }), [["surel", "dft.salah.surel"]]);
  isi.surel = "siti@contoh.id";
  assert.deepEqual(id({ setuju: true }), []);
  assert.deepEqual(salahLangkah(1, nilai), [], "langkah 1 hanya memilih kategori");
  assert.deepEqual(id({ organisasi: true, setuju: true }), ["badan_nama", "pj_nama", "pj_kontak"]);
  assert.deepEqual(id({ organisasi: true, pjSaya: true, setuju: true }), ["badan_nama"], "penanggung jawab sendiri: tidak ditanya dua kali");
  isi.alasan = "";
  assert.deepEqual(id({ setuju: false }), ["alasan", "setuju"]);
});
test("daftar: tiap langkah maju tercatat sekali, muat ulang tidak menggandakan", () => {
  const r = { state: null, isi: [], pushState(s) { this.state = s; this.isi.push(s.dft); } };
  catatLangkah(r, 1); catatLangkah(r, 3); catatLangkah(r, 3); catatLangkah(r, 4); catatLangkah(r, 2);
  assert.deepEqual(r.isi, [2, 3, 4]);
});
