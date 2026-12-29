/* Temuan pemeriksa gelombang 2 (hitungan dan lokasi). */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { uraiProfil } from "../public/inti/profil_beban.js";
import { gabungProyek } from "../public/hitung/nalar.js";
import { titikAwal } from "../public/cek_lokasi_hitung.js";

const baris = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join("\n");

test("satu kolom: titik ribuan gaya Indonesia, desimal titik tetap desimal", () => {
  assert.equal(uraiProfil(baris(12, () => "1.250")).tahunan, 15000);
  assert.equal(uraiProfil(baris(12, (i) => (i ? "1.000" : "950"))).tahunan, 11950);
  assert.equal(uraiProfil(baris(24, () => "0.125")).tahunan, 0.125 * 24 * 365);
  assert.equal(uraiProfil(baris(24, (i) => (i ? "1.250" : "1.5"))).tahunan, ((23 * 1.25 + 1.5) / 24) * 24 * 365);
  assert.deepEqual(uraiProfil(baris(12, () => "1.250,5")), { galat: "isi" });
});

test("tagihan 24/48 bulan atau data harian ditolak, per jam bertanggal tetap diterima", () => {
  for (const n of [24, 48]) assert.deepEqual(uraiProfil(baris(n, (i) => `${2025 + Math.floor(i / 12)}-${(i % 12) + 1};500`)), { galat: "jumlah" });
  assert.deepEqual(uraiProfil(baris(24, (i) => `${["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"][i % 12]} ${2025 + Math.floor(i / 12)};500`)), { galat: "jumlah" });
  assert.equal(uraiProfil(baris(48, (i) => `2025-01-0${1 + Math.floor(i / 24)};1`)).jenis, "jam");
  assert.equal(uraiProfil(baris(24, (i) => `${i};1`)).jenis, "jam");
});

test("Proyek saya tidak menimpa simpanan alat dan tidak melewati batas isian", () => {
  const isian = [{ id: "tagihan", jenis: "rupiah", min: 0 }, { id: "daya", jenis: "angka", min: 450, maks: 200000 }];
  const g = gabungProyek(isian, { tagihan: 5000000, daya: 1300000 }, { tagihan: 2000000, daya: 3500 });
  assert.deepEqual(g, { ubahan: { tagihan: 2000000, daya: 3500 }, dariProyek: false });
  assert.deepEqual(gabungProyek(isian, { tagihan: 5000000, daya: 1300000 }, undefined), { ubahan: { tagihan: 5000000 }, dariProyek: true });
});

test("?prov= menang atas koordinat Proyek saya", () => {
  const atlas = new Map([["12", { kode: "12" }]]), py = { lat: -6.9, lng: 107.6 };
  const titik = (q) => titikAwal(new URLSearchParams(q), py, atlas);
  assert.equal(titik("prov=12").ibu.kode, "12");
  assert.equal(titik("").p.lat, -6.9);
  assert.equal(titik("lat=1&lng=110&prov=12").p.lat, 1);
});

test("muatan awal /radar dan biaya dokumen B07 tidak menyeret modul kalkulator", () => {
  const impor = (f) => [...readFileSync(new URL("../public/" + f, import.meta.url), "utf8").matchAll(/^(?:import|export)[^"\n]*from "([^"]+)"/gm)].map((m) => m[1]);
  assert.deepEqual(impor("radar_rumus.js"), ["./inti/kurs.js", "./inti/panel.js", "./cek_lokasi_taut.js"]);
  for (const f of ["inti/kurs.js", "inti/panel.js", "cek_lokasi_taut.js"]) assert.deepEqual(impor(f), []);
  assert.ok(!impor("alat/investor.js").some((x) => x.includes("hitung/")));
});
