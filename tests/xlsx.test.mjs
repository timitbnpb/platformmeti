// Ekspor Excel (T5): berkas .xlsx dibuat dengan JSZip vendor yang sama seperti di peramban, lalu dibuka lagi.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { bukuXlsx, bacaAngka } from "../public/inti/xlsx_buat.js";
import { bacaZip, bacaXlsx } from "../scripts/panen/global_negara_xlsx.mjs";

vm.runInThisContext(readFileSync(new URL("../public/vendor/pptxgenjs/pptxgen.bundle.js", import.meta.url), "utf8"));
const buat = async (baris, lokal = "id") => Buffer.from(await bukuXlsx(globalThis.JSZip, [{ nama: "Data", baris, kepala: true }, { nama: "Sumber", baris: [["Sumber", "ESDM <2026> & \"lain\""], ["Data per", "belum ada data"]] }], lokal).generateAsync({ type: "uint8array", compression: "DEFLATE" }));
const baca = (buf, n) => { const r = []; bacaXlsx(buf, n, (b) => { r.push(b); }); return r; };

/* cukup untuk keluaran sendiri: tag berpasangan, tanpa "<" atau "&" lepas, satu akar */
function xmlSah(s) {
  const tumpuk = []; let akar = 0;
  const sisa = s.replace(/^<\?xml[^>]*\?>\s*/, "").replace(/<(\/?)([\w:]+)((?:\s+[\w:]+="[^"<]*")*)\s*(\/?)>/g, (_, tutup, nama, a, sendiri) => {
    if (tutup) assert.equal(tumpuk.pop(), nama); else { if (!tumpuk.length) akar++; if (!sendiri) tumpuk.push(nama); }
    return "";
  });
  assert.doesNotMatch(sisa, /[<>]|&(?!amp;|lt;|gt;|quot;)|[\u0000-\u0008\u000b\u000c\u000e-\u001f]/);
  assert.equal(tumpuk.length, 0); assert.equal(akar, 1);
}

test("ZIP berisi bagian wajib, tiap XML sah, relasi menunjuk bagian yang ada", async () => {
  const z = bacaZip(await buat([["Nama", "MW"], ["A & <B>\u0001", 2.5]]));
  assert.deepEqual([...z.keys()].filter((k) => !k.endsWith("/")).sort(), ["[Content_Types].xml", "_rels/.rels", "xl/_rels/workbook.xml.rels", "xl/styles.xml", "xl/workbook.xml", "xl/worksheets/sheet1.xml", "xl/worksheets/sheet2.xml"]);
  for (const [k, isi] of z) if (!k.endsWith("/")) xmlSah(isi().toString("utf8"));
  for (const m of z.get("xl/_rels/workbook.xml.rels")().toString().matchAll(/Target="([^"]+)"/g)) assert.ok(z.has("xl/" + m[1]), m[1]);
});

test("angka bertipe angka menurut lokal; kode dan teks tetap teks; lembar kedua memuat sumber", async () => {
  const buf = await buat([["Kode", "MW", "Nilai", "Porsi", "Tahun", "Catatan"], ["0012", 2.5, "1.234,5", "45,2%", "2026", "12 MW"], ["3201", 0, "-7", "", null, "007"]]);
  const x = bacaZip(buf).get("xl/worksheets/sheet1.xml")().toString();
  const sel = (r) => x.match(new RegExp(`<c r="${r}"[^>]*>.*?</c>`))?.[0] ?? "";
  for (const [r, v] of [["B2", 2.5], ["C2", 1234.5], ["D2", 0.452], ["E2", 2026], ["B3", 0], ["C3", -7]]) { assert.ok(sel(r).includes(`<v>${v}</v>`), r + " " + sel(r)); assert.doesNotMatch(sel(r), /inlineStr/); }
  for (const r of ["A2", "A3", "F2", "F3"]) assert.match(sel(r), /inlineStr/, r);
  assert.equal(sel("D3") + sel("E3"), "");
  assert.equal(baca(buf, 2)[0].B, "ESDM <2026> & \"lain\"");
  assert.equal(bacaAngka("1,234.5", "en").n, 1234.5);
  assert.equal(bacaAngka("1,234.5", "id"), null);
});

test("sel berawalan = + - @ tidak pernah jadi rumus", async () => {
  const jahat = ["=1+1", "+62 812", "-cmd|' /C calc'!A0", "@SUM(A1)", "-"];
  const buf = await buat([["Isi"], ...jahat.map((v) => [v])]);
  const x = bacaZip(buf).get("xl/worksheets/sheet1.xml")().toString();
  assert.doesNotMatch(x, /<f[ >]/);
  assert.equal(x.match(/ s="5" t="inlineStr"/g).length, jahat.length);
  assert.deepEqual(baca(buf, 1).slice(1).map((r) => r.A), jahat);
});
