// T6 penaut otomatis dan T2 pengurai panel: yang benar ditaut, yang meragukan ditolak.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { susunIndeks, indeksRegulasi, cariTaut } from "../public/inti/taut_otomatis.js";

const baca = (f) => JSON.parse(readFileSync(new URL("../public/data/" + f, import.meta.url), "utf8")).baris;
const org = susunIndeks([["/o/a", "Perusahaan Listrik Negara", "PLN"], ["/o/b", "Sharp"], ["/o/c", "Energi Sama"], ["/o/d", "Energi Sama"], ["/o/e", "REC"]]);
const prov = susunIndeks([["/wilayah/14", "Riau"], ["/wilayah/21", "Kepulauan Riau"], ["/wilayah/51", "Bali"]], "prov");
const taut = (s, reg) => cariTaut(s, [org, prov], reg).map((h) => h.a + " " + h.href);

test("nama organisasi dan provinsi ditaut, nama terpanjang menang", () => {
  assert.deepEqual(taut("Target PLN di Kepulauan Riau dan Bali."), ["PLN /o/a", "Kepulauan Riau /wilayah/21", "Bali /wilayah/51"]);
});
test("nama pendek, umum, ganda, atau bagian nama lain ditolak", () => {
  for (const s of ["Sharp naik.", "Energi Sama hadir.", "harga REC naik", "Universitas Riau meneliti", "PLN Nusantara Power membangun", "pln huruf kecil", "Sumber dari APLN saja"]) assert.deepEqual(taut(s), [], s);
});
test("METI dan nama di depan kata proyek tidak ditaut", () => {
  const x = susunIndeks([["/o/m", "METI"], ["/o/i", "Morowali Industrial Park"]]);
  assert.deepEqual(cariTaut("admin METI melihat Morowali Industrial Park solar power project", [x]), []);
  assert.equal(cariTaut("kawasan Morowali Industrial Park di Sulawesi", [x]).length, 1);
});
test("tautan prosa tidak memakai kelas berchrome jm-taut", () => {
  assert.match(readFileSync(new URL("../public/inti/taut_otomatis.js", import.meta.url), "utf8"), /className: "jm-taut-auto"/);
});
test("regulasi: nomor dan tahun cocok, permen kementerian lain atau ganda tidak", () => {
  const reg = indeksRegulasi([
    { id: "pp-1", jenis: "pp", nomor: "79", tahun: 2014 },
    { id: "pm-1", jenis: "permen", nomor: "2", tahun: 2024, instansi_penerbit: "Kementerian Energi dan Sumber Daya Mineral" },
    { id: "pm-2", jenis: "permen", nomor: "5", tahun: 2024, instansi_penerbit: "Kementerian Keuangan" },
  ]);
  assert.deepEqual(taut("Menurut PP Nomor 79 Tahun 2014 dan Permen ESDM 2/2024.", reg), ["PP Nomor 79 Tahun 2014 /regulasi?id=pp-1", "Permen ESDM 2/2024 /regulasi?id=pm-1"]);
  assert.deepEqual(taut("PP 79/2015 dan Permen ESDM 5/2024", reg), []);
});
test("indeks dari data repo tersusun dan menaut", () => {
  const o = susunIndeks(baca("organisasi_nama.json").map(([id, ...n]) => ["/o/" + id, ...n]));
  assert.ok(o.peta.size > 500);
  assert.ok(indeksRegulasi(baca("regulasi.json")).size > 100);
  assert.deepEqual(cariTaut("Kementerian ini bekerja dengan REC, EBT, dan TKDN.", [o]).filter((h) => ["REC", "EBT", "TKDN"].includes(h.a)), []);
});
test("tidak ada impor statis: modul bisa diuji dan tidak menambah muatan awal", () => {
  const s = readFileSync(new URL("../public/inti/taut_otomatis.js", import.meta.url), "utf8");
  assert.doesNotMatch(s, /^import /m);
  assert.doesNotMatch(readFileSync(new URL("../public/inti/tip_grafik.js", import.meta.url), "utf8"), /^import .*panel_data/m);
});
