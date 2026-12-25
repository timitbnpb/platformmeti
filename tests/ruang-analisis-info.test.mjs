// Kontrak paket info (ruang_analisis_info_<tema>.json + paket_info_<tema>.js + data/informasi/*.json), berlaku otomatis untuk kartu baru.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { rumah } from "../public/inti/peta_situs.js";
import { TEMA } from "../public/analisis/alat.js";
import { CEK, label, tiga } from "./_bentuk.mjs";

const R = new URL("../public/", import.meta.url), D = new URL("data/", R), I = new URL("informasi/", D);
const baca = (f) => JSON.parse(fs.readFileSync(new URL(f, D), "utf8"));
const KAMUS = Object.fromEntries(["id", "en", "zh"].map((b) => [b, JSON.parse(fs.readFileSync(new URL(`i18n/${b}.json`, R), "utf8"))]));
const GRUP = ["teknologi", "wilayah", "proyek", "kebijakan", "pelaku", "data", "kabar", "meti"];
const KINI = "2026-12-25", https = (u) => /^https:\/\/\S+$/.test(u), TGL = /^\d{4}-\d{2}-\d{2}$/;
const LARANG = /[\u2014\u2013\u00b7]|\bEBE?T\b|\p{Extended_Pictographic}/u;

/* Angka diketik = angka yang berdiri sendiri. Tahun dan angka yang menempel pada huruf (CO2, B40, PM2.5) boleh. */
const angkaDiketik = (s) => /(?<![A-Za-z\d.,])\d/.test(s.replace(/(?<![A-Za-z\d.,])(19|20)\d{2}(?![\d]|[.,]\d)/g, " "));
const tanpaNaN = (x, j) => {
  if (typeof x === "number") assert.ok(Number.isFinite(x), j);
  else if (x && typeof x === "object") for (const [k, v] of Object.entries(x)) tanpaNaN(v, `${j}.${k}`);
  else assert.notEqual(x, undefined, j);
};

function periksaKartu(a, tema, hitung, data = baca) {
  const j = a.id;
  assert.match(j, /^[a-z0-9-]+$/);
  assert.ok(GRUP.includes(a.grup), `${j}: grup`);
  assert.ok(CEK[a.bentuk], `${j}: bentuk`);
  assert.equal(a.modul, `paket_info_${tema}`, `${j}: modul`);
  assert.ok(a.tema === undefined || a.tema === tema, `${j}: tema kartu ditentukan nama berkasnya`);
  assert.ok(["resmi", "turunan", "hipotesis"].includes(a.bukti), `${j}: bukti`);
  for (const k of ["judul", "tanya", "inti", "satuan"]) tiga(a[k], `${j}.${k}`);
  if (a.satuanNilai) tiga(a.satuanNilai, `${j}.satuanNilai`);
  assert.ok(a.metode?.id && a.metode.en, `${j}: metode`);
  assert.doesNotMatch(JSON.stringify(a), LARANG, j);
  for (const [b, s] of Object.entries(a.inti)) assert.ok(!angkaDiketik(s), `${j}.inti.${b}: angka diketik, angka datang dari hitung: ${s}`);
  assert.ok(a.sumber?.length, `${j}: sumber`);
  for (const f of a.sumber) assert.ok(fs.existsSync(new URL(f, D)), `${j}: sumber ${f} tidak ada`);
  if (a.sumber.some((f) => f.startsWith("informasi/"))) assert.ok(a.rujukan?.length, `${j}: data informasi/ wajib rujukan`);
  for (const r of a.rujukan ?? []) {
    assert.ok(typeof r.nama === "string" && r.nama.trim(), `${j}: rujukan.nama`);
    assert.ok(https(r.url), `${j}: rujukan.url wajib https: ${r.url}`);
    assert.match(r.tanggal ?? "", TGL, `${j}: rujukan.tanggal`);
  }
  assert.ok(a.tautan?.length, `${j}: tautan`);
  for (const h of a.tautan) assert.equal(rumah(h)?.jalur, h, `${j}: ${h}`);

  assert.equal(typeof hitung[j], "function", `${j}: fungsi hitung tidak ada`);
  const d = Object.fromEntries(a.sumber.map((f) => [f, data(f)]));
  const uji = [{}, ...(a.pilihan ?? []).flatMap((p) => (Array.isArray(p.opsi) ? p.opsi.map(([v]) => ({ [p.k]: v })) : [{ [p.k]: "32" }]))];
  for (const [i, param] of uji.entries()) {
    const h = hitung[j](d, { kini: KINI, ...param });
    tanpaNaN(h, j);
    assert.ok(Number.isFinite(h.ringkas?.nilai), `${j}: ringkas.nilai`);
    if (!i) assert.ok(h.baris.length >= 3, `${j}: ${h.baris.length} baris`);
    h.baris.forEach((r, n) => label(r.label, `${j}[${n}]`));
    if (h.baris.length) CEK[a.bentuk](h, j);
  }
}

