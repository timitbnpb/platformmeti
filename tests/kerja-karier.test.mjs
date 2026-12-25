// /kerja P25: aturan tanggal tutup dan kewajiban sumber pada /data/kerja_karier.json (yang salah DITOLAK).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { JENIS, hariIni, belumLewat, statusProgram, saringProgram, skemaCocok, jenisLowongan } from "../public/kerja_rumus.js";

const baca = (n) => JSON.parse(readFileSync(new URL(`../public/data/${n}.json`, import.meta.url), "utf8"));
const K = baca("kerja_karier"), V = baca("kerja_vokasi");
const TGL = /^\d{4}-\d{2}-\d{2}$/, dua = (o) => o && o.id && o.en;

test("yang lewat tanggal tidak pernah aktif; tanpa tanggal tidak dianggap aktif", () => {
  assert.equal(statusProgram({ tutup: "2026-12-24" }, "2026-12-25"), "tutup");
  assert.equal(statusProgram({ tutup: "2026-12-25" }, "2026-12-25"), "buka");
  assert.equal(statusProgram({ buka: "2027-01-01", tutup: "2027-02-01" }, "2026-12-25"), "nanti");
  assert.equal(statusProgram({ tutup: null }, "2026-12-25"), "tanpa");
  assert.equal(belumLewat("2026-12-24", "2026-12-25"), false);
  assert.equal(belumLewat(null, "2026-12-25"), true);
  assert.equal(hariIni(Date.parse("2026-12-24T18:00:00Z")), "2026-12-25"); // WIB
  assert.equal(jenisLowongan("senior"), "kerja");
});

test("saring program: lintas bidang ikut, bidang lain keluar", () => {
  const d = [{ jenis: "magang", bidang: [] }, { jenis: "vokasi", bidang: ["surya"] }];
  assert.equal(saringProgram(d, { bidang: "bayu" }).length, 1);
  assert.equal(saringProgram(d, { jenis: "vokasi", bidang: "surya" }).length, 1);
  assert.equal(saringProgram(d, { jenis: "beasiswa" }).length, 0);
});

test("tiap program, tautan, dan angka gaji punya sumber https dan tanggal periksa; dua bahasa", () => {
  for (const p of K.program) {
    assert.ok(JENIS.includes(p.jenis) && dua(p.judul) && dua(p.ringkas) && dua(p.tingkat), p.judul.id);
    assert.match(p.sumber_url, /^https:\/\//); assert.match(p.tanggal_periksa, TGL);
    for (const x of [p.buka, p.tutup]) if (x !== null) assert.match(x, TGL);
  }
  for (const c of K.cari) assert.ok(/^https:\/\//.test(c.url) && dua(c.ket), c.nama);
  assert.match(K.cari_periksa, TGL);
  for (const g of K.gaji) {
    assert.match(g.sumber_url, /^https:\/\//); assert.match(g.tanggal_periksa, TGL);
    assert.ok(g.nilai === null || (g.nilai > 0 && TGL.test(g.terbit)), "angka wajib bertanggal terbit; tak diketahui = null, bukan 0");
  }
});

test("tiap jalur karier menemukan skema sertifikasi di daftar LSP", () => {
  for (const j of K.jalur) assert.ok(dua(j.jurusan) && dua(j.pekerjaan) && skemaCocok(V.lsp, j.pola).length, j.pola);
});
