/* Pemberi dana (GM-11): komitmen per pemberi dan matriks instrumen x teknologi atas data nyata. */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { perPemberi, matriks, porsiEnergi, slugIn, INSTRUMEN, TEK, perTahun, dacPerTahun, periodeLuar, kuponBaris, stKunci } from "../public/inv_pemberi.js";

const J = (f) => JSON.parse(fs.readFileSync(new URL("../public/data/" + f, import.meta.url), "utf8"));
const P = J("pendanaan.json");

test("total per pemberi sama dengan peringkat yang sudah tampil", () => {
  const m = new Map(perPemberi(P.pendanaan).map((x) => [x.pemberi, x]));
  for (const r of P.ringkasan.nilai_per_pemberi) assert.equal(m.get(r.pemberi).total, r.total_usd, r.pemberi);
});

test("porsi energi: hanya bila nilai dijumlahkan di bawah nilai aktivitas", () => {
  assert.equal(porsiEnergi({ nilai_usd: 80, nilai_aktivitas_usd: 100 }), 80);
  assert.equal(porsiEnergi({ nilai_usd: 100, nilai_aktivitas_usd: 100 }), null);
  assert.equal(porsiEnergi({ nilai_aktivitas_usd: 100 }), null);
  assert.equal(porsiEnergi({}), null);
});

test("batal dan persiapan dipisahkan sebagai bagian belum", () => {
  const b = (status, nilai_usd) => ({ jenis_entri: "proyek", pemberi: "X", status, nilai_usd });
  const [x] = perPemberi([b("selesai", 10), b("batal", 5), b("persiapan", 2), b("berjalan"), { jenis_entri: "skema", pemberi: "X" }, b("selesai", 1)].concat({ jenis_entri: "proyek" }));
  assert.deepEqual([x.total, x.belum, x.n, x.baris.length], [18, 7, 4, 5]);
});

test("matriks: hanya entri berinstrumen dan berteknologi yang tidak batal", () => {
  const m = matriks(P.pendanaan);
  assert.ok(m.n > 0 && m.n < m.total);
  for (const [k, l] of m.sel) { const [j, t] = k.split("|"); assert.ok(l.every((b) => b.jenis === j && b.sektor.includes(t) && !["batal", "ditarik"].includes(b.status))); }
  const rusak = matriks([{ jenis: "hibah", sektor: [] }, { jenis: "", sektor: ["surya"] }, { jenis: "hibah", sektor: ["surya"], status: "batal" }, { jenis: "asing", sektor: ["surya"] }, {}]);
  assert.equal(rusak.n, 0); assert.deepEqual(rusak.baris, []);
});

test("tiap instrumen dan teknologi punya teks dua bahasa", () => {
  const t = J("teks_investasi.json");
  for (const b of ["id", "en"]) for (const k of [...INSTRUMEN.map((j) => "in." + slugIn(j)), ...TEK.map((k) => "tek." + k)]) assert.ok(t[b][k], `${b} ${k}`);
});

const jumlah = (a) => a.reduce((s, x) => s + x, 0);

test("komitmen per tahun: tahun rusak dan tanpa nilai tidak jadi kolom", () => {
  const b = (tahun, nilai_usd, status) => ({ tahun, nilai_usd, status });
  const r = perTahun([b(2020, 10, "selesai"), b(2022, 5, "batal"), b(2022, 1, "persiapan"), b(4089, 7), b(null, 3), b(2021)]);
  assert.deepEqual(r.tahun, [{ tahun: 2020, ok: 10, belum: 0 }, { tahun: 2021, ok: 0, belum: 0 }, { tahun: 2022, ok: 0, belum: 6 }]);
  assert.deepEqual([r.luarTahun, r.tanpaNilai], [2, 1]);
  assert.deepEqual(perTahun([]).tahun, []);
  const semua = perTahun(P.pendanaan);
  assert.ok(semua.tahun.every((x) => x.tahun >= 1970 && x.tahun <= 2100) && semua.luarTahun > 0);
});

test("komitmen internasional per tahun x DAC: tiap kegiatan sekali, hitungan lengkap", () => {
  const I = J("pendanaan_internasional.json").baris, r = dacPerTahun(I, P.pendanaan);
  assert.equal(r.n + r.tanpaTahun + r.lama + r.tanpaNilai + r.belum, I.length);
  const x = dacPerTahun([{ id: "a", tahun: 2020, sektor_dac: ["231", "232"] }, { id: "b", tahun: 9999 }, { id: "c", tahun: 2020 }], [{ id: "a", nilai_usd: 4 }]);
  assert.deepEqual(x.tahun, [{ tahun: 2020, nilai: { 231: 4 } }]);
  assert.deepEqual([x.n, x.tanpaTahun, x.tanpaNilai], [1, 1, 1]);
});

test("pembiayaan luar: total per kelompok sama dengan jumlah data", () => {
  const semua = J("global/pembiayaan_luar.json").baris, b = semua.filter((x) => x.sumber_data === "aiddata"), r = periodeLuar(semua), ada = b.filter((x) => Number.isFinite(x.nilai_usd_juta));
  assert.equal(r.n, ada.length); assert.equal(r.n + r.tanpaNilai + r.luarTahun, b.length);
  for (const [k, v] of [["ebt", true], ["fosil", false], ["tak", null]]) {
    const harap = jumlah(ada.filter((x) => (x.ebt ?? null) === v).map((x) => x.nilai_usd_juta));
    assert.ok(Math.abs(r.total[k] - harap) < 1e-6, k);
    assert.ok(Math.abs(jumlah(r.periode.map((p) => p.nilai[k])) - harap) < 1e-6, k);
  }
  // tanpa hitung ganda: PPI dan BU CGEF tidak ikut dijumlahkan
  assert.equal(r.semua, 59);
  assert.equal(Math.round(r.total.fosil + r.total.ebt + r.total.tak), 13975);
  assert.equal(periodeLuar([{ sumber_data: "ppi", tahun: 2016, nilai_usd_juta: 1800 }, { sumber_data: "bu-cgef", tahun: 2016, nilai_usd_juta: 1800 }]).semua, 0);
  assert.equal(periodeLuar([{ sumber_data: "aiddata", tahun: 4089, nilai_usd_juta: 1 }, { sumber_data: "aiddata", tahun: 2000 }]).n, 0);
});

test("kupon: 19 ber-kupon urut tahun, 3 tanpa kupon terpisah", () => {
  const r = kuponBaris(J("obligasi_hijau.json").baris);
  assert.deepEqual([r.ber.length, r.tanpa.length], [19, 3]);
  assert.ok(r.ber.every((x, i) => !i || x.tahun >= r.ber[i - 1].tahun));
});

test("semua status komitmen punya teks id dan en", () => {
  const t = J("teks_investasi.json"), s = [...new Set(P.pendanaan.map((x) => x.status).filter(Boolean))];
  assert.equal(s.length, 16);
  for (const x of s) for (const b of ["id", "en"]) assert.ok(t[b][stKunci(x)], `${b} ${x}`);
});

test("tanggal sumber grafik proyek diformat menurut bahasa, bukan ISO mentah", () => {
  const js = fs.readFileSync(new URL("../public/investasi.js", import.meta.url), "utf8");
  assert.match(js, /ivg\.sumber", \{ tgl: tanggal\(D\.dibangun_pada\) \}/);
});
