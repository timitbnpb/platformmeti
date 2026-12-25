// Paket strategi_pasar: katalog, jalan dengan data asli, dan syarat tiap bentuk.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { rumah } from "../public/inti/peta_situs.js";
import { hitung } from "../public/analisis/paket_strategi_pasar.js";
import { multinegara } from "../public/analisis/alat.js";

const R = new URL("../public/", import.meta.url);
const baca = (f) => JSON.parse(fs.readFileSync(new URL("data/" + f, R)));
const K = baca("ruang_analisis_strategi_pasar.json").baris;
const lain = fs.readdirSync(new URL("data/", R)).filter((f) => /^ruang_analisis.*\.json$/.test(f) && f !== "ruang_analisis_strategi_pasar.json").flatMap((f) => baca(f).baris);
const kamus = ["id", "en", "zh"].map((l) => JSON.parse(fs.readFileSync(new URL(`i18n/${l}.json`, R))));
const jalan = (id) => { const a = K.find((x) => x.id === id); return hitung[id](Object.fromEntries(a.sumber.map((f) => [f, baca(f)])), { kini: "2026-12-25" }); };
const periksa = (x, j) => {
  if (typeof x === "number") assert.ok(Number.isFinite(x), j);
  else if (x && typeof x === "object") {
    if (typeof x.k === "string" && x.k.startsWith("ra.")) for (const d of kamus) assert.ok(d[x.k], `${j}: ${x.k}`);
    for (const [k, v] of Object.entries(x)) periksa(v, `${j}.${k}`);
  } else assert.notEqual(x, undefined, j);
};
const total = (a, f) => a.reduce((s, x) => s + f(x), 0);

test("katalog: id dan judul unik, tiga bahasa, sumber dan tautan nyata", () => {
  assert.deepEqual(K.map((a) => a.id).toSorted(), Object.keys(hitung).toSorted());
  for (const a of K) {
    assert.ok(a.id.startsWith("st-") && a.modul === "paket_strategi_pasar", a.id);
    assert.ok(!lain.some((x) => x.id === a.id || x.judul.id === a.judul.id), a.id);
    for (const k of ["judul", "tanya", "satuan", "inti"]) for (const l of ["id", "en", "zh"]) assert.ok(a[k][l], `${a.id}.${k}.${l}`);
    assert.ok(a.metode.id && a.metode.en, a.id);
    assert.doesNotMatch(JSON.stringify(a), /[\u2014\u2013\u00b7]|\bEBET\b|\p{Extended_Pictographic}/u, a.id);
    for (const f of a.sumber) assert.ok(fs.existsSync(new URL("data/" + f, R)), `${a.id}: ${f}`);
    for (const j of a.tautan) assert.equal(rumah(j)?.jalur, j, `${a.id}: ${j}`);
  }
});

for (const a of K) test(`data asli dan syarat bentuk: ${a.id}`, () => {
  const h = jalan(a.id);
  periksa(h, a.id);
  assert.ok(Number.isFinite(h.ringkas.nilai) && h.baris.length >= 3, a.id);
  for (const r of h.baris) {
    assert.ok(r.label, a.id);
    if (a.bentuk === "rentang") assert.ok(r.a <= r.b && (r.t === undefined || (r.t >= r.a && r.t <= r.b)), a.id);
    if (a.bentuk === "biaya") assert.ok(r.lebar > 0 && Number.isFinite(r.v), a.id);
    if (a.bentuk === "tornado") assert.ok(h.refNama && h.ref >= Math.min(r.a, r.b) - 1e-9 && h.ref <= Math.max(r.a, r.b) + 1e-9 && r.na && r.nb, `${a.id}: ${JSON.stringify(r)}`);
  }
  // satuanNilai dipakai petunjuk untuk tinggi batang, jadi harus sama jenisnya dengan sumbu y
  if (a.bentuk === "biaya") assert.ok(h.sumbu.y.id.toLowerCase().includes(a.satuanNilai.id.toLowerCase()), a.id);
  if (a.bentuk === "panel") for (const s of h.seri) assert.ok(h.baris.filter((r) => r[s.k] != null).length >= 2, s.k);
});

test("aliran: total tiap lapis cocok dengan sumber tanpa multinegara, maks 8 simpul", () => {
  const h = jalan("st-aliran-dana");
  const sumber = total(baca("pendanaan_internasional.json").baris.filter((x) => !multinegara(x.nama, x.pemberi)), (x) => ((x.nilai_usd || 0) * (x.porsi_energi_persen || 0)) / 100 / 1e9);
  for (const l of [0, 1]) assert.ok(Math.abs(total(h.baris.filter((r) => r.lapis === l), (r) => r.v) - sumber) < 1e-6, `lapis ${l}`);
  for (const [l, k] of [[0, "dari"], [0, "ke"], [1, "ke"]]) assert.ok(new Set(h.baris.filter((r) => r.lapis === l).map((r) => JSON.stringify(r[k]))).size <= 8, `${l}.${k}`);
});

test("kurva emisi: ribu Rp per tCO2e dan juta tCO2e dihitung tangan", () => {
  const h = hitung["st-biaya-emisi"]({
    "biaya_listrik.json": { bpp_nasional: [{ tahun: 2020, rp_kwh: 1000 }] },
    "karbon_pasar.json": { faktor_emisi: { grid_est: [{ id: "jawa-bali", intensitas_t_per_mwh: 1 }] } },
    "investasi.json": { baris: [{ model: { id: "plta", lcoe: 900, fk: 50 } }] },
    "dokumen/ruptl-2025-2034.json": { tabel: [{ id: "tambahan-re-base", baris: [{ kelompok: "Total", jenis: "PLTA", jumlah: 1000 }, { kelompok: "IPP", jenis: "PLTA", jumlah: 5 }] }] },
  });
  assert.deepEqual([h.baris.length, h.baris[0].v, h.baris[0].lebar, h.ringkas.nilai], [1, -100, 4.38, 100]);
});
