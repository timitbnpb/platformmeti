/* Hitungan grafik /karbon, /industri, /kawasan, proyek besar: fungsi murni (blok "murni:mulai") dengan data nyata dan masukan salah.
   Berkas layarnya berjalan saat diimpor, jadi blok murninya diambil dari sumber lalu dievaluasi. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const murni = (berkas, nama) => {
  const blok = readFileSync(new URL(`../public/${berkas}`, import.meta.url), "utf8").match(/\/\* murni:mulai[^\n]*\n([\s\S]*?)\/\* murni:selesai \*\//)[1];
  return new Function(`${blok}; return { ${nama} };`)();
};
const baca = (n) => JSON.parse(readFileSync(new URL(`../public/data/${n}.json`, import.meta.url), "utf8"));
const jumlah = (a, f) => a.reduce((s, x) => s + f(x), 0);

test("karbon: 10 penerbit, pensiun + sisa = diterbitkan", () => {
  const { penerbitTeratas } = murni("karbon.js", "penerbitTeratas"), R = baca("karbon_registri"), h = penerbitTeratas(R.baris);
  assert.equal(h.rows.length, 10);
  for (const r of h.rows) assert.equal((r.pensiun ?? 0) + r.sisa, r.terbit, r.nama);
  assert.equal(h.menerbitkan + h.belum, R.baris.length);
  const rusak = penerbitTeratas([{ kredit: {} }, { kredit: { diterbitkan: 0 } }, { kredit: { diterbitkan: 5, dipensiunkan: 9 } }, { kredit: { diterbitkan: 3, dipensiunkan: null } }]);
  assert.deepEqual(rusak.rows.map((r) => [r.pensiun, r.sisa]), [[null, 5], [null, 3]]);
  assert.equal(rusak.belum, 2);
});

test("karbon: status berjumlah seluruh proyek; status asing masuk lainnya", () => {
  const { hitungStatus } = murni("karbon.js", "hitungStatus"), b = baca("karbon_registri").baris;
  assert.equal(jumlah(hitungStatus(b), (x) => x[1]), b.length);
  assert.deepEqual(hitungStatus([{ status: "ngawur" }, {}, { status: "validasi" }]), [["validasi", 1], ["lainnya", 2]]);
});

test("karbon: 15 bulan unit, angka rusak jadi null", () => {
  const { seriUnit } = murni("karbon.js", "seriUnit"), s = seriUnit(baca("karbon_pasar").idxcarbon.bulanan);
  assert.equal(s.tersedia.filter((v) => v != null).length, 15);
  assert.equal(s.pensiun.filter((v) => v != null).length, 15);
  assert.deepEqual(seriUnit([{ periode: "x", unit_tersedia: "9", unit_pensiun: -1 }]).tersedia.concat(seriUnit([{ unit_pensiun: -1 }]).pensiun), [null, null]);
});

test("karbon: tooltip unit memakai tCO2e utuh, nol beda dari 11", () => {
  const { tipUnit } = murni("karbon.js", "tipUnit"), b = baca("karbon_pasar").idxcarbon.bulanan;
  const tip = tipUnit(b, b.map((x) => x.periode), ["T", "P"], String);
  assert.equal(tip.get("P, 2026-02: "), "P, 2026-02: 11 tCO2e");
  assert.equal(tip.get("P, 2026-07: "), "P, 2026-07: 0 tCO2e");
  assert.equal(tipUnit([{ unit_pensiun: -1 }], ["x"], ["T", "P"], String).get("P, x: "), "P, x: -");
});

test("integritas: angka sama dengan data.hitung", () => {
  const { barisBendera } = murni("karbon_integritas.js", "barisBendera"), D = baca("integritas_karbon"), h = barisBendera(D.hitung, D.jenis);
  assert.deepEqual(Object.fromEntries(h.rows), D.hitung);
  assert.equal(h.rows.length + h.nihil.length, D.jenis.length);
  assert.deepEqual(barisBendera({ a: 0, b: NaN, c: "2" }, null), { rows: [], nihil: [] });
});

test("captive: kolom terakhir 19.644 MW tanpa konstruksi dan rencana", () => {
  const { tumbuhCaptive } = murni("industri.js", "tumbuhCaptive"), h = tumbuhCaptive(baca("captive_power").pembangkit);
  assert.equal(h.dipakai, 39);
  assert.equal(h.tahun.at(-1).total, 19644);
  assert.ok(h.tahun.every((y, i) => !i || y.total >= h.tahun[i - 1].total));
  /* porsi nikel grafik = porsi nikel judul peta (meta.per_industri) */
  const M = baca("captive_power").meta;
  for (const k of ["nikel", "aluminium", "pulp-kertas"]) assert.ok(Math.abs(h.tahun.at(-1).nilai[k] - M.per_industri[k]) < 0.1, k);
  assert.deepEqual(tumbuhCaptive([{ status: "rencana", mw_operasi: 9, tahun_mulai: [2000] }, { status: "operasi", mw_operasi: 5, tahun_mulai: null }]), { tahun: [], dipakai: 0, tanpaTahun: 1, bertahap: 0 });
});

test("KEK: 14 baris urut selisih, sisanya disebut", () => {
  const { barisDayaKek } = murni("kawasan.js", "barisDayaKek"), h = barisDayaKek(baca("kawasan_industri").baris);
  assert.equal(h.rows.length, 14);
  assert.equal(h.tanpa.length, h.total - 14);
  assert.ok(h.rows.every((r, i) => !i || r.b - r.a <= h.rows[i - 1].b - h.rows[i - 1].a));
  assert.deepEqual(barisDayaKek([{ jenis: "kek", nama: "KEK X", tersedia_mw: null, kebutuhan_mw_kek: 3 }, { jenis: "ki", nama: "Y" }]), { total: 1, tanpa: ["KEK X"], rows: [] });
});

test("kerja: nilai grafik sama dengan tabel per teknologi", () => {
  const { urutKerja } = murni("proyek_besar.js", "urutKerja"), K = baca("proyek_besar").kerja;
  for (const k of ["konstruksi", "om"]) {
    const r = urutKerja(K.per_teknologi, k);
    assert.equal(r.length, K.per_teknologi.length);
    assert.equal(jumlah(r, (x) => x[k]), jumlah(K.per_teknologi, (x) => x[k]));
    assert.ok(r.every((x, i) => !i || x[k] <= r[i - 1][k]));
  }
  assert.ok(K.tanpa_faktor.includes("penyimpanan"));
  assert.deepEqual(urutKerja([{ om: null }, { om: -1 }, {}], "om"), []);
});
