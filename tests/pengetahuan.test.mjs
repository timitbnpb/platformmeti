// /pengetahuan: delapan buku, 50 poin per buku; tiap poin jujur soal hasil pemeriksaannya. BUKU=<kunci> memeriksa satu berkas saja.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";

export const BUKU = ["rumah-tangga", "usaha", "investor", "kebijakan", "talenta", "teknisi", "desa", "pemasok"];
const AKAR = new URL("../public/", import.meta.url), B3 = ["id", "en", "zh"], TGL = /^\d{4}(-\d\d(-\d\d)?)?$/;
const tiga = (o, di, maks) => { for (const b of B3) { assert.equal(typeof o?.[b], "string", `${di}: ${b} kosong`); assert.ok(o[b].trim().length > 1 && o[b].length <= maks, `${di}: panjang ${b} ${o[b].length}`); }
  assert.doesNotMatch(o.id + o.en, /[—–·]|\p{Extended_Pictographic}/u, `${di}: em dash, en dash, titik tengah, atau emoji`); assert.doesNotMatch(o.zh, /[—·]/u, di); };
const rute = readFileSync(new URL("inti/peta_situs.js", AKAR), "utf8");
const halamanAda = (h) => { const j = h.split(/[?#]/)[0]; return j === "/" || rute.includes(`"${j}"`) || existsSync(new URL("." + j + ".html", AKAR)) || /^\/(wilayah\/\d{2}|topik\/[a-z-]+)$/.test(j); };

for (const k of process.env.BUKU ? [process.env.BUKU] : BUKU) test(`buku ${k}: 50 poin lengkap, bersumber, atau berlabel belum terverifikasi`, () => {
  const d = JSON.parse(readFileSync(new URL(`data/pengetahuan/${k}.json`, AKAR), "utf8"));
  assert.equal(d.lapis, "publik"); assert.match(d.dibangun_pada, TGL); assert.equal(d.k, k);
  assert.deepEqual(d.butir.map((b) => b.n), Array.from({ length: 50 }, (_, i) => i + 1));
  assert.equal(new Set(d.butir.map((b) => b.k)).size, 50, "kunci ganda");
  assert.ok(d.tema.length >= 3 && d.tema.length <= 8); for (const t of d.tema) { tiga(t.nama, t.k, 60); assert.ok(d.butir.some((b) => b.tema === t.k), "tema kosong " + t.k); }
  for (const b of d.butir) {
    const di = `${k} ${b.n}`; assert.match(b.k, /^[a-z0-9-]{3,60}$/, di); assert.ok(d.tema.some((t) => t.k === b.tema), di + ": tema");
    tiga(b.judul, di + " judul", 160); tiga(b.isi, di + " isi", 1100);
    assert.ok(["sesuai", "dikoreksi", "saran", "belum"].includes(b.periksa), di);
    // saran = nasihat tanpa klaim terukur; begitu memuat angka, tahun, atau aturan, ia harus bersumber atau berstatus belum
    if (b.periksa === "saran") assert.doesNotMatch(b.isi.id, /Rp|%|\d{3,}|\b(PP|Permen|Perpres|UU|PMK) \d/, di + ": saran memuat klaim terukur");
    if (["dikoreksi", "belum"].includes(b.periksa)) tiga(b.catatan, di + " catatan", 500);
    if (["sesuai", "dikoreksi"].includes(b.periksa)) assert.ok(b.sumber.length > 0, di + ": tanpa sumber harus berstatus belum");
    for (const s of b.sumber) { assert.match(s.url, /^https:\/\//, di); assert.doesNotMatch(s.url, /antaranews/i, di); assert.ok(s.nama?.length > 2, di); assert.match(s.tanggal, TGL, di); }
    for (const x of b.tautan) { tiga(x.label, di + " tautan", 80); assert.match(x.href, /^\/(?!\/)/, di); assert.ok(halamanAda(x.href), `${di}: ${x.href} tidak ada`); }
  }
  for (const t of d.tabel) { tiga(t.judul, k + " tabel", 160); for (const c of t.kolom) tiga(c, k + " kolom", 80); for (const r of t.baris) { assert.equal(r.length, t.kolom.length); for (const s of r) if (typeof s !== "string") tiga(s, k + " sel", 300); }
    if (t.sumber.length === 0) tiga(t.catatan, k + " catatan tabel", 500); for (const s of t.sumber) assert.match(s.url, /^https:\/\//); }
});

test("teks pengetahuan tidak menyebut naskah kerja internal", () => {
  const dir = new URL("../public/data/pengetahuan/", import.meta.url);
  for (const sub of ["", "figur/"]) {
    for (const f of readdirSync(new URL(sub || "./", dir))) {
      if (f.endsWith(".json")) assert.doesNotMatch(readFileSync(new URL(sub + f, dir), "utf8"), /[Bb]ahan METI|Bahan (menyebut|menulis|memakai)|disebut bahan|menurut bahan/, sub + f);
    }
  }
});
