// CSV muat massal unit (public/inti/unit_muat.js): kolom dikenali, unit boleh nama, aturan kewajiban dirakit, kolom asing dilaporkan. Data karangan.
import test from "node:test";
import assert from "node:assert/strict";
import { barisMuat, MUAT } from "../public/inti/unit_muat.js";

test("program kerja: unit boleh kode atau nama, sel kosong tidak dikirim, kolom asing dilaporkan", () => {
  const r = barisMuat("proker", "\uFEFFUnit;Judul;Target;Anggaran\r\nsdm;Program karangan (contoh);;100\r\nBidang Karangan;Program dua (contoh);Target (contoh);\r\n", (k) => (k === "esg" ? "Bidang Karangan" : ""));
  assert.deepEqual(r.asing, ["anggaran"]);
  assert.deepEqual(r.baris, [{ unit: "sdm", judul: "Program karangan (contoh)" }, { unit: "esg", judul: "Program dua (contoh)", target: "Target (contoh)" }]);
});
test("naskah: bagian huruf besar, nomor pasal dan urut jadi angka; yang bukan angka dibiarkan supaya server menolaknya", () => {
  const r = barisMuat("adart", 'bagian,pasal,isi,urut\nad,29,"Isi karangan, dengan koma (contoh)",3\nart,dua,Isi (contoh),\n');
  assert.deepEqual(r.baris, [{ bagian: "AD", pasal: 29, isi: "Isi karangan, dengan koma (contoh)", urut: 3 }, { bagian: "ART", pasal: "dua", isi: "Isi (contoh)" }]);
});
test("catatan: rujukan pasal dipisah garis tegak", () => {
  assert.deepEqual(barisMuat("catatan", "judul,uraian,pasal\nCatatan (contoh),Uraian (contoh),AD 29| ART 14\n").baris, [{ judul: "Catatan (contoh)", uraian: "Uraian (contoh)", pasal: ["AD 29", "ART 14"] }]);
});
test("kewajiban: aturan dirakit dari kolom batas atau tiap; tanpa keduanya aturan tidak dikirim", () => {
  const r = barisMuat("kewajiban", "kode,judul,batas,tiap,bulan,hari,lewat_hari\npleno,Pleno (contoh),,tahun,6,30,\nlain,Batas tetap (contoh),2027-03-31,,,,\nlaporan-triwulan,Triwulan (contoh),,triwulan,,,45\nlain,Tanpa aturan (contoh),,,,,\n");
  assert.deepEqual(r.baris.map((b) => b.aturan), [{ tiap: "tahun", bulan: 6, hari: 30 }, { batas: "2027-03-31" }, { tiap: "triwulan", lewat_hari: 45 }, undefined]);
  assert.ok(Object.keys(MUAT).join() === "proker,adart,catatan,kewajiban");
});
