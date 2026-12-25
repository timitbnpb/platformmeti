// Lembar angka resmi (K-8 PENGETAHUAN-MITRA): status tiap angka, sumber berbeda ditampilkan berdampingan dan tidak dirata-ratakan,
// dan teks yang disalin memuat nilai, tahun, sumber, tanggal periksa, serta sumber lain yang berbeda beserta sebabnya.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dariSumberLuar, sumberBerbeda, statusAngka, butirAngka, kutipanAngka } from "../public/inti/angka_resmi.js";

const d = JSON.parse(readFileSync(new URL("../public/data/angka_kunci.json", import.meta.url), "utf8"));
const f = { angka: (n, { desimal }) => n.toFixed(desimal).replace(".", ","), tanggal: (s) => s, satuan: (s) => s, kata: (k, p) => k + " " + JSON.stringify(p) };
const KINI = d.dibangun_pada, a0 = { id: "x", nama: { id: "Kapasitas", en: "Capacity" }, nilai: 1494, satuan: "MW", tahun: 2025, tingkat_bukti: "resmi", sumber: { nama: "Laporan", url: "https://contoh.test/a", tanggal_periksa: "2026-12-25" }, pembanding: [] };

test("status: cocok, berbeda antarsumber, perlu diperiksa", () => {
  assert.equal(statusAngka(a0, "2026-12-25"), "cocok");
  assert.equal(statusAngka({ ...a0, pembanding: [{ nama: "L", nilai: 1493.97, tahun: 2025 }] }, "2026-12-25"), "cocok", "sama sesudah dibulatkan ke ketelitian angka utama");
  assert.equal(statusAngka({ ...a0, pembanding: [{ nama: "L", nilai: 909, tahun: 2024 }] }, "2026-12-25"), "cocok", "tahun lain bukan pertentangan");
  assert.equal(statusAngka({ ...a0, pembanding: [{ nama: "L", nilai: 1630, tahun: 2025 }] }, "2026-12-25"), "berbeda");
  assert.equal(statusAngka({ ...a0, tingkat_bukti: "via-pihak-ketiga" }, "2026-12-25"), "periksa");
  assert.equal(statusAngka(a0, "2027-07-01"), "periksa", "pemeriksaan lebih dari 180 hari");
});
test("butir: sumber berbeda tampil dengan nilainya sendiri, tidak dirata-ratakan", () => {
  const a = { ...a0, pembanding: [{ nama: "Rilis", nilai: 1630, tahun: 2025, catatan: "Cakupan lain.", url: "https://contoh.test/b" }, { nama: "Lama", nilai: 909, tahun: 2024 }] }, x = butirAngka(a, "id", f, KINI);
  assert.equal(x.nilai, "1494 MW"); assert.equal(x.status, "berbeda");
  assert.deepEqual(x.banding.map((p) => [p.nilai, p.beda, p.setahun]), [["1630 MW", true, true], ["909 MW", false, false]]);
  assert.equal(butirAngka({ ...a0, nilai: 19, nilai_maks: 23, satuan: "%" }, "id", f, KINI).nilai, "19-23%");
});
test("kutipan: nilai, tahun, sumber, tanggal periksa, sumber berbeda beserta sebabnya, dan alamat", () => {
  const a = { ...a0, pembanding: [{ nama: "Rilis", nilai: 1630, tahun: 2025, catatan: "Cakupan lain." }, { nama: "Lama", nilai: 909, tahun: 2024 }] };
  const teks = kutipanAngka(a, "id", f, KINI, "https://situs.test/data#a-x").split("\n");
  assert.equal(teks.length, 4);
  assert.match(teks[0], /"nilai":"1494 MW","tahun":2025/); assert.match(teks[1], /"sumber":"Laporan","url":"https:\/\/contoh\.test\/a","tgl":"2026-12-25"/);
  assert.match(teks[2], /Rilis.*1630 MW.*Cakupan lain/); assert.doesNotMatch(teks.join("\n"), /Lama/); assert.match(teks[3], /a-x/);
});
test("data nyata: hanya angka bersumber luar, tiap angka bersumber dan bertanggal, yang berbeda punya penjelasan", () => {
  const luar = d.angka.filter(dariSumberLuar);
  assert.ok(luar.length >= 15 && luar.length < d.angka.length, "hitungan direktori sendiri tidak ikut");
  for (const a of luar) {
    assert.match(a.sumber.tanggal_periksa, /^\d{4}-\d{2}-\d{2}$/, a.id); assert.ok(a.sumber.nama && a.tahun, a.id);
    assert.ok(["cocok", "berbeda", "periksa"].includes(statusAngka(a, KINI)), a.id);
    for (const p of sumberBerbeda(a)) assert.ok(p.nama && p.catatan, `${a.id}: sumber berbeda tanpa penjelasan`);
  }
  assert.ok(luar.some((a) => statusAngka(a, KINI) === "berbeda") && luar.some((a) => statusAngka(a, KINI) === "cocok"));
});
