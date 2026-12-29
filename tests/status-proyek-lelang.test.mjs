// REKOMENDASI-150 nomor 80, 81, 82, 85: proyek lewat jadwal dan putaran lelang lama punya sumber atau tanggal cek.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as seed from "../scripts/panen/lelang_seed.mjs";
import { terapkanProyek, terapkanTerpadu } from "../scripts/pipa/proyek_koreksi.mjs";

const baca = (f) => readFileSync(new URL("../" + f, import.meta.url), "utf8");
const J = (f) => JSON.parse(baca(f));

test("80: tiap proyek lewat jadwal punya tanda tanpa kabar atau koreksi bersumber", () => {
  const koreksi = new Set(J("data/proyek_koreksi.json").baris.filter((k) => /^https:/.test(k.sumber || "")).map((k) => k.id));
  const lewat = J("public/data/proyek_terpadu.json").baris.filter((r) => !["beroperasi", "dibatalkan"].includes(r.status) && (r.cod_terbaru || r.cod_rencana || 9999) < 2026);
  assert.ok(lewat.length > 20);
  assert.deepEqual(lewat.filter((r) => !r.cek && !koreksi.has(r.id)).map((r) => r.id), []);
});
test("80: cek sampai ke proyek.json dan terpadu tanpa mengubah status", () => {
  const k = [{ id: "a", medan: "cek", nilai: { tanggal: "2026-12-29", sejak: "2025-05" } }];
  const [p] = terapkanProyek([{ id: "a", nama: "A", status: [{ nilai: "rencana" }] }], k);
  const [r] = terapkanTerpadu([{ id: "a", nama: "A", status: "rencana" }], k);
  assert.deepEqual([p.cek, p.status[0].nilai, p.sumber, r.cek, r.status], [k[0].nilai, "rencana", undefined, k[0].nilai, "rencana"]);
});
test("81/85: putaran lebih dari setahun punya tanggal cek; harga selalu bersumber; daftar cek tanpa id asing", () => {
  const d = J("public/data/lelang.json"), sumber = new Set(d.sumber.map((s) => s.id));
  assert.deepEqual(d.putaran.filter((p) => Date.parse("2026-12-29") - Date.parse(p.tanggal) > 365 * 864e5 && !p.tanggal_cek).map((p) => p.id), []);
  assert.deepEqual(d.putaran.filter((p) => p.harga && !sumber.has(p.harga.sumber_id)).map((p) => p.id), []);
  assert.equal(d.putaran.filter((p) => p.harga).length, 3);
  assert.deepEqual(seed.CEK.id.filter((i) => !d.putaran.some((p) => p.id === i)), []);
});
test("82: realisasi per wilayah kosong, status permintaan data tercatat dan belum disebut terkirim", () => {
  const d = J("public/data/plts_atap.json");
  assert.ok(d.baris.every((b) => b.realisasi_mw === null));
  assert.deepEqual(d.meta.permintaan_data, { status: "draf", disusun: "2026-12-29", dikirim: null });
  assert.match(baca("docs/perencanaan/SURAT-PERMINTAAN-DATA.md"), /Realisasi PLTS atap dan jumlah pelanggan per wilayah/);
});
