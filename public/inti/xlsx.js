// xlsx.js: penulis XLSX dan DOCX tanpa pustaka (zip tanpa kompresi + OOXML). Murni, tanpa DOM; dipakai peramban (/direktori) dan Worker (src/docx.js).
const enc = new TextEncoder();
const TABEL_CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
export function crc32(b) { let c = 0xffffffff; for (let i = 0; i < b.length; i++) c = TABEL_CRC[(c ^ b[i]) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }

/** Zip metode "store". berkas: [[nama, string|Uint8Array]]. */
export function zip(berkas) {
  const bagian = [], pusat = []; let pos = 0;
  const u16 = (v) => [v & 255, (v >>> 8) & 255], u32 = (v) => [v & 255, (v >>> 8) & 255, (v >>> 16) & 255, (v >>> 24) & 255];
  for (const [nama, isi] of berkas) {
    const n = enc.encode(nama), d = typeof isi === "string" ? enc.encode(isi) : isi, c = crc32(d);
    const lokal = new Uint8Array([0x50, 0x4b, 3, 4, ...u16(20), ...u16(0x0800), ...u16(0), ...u16(0), ...u16(0x21), ...u32(c), ...u32(d.length), ...u32(d.length), ...u16(n.length), ...u16(0)]);
    pusat.push(new Uint8Array([0x50, 0x4b, 1, 2, ...u16(20), ...u16(20), ...u16(0x0800), ...u16(0), ...u16(0), ...u16(0x21), ...u32(c), ...u32(d.length), ...u32(d.length), ...u16(n.length), ...u16(0), ...u16(0), ...u16(0), ...u16(0), ...u32(0), ...u32(pos)]), n);
    bagian.push(lokal, n, d); pos += lokal.length + n.length + d.length;
  }
  const ukPusat = pusat.reduce((s, x) => s + x.length, 0);
  const akhir = new Uint8Array([0x50, 0x4b, 5, 6, ...u16(0), ...u16(0), ...u16(berkas.length), ...u16(berkas.length), ...u32(ukPusat), ...u32(pos), ...u16(0)]);
  const semua = [...bagian, ...pusat, akhir], hasil = new Uint8Array(semua.reduce((s, x) => s + x.length, 0));
  let o = 0; for (const x of semua) { hasil.set(x, o); o += x.length; }
  return hasil;
}

const x = (s) => String(s ?? "").toWellFormed().replace(/[\ufffe\uffff]/g, "").replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const lari = (teks, { tebal = false, ukuran = 20, warna = null } = {}) => String(teks ?? "").split("\n").map((l, i) =>
  `<w:r><w:rPr><w:rFonts w:ascii="Inter" w:hAnsi="Inter" w:cs="Inter"/>${tebal ? "<w:b/>" : ""}${warna ? `<w:color w:val="${warna}"/>` : ""}<w:sz w:val="${ukuran}"/></w:rPr>${i ? "<w:br/>" : ""}<w:t xml:space="preserve">${x(l)}</w:t></w:r>`).join("");
const para = (teks, o = {}) => `<w:p><w:pPr><w:spacing w:before="${o.sebelum ?? 0}" w:after="${o.sesudah ?? 80}"/></w:pPr>${lari(teks, o)}</w:p>`;
const sel = (teks, lebar, o = {}) => `<w:tc><w:tcPr><w:tcW w:w="${lebar}" w:type="dxa"/>${o.isi ? `<w:shd w:val="clear" w:color="auto" w:fill="${o.isi}"/>` : ""}</w:tcPr>${para(teks, { sesudah: 40, ukuran: 18, ...o })}</w:tc>`;

/** dokumen: { judul, subjudul?, kolom: [{judul, lebar(dxa)}], baris: [[teks...]], catatan? } -> Uint8Array .docx (lanskap A4). */
export function buatDocx({ judul, subjudul = "", kolom, baris, catatan = "" }) {
  const garis = ["top", "left", "bottom", "right", "insideH", "insideV"].map((s) => `<w:${s} w:val="single" w:sz="4" w:space="0" w:color="B8C2BE"/>`).join("");
  const tabel = `<w:tbl><w:tblPr><w:tblW w:w="0" w:type="auto"/><w:tblBorders>${garis}</w:tblBorders><w:tblLayout w:type="fixed"/><w:tblCellMar><w:top w:w="60" w:type="dxa"/><w:left w:w="80" w:type="dxa"/><w:bottom w:w="60" w:type="dxa"/><w:right w:w="80" w:type="dxa"/></w:tblCellMar></w:tblPr>`
    + `<w:tblGrid>${kolom.map((k) => `<w:gridCol w:w="${k.lebar}"/>`).join("")}</w:tblGrid>`
    + `<w:tr><w:trPr><w:tblHeader/></w:trPr>${kolom.map((k) => sel(k.judul, k.lebar, { tebal: true, warna: "FFFFFF", isi: "0A5C47" })).join("")}</w:tr>`
    + baris.map((b) => `<w:tr><w:trPr><w:cantSplit/></w:trPr>${b.map((t, i) => sel(t, kolom[i].lebar)).join("")}</w:tr>`).join("") + "</w:tbl>";
  const badan = para(judul, { tebal: true, ukuran: 32, sesudah: 60 }) + (subjudul ? para(subjudul, { ukuran: 20, sesudah: 200, warna: "5B6B66" }) : "") + tabel + (catatan ? para(catatan, { ukuran: 16, sebelum: 160, warna: "5B6B66" }) : "");
  const dokumen = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${badan}<w:sectPr><w:pgSz w:w="16838" w:h="11906" w:orient="landscape"/><w:pgMar w:top="1000" w:right="900" w:bottom="1000" w:left="900" w:header="500" w:footer="500" w:gutter="0"/></w:sectPr></w:body></w:document>`;
  return zip([
    ["[Content_Types].xml", '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>'],
    ["_rels/.rels", '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>'],
    ["word/document.xml", dokumen],
  ]);
}

/* ---------- XLSX: satu atau beberapa lembar; angka jadi angka, teks jadi teks (inlineStr, tidak pernah dibaca sebagai rumus) ---------- */
const huruf = (i) => (i >= 26 ? huruf(Math.floor(i / 26) - 1) : "") + String.fromCharCode(65 + (i % 26));
const attr = (s) => x(s).replace(/"/g, "&quot;");
const XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
const NS = "http://schemas.openxmlformats.org";

const POLA = { id: /^-?(\d{1,3}(\.\d{3})+|\d+)(,\d+)?%?$/, en: /^-?(\d{1,3}(,\d{3})+|\d+)(\.\d+)?%?$/ };
/** Teks berformat lokal ("1.234,5" id, "1,234.5" selainnya, "12%") jadi {n, s: gaya}; null bila bukan angka pasti (kode berawalan 0, > 15 digit, berawalan + atau =). */
export function bacaAngka(teks, lokal) {
  const id = lokal === "id", m = teks.match(POLA[id ? "id" : "en"]);
  if (!m || /^-?0\d/.test(teks) || teks.replace(/\D/g, "").length > 15) return null;
  const n = Number(teks.replace("%", "").split(id ? "." : ",").join("").replace(id ? "," : ".", "."));
  return teks.endsWith("%") ? { n: n / 100, s: 4 } : { n, s: m[2] ? (m[3] ? 3 : 2) : 0 };
}

/* satu lembar: { nama, judul, kol, lebar, baris, lokal } -> nama aman + XML. lokal diisi = teks angka jadi sel angka (kecuali kolom berkepala id/kode).
   gaya (cellXfs): 1 kepala, 2 #,##0, 3 #,##0.00, 4 persen, 5 teks berawalan = + - @ (quotePrefix: tetap teks saat disunting). */
function lembarXml({ nama = "Data", judul = [], kol, lebar = [], baris, lokal }) {
  const pembuka = judul.map((t) => [t]);
  if (pembuka.length) pembuka.push([]);
  const kepala = pembuka.length + 1;
  const teksSaja = kol.map((h) => /(^|[\s_])(id|kode|code)($|[\s_])/i.test(String(h)));
  const sel = (v, c, r, s) => {
    const ref = huruf(c) + r;
    const a = lokal && r > kepala && typeof v === "string" && !teksSaja[c] ? bacaAngka(v.trim(), lokal) : null;
    if (a) v = a.n;
    if (!s) s = a ? a.s : typeof v === "string" && /^[=+\-@\t\r]/.test(v) ? 5 : 0;
    const gaya = s ? ` s="${s}"` : "";
    if (typeof v === "number" && Number.isFinite(v)) return `<c r="${ref}"${gaya}><v>${v}</v></c>`;
    return v == null || v === "" ? "" : `<c r="${ref}"${gaya} t="inlineStr"><is><t xml:space="preserve">${x(String(v).slice(0, 32767))}</t></is></c>`;
  };
  const data = [...pembuka, kol, ...baris].map((b, i) => `<row r="${i + 1}">${b.map((v, c) => sel(v, c, i + 1, i + 1 === kepala ? 1 : 0)).join("")}</row>`).join("");
  const kolom = lebar.length ? `<cols>${lebar.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join("")}</cols>` : "";
  const lembar = attr(nama.replace(/[\\/?*[\]:]/g, " ").slice(0, 31));
  return { nama: lembar, xml: `${XML}<worksheet xmlns="${NS}/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="${kepala}" topLeftCell="A${kepala + 1}" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>${kolom}<sheetData>${data}</sheetData></worksheet>` };
}

/** { nama?, judul?: [teks...] (baris pembuka), kol: [teks], lebar?: [karakter], baris: [[teks|angka]], lokal?: "id"|"en"|... } atau { lembar: [bentuk itu, ...] } -> Uint8Array .xlsx.
    Kepala tebal, rata tengah, dibekukan. Nama lembar harus berbeda. */
export function buatXlsx(o) {
  const semua = (o.lembar || [o]).map(lembarXml);
  const main = `${NS}/spreadsheetml/2006/main`, rel = `${NS}/officeDocument/2006/relationships`, ct = "application/vnd.openxmlformats-officedocument.spreadsheetml";
  return zip([
    ["[Content_Types].xml", `${XML}<Types xmlns="${NS}/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${ct}.sheet.main+xml"/>${semua.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="${ct}.worksheet+xml"/>`).join("")}<Override PartName="/xl/styles.xml" ContentType="${ct}.styles+xml"/></Types>`],
    ["_rels/.rels", `${XML}<Relationships xmlns="${NS}/package/2006/relationships"><Relationship Id="rId1" Type="${rel}/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
    ["xl/workbook.xml", `${XML}<workbook xmlns="${main}" xmlns:r="${rel}"><sheets>${semua.map((l, i) => `<sheet name="${l.nama}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join("")}</sheets></workbook>`],
    ["xl/_rels/workbook.xml.rels", `${XML}<Relationships xmlns="${NS}/package/2006/relationships">${semua.map((_, i) => `<Relationship Id="rId${i + 1}" Type="${rel}/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join("")}<Relationship Id="rId${semua.length + 1}" Type="${rel}/styles" Target="styles.xml"/></Relationships>`],
    ["xl/styles.xml", `${XML}<styleSheet xmlns="${main}"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="6"><xf/><xf fontId="1" applyFont="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf><xf numFmtId="3" applyNumberFormat="1"/><xf numFmtId="4" applyNumberFormat="1"/><xf numFmtId="10" applyNumberFormat="1"/><xf numFmtId="49" quotePrefix="1" applyNumberFormat="1"/></cellXfs></styleSheet>`],
    ...semua.map((l, i) => [`xl/worksheets/sheet${i + 1}.xml`, l.xml]),
  ]);
}
