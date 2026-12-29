// B37-B42: sinonim energi dua arah, ejaan terdekat, jenis indeks baru, dan jawaban angka yang hanya muncul bila yakin.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, writeFileSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { norm, jerami, cari, saranEjaan } from "../public/inti/cari_rumus.js";
import { bangunIndeks } from "../scripts/pipa/indeks_cari.mjs";

const item = (j) => ({ g: "p", judul: j, j: norm(j), h: jerami(j) });
const temu = (ix, q) => (cari(ix, q, 9).get("p") || []).map((x) => x.judul);

test("sinonim dua arah, solar subsidi bukan surya", () => {
  const ix = ["PLTS Cirata", "Solar Panel Batam", "Geothermal Kamojang", "Angin Sidrap", "Kuota solar subsidi"].map(item);
  for (const q of ["surya", "fotovoltaik", "panel surya", "solar"]) assert.ok(temu(ix, q).includes("PLTS Cirata"), q);
  assert.ok(temu(ix, "plts").includes("Solar Panel Batam"));
  assert.ok(temu(ix, "panas bumi").includes("Geothermal Kamojang") && temu(ix, "pltp").includes("Geothermal Kamojang"));
  assert.ok(temu(ix, "bayu").includes("Angin Sidrap"));
  assert.ok(!temu(ix, "surya").includes("Kuota solar subsidi"));
  assert.deepEqual(temu(ix, "solar subsidi"), ["Kuota solar subsidi"]);
  assert.ok(temu(ix, "berapa surya di cirata").includes("PLTS Cirata"), "kata tanya tidak ikut disyaratkan");
});
test("ejaan terdekat", () => {
  assert.equal(saranEjaan([item("Pertamina Geothermal")], "pertanima geotremal"), "pertamina geothermal");
  assert.equal(saranEjaan([item("Pertamina")], "xqzvwk"), "");
});
test("indeks memuat halaman peta situs, analisis, alat, angka kunci", () => {
  const ix = bangunIndeks();
  for (const g of ["analisis", "alat", "angka"]) assert.ok(ix[g]?.length, g);
  assert.ok(ix.halaman.some((e) => e.u === "/alat") && ix.halaman.some((e) => e.u === "/ruang-analisis"));
  assert.ok(ix.alat.every((e) => e.j && e.u.startsWith("/alat?a=")));
});
test("jawaban angka: dari angka_kunci dan daftar proyek, diam bila ragu", async () => {
  // modul peramban memakai jalur "/..."; impor diganti tiruan agar fungsi murninya bisa diuji di node
  const PUB = new URL("../public/", import.meta.url);
  const src = readFileSync(new URL("inti/cari_jawab.js", PUB), "utf8")
    .replace(/^import .*"\/(i18n|inti\/umum|inti\/bukti)\.js";$/gm, "")
    .replace('"/inti/cari_rumus.js"', JSON.stringify(new URL("inti/cari_rumus.js", PUB).href));
  const f = join(mkdtempSync(join(tmpdir(), "cj-")), "j.mjs"); writeFileSync(f, src);
  const { jawab } = await import(pathToFileURL(f).href);
  const baca = (n) => JSON.parse(readFileSync(new URL(`data/${n}.json`, PUB), "utf8"));
  const d = { angka: baca("angka_kunci").angka, proyek: baca("proyek_terpadu"), wilayah: baca("cari/wilayah").map((x) => ({ kode: x.p, judul: x.j })) };
  const id = (q) => jawab(q, d)?.a?.id;
  assert.equal(id("berapa kapasitas surya"), "kapasitas_surya");
  assert.equal(id("bauran 2025"), "bauran_energi_primer");
  const p = jawab("proyek di Jawa Timur", d);
  assert.equal(p.nilai, d.proyek.baris.filter((x) => !x.ragu && x.prov_kode === "35").length);
  const eb = jawab("proyek energi terbarukan di Jawa Barat", d);
  assert.equal(eb.nilai, d.proyek.baris.filter((x) => !x.ragu && x.prov_kode === "32" && !/^(penyimpanan|baterai|nuklir)/.test(x.tek)).length);
  for (const q of ["proyek surya tahun ini", "proyek besar di Jawa Barat", "surya", "bauran 2019", "berapa kapasitas surya di Bali", "proyek surya belum beroperasi", "harga solar subsidi", "proyek cirata", "berapa gaji direktur"]) assert.equal(jawab(q, d), null, q);
});

test("norm: CO₂ dan m² sama dengan co2 dan m2; Latin dan Mandarin tidak berubah", async () => {
  const { norm } = await import("../public/inti/cari_rumus.js");
  assert.equal(norm("CO₂ per m²"), "co2 per m2");
  assert.equal(norm("Énergi Surya 太阳能发电"), "energi surya 太阳能发电");
});
