// Jilid lanjutan /pengetahuan: lima buku, poin 51 sampai 150, tiap poin punya langkah kerja dan status periksa yang jujur; tiap tema punya figur. BUKU=<kunci> memeriksa satu buku.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { IKON_ADA } from "./fixture/figur_buku.mjs";

const R = new URL("../public/", import.meta.url), baca = (f) => JSON.parse(readFileSync(new URL("data/pengetahuan/" + f + ".json", R), "utf8")), TGL = /^\d{4}(-\d\d(-\d\d)?)?$/;
const LANJUT = ["kebijakan", "talenta", "teknisi", "desa", "pemasok"], situs = readFileSync(new URL("inti/peta_situs.js", R), "utf8");
const tiga = (o, di, maks) => { for (const b of ["id", "en", "zh"]) assert.ok(typeof o?.[b] === "string" && o[b].trim() && o[b].length <= maks, `${di}: ${b}`); assert.doesNotMatch(o.id + o.en, /[\u2014\u2013\u00b7!]|\p{Extended_Pictographic}/u, di); };
const sumber = (l, di) => { for (const s of l) { assert.match(s.url, /^https:\/\//, di); assert.doesNotMatch(s.url, /antaranews/i, di); assert.ok(s.nama?.length > 2, di); assert.match(s.tanggal, TGL, di); } };
const halamanAda = (h) => { const j = h.split(/[?#]/)[0]; return situs.includes(`"${j}"`) || existsSync(new URL("." + j + ".html", R)) || /^\/(wilayah\/\d{2}|topik\/[a-z-]+)$/.test(j); };

/** Satu poin; melempar bila poin tidak layak tampil. */
export function periksaPoin(b, di) {
  tiga(b.judul, di + " judul", 160); tiga(b.isi, di + " isi", 1100); assert.ok(b.langkah.length >= 2 && b.langkah.length <= 4, di + " langkah"); for (const l of b.langkah) tiga(l, di + " langkah", 220);
  assert.ok(["sesuai", "saran", "belum"].includes(b.periksa), di);
  if (b.periksa === "sesuai") assert.ok(b.sumber.length, di + ": sesuai tanpa sumber");
  if (b.periksa === "belum") tiga(b.catatan, di + " catatan", 500);
  if (b.periksa === "saran") assert.doesNotMatch([b.isi, ...b.langkah].map((x) => x.id).join(" "), /Rp|%|\d{3,}|\b(PP|Permen|Perpres|UU|PMK) \d/, di + ": saran memuat klaim terukur");
  sumber(b.sumber, di); assert.ok(b.tautan.length, di); for (const x of b.tautan) { tiga(x.label, di, 80); assert.ok(halamanAda(x.href), `${di}: ${x.href}`); }
}
/** Satu figur; rumus dihitung ulang dari simbolnya. */
export function periksaFigur(g, slug) {
  assert.match(g.id, /^[a-z0-9-]{3,50}$/); tiga(g.judul, g.id, 120); tiga(g.ringkas, g.id, 220); sumber(g.sumber, g.id); assert.ok(g.sumber.length || g.catatan, g.id + ": tanpa sumber wajib bercatatan"); assert.ok(g.poin.length && g.poin.every((p) => slug.has(p)), g.id + ": poin");
  for (const x of g.isi) { tiga(x.judul, g.id, 90); if (x.ket) tiga(x.ket, g.id, 240); }
  if (["langkah", "siklus", "banding", "lapis", "linimasa"].includes(g.jenis)) { assert.ok(g.isi.length >= 3 && g.isi.length <= 9, g.id); for (const x of g.isi) { assert.ok(IKON_ADA.has(x.ikon), `${g.id}: ikon ${x.ikon}`); assert.ok(x.ket, g.id); if (g.jenis === "linimasa") assert.match(x.waktu, TGL, g.id); } }
  else if (g.jenis === "matriks") { assert.ok(g.catatan, g.id + ": letak matriks adalah penilaian, wajib bercatatan"); for (const x of g.isi) assert.ok([x.x, x.y].every((v) => v >= 0 && v <= 100), g.id);
    g.isi.forEach((a, i) => g.isi.slice(i + 1).forEach((b) => assert.ok(Math.hypot(a.x - b.x, a.y - b.y) >= 9, `${g.id}: titik "${a.judul.id}" menutupi "${b.judul.id}"`))); }
  else if (g.jenis === "rumus") { assert.ok(g.catatan, g.id); assert.match(g.hasil.hitung, /^[A-Za-z0-9+\-*/().,\s]+$/, g.id); const n = new Function(...g.isi.map((x) => x.simbol), `return ${g.hasil.hitung}`)(...g.isi.map((x) => x.nilai)); assert.ok(Math.abs(n - g.hasil.nilai) <= Math.abs(n) * 0.005, `${g.id}: hasil ${g.hasil.nilai}, hitungan ${n}`); }
  else if (g.jenis === "batang") { assert.ok(g.sumber.length, g.id + ": angka wajib bersumber"); assert.ok(g.isi.length >= 3 && g.isi.every((x) => Number.isFinite(x.nilai) && x.nilai >= 0) && g.isi.some((x) => x.nilai > 0), g.id); }
  else assert.fail(`${g.id}: jenis ${g.jenis}`);
}

for (const k of process.env.BUKU ? [process.env.BUKU] : LANJUT) test(`jilid lanjutan ${k}: 100 poin, 10 tema, tiap tema bergambar`, () => {
  const d = baca(k + "-lanjut"), f = baca(`figur/${k}-lanjut`), lama = baca(k);
  assert.equal(d.lapis, "publik"); assert.deepEqual(d.butir.map((b) => b.n), Array.from({ length: 100 }, (_, i) => i + 51));
  const slug = new Set(d.butir.map((b) => b.k)), semua = [...lama.butir, ...d.butir].map((b) => b.k); assert.equal(new Set(semua).size, 150, "kunci ganda dengan jilid pertama");
  assert.equal(d.tema.length, 10); assert.equal(new Set([...lama.tema, ...d.tema].map((t) => t.k)).size, lama.tema.length + 10, "kunci tema ganda");
  for (const t of d.tema) { tiga(t.nama, t.k, 60); assert.equal(d.butir.filter((b) => b.tema === t.k).length, 10, t.k); assert.ok(f.diagram.some((g) => g.tema === t.k), t.k + ": tanpa figur"); }
  for (const b of d.butir) { assert.match(b.k, /^[a-z0-9-]{3,60}$/); periksaPoin(b, `${k} ${b.n}`); }
  assert.equal(new Set(f.diagram.map((g) => g.id)).size, f.diagram.length, "id figur ganda"); assert.ok(new Set(f.diagram.map((g) => g.jenis)).size >= 4, "bentuk figur kurang beragam");
  for (const g of f.diagram) periksaFigur(g, slug);
});

test("yang salah DITOLAK: sesuai tanpa sumber, saran berangka, rumus salah hitung, titik matriks bertumpuk", () => {
  const T = (s) => ({ id: s, en: s, zh: s }), b = { judul: T("a"), isi: T("isi"), langkah: [T("x"), T("y")], periksa: "saran", catatan: null, sumber: [], tautan: [{ label: T("a"), href: "/alat" }] };
  periksaPoin(b, "baik"); assert.throws(() => periksaPoin({ ...b, periksa: "sesuai" }, "x"), /tanpa sumber/); assert.throws(() => periksaPoin({ ...b, isi: T("hemat 30%") }, "x"), /klaim terukur/);
  const g = { id: "abc", judul: T("a"), ringkas: T("a"), sumber: [], catatan: T("contoh hitung"), poin: ["p"] }, s = new Set(["p"]);
  const r = { ...g, jenis: "rumus", isi: [{ simbol: "A", judul: T("a"), nilai: 6 }, { simbol: "B", judul: T("b"), nilai: 2 }], hasil: { nilai: 3, hitung: "A/B" } }; periksaFigur(r, s); assert.throws(() => periksaFigur({ ...r, hasil: { nilai: 4, hitung: "A/B" } }, s), /hitungan 3/);
  assert.throws(() => periksaFigur({ ...g, jenis: "matriks", isi: [{ judul: T("a"), x: 10, y: 10 }, { judul: T("b"), x: 12, y: 10 }] }, s), /menutupi/);
});
