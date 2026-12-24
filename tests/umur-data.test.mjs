// Umur dan status kesegaran dihitung dari tanggal hari ini, bukan dari tanggal bangun.
import test from "node:test";
import assert from "node:assert/strict";
import { umurHari, segarKini } from "../public/inti/umur.js";

const kini = Date.parse("2026-12-25T03:00:00Z");
test("umurHari: dari hari ini (WIB); tanggal kosong tidak jadi 0", () => {
  assert.equal(umurHari("2026-11-08", kini), 47);
  assert.equal(umurHari("", kini), null);
  assert.equal(umurHari(null, kini), null);
});
test("segarKini: potret lama tidak lagi tertulis segar, ringkasan ikut", () => {
  const b = (tgl, t, bs) => ({ tanggal_panen_terakhir: tgl, umur_hari: 0, status: "segar", jadwal: { target_hari: t, basi_hari: bs } });
  const k = segarKini({ baris: [b("2026-11-08", 3, 10), b("2026-11-08", 30, 90), b("2026-12-24", 3, 10)] }, kini);
  assert.deepEqual(k.baris.map((x) => x.status), ["gagal", "lambat", "segar"]);
  assert.deepEqual(k.ringkas, { segar: 1, lambat: 1, gagal: 1 });
});
