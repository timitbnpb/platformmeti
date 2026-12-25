// Umur dan status kesegaran dihitung dari tanggal hari ini, bukan dari tanggal bangun.
import test from "node:test";
import assert from "node:assert/strict";
import { umurHari } from "../public/inti/umur.js";
import { segarkan, statusSegar } from "../public/inti/kesegaran.js";

const kini = Date.parse("2026-12-25T03:00:00Z");
test("umurHari: dari hari ini (WIB); tanggal kosong tidak jadi 0", () => {
  assert.equal(umurHari("2026-11-08", kini), 47);
  assert.equal(umurHari("", kini), null);
  assert.equal(umurHari(null, kini), null);
});
test("segarkan: potret lama tidak lagi tertulis segar, ringkasan ikut", () => {
  const b = (tgl, t, bs) => ({ tanggal_panen_terakhir: tgl, umur_hari: 0, status: "segar", jadwal: { target_hari: t, basi_hari: bs } });
  const k = segarkan({ baris: [b("2026-11-08", 3, 10), b("2026-11-08", 30, 90), b("2026-12-24", 3, 10)] }, kini);
  assert.deepEqual(k.baris.map((x) => x.status), ["gagal", "lambat", "segar"]);
  assert.deepEqual(k.ringkas, { segar: 1, lambat: 1, gagal: 1 });
});
test("statusSegar: hari dihitung menurut WIB (23:00 UTC sudah hari berikutnya)", () => {
  assert.equal(statusSegar("2026-12-24", 3, 10, "2026-12-24T23:00:00Z").umur, 1);
});
