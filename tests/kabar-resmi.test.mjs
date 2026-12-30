// Peraturan baru dari situs resmi dicocokkan dengan basis: nomor yang sama dari kementerian lain tidak boleh dianggap sudah ada (public/inti/kabar_resmi.js).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

/* modul layar mengimpor alamat "/..."; ambil hanya bagian murninya */
const s = readFileSync(new URL("../public/inti/kabar_resmi.js", import.meta.url), "utf8"), i = s.indexOf("export const RE_LELANG"), j = s.indexOf("let janji");
const { belumAda, RE_LELANG, alamatIsian } = await import("data:text/javascript," + encodeURIComponent(s.slice(i, j)));

test("sudah ada bila jenis, nomor, tahun, dan kementeriannya sama; kementerian lain dengan nomor sama tetap baru", () => {
  const baru = belumAda([{ jenis: "permen", nomor: "14", tahun: 2026, instansi_penerbit: "Kementerian Keuangan" }, { jenis: "perpres", nomor: "26", tahun: 2026, instansi_penerbit: "Pemerintah Pusat" }]);
  const p = (jenis, nomor, judul) => baru({ aturan: 1, jenis, nomor, tahun: 2026, judul });
  assert.equal(p("permen", "14", "Peraturan Menteri Energi dan Sumber Daya Mineral Nomor 14 Tahun 2026"), true);
  assert.equal(p("permen", "14", "Peraturan Menteri Keuangan Nomor 14 Tahun 2026"), false);
  assert.equal(p("perpres", "26", "Peraturan Presiden Nomor 26 Tahun 2026"), false);
  assert.equal(p("perpres", "27", "Peraturan Presiden Nomor 27 Tahun 2026"), true);
  assert.equal(baru({ judul: "Siaran pers" }), false, "bukan peraturan");
});
test("pengumuman lelang dan harga dipisah dari rilis biasa", () => {
  for (const j of ["PENGUMUMAN PELELANGAN ULANG WILAYAH KERJA DI DAERAH DANAU RANAU", "HIP BBN Jenis Biodiesel Bulan Desember 2026", "PENGUMUMAN CALON PELAKSANA PENUGASAN SURVEI"]) assert.ok(RE_LELANG.test(j), j);
  for (const j of ["ESDM Serahkan 6.680 Unit Infrastruktur EBT", "Tarif Listrik Tidak Naik"]) assert.ok(!RE_LELANG.test(j), j);
});
test("antrean peraturan membuka formulir yang sudah terisi, dan tiap isiannya medan yang dikenal formulir", async () => {
  const { SPEK } = await import("../public/inti/isian/spek.js").catch(() => ({})), q = (x) => Object.fromEntries(new URL(alamatIsian(x), "https://contoh.id").searchParams);
  const p = q({ jenis: "permen", nomor: "14", tahun: 2026, judul: "Peraturan Menteri Energi dan Sumber Daya Mineral Nomor 14 Tahun 2026 tentang Penyediaan Listrik Perdesaan", url: "https://jdih.esdm.go.id/dokumen/view?id=2851" });
  assert.deepEqual(p, { jenis: "regulasi", baru: "", "i.jenis": "permen", "i.nomor": "14", "i.tahun": "2026", "i.judul": "Penyediaan Listrik Perdesaan", "i.instansi_penerbit": "Kementerian Energi dan Sumber Daya Mineral", "i.status": "berlaku", "i._sumber_url": "https://jdih.esdm.go.id/dokumen/view?id=2851" });
  assert.equal(q({ jenis: "perpres", nomor: "26", tahun: 2026, judul: "Peraturan Presiden Nomor 26 Tahun 2026 tentang X", url: "https://a.go.id" })["i.instansi_penerbit"], "Pemerintah Pusat");
  assert.equal(q({ jenis: "permen", nomor: "1", tahun: 2026, judul: "Tanpa nama menteri", url: "https://a.go.id" })["i.instansi_penerbit"], undefined, "penerbit tidak ditebak");
  const medan = SPEK ? SPEK.get("regulasi").medan.map((m) => m.nama) : readFileSync(new URL("../public/inti/isian/kebijakan.js", import.meta.url), "utf8").match(/nama: "(\w+)"/g).map((x) => x.slice(7, -1));
  for (const k of Object.keys(p).filter((k) => k.startsWith("i.") && k !== "i._sumber_url")) assert.ok(medan.includes(k.slice(2)), k);
});
