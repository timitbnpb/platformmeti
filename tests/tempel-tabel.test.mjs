import test from "node:test";
import assert from "node:assert/strict";
import { uraiTempelan } from "../public/inti/tempel_tabel.js";

test("tempelan Excel dan Sheets (tab), CSV titik koma, dan CSV koma terbaca sama", () => {
  const harap = [["Nama", "Surel"], ["Ani, S.T.", "ani@example.org"]];
  assert.deepEqual(uraiTempelan("Nama\tSurel\r\nAni, S.T.\tani@example.org\r\n"), harap);
  assert.deepEqual(uraiTempelan("Nama;Surel\nAni, S.T.;ani@example.org"), harap);
  assert.deepEqual(uraiTempelan('\uFEFFNama,Surel\n"Ani, S.T.",ani@example.org\n\n'), harap);
});
test("satu kolom nama: koma gelar bukan pemisah", () => {
  assert.deepEqual(uraiTempelan("Nama\nKarangan Satu, S.T., M.T.\nKarangan Dua"), [["Nama"], ["Karangan Satu, S.T., M.T."], ["Karangan Dua"]]);
});
test("sel berkutip boleh memuat baris baru dan kutip; sel kosong di tengah tetap ada", () => {
  assert.deepEqual(uraiTempelan('A\tB\tC\n"baris 1\nbaris ""2"""\t\t3'), [["A", "B", "C"], ['baris 1\nbaris "2"', "", "3"]]);
});
test("masukan kosong atau bukan teks tidak menghasilkan baris", () => {
  for (const x of ["", "  \n \n", null, undefined]) assert.deepEqual(uraiTempelan(x), []);
});
