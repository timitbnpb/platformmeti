// Papan tender (K-9 PENGETAHUAN-MITRA): berkas terbitan sama dengan hasil pembangun; tiap tender bersumber publik dan bertautan resmi;
// tender lewat batas pindah sendiri ke arsip menurut tanggal; tender tanpa sumber DITOLAK.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { bangun, periksa, BARIS } from "../scripts/pipa/papan_tender.mjs";
import { hariIni, statusTender, sisaHari, pisahTender } from "../public/lelang_papan_hitung.js";

const J = (f) => JSON.parse(readFileSync(new URL("../public/data/" + f, import.meta.url), "utf8"));
const d = J("papan_tender.json"), lelang = J("lelang.json");

test("berkas terbitan = hasil pembangun", () => assert.deepEqual(d, JSON.parse(JSON.stringify(bangun(lelang)))));
test("tiap tender: pemberi, jadwal, syarat, tautan resmi, sumber publik bertanggal", () => {
  assert.deepEqual(periksa(d.baris, new Set(lelang.putaran.map((p) => p.id))), []);
  for (const b of d.baris) assert.equal(b.tanggal_periksa, d.dibangun_pada);
});
test("tender tanpa sumber publik, bersumber antaranews, atau tanpa tautan resmi DITOLAK", () => {
  const baik = BARIS[0], ada = new Set([baik.putaran_id]);
  assert.deepEqual(periksa([baik], ada), []);
  const tolak = (ubah, pola) => assert.match(periksa([{ ...baik, ...ubah }], ada).join("\n"), pola);
  tolak({ sumber: [] }, /sumber publik/);
  tolak({ sumber: [{ penerbit: "x", judul: "x", url: "https://www.antaranews.com/berita/1", terbit: "2026-12-01" }] }, /sumber publik/);
  tolak({ sumber: [{ penerbit: "obrolan", judul: "x", url: "", terbit: "2026-12-01" }] }, /sumber publik/);
  tolak({ tautan_resmi: null }, /tautan resmi/);
  tolak({ tenggat: "12/01/2027" }, /tenggat bukan tanggal/);
  tolak({ tenggat: null, tenggat_ket: null, catatan: null }, /tanpa tenggat wajib bercatatan/);
  tolak({ putaran_id: "lel_tidak_ada" }, /putaran tidak ada/);
  tolak({ buka: "2027-02-01" }, /buka sesudah tenggat/);
  tolak({ syarat: [] }, /syarat pokok kosong/);
  assert.throws(() => bangun({ putaran: [] }), /putaran tidak ada/);
});
test("status: lewat batas = arsip, belum dibuka = nanti, tanpa batas tidak pernah lewat", () => {
  const b = { id: "a", buka: "2026-12-21", tenggat: "2027-01-25" };
  assert.equal(statusTender(b, "2026-12-25"), "terbuka");
  assert.equal(statusTender(b, "2027-01-25"), "terbuka", "hari batas masih terbuka");
  assert.equal(statusTender(b, "2027-01-26"), "arsip");
  assert.equal(statusTender(b, "2026-12-20"), "nanti");
  assert.equal(statusTender({ id: "r", rencana: true, buka: "2027-01", tenggat: null }, "2027-06-01"), "nanti");
  assert.equal(statusTender({ id: "t", buka: "2026-01-01", tenggat: null }, "2030-01-01"), "terbuka");
  assert.equal(sisaHari(b, "2026-12-25"), 31); assert.equal(sisaHari(b, "2027-01-25"), 0); assert.equal(sisaHari({ tenggat: null }), null);
  assert.equal(hariIni(Date.UTC(2026, 11, 25, 18, 0)), "2026-12-26", "pukul 01.00 WIB sudah tanggal berikutnya");
});
test("papan dan arsip berpindah sendiri saat tanggal maju", () => {
  const ids = (a) => a.map((b) => b.id);
  const kini = pisahTender(d.baris, "2026-12-25");
  assert.deepEqual(ids(kini.papan), ["ranau-ulang-2026", "giga-bayu-1"], "batas terdekat dulu, tanpa batas di akhir");
  assert.deepEqual(ids(kini.arsip), ["ranau-2026-11", "giga-mentari-1", "undp-idn-00829"], "batas terbaru dulu");
  const nanti = pisahTender(d.baris, "2027-01-26");
  assert.ok(ids(nanti.arsip).includes("ranau-ulang-2026") && !ids(nanti.papan).includes("ranau-ulang-2026"));
  assert.equal(nanti.arsip[0].id, "ranau-ulang-2026");
  const dulu = pisahTender(d.baris, "2026-04-01");
  assert.equal(dulu.arsip.length, 0); assert.equal(dulu.papan.length, d.jumlah);
});
