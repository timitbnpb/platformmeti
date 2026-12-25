// Gaya tulis teks layar (docs/perencanaan/GAYA-TULIS.md). Utang lama hanya boleh turun: perbaiki teksnya lalu kecilkan BATAS.
import test from "node:test";
import assert from "node:assert/strict";
import { semuaPelanggaran } from "../scripts/mesin/periksa_tulisan.mjs";

const BATAS = 36;
test("pelanggaran gaya tulis tidak bertambah", () => {
  const p = semuaPelanggaran();
  assert.ok(p.length <= BATAS, `${p.length} pelanggaran, batas ${BATAS}. Lihat: node scripts/mesin/periksa_tulisan.mjs`);
});
