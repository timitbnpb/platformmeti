/* Buku kerja .xlsx minimal (OOXML) di peramban; ZIP ditulis JSZip yang sudah ikut bundel PPT. Tanpa impor supaya bisa diuji di node.
   Sel teks selalu inlineStr (tak pernah jadi rumus); yang diawali = + - @ diberi quotePrefix agar tetap teks saat disunting di Excel. */
const XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
const NS = "http://schemas.openxmlformats.org/spreadsheetml/2006/main";
const REL = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
const bersih = (s) => String(s).replace(/[^\t\n\r\u0020-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/gu, "").slice(0, 32767);
const esc = (s) => bersih(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/* Fragmen XML dirakit fungsi berakhiran Html, nilai lewat esc(): aturan yang sama dengan HTML (gerbang-innerhtml).
   gaya (indeks cellXfs): 1 kepala tebal, 2 #,##0, 3 #,##0.00, 4 persen, 5 teks berawalan rumus */
const GAYA = `${XML}<styleSheet xmlns="${NS}"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="6"><xf xfId="0"/><xf xfId="0" fontId="1" applyFont="1"/><xf xfId="0" numFmtId="3" applyNumberFormat="1"/><xf xfId="0" numFmtId="4" applyNumberFormat="1"/><xf xfId="0" numFmtId="10" applyNumberFormat="1"/><xf xfId="0" numFmtId="49" quotePrefix="1" applyNumberFormat="1"/></cellXfs></styleSheet>`;

const POLA = { id: /^-?(\d{1,3}(\.\d{3})+|\d+)(,\d+)?%?$/, en: /^-?(\d{1,3}(,\d{3})+|\d+)(\.\d+)?%?$/ };
/** Teks berformat lokal ("1.234,5" / "1,234.5" / "12%") jadi {n, s}; null bila bukan angka pasti (kode berawalan 0, >15 digit). */
export function bacaAngka(teks, lokal) {
  const m = teks.match(POLA[lokal]);
  if (!m || /^-?0\d/.test(teks) || teks.replace(/\D/g, "").length > 15) return null;
  const [ribu, koma] = lokal === "id" ? [".", ","] : [",", "."];
  const persen = teks.endsWith("%");
  const n = Number(teks.replace("%", "").split(ribu).join("").replace(koma, "."));
  return persen ? { n: n / 100, s: 4 } : { n, s: m[2] ? (m[3] ? 3 : 2) : 0 };
}

const kolom = (i) => (i >= 26 ? kolom(Math.floor(i / 26) - 1) : "") + String.fromCharCode(65 + (i % 26));
function selHtml(v, ref, lokal, teksSaja, kepala) {
  if (v === null || v === undefined || v === "") return "";
  if (typeof v === "number" && Number.isFinite(v)) return `<c r="${esc(ref)}"><v>${esc(v)}</v></c>`;
  const teks = String(v);
  const a = !teksSaja && !kepala && bacaAngka(teks.trim(), lokal);
  if (a) return `<c r="${esc(ref)}"${a.s ? ` s="${esc(a.s)}"` : ""}><v>${esc(a.n)}</v></c>`;
  const s = /^[=+\-@\t\r]/.test(teks) ? 5 : kepala ? 1 : 0;
  return `<c r="${esc(ref)}"${s ? ` s="${esc(s)}"` : ""} t="inlineStr"><is><t xml:space="preserve">${esc(teks)}</t></is></c>`;
}

/** Satu lembar: baris pertama jadi kepala beku bila kepala = true. Kolom berkepala id/kode tetap teks. */
export function lembarXml(baris, lokal, kepala = true) {
  const n = Math.max(1, ...baris.map((r) => r.length));
  const lebar = Array.from({ length: n }, (_, i) => Math.min(60, Math.max(8, ...baris.map((r) => String(r[i] ?? "").length + 2))));
  const teksSaja = kepala ? (baris[0] ?? []).map((h) => /(^|[\s_])(id|kode|code)($|[\s_])/i.test(String(h))) : [];
  return `${XML}<worksheet xmlns="${NS}">${kepala ? '<sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>' : ""}<cols>${lebar.map((w, i) => `<col min="${esc(i + 1)}" max="${esc(i + 1)}" width="${esc(w)}" customWidth="1"/>`).join("")}</cols><sheetData>${baris.map((r, y) => `<row r="${esc(y + 1)}">${r.map((v, i) => selHtml(v, kolom(i) + (y + 1), lokal, teksSaja[i], kepala && y === 0)).join("")}</row>`).join("")}</sheetData></worksheet>`;
}

/** lembar: [{ nama, baris, kepala }] -> objek JSZip berisi buku kerja. */
export function bukuXlsx(JSZip, lembar, lokal) {
  const z = new JSZip(), CT = "application/vnd.openxmlformats-officedocument.spreadsheetml.";
  z.file("[Content_Types].xml", `${XML}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${CT}sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="${CT}styles+xml"/>${lembar.map((_, i) => `<Override PartName="/xl/worksheets/sheet${esc(i + 1)}.xml" ContentType="${CT}worksheet+xml"/>`).join("")}</Types>`);
  const relsHtml = (isi) => `${XML}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${isi.map(([tipe, ke], i) => `<Relationship Id="rId${esc(i + 1)}" Type="${REL}/${esc(tipe)}" Target="${esc(ke)}"/>`).join("")}</Relationships>`;
  z.file("_rels/.rels", relsHtml([["officeDocument", "xl/workbook.xml"]]));
  z.file("xl/workbook.xml", `${XML}<workbook xmlns="${NS}" xmlns:r="${REL}"><sheets>${lembar.map((l, i) => `<sheet name="${esc(l.nama.replace(/[[\]:*?/\\]/g, " ").slice(0, 31))}" sheetId="${esc(i + 1)}" r:id="rId${esc(i + 1)}"/>`).join("")}</sheets></workbook>`);
  z.file("xl/_rels/workbook.xml.rels", relsHtml([...lembar.map((_, i) => ["worksheet", `worksheets/sheet${i + 1}.xml`]), ["styles", "styles.xml"]]));
  z.file("xl/styles.xml", GAYA);
  lembar.forEach((l, i) => z.file(`xl/worksheets/sheet${i + 1}.xml`, lembarXml(l.baris, lokal, l.kepala)));
  return z;
}
