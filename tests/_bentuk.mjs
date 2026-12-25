// Pemeriksa bentuk hasil hitung per jenis grafik (RUANG-ANALISIS.md), dipakai uji figur laporan dan paket info.
import assert from "node:assert/strict";
import fs from "node:fs";
const KAMUS = JSON.parse(fs.readFileSync(new URL("../public/i18n/id.json", import.meta.url), "utf8"));
const num = Number.isFinite;
export const tiga = (x, j) => { for (const l of ["id", "en", "zh"]) assert.ok(typeof x?.[l] === "string" && x[l].trim(), `${j}.${l}`); };
/* {k} = kunci kamus (kunci("ra.l.x") di alat.js) */
export const label = (x, j) => (x?.k ? assert.ok(x.k in KAMUS, `${j}: ${x.k} tak ada di kamus`) : typeof x === "string" ? assert.ok(x && !/[a-z]{4,} (dan|di|dari|yang|untuk) /i.test(x), `${j}: kalimat Indonesia tanpa terjemahan: ${x}`) : tiga(x, j));
const seri = (h, j, maks) => { assert.ok(h.seri?.length && h.seri.length <= maks, `${j}: seri`); for (const s of h.seri) label(s.nama, j); for (const r of h.baris) assert.ok(h.seri.some((s) => num(r[s.k])), `${j}: baris kosong`); for (const r of h.baris) for (const s of h.seri) assert.ok(r[s.k] == null || num(r[s.k]), `${j}.${s.k}`); };
export const CEK = {
  batang: (h, j) => h.baris.forEach((r) => assert.ok(num(r.v), j)), kolom: (h, j) => h.baris.forEach((r) => assert.ok(num(r.v), j)),
  tumpuk: (h, j) => { seri(h, j, 7); h.baris.forEach((r) => h.seri.forEach((s) => assert.ok((r[s.k] ?? 0) >= 0, j))); }, garis: (h, j) => seri(h, j, 6), panel: (h, j) => seri(h, j, 9),
  peringkat: (h, j) => { seri(h, j, 10); assert.ok(h.baris.length >= 2, j); }, mekko: (h, j) => { seri(h, j, 6); assert.ok(h.baris.length <= 8, j); },
  dumbbell: (h, j) => { label(h.kepA, j); label(h.kepB, j); h.baris.forEach((r) => assert.ok(num(r.a) && num(r.b), j)); },
  rentang: (h, j) => h.baris.forEach((r) => assert.ok(r.a <= r.b && (r.t == null || (r.t >= r.a && r.t <= r.b)), j)),
  tabel: (h, j) => { assert.ok(h.kolom?.length && h.kolom.length <= 6, j); h.kolom.forEach((k) => label(k.judul, j)); h.baris.forEach((r) => assert.ok(num(r[h.kolom[0].k]), `${j}: kolom pertama wajib angka`)); },
  jembatan: (h, j) => { assert.ok(h.baris.length <= 9 && h.baris[0].total && h.baris.at(-1).total, j); const n = h.baris.slice(1, -1).reduce((x, r) => x + r.v, h.baris[0].v), z = h.baris.at(-1).v; assert.ok(Math.abs(n - z) <= Math.max(1, Math.abs(z) * 0.01), `${j}: langkah ${n} bukan ${z}`); },
  biaya: (h, j) => h.baris.forEach((r) => assert.ok(r.lebar > 0 && num(r.v), j)), gelembung: (h, j) => { assert.ok(h.sumbu?.x && h.sumbu.y && h.sumbu.r, j); h.baris.forEach((r) => assert.ok(num(r.x) && num(r.y) && r.r >= 0, j)); },
  harvey: (h, j) => { assert.equal(h.skala?.length, 2, j); h.baris.forEach((r) => assert.ok(r.kolom && (r.v == null || (r.v >= 0 && r.v <= 4)), j)); },
  aliran: (h, j) => h.baris.forEach((r) => assert.ok(r.v > 0 && r.dari && r.ke && num(r.lapis ?? 0), j)),
  susut: (h, j) => { for (const k of ["a", "b"]) assert.ok(Math.abs(h.baris.reduce((x, r) => x + r[k], 0) - 100) < 1.5, j); },
  linimasa: (h, j) => h.baris.forEach((r) => assert.ok(num(r.v) && r.titik.length && r.titik.every((q) => num(q.x)), j)),
  wafel: (h, j) => { assert.ok(h.baris.length >= 2 && h.baris.length <= 6, j); h.baris.forEach((r) => assert.ok(r.v > 0, j)); },
  sebar: (h, j) => { assert.ok(h.sumbu?.x && h.sumbu.y, j); h.baris.forEach((r) => assert.ok(num(r.x) && num(r.y), j)); },
  peta: (h, j) => h.baris.forEach((r) => assert.ok(r.kode && num(r.v), j)), panas: (h, j) => h.baris.forEach((r) => assert.ok(r.kolom && num(r.v), j)),
  tornado: (h, j) => { assert.ok(num(h.ref) && h.refNama, j); h.baris.forEach((r) => assert.ok(num(r.a) && num(r.b), j)); },
  kipas: (h, j) => { label(h.kipasNama, j); h.baris.forEach((r) => assert.ok(num(r.v) || (num(r.bawah) && num(r.tengah) && num(r.atas)), j)); },
};
