// E-19: rumus lima analisis, tiap rumus dengan contoh hitung tangan; potret data cocok dengan pipa dan dengan mesin yang sudah ada.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { tambahan, kuantil, lajuTren, proyeksi, pita, pitaJumlah, tahunTercapai, ujiBalik } from "../public/inti/proyeksi_rumus.js";
import { hitung, sensitivitas } from "../public/inti/finansial_rumus.js";
import { ujiMacet } from "../public/inti/macet_rumus.js";
import { skorBobot, peringkat, kepekaan, acak } from "../public/inti/siap_rumus.js";
import { garisTren, jendela, kebiasaan, proyekMulai } from "../public/inti/dampak_rumus.js";
import { bangun, baca } from "../scripts/pipa/analisis_lima.mjs";

const dekat = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) <= e, `${a} != ${b}`);
const DERET = [[2000, 10], [2001, 12], [2002, 15], [2003, 19], [2004, 24], [2005, 30]]; // tambahan 2,3,4,5,6

test("proyeksi: tambahan, kuantil, laju, garis, pita, tahun tercapai", () => {
  assert.deepEqual(tambahan(DERET).map((x) => x[1]), [2, 3, 4, 5, 6]);
  dekat(kuantil([2, 3, 4, 5, 6], 0.1), 2.4);
  dekat(lajuTren(DERET), 4);
  assert.deepEqual(pita(DERET, 2007, 10, [2006, 50]).map((x) => x[0]), [2006, 2007]);
  assert.deepEqual(proyeksi(DERET, 4, 2007), [[2005, 30], [2006, 34], [2007, 38]]);
  const p = pita(DERET, 2007).at(-1); // p10 = 2,4 dan p90 = 5,6
  dekat(p[1], 34.8); dekat(p[2], 41.2);
  dekat(pitaJumlah([DERET, DERET], 2007).at(-1)[1], 69.6);
  assert.equal(tahunTercapai(9, 4, 2005), 2008);
  assert.equal(tahunTercapai(9, 0, 2005), null);
});
test("proyeksi: uji balik dengan tambahan tetap tanpa galat, naif meleset h kali laju", () => {
  const lurus = Array.from({ length: 12 }, (_, i) => [2000 + i, 100 + 10 * i]);
  const u = ujiBalik([lurus], 5);
  assert.equal(u.n, 4); dekat(u.galat, 0); dekat(u.galatNaif, 50); assert.equal(u.cakupan, 1); assert.equal(u.lolos, true);
});
test("finansial: tanpa bunga, umur 2 tahun, IRR dan DSCR cocok hitung tangan", () => {
  // 1 MW, FK 100% = 8.760.000 kWh x Rp100 = Rp876 juta per tahun; capex 1000 USD x 1000 = Rp1 miliar; tanpa opex, pajak 22%
  const v = { mw: 1, capexUsdKw: 1000, opexUsdKwThn: 0, kurs: 1000, fk: 100, degr: 0, umur: 2, tarif: 100, tarif11: null, diskonto: 0, utang: 50, bunga: 0, tenor: 2 };
  const r = hitung(v);
  dekat(r.lcoe, 1e9 / (2 * 8.76e6), 1e-6);
  const arus = 876e6 - 0.22 * (876e6 - 500e6); // ebitda dikurangi pajak atas laba sesudah susut 500 juta
  dekat(r.npvProyek, -1e9 + 2 * arus, 1);
  dekat(r.dscrMin, arus / 250e6, 1e-6);
  const s = sensitivitas({ ...v, bunga: 10, diskonto: 8 });
  assert.equal(s.baris[0].kunci === "tarif" || s.baris[0].kunci === "fk", true);
});
test("finansial: ayunan tarif ikut tarif sesudah tahun ke-10 (sama dengan ayunan faktor kapasitas)", () => {
  const v = { mw: 1, capexUsdKw: 1000, opexUsdKwThn: 10, kurs: 16000, fk: 20, degr: 0, umur: 25, tarif: 1200, tarif11: 700, diskonto: 8, utang: 70, bunga: 10, tenor: 10 };
  const ayun = Object.fromEntries(sensitivitas(v).baris.map((b) => [b.kunci, b.ayun]));
  dekat(ayun.tarif, ayun.fk, 1);
});
test("proyeksi: ESDM jadi titik awal, sama dengan angka kunci dan proyeksi /target", () => {
  const d = baca("analisis_proyeksi"), A = (id) => baca("angka_kunci").angka.find((x) => x.id === id);
  assert.deepEqual(d.bauran, [A("bauran_energi_primer").tahun, A("bauran_energi_primer").nilai]);
  assert.deepEqual(d.total.map((x) => Math.round(x[1])), A("kapasitas_terbarukan").seri.map((x) => x.v));
  const r = baca("target_realisasi").target.find((t) => t.id === "ruptl-ebt-2034"), laju = Object.values(d.laju).reduce((s, x) => s + x, 0);
  dekat(laju, r.lajuHistoris, 0.05);
  dekat(d.total.at(-1)[1] + laju * (r.tahun - d.total.at(-1)[0]), r.proyeksi.at(-1)[1], 1);
});
test("finansial: LCOE tiap proyek sama dengan /investasi (satu mesin)", () => {
  const inv = new Map(baca("investasi").baris.map((b) => [b.id, b.model]));
  for (const b of baca("analisis_finansial").baris) dekat(b.hasil.lcoe, inv.get(b.id).lcoe, 1);
});
test("macet: uji balik membandingkan dengan aturan COD dan acak", () => {
  const cod = (y) => [{ nilai: y, sumber_id: "s" }];
  const b = [{ id: "a", buruk: true, cod_target: cod(2020), risiko: 90 }, { id: "b", buruk: false, cod_target: cod(2030), risiko: 10 },
    { id: "c", buruk: false, cod_target: cod(2030), risiko: 10 }, { id: "d", buruk: false, cod_target: [], risiko: null }];
  const u = ujiMacet(b, "2026-11-08", 1);
  assert.deepEqual([u.k, u.skor.kena, u.aturan.kena, u.aturan.ditandai, u.acak.kena], [1, 1, 1, 1, 0.25]);
  assert.equal(u.vonis, "tidak_lebih_baik"); // sama tepatnya dengan aturan sederhana
  assert.equal(ujiMacet(b, "2026-11-08").vonis, "data_kurang");
});
test("siap: kosong menurunkan keyakinan bukan nilai; peringkat berbenih tetap", () => {
  const k = (a, b) => ({ x: { skor: a }, y: { skor: b } });
  assert.deepEqual(skorBobot(k(80, null), { x: 3, y: 1 }), { skor: 80, yakin: 0.75 });
  const baris = [{ kode: "1", nama: "A", komponen: k(90, 10) }, { kode: "2", nama: "B", komponen: k(10, 90) }, { kode: "3", nama: "C", komponen: k(null, 100) }];
  assert.deepEqual(peringkat(baris, { x: 3, y: 1 }).map((p) => [p.kode, p.peringkat]), [["1", 1], ["2", 2], ["3", null]]);
  assert.equal(acak(7)(), acak(7)());
  const s = kepekaan(baris, ["x", "y"], 100);
  assert.deepEqual(s, kepekaan(baris, ["x", "y"], 100));
  assert.equal(s["1"][0], 1);
});
test("siap: bobot bawaan menghasilkan skor yang sama dengan /indeks", () => {
  const d = baca("analisis_siap"), indeks = new Map(baca("indeks").provinsi.map((p) => [p.kode, p]));
  for (const p of peringkat(d.baris, Object.fromEntries(d.komponen.map((x) => [x.id, x.bobot])))) {
    dekat(p.skor, indeks.get(p.kode).skor, 0.11);
  }
});
test("dampak: jendela dua tahun, tren, kebiasaan, proyek mulai", () => {
  dekat(garisTren([[1, 2], [2, 4], [3, 6]], 5), 10);
  const lurus = Array.from({ length: 10 }, (_, i) => [2000 + i, 5 * i]);
  const j = jendela(lurus, 2006);
  assert.deepEqual([j.sebelum, j.sesudah, j.harapan, j.selisih], [10, 10, 10, 0]);
  assert.equal(jendela(lurus, 2008), null);
  assert.equal(kebiasaan(lurus), 0);
  const susut = jendela(lurus.map(([y, v]) => [y, y === 2001 ? 500 : v]), 2006); // susut di jendela latih: median, bukan regresi
  assert.deepEqual([susut.harapan, susut.median], [10, true]);
  assert.deepEqual(proyekMulai([2004, 2005, 2006, 2007, 2009], 2006), { sebelum: 2, sesudah: 1 });
});
test("potret analisis cocok dengan pipa", () => {
  for (const [k, v] of Object.entries(bangun())) assert.deepEqual(JSON.parse(fs.readFileSync(`public/data/analisis_${k}.json`, "utf8")), JSON.parse(JSON.stringify(v)), k);
});
