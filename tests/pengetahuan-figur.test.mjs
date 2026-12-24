// Figur /pengetahuan: grafik per lajur (katalog + modul hitung) dan peta figur per buku. LAJUR=<nama> memeriksa satu lajur saja.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { BENTUK_LAJUR, IKON_ADA } from "./fixture/figur_buku.mjs";

const R = new URL("../public/", import.meta.url), baca = (f) => JSON.parse(fs.readFileSync(new URL("data/" + f, R), "utf8"));
const LAJUR = { warga_usaha: ["rumah-tangga", "usaha"], investor_kebijakan: ["investor", "kebijakan"], kerja_teknik: ["talenta", "teknisi"], desa_pemasok: ["desa", "pemasok"] };
const LAMA = ["ruang_analisis", "ruang_analisis_ekosistem", "ruang_analisis_daerah", "ruang_analisis_investor"].flatMap((f) => baca(f + ".json").baris);
const KAMUS = JSON.parse(fs.readFileSync(new URL("i18n/id.json", R), "utf8"));
const situs = fs.readFileSync(new URL("inti/peta_situs.js", R), "utf8"), KINI = "2026-12-25";
const LARANG = /[\u2014\u2013\u00b7]|\p{Extended_Pictographic}/u, tiga = (o, di, zh = true) => { for (const b of zh ? ["id", "en", "zh"] : ["id", "en"]) assert.ok(typeof o?.[b] === "string" && o[b].trim(), `${di}.${b}`); assert.doesNotMatch(o.id + o.en, LARANG, di); };
const rapi = (x, j) => { if (typeof x === "number") assert.ok(Number.isFinite(x), j); else if (x && typeof x === "object") for (const [k, v] of Object.entries(x)) rapi(v, `${j}.${k}`); else assert.notEqual(x, undefined, j); };

for (const l of process.env.LAJUR ? [process.env.LAJUR] : Object.keys(LAJUR)) {
  const d = baca(`ruang_analisis_buku_${l}.json`), K = d.baris;
  test(`grafik ${l}: lengkap, bersumber, dan terhitung dari data asli`, async () => {
    const { hitung } = await import(`../public/analisis/paket_buku_${l}.js`);
    assert.ok(K.length >= 10, `${K.length} grafik`); assert.equal(d.jumlah, K.length);
    assert.deepEqual(K.map((a) => a.id).toSorted(), Object.keys(hitung).toSorted());
    assert.ok(new Set(K.map((a) => a.bentuk)).size >= 4, "bentuk kurang beragam");
    for (const a of K) {
      assert.ok(a.modul === `paket_buku_${l}` && BENTUK_LAJUR.includes(a.bentuk), a.id);
      assert.ok(!LAMA.some((x) => x.id === a.id || x.judul.id === a.judul.id), a.id + " kembar");
      assert.ok(KAMUS["ps.g." + a.grup], `${a.id}: grup ${a.grup} tanpa nama`);
      for (const k of ["judul", "tanya", "satuan", "inti"]) tiga(a[k], `${a.id}.${k}`);
      tiga(a.metode, a.id + ".metode", false); assert.ok(["resmi", "turunan", "hipotesis"].includes(a.bukti), a.id);
      for (const f of a.sumber) assert.ok(fs.existsSync(new URL("data/" + f, R)), `${a.id}: ${f}`);
      for (const j of a.tautan) assert.ok(situs.includes(`"${j}"`), `${a.id}: ${j}`);
      const h = hitung[a.id](Object.fromEntries(a.sumber.map((f) => [f, baca(f)])), { kini: KINI });
      rapi(h, a.id); assert.ok(Number.isFinite(h.ringkas.nilai), a.id); assert.ok(h.baris.length >= 3, `${a.id}: ${h.baris.length} baris`);
    }
  });
  for (const k of LAJUR[l]) test(`figur buku ${k}: grafik ada, poin ada, diagram bersumber`, () => {
    const f = baca(`pengetahuan/figur/${k}.json`), slug = new Set(baca(`pengetahuan/${k}.json`).butir.map((b) => b.k)), semua = new Set([...LAMA, ...K].map((a) => a.id));
    assert.ok(f.analisis.length >= 8 && f.analisis.length <= 14, `${f.analisis.length} grafik`); assert.equal(new Set(f.analisis).size, f.analisis.length);
    for (const a of f.analisis) assert.ok(semua.has(a), a);
    assert.ok(Object.keys(f.poin).length >= 8); for (const [p, a] of Object.entries(f.poin)) assert.ok(slug.has(p) && semua.has(a), `${p}: ${a}`);
    assert.ok(f.diagram.length >= 3 && f.diagram.length <= 6);
    for (const g of f.diagram) {
      assert.match(g.id, /^[a-z0-9-]{3,50}$/); assert.ok(["langkah", "linimasa", "siklus", "banding"].includes(g.jenis), g.id); tiga(g.judul, g.id); tiga(g.ringkas, g.id);
      assert.ok(g.isi.length >= 3 && g.isi.length <= 9, g.id);
      for (const x of g.isi) { assert.ok(IKON_ADA.has(x.ikon), `${g.id}: ikon ${x.ikon}`); tiga(x.judul, g.id); tiga(x.ket, g.id); assert.ok(x.ket.id.length <= 160, g.id); if (g.jenis === "linimasa") assert.match(x.waktu, /^\d{4}(-\d\d(-\d\d)?)?$/, g.id); }
      assert.ok(g.sumber.length || g.catatan, g.id + ": tanpa sumber wajib bercatatan"); for (const s of g.sumber) assert.match(s.url, /^(https:\/\/|\/(?!\/))/, g.id);
    }
  });
}
