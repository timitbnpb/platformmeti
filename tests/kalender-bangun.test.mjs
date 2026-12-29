// Pembangun kalender: nomor ac_ tidak pernah bergeser (dipakai D1, tautan, dan langganan kalender), dan acara METI tidak hilang di komputer tanpa arsipnya.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { bangun } from "../scripts/pipa/potret_kalender.mjs";
import { bangun as ics } from "../scripts/pipa/kalender_ics.mjs";
import { acaraMeti } from "../public/inti/unit.js";

const J = (f) => JSON.parse(readFileSync(f, "utf8"));
const reg = (id, tgl, x = {}) => ({ id, jenis: "permen", nomor: "1", tahun: 2025, judul: id, instansi_penerbit: "ESDM", tanggal_ditetapkan: tgl, url_sumber: "https://example.org/" + id, ...x });
const lama = [{ id: "ac_001", jenis: "regulasi", regulasi_id: "r1", tanggal: "2025-02-01", judul: "lama" }, { id: "ac_003", jenis: "seminar", tanggal: "2026-08-01", judul: "Rapat koordinasi energi METI", deskripsi: "disunting", slug: "rapat" }];

test("nomor yang sudah terbit bertahan; peraturan baru memakai nomor sesudah yang terbesar walau tanggalnya lebih awal", () => {
  const h = bangun(null, [reg("r0", "2025-01-01"), reg("r1", "2025-02-01"), reg("tua", "2024-12-31")], [], "2026-12-30", lama);
  assert.deepEqual(h.baris.map((b) => [b.id, b.regulasi_id ?? b.judul]), [["ac_004", "r0"], ["ac_001", "r1"], ["ac_003", "Rapat koordinasi energi METI"]]);
  assert.deepEqual(bangun(null, [reg("r0", "2025-01-01"), reg("r1", "2025-02-01")], [], "2026-12-31", h.baris).baris.map((b) => b.id), ["ac_004", "ac_001", "ac_003"], "bangun kedua sama");
});
test("tanpa arsip METI, acara terbit utuh; dengan arsip, acara yang sama memakai nomor yang sama", () => {
  assert.deepEqual(bangun(null, [], [], "2026-12-30", lama).baris, [lama[1]]);
  const h = bangun([{ tanggal: "2026-08-01", topik: "Rapat koordinasi energi METI: rincian", mitra: "METI" }, { tanggal: "2026-07-01", topik: "Audiensi baru dengan mitra", mitra: "METI" }], [], [], "2026-12-30", lama);
  assert.deepEqual(h.baris.map((b) => b.id), ["ac_004", "ac_003"]);
  assert.deepEqual(bangun([{ tanggal: "2026-08-02", topik: "Rapat koordinasi energi METI: rincian", mitra: "METI" }], [], [], "2026-12-30", lama).baris.map((b) => b.id), ["ac_003"], "tanggal dikoreksi, nomornya tetap");
  // nomor yang barisnya hilang tidak dipakai lagi oleh peraturan lain
  const tanpa = bangun(null, [reg("r1", "2025-02-01")], [], "2026-12-30", [], 9); assert.deepEqual([tanpa.baris[0].id, tanpa.nomor_terbesar], ["ac_010", 10]);
});
test("jenis peraturan ditulis dengan nama yang dikenal pembaca", () => {
  const h = bangun(null, [reg("b", "2026-01-12", { jenis: "lainnya", tahun: 2026 }), reg("o", "2026-07-02", { jenis: "ojk", tahun: 2026 })], [], "2026-12-30", []);
  assert.deepEqual(h.baris.map((b) => b.judul), ["PERATURAN 1/2026: b", "POJK 1/2026: o"]);
});
test("kalender terbit: nomor unik, isian pelengkap menempel ke acara, dan acara arsip tetap dikenali sebagai acara METI walau sumbernya media", () => {
  const b = J("public/data/kalender.json").baris, peta = new Map(b.map((x) => [x.id, x])); assert.equal(peta.size, b.length);
  for (const p of J("data/pelengkap/kalender.json").baris) assert.ok(peta.get(p.id) && !["regulasi", "tenggat"].includes(peta.get(p.id).jenis), p.id + " menempel ke baris yang salah");
  assert.match(peta.get("ac_023").judul, /ConEx/); assert.match(peta.get("ac_024").judul, /RDPU/); assert.ok(acaraMeti(peta.get("ac_024")));
  assert.equal(b.filter(acaraMeti).length, 20); assert.ok(!acaraMeti(peta.get("ac_001"))); assert.ok(!acaraMeti({ id: "kd_x", jenis: "konferensi" }));
});
test("langganan kalender: lokasi terbaca, tautan ikut, dan acara berhari-hari berakhir di hari yang benar", () => {
  const t = ics({ dibangun_pada: "2026-12-30", baris: [{ id: "x", tanggal: "2027-04-26", tanggal_selesai: "2027-04-29", judul: "Kongres", lokasi: { tempat: null, kota: "Riyadh", lat: 1 }, sumber: [{ label: "tanpa tautan" }, { url: "https://example.org/k" }] }] });
  assert.match(t, /LOCATION:Riyadh\r\n/); assert.match(t, /URL:https:\/\/example\.org\/k\r\n/); assert.match(t, /DTEND;VALUE=DATE:20270430\r\n/);
  assert.doesNotMatch(readFileSync("public/kalender.ics", "utf8"), /\[object|undefined|LOCATION:\r/);
});
