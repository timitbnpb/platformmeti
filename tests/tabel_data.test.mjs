// Unduhan tabel dan tautan tampilan (B25-B29): nilai mentah, CSV aman dibuka di Excel, kode ?tv= tahan isian ngawur, sitasi.
import test from "node:test";
import assert from "node:assert/strict";
import { angkaMentah, keCsv, kodeTampilan, bacaTampilan, sitasiApa, sitasiBibtex } from "../public/inti/tabel_data.js";

test("angka mentah: format Indonesia dan Inggris jadi Number; kosong bukan 0; kode tetap teks", () => {
  assert.equal(angkaMentah("1.234,5"), 1234.5);
  assert.equal(angkaMentah("1,234.5", "en"), 1234.5);
  assert.equal(angkaMentah("-"), "");
  assert.equal(angkaMentah("0"), 0);
  for (const s of ["01", "2.5", "12 MW", "3201012345678901"]) assert.equal(angkaMentah(s), s);
});
test("CSV: BOM, pemisah ;, desimal koma, rumus dinetralkan", () => {
  assert.equal(keCsv([["a", "b"], [1.5, '=SUM("x")']]), '\uFEFF"a";"b"\r\n"1,5";"\'=SUM(""x"")"\r\n');
});
test("CSV: angka bertanda dengan satuan tidak diberi petik, rumus tetap dinetralkan", () => {
  assert.equal(keCsv([["+12%", "-3,5 poin", "-1+cmd()", "+A1%"]]), '\uFEFF"+12%";"-3,5 poin";"\'-1+cmd()";"\'+A1%"\r\n');
});
test("tampilan: bolak-balik utuh, isian rusak diabaikan", () => {
  const tp = { q: { ftek: "surya" }, u: [[0, 2, "descending"]], k: { "/p|x|0": [1] } };
  assert.deepEqual(bacaTampilan(kodeTampilan(tp)), tp);
  assert.equal(kodeTampilan({ q: {}, u: [], k: {} }), "");
  assert.equal(bacaTampilan("{rusak"), null);
  assert.deepEqual(bacaTampilan('{"q":{"a":1},"u":[["x",1,"ascending"]],"k":{"a":"b"}}'), { q: {}, u: [], k: {} });
});
test("sitasi APA dan BibTeX", () => {
  const d = { judul: "Kapasitas & proyek.", merek: "Platform Jaringan METI", tahun: "2026", url: "https://x.id/proyek", diakses: "2026-12-24" };
  assert.match(sitasiApa(d), /^Platform Jaringan METI\. \(2026\)\. Kapasitas & proyek \[Data\]\./);
  assert.match(sitasiBibtex(d), /@misc\{meti2026kapasitas,[\s\S]*title = \{Kapasitas \\& proyek\.\}/);
  assert.match(sitasiApa({ ...d, tahun: "" }), /\(n\.d\.\)/);
});
