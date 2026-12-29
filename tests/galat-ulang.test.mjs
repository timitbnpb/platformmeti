// Nomor 112 dan 113: galat belum-masuk menawarkan Masuk; setiap tombol "Coba lagi" punya pendengar (bersama atau milik berkasnya).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { registerHooks } from "node:module";
import { pathToFileURL, fileURLToPath } from "node:url";

const PUBLIK = fileURLToPath(new URL("../public", import.meta.url));
registerHooks({ resolve: (s, c, lanjut) => lanjut(/^\/(i18n|inti\/)/.test(s) ? pathToFileURL(PUBLIK + s).href : s, c) });
const klik = [];
let muat = 0;
globalThis.document = { addEventListener: (j, f) => { if (j === "click") klik.push(f); }, documentElement: {} };
globalThis.location = { pathname: "/regulasi", search: "?a=1", hash: "#konsultasi", reload: () => { muat++; } };
const { galatHtml } = await import("../public/inti/umum.js");
const ketuk = (cocok) => { for (const f of klik) f({ target: { closest: (s) => (s === cocok ? {} : null) } }); };

test("belum masuk: tombol Masuk kembali ke halaman asal, tanpa Coba lagi", () => {
  for (const k of ["belum-masuk", "belum_masuk"]) {
    const h = galatHtml(k);
    assert.match(h, /href="\/masuk\?ke=%2Fregulasi%3Fa%3D1%23konsultasi"/);
    assert.doesNotMatch(h, /data-aksi="ulang"/);
  }
  assert.match(galatHtml("jaringan"), /data-aksi="ulang">/);
  assert.match(galatHtml("jaringan", true), /data-muat-ulang/);
});

test("Coba lagi bertanda memuat ulang halaman; yang punya pendengar sendiri tidak ikut dimuat ulang", () => {
  ketuk("[data-aksi=ulang]");
  assert.equal(muat, 0);
  ketuk("[data-muat-ulang]");
  assert.equal(muat, 1);
});

test("tiap berkas yang memakai galatHtml menangani ulang sendiri atau meminta muat ulang bersama", () => {
  // Berkas yang galatnya dirender di dalam wadah milik berkas lain yang sudah punya pendengar.
  const INDUK = new Set(["admin_arsip_lanjut.js", "iuran_layar.js", "sekretariat_umum.js", "admin_umum.js", "profil.js", "p.js", "o.js", "inti/umum.js", "inti/isian/borang_isian.js"]);
  const diam = readdirSync(PUBLIK, { recursive: true }).filter((f) => f.endsWith(".js") && !INDUK.has(f)).filter((f) => {
    const s = readFileSync(`${PUBLIK}/${f}`, "utf8");
    return /\bgalatHtml\(/.test(s) && !/aksi=\\?["']?ulang\\?["']?\]|aksi === "ulang"|\b[a-z] === "ulang"|, true\)/.test(s);
  });
  assert.deepEqual(diam, []);
});
