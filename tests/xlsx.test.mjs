// Penulis XLSX/DOCX tanpa pustaka (public/inti/xlsx.js): zip sah (CRC, direktori pusat) dan isi terbaca balik.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { buatXlsx, buatDocx, bacaAngka, crc32 } from "../public/inti/xlsx.js";

// Pembaca zip "store" lewat direktori pusat; tiap entri dicek CRC, ukuran, dan header lokalnya.
function bukaZip(b) {
  const d = new DataView(b.buffer, b.byteOffset, b.byteLength), akhir = b.length - 22, hasil = new Map();
  assert.equal(d.getUint32(akhir, true), 0x06054b50, "penutup zip");
  let p = d.getUint32(akhir + 16, true);
  for (let i = 0; i < d.getUint16(akhir + 10, true); i++) {
    assert.equal(d.getUint32(p, true), 0x02014b50);
    const crc = d.getUint32(p + 16, true), uk = d.getUint32(p + 20, true), n = d.getUint16(p + 28, true), lokal = d.getUint32(p + 42, true);
    const nama = new TextDecoder().decode(b.subarray(p + 46, p + 46 + n));
    assert.equal(d.getUint32(lokal, true), 0x04034b50);
    const isi = b.subarray(lokal + 30 + n, lokal + 30 + n + uk);
    assert.equal(crc32(isi), crc, "CRC " + nama);
    hasil.set(nama, new TextDecoder().decode(isi));
    p += 46 + n;
  }
  return hasil;
}

test("xlsx: zip sah, angka tetap angka, teks tidak jadi rumus, XML di-escape", () => {
  const z = bukaZip(buatXlsx({ nama: "Daftar pendek", judul: ["Judul", "Keperluan: <a&b>"], kol: ["No", "Nama"], lebar: [5, 30], baris: [[1, "=HYPERLINK(\"x\")"], [2, "Budi \u0001 & Ani"]] }));
  for (const n of ["[Content_Types].xml", "_rels/.rels", "xl/workbook.xml", "xl/_rels/workbook.xml.rels", "xl/styles.xml", "xl/worksheets/sheet1.xml"]) assert.ok(z.has(n), n);
  const s = z.get("xl/worksheets/sheet1.xml");
  assert.ok(s.includes('<c r="A5"><v>1</v></c>'));
  assert.ok(s.includes('<t xml:space="preserve">=HYPERLINK("x")</t>') && !s.includes("<f>"));
  assert.ok(s.includes("Keperluan: &lt;a&amp;b&gt;") && s.includes("Budi  &amp; Ani"));
  assert.ok(s.includes('<c r="B4" s="1"') && s.includes('ySplit="4"'), "kepala tabel tebal dan dibekukan");
  assert.match(z.get("xl/workbook.xml"), /name="Daftar pendek"/);
});

test("docx: zip sah dan memuat baris", () => {
  const z = bukaZip(buatDocx({ judul: "J", kolom: [{ judul: "Nama", lebar: 3000 }], baris: [["Ani"]] }));
  assert.ok(z.get("word/document.xml").includes("Ani"));
});

test("ekspor /direktori tidak memuat pustaka dari luar (CSP script-src 'self')", () => {
  assert.doesNotMatch(readFileSync(new URL("../public/direktori/cetak.js", import.meta.url), "utf8"), /cdnjs|jsdelivr|unpkg|createElement\("script"\)/);
});

test("xlsx: teks angka menurut lokal jadi sel angka; kode, kolom id, dan teks berawalan = + - @ tetap teks; lembar Sumber", () => {
  assert.deepEqual(bacaAngka("1.234,5", "id"), { n: 1234.5, s: 3 });
  assert.deepEqual(bacaAngka("1,234", "en"), { n: 1234, s: 2 });
  assert.deepEqual(bacaAngka("12%", "id"), { n: 0.12, s: 4 });
  for (const t of ["007", "+62", "=1", "1,234.5", "2 MW", "1234567890123456"]) assert.equal(bacaAngka(t, "id"), null, t);
  const z = bukaZip(buatXlsx({ lembar: [
    { nama: "Data", kol: ["Kode wilayah", "MW", "Catatan"], baris: [["31", "1.500", "@x"], ["32", "-5", "-a"]], lokal: "id" },
    { nama: "Sumber", kol: ["", ""], baris: [["Sumber", "ESDM"]] },
  ] }));
  const s = z.get("xl/worksheets/sheet1.xml");
  assert.match(s, /<c r="A2" t="inlineStr">/);
  assert.ok(s.includes('<c r="B2" s="2"><v>1500</v></c>') && s.includes('<c r="B3"><v>-5</v></c>'));
  assert.ok(s.includes('<c r="C2" s="5" t="inlineStr">') && s.includes('<c r="C3" s="5" t="inlineStr">') && !s.includes("<f>"));
  assert.match(z.get("xl/workbook.xml"), /name="Sumber"/);
});
