/* GM-21 linimasa pimpinan, data nyata orang.json. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { pimpinanLembaga, tahunDes, BATAS_PIMPINAN } from "../public/inti/pimpinan_hitung.js";

const orang = JSON.parse(readFileSync(new URL("../public/data/orang.json", import.meta.url), "utf8")).baris;
const jumlah = (id) => orang.flatMap((p) => p.jabatan ?? []).filter((j) => j.organisasi_id === id).length;

for (const [nama, id] of [["METI", "l_41bf1f0b41"], ["ESDM", "l_7278e0528a"]]) {
  test(`${nama} menghasilkan baris bertanggal mulai`, () => {
    const h = pimpinanLembaga(orang, id);
    assert.ok(h.tampil && h.baris.length >= 4);
    assert.ok(h.baris.every((r) => tahunDes(r.mulai) != null && r.nama && r.jabatan));
    assert.equal(h.dibatasi, jumlah(id) > BATAS_PIMPINAN);
  });
}

test("METI (ratusan baris) hanya pimpinan", () => {
  const h = pimpinanLembaga(orang, "l_41bf1f0b41");
  assert.ok(h.baris.length < 60);
  assert.ok(!h.baris.some((r) => /^(anggota|consultant)/i.test(r.jabatan)));
});

test("METI: satu baris per masa jabatan, entri ganda digabung", () => {
  const h = pimpinanLembaga(orang, "l_41bf1f0b41");
  assert.equal(h.baris.length, 31); // pengurus 2025-2026 dan 2026-kini
  assert.equal(new Set(h.baris.map((r) => r.nama)).size, 24);
  assert.equal(new Set(h.baris.map((r) => `${r.nama}|${r.jabatan}|${r.mulai}`)).size, 31);
  assert.ok(h.baris.every((r) => (r.mulai === "2025" ? r.selesai === "2026" : !r.selesai)));
  const j = (jabatan, selesai) => ({ organisasi_id: "x", jabatan, mulai: "2025", selesai, kini: true });
  assert.equal(pimpinanLembaga([{ nama: "a", jabatan: [j("Wakil Ketua I"), j("Wakil Ketua II"), j("Ketua Bidang 1"), j("Ketua Bidang 10")] }], "x").baris.length, 4);
  assert.equal(pimpinanLembaga([{ nama: "a", jabatan: [j("Menteri", "2026"), j("Menteri", "2028")] }], "x").baris.length, 2);
});

test("tanpa jabatan selesai, tanpa baris, atau id kosong: tidak tampil", () => {
  assert.equal(pimpinanLembaga(orang, "l_774a8755e8").tampil, false); // Komisi XII: semua masih menjabat
  assert.equal(pimpinanLembaga(orang, "tidak-ada").tampil, false);
  assert.equal(pimpinanLembaga(orang, undefined).baris.length, 0);
});

test("tanpa mulai tidak digambar; tanpa selesai hanya bila kini", () => {
  const j = (mulai, selesai, kini) => ({ nama: `o${mulai}${selesai}${kini}`, jabatan: [{ organisasi_id: "x", jabatan: "Menteri", mulai, selesai, kini }] });
  const h = pimpinanLembaga([j(undefined, "2020", false), j("2019", undefined, false), j("2020", undefined, true), j("abc", "2021", false), j("2018", "2019", false)], "x");
  assert.deepEqual(h.baris.map((r) => r.mulai), ["2018", "2020"]);
  assert.equal(h.tanpaMulai, 2);
  assert.equal(h.tanpaSelesai, 1);
});

test("tahunDes menolak bentuk salah", () => {
  assert.equal(tahunDes("2024-13"), null);
  assert.equal(tahunDes(""), null);
  assert.equal(tahunDes("2025"), 2025);
});
