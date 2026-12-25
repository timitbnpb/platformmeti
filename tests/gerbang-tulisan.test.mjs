// Gerbang GAYA-TULIS.md: teks yang dibaca pengguna tidak memuat pola yang bisa diperiksa mesin.
import { test } from "node:test";
import assert from "node:assert/strict";
import { periksa, semuaPelanggaran } from "../scripts/mesin/periksa_tulisan.mjs";

// Temuan di berkas data milik pekerjaan lain, dicatat apa adanya. Daftar ini hanya boleh berkurang.
const SISA = new Set(["data/arah.json skenario.4.catatan.id kontras retoris"]);

test("tidak ada pelanggaran gaya tulis di luar SISA", () => {
  const p = semuaPelanggaran().map((x) => `${x.berkas} ${x.kunci} ${x.aturan}`);
  assert.deepEqual(p.filter((x) => !SISA.has(x)), []);
  assert.deepEqual([...SISA].filter((x) => !p.includes(x)), [], "sudah diperbaiki: hapus dari SISA");
});

test("pemeriksa memang menolak", () => {
  assert.equal(periksa("Bukan hanya murah", "id")[0].aturan, "kontras retoris");
  assert.equal(periksa("A crucial step", "en")[0].aturan, "kosakata AI");
  assert.equal(periksa("Kapasitas naik 2 GW pada 2025.", "id").length, 0);
});
