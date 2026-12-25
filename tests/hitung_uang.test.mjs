// public/hitung/uang.js: kasus dihitung tangan.
import test from "node:test";
import assert from "node:assert/strict";
import { arusKas } from "../public/hitung/uang.js";

const dekat = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) < e, `${a} != ${b}`);

test("tunai: modal 1000, manfaat 300, opex 100, 10 tahun", () => {
  const { arus, ukuran } = arusKas({ capex: 1000, opexTahun: 100, manfaatTahun: 300, umur: 10, kwh: 100 });
  assert.equal(arus.proyek.length, 11);
  assert.deepEqual(arus.ekuitas, arus.proyek);
  assert.equal(arus.kumulatif[10], 1000);
  dekat(ukuran.roi, 1);          // (10 x 200 - 1000) / 1000
  dekat(ukuran.balik, 5);
  dekat(ukuran.npv, 1000);       // diskonto 0
  dekat(ukuran.lcoe, 2);         // (1000 + 10 x 100) / (10 x 100)
  assert.equal(ukuran.dscr, null);
  dekat(ukuran.irr, 0.150984, 1e-5); // anuitas 1000 = 200 x (1 - (1+r)^-10) / r
});

test("pinjaman tanpa bunga: modal sendiri, cicilan, DSCR, penggantian alat", () => {
  const { arus, ukuran } = arusKas({ capex: 1000, manfaatTahun: (y) => 300, umur: 4, ganti: [{ tahun: 3, nilai: 50 }], skema: { utang: 0.6, bunga: 0, tenor: 2 } });
  assert.deepEqual(arus.ekuitas, [-400, 0, 0, 250, 300]);
  assert.deepEqual(arus.kumulatif, [-400, -400, -400, -150, 150]);
  dekat(ukuran.roi, 150 / 400);
  dekat(ukuran.dscr, 1);
  assert.equal(ukuran.lcoe, null);
});

test("hibah penuh: tanpa modal sendiri, ROI dan balik modal kosong; pajak mengurangi arus", () => {
  const h = arusKas({ capex: 1000, manfaatTahun: 300, umur: 5, skema: { hibah: 1 } }).ukuran;
  assert.equal(h.roi, null);
  assert.equal(h.balik, null);
  const p = arusKas({ capex: 1000, manfaatTahun: 300, umur: 5, pajak: { tarif: 0.2, susut: 5 } }).arus.proyek;
  assert.deepEqual(p, [-1000, 280, 280, 280, 280, 280]); // laba kena pajak 300 - 200
});

test("hibah + utang melebihi capex tidak menyisakan modal palsu; dasarSusut lebih kecil menaikkan pajak", () => {
  for (const skema of [{ hibah: 0.3, utang: 0.7, bunga: 0.11, tenor: 10 }, { hibah: 1, utang: 0.7, bunga: 0.11, tenor: 10 }]) {
    const { arus, ukuran } = arusKas({ capex: 3_211_111_111, manfaatTahun: 5e8, umur: 12, skema });
    assert.equal(arus.ekuitas[0], 0);
    assert.equal(ukuran.roi, null);
    assert.equal(ukuran.balik, null);
  }
  const p = arusKas({ capex: 1000, manfaatTahun: 300, umur: 5, pajak: { tarif: 0.2, susut: 5, dasarSusut: 500 } }).arus.proyek;
  assert.deepEqual(p, [-1000, 260, 260, 260, 260, 260]); // laba kena pajak 300 - 100
});
