import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { periksa, bangun, MASUK, KELUAR } from "../scripts/pipa/hitung_asumsi.mjs";

const kurasi = JSON.parse(readFileSync(MASUK, "utf8"));

test("asumsi lolos pemeriksaan dan berkas publik sama dengan hasil pipa", () => {
  assert.deepEqual(periksa(kurasi), []);
  assert.deepEqual(JSON.parse(readFileSync(KELUAR, "utf8")), bangun(kurasi));
  assert.ok(Object.keys(kurasi.asumsi).length >= 120);
});

test("angka yang salah ditolak", () => {
  const sumber = [{ id: "s", judul: "j", penerbit: "p", url: "https://contoh.id" }];
  const baik = { nilai: 2, rendah: 1, tinggi: 3, satuan: "%", sumber_id: "s", tanggal: "2026-01-01", tingkat_bukti: "resmi" };
  assert.deepEqual(periksa({ sumber, asumsi: { x: baik } }), []);
  for (const ubah of [
    { sumber_id: "tidak_ada" }, { sumber_id: undefined }, { rendah: 2.5 }, { tinggi: 1.5 }, { nilai: null },
    { satuan: " " }, { tingkat_bukti: "hipotesis" }, { tingkat_bukti: "hipotesis", catatan: "alasan" },
    { tanggal: "" },
  ]) assert.notDeepEqual(periksa({ sumber, asumsi: { x: { ...baik, ...ubah } } }), [], JSON.stringify(ubah));
  assert.throws(() => bangun({ sumber, asumsi: { x: { ...baik, satuan: "" } } }));
});
