// org_nama.json = turunan persis organisasi.json; tiga pemakai nama tidak lagi mengunduh organisasi.json.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { turunkan } from "../scripts/pipa/org_nama.mjs";

const baca = (p) => readFileSync(new URL(`../public/${p}`, import.meta.url), "utf8");

test("berkas turunan sama dengan sumber", () => {
  assert.deepEqual(JSON.parse(baca("data/org_nama.json")), turunkan(JSON.parse(baca("data/organisasi.json"))));
});

test("turunkan: hanya id, nama, nama_lain, singkatan; yang kosong tidak ditulis; sumber tanpa baris ditolak", () => {
  const [a, b] = turunkan({ baris: [{ id: "a", nama: "A", nama_lain: [], situs: "x" }, { id: "b", nama: "B", nama_lain: ["Be"], singkatan: "BB" }] }).baris;
  assert.deepEqual(a, { id: "a", nama: "A" });
  assert.deepEqual(b, { id: "b", nama: "B", nama_lain: ["Be"], singkatan: "BB" });
  assert.throws(() => turunkan({}));
});

test("tautan_org, kerja, dan profil-saya memakai indeks kecil", () => {
  for (const f of ["inti/tautan_org.js", "kerja.js", "profil-saya.js"]) {
    assert.ok(baca(f).includes('"/data/org_nama.json"'), f);
    assert.ok(!baca(f).includes('/data/organisasi.json"'), f);
  }
});