function periksaInformasi(nama, teks) {
  assert.match(nama, /^[a-z0-9_-]+\.json$/);
  assert.ok(Buffer.byteLength(teks) <= 60 * 1024, `${nama}: ${Buffer.byteLength(teks)} byte, batas 60 KB`);
  const m = JSON.parse(teks).meta;
  for (const k of ["sumber", "url", "lisensi", "diakses", "periode", "catatan"]) assert.ok(m?.[k], `${nama}: meta.${k}`);
  assert.ok(https(m.url), `${nama}: meta.url wajib https`);
  assert.match(m.diakses, TGL, `${nama}: meta.diakses`);
}

test("lima belas tema: nama tiga bahasa, satu katalog dan satu modul, tanpa berkas bertema liar", () => {
  assert.equal(new Set(TEMA).size, 15);
  for (const [b, k] of Object.entries(KAMUS)) for (const t of TEMA) assert.ok(k["ra.tm." + t], `${b}: ra.tm.${t}`);
  const nama = (dir, re) => fs.readdirSync(new URL(dir, R)).map((f) => f.match(re)?.[1]).filter(Boolean).toSorted();
  assert.deepEqual(nama("data/", /^ruang_analisis_info_(.+)\.json$/), TEMA.toSorted());
  assert.deepEqual(nama("analisis/", /^paket_info_(.+)\.js$/), TEMA.toSorted());
});

test("tema sah dan id unik lintas semua katalog", () => {
  const semua = fs.readdirSync(D).filter((f) => /^ruang_analisis.*\.json$/.test(f)).flatMap((f) => baca(f).baris);
  for (const a of semua) assert.ok(a.tema === undefined || TEMA.includes(a.tema), `${a.id}: tema ${a.tema}`);
  const id = semua.map((a) => a.id);
  assert.deepEqual(id.filter((x, i) => id.indexOf(x) !== i), []);
});

for (const tema of TEMA) test(`paket info: ${tema}`, async () => {
  const K = baca(`ruang_analisis_info_${tema}.json`).baris;
  const { hitung } = await import(`../public/analisis/paket_info_${tema}.js`);
  assert.deepEqual(Object.keys(hitung).filter((id) => !K.some((a) => a.id === id)), [], "fungsi tanpa entri katalog");
  for (const a of K) periksaKartu(a, tema, hitung);
});

test("data informasi: meta lengkap dan paling besar 60 KB", () => {
  for (const f of fs.existsSync(I) ? fs.readdirSync(I) : []) periksaInformasi(f, fs.readFileSync(new URL(f, I), "utf8"));
});

test("pemeriksa MENOLAK yang salah", () => {
  const t = { id: "a", en: "b", zh: "c" };
  const baik = { id: "in-x", grup: "data", bentuk: "batang", modul: `paket_info_${TEMA[0]}`, bukti: "turunan", judul: t, tanya: t, satuan: t, metode: t,
    inti: { id: "emisi CO2 pada 2030", en: "B40 use in 2030", zh: "2030年的CO2" }, sumber: ["informasi/x.json"],
    rujukan: [{ nama: "Lembaga", url: "https://contoh.org/a", tanggal: KINI }], tautan: ["/insight"] };
  const hitung = { "in-x": () => ({ baris: [1, 2, 3].map((v) => ({ label: `L${v}`, v })), ringkas: { nilai: 6 } }) };
  const data = () => ({});
  const asli = fs.existsSync;
  fs.existsSync = (u) => String(u).endsWith("informasi/x.json") || asli(u);
  try {
    periksaKartu(baik, TEMA[0], hitung, data);
    const jahat = (ubah, pola, h = hitung) => assert.throws(() => periksaKartu({ ...baik, ...ubah }, TEMA[0], h, data), pola);
    jahat({ rujukan: undefined }, /wajib rujukan/);
    jahat({ rujukan: [{ ...baik.rujukan[0], url: "http://contoh.org" }] }, /https/);
    jahat({ inti: { ...baik.inti, en: "reaches 35% of target" } }, /angka diketik/);
    jahat({ inti: { ...baik.inti, id: "naik 2030,5 kali" } }, /angka diketik/);
    jahat({ judul: { id: "a", en: "b" } }, /judul\.zh/);
    jahat({ tema: "lain" }, /tema/);
    jahat({}, /fungsi hitung/, {});
    jahat({}, /2 baris/, { "in-x": () => ({ baris: [{ label: "a", v: 1 }, { label: "b", v: 2 }], ringkas: { nilai: 3 } }) });
    jahat({}, /ringkas/, { "in-x": () => ({ baris: [], ringkas: { nilai: NaN } }) });
  } finally { fs.existsSync = asli; }
  const meta = { sumber: "s", url: "https://contoh.org", lisensi: "CC BY", diakses: KINI, periode: "2024", catatan: "c" };
  periksaInformasi("x.json", JSON.stringify({ meta }));
  assert.throws(() => periksaInformasi("x.json", JSON.stringify({ meta: { ...meta, lisensi: "" } })), /meta\.lisensi/);
  assert.throws(() => periksaInformasi("x.json", JSON.stringify({ meta, isi: "a".repeat(61 * 1024) })), /60 KB/);
});
