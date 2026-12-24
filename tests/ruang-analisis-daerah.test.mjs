// Paket "daerah": bentuk tiap entri dengan data asli, dan nilai dengan data kecil yang dihitung tangan.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { rumah } from "../public/inti/peta_situs.js";
import { hitung } from "../public/analisis/paket_daerah.js";

const R = new URL("../public/", import.meta.url);
const baca = (f) => JSON.parse(fs.readFileSync(new URL("data/" + f, R)));
const K = baca("ruang_analisis_daerah.json").baris;
const BENTUK = ["batang", "kolom", "tumpuk", "garis", "sebar", "panas", "dumbbell", "tabel", "peta"];
const angkaBaris = (a, h, r) => ({ sebar: [r.x, r.y], dumbbell: [r.a, r.b], tabel: h.kolom && [r[h.kolom[0].k]], tumpuk: h.seri?.map((s) => r[s.k]), garis: h.seri?.map((s) => r[s.k]) })[a.bentuk] ?? [r.v];

test("katalog daerah: 24 entri, id tidak bentrok, lengkap tiga bahasa, tiap entri punya fungsi", () => {
  const lain = fs.readdirSync(new URL("data/", R)).filter((f) => /^ruang_analisis.*\.json$/.test(f) && f !== "ruang_analisis_daerah.json").flatMap((f) => baca(f).baris.map((a) => a.id));
  assert.equal(K.length, 24);
  assert.deepEqual(Object.keys(hitung).sort(), K.map((a) => a.id).sort());
  assert.ok(K.filter((a) => a.sumber.length > 1).length >= 14);
  for (const a of K) {
    assert.ok(!lain.includes(a.id), a.id);
    assert.equal(a.modul, "paket_daerah");
    assert.ok(["wilayah", "kebijakan"].includes(a.grup) && BENTUK.includes(a.bentuk), a.id);
    assert.ok(["resmi", "turunan", "hipotesis"].includes(a.bukti), a.id);
    for (const k of ["judul", "tanya", "satuan", "inti"]) for (const l of ["id", "en", "zh"]) assert.ok(a[k]?.[l], `${a.id}.${k}.${l}`);
    assert.ok(a.metode.id && a.metode.en, a.id);
    assert.doesNotMatch(JSON.stringify(a), /[\u2014\u2013\u00b7]|\bEBET\b|\p{Extended_Pictographic}/u, a.id);
    for (const j of a.tautan) assert.equal(rumah(j)?.jalur, j, `${a.id}: ${j}`);
  }
});

for (const a of K) test(`data asli: ${a.id}`, () => {
  const h = hitung[a.id](Object.fromEntries(a.sumber.map((f) => [f, baca(f)])), { kini: "2026-12-24" });
  assert.ok(Number.isFinite(h.ringkas.nilai));
  assert.ok(h.baris.length >= 3, `${h.baris.length} baris`);
  for (const r of h.baris) assert.ok(r.label && angkaBaris(a, h, r).every(Number.isFinite), `${a.id}: ${JSON.stringify(r)}`);
});

const satu = (id, d, p) => hitung["daerah-" + id](d, p);
const B = (baris) => ({ baris });

test("tertinggal lawan desa di luar PLN: persen dan kuadran", () => {
  const t = (kode, tertinggal) => ({ kode, provinsi: kode, tertinggal, sangat_tertinggal: 0, total_desa_lapor: 100 });
  const d = (kode, desa_non_pln) => ({ kode, provinsi: kode, desa_non_pln, jumlah_desa: 200 });
  const h = satu("tertinggal-pln", { "desa_energi.json": B([t("a", 10), t("b", 20), t("c", 30)]), "desa_listrik.json": B([d("a", 2), d("b", 4), d("c", 100)]) });
  assert.deepEqual(h.baris.map((r) => [r.x, r.y]), [[10, 1], [20, 2], [30, 50]]);
  assert.deepEqual(h.sorot, ["c"]);
});

test("produksi lawan penjualan: wilayah gabungan dilewati, kekurangan terbesar di atas", () => {
  const k = (kode, jual, gabung = false) => ({ kode, provinsi: kode, penjualan_pln_gwh: jual, wilayah_pln_gabungan: gabung });
  const s = (kode, total) => ({ kode, produksi_pln_gwh: { total } });
  const h = satu("pasok-pakai", { "kelistrikan.json": B([k("a", 10), k("b", 50), k("c", 9, true)]), "statistik_pln.json": B([s("a", 30), s("b", 20), s("c", 1)]) });
  assert.deepEqual(h.baris.map((r) => r.label), ["b", "a"]);
  assert.equal(h.ringkas.nilai, 1);
});

test("kawasan: kekurangan tidak negatif, tanpa angka pasokan dilewati", () => {
  const z = (nama, butuh, ada) => ({ nama, kode: "11", kebutuhan_mw_kek: butuh, tersedia_mw: ada });
  const h = satu("kek-pasokan", { "keandalan.json": { sistem: [{ prov: ["11"], rm_persen: [40, 30] }] }, "kawasan_industri.json": B([z("A", 100, 40), z("B", 10, 30), z("C", 50, null)]) });
  assert.deepEqual(h.baris.map((r) => [r.label, r.kurang, r.rm]), [["A", 60, 40], ["B", 0, 40]]);
  assert.equal(h.ringkas.nilai, 60);
});

test("PLTU tua: tanpa captive, tanpa unit muda, porsi dari beban 2034", () => {
  const u = (pid, th, mw, st = "operasi") => ({ pid, th, mw, st, prov: "31" });
  const h = satu("pensiun-cadangan", {
    "pltu.json": { unit: [u("p", 1990, 100), u("q", 2004, 100), u("r", 2005, 500), u("c", 1990, 900), u("x", 1990, 70, "rencana")] },
    "transisi_pltu.json": { pengganti: B([{ pid: "c", captive: true }]) },
    "keandalan.json": { sistem: [{ nama: "J", prov: ["31"], beban_puncak_neto_mw: [500, 1000], rm_persen: [50, 30] }] },
  });
  assert.deepEqual([h.baris[0].mw, h.baris[0].porsi, h.baris[0].rm], [200, 20, 30]);
});

test("pengganti surya lawan potensi: tanpa potensi dilewati, bukan 0", () => {
  const h = satu("pengganti-potensi", {
    "transisi_pltu.json": { pengganti: { provinsi: [{ kode: "1", mw: 10, sepadan_mw: { surya: 50 } }, { kode: "2", mw: 10, sepadan_mw: { surya: 50 } }] } },
    "peluang.json": B([{ kode: "1", nama: "a", potensi: { surya: { mw: 200 } } }, { kode: "2", nama: "b", potensi: { surya: { mw: null } } }]),
  });
  assert.deepEqual(h.baris.map((r) => [r.label, r.porsi]), [["a", 25]]);
});

test("sesudah RUED: dibanding tanggal terbit, tanpa RUED sendiri dan yang dicabut", () => {
  const q = (id, nomor, tahun, status = "berlaku") => ({ id, nomor: String(nomor), tahun, status });
  const tgl = (id, tanggal_ditetapkan) => ({ id, tanggal_ditetapkan });
  const h = satu("rued-lanjutan", {
    "rued_capaian.json": B([{ kode: "1", provinsi: "a", perda: "4/2019" }]),
    "wilayah.json": B([{ kode: "1", perda: [q("r", 4, 2019), q("a", 2, 2018), q("b", 3, 2019), q("c", 5, 2019), q("d", 9, 2021, "dicabut"), q("e", 7, 2022)] }]),
    "regulasi.json": B([tgl("r", "2019-06-01"), tgl("a", "2018-01-01"), tgl("b", "2019-02-01"), tgl("c", "2019-09-01"), tgl("d", "2021-01-01"), tgl("e", "2022-01-01")]),
  }, { kini: "2026-01-01" });
  assert.deepEqual([h.baris[0].umur, h.baris[0].lanjut, h.ringkas.nilai], [7, 2, 0]);
});

test("sesudah RUED: provinsi dengan dua RUED dihitung sekali, memakai yang terbaru", () => {
  const rc = (perda) => ({ kode: "1", provinsi: "a", perda });
  const h = satu("rued-lanjutan", { "rued_capaian.json": B([rc("3/2019"), rc("8/2025")]), "wilayah.json": B([{ kode: "1", perda: [] }]), "regulasi.json": B([]) }, { kini: "2026-01-01" });
  assert.deepEqual([h.baris.length, h.baris[0].umur, h.ringkas.nama], [1, 1, "1"]);
});

test("topik aturan provinsi: kendaraan listrik bukan penyimpanan, topik kosong tampil 0", () => {
  const h = satu("topik-perda", {
    "regulasi.json": B([{ id: "v", judul: "Pajak Kendaraan Bermotor Listrik Berbasis Baterai", topik: ["penyimpanan", "insentif"] }]),
    "wilayah.json": B([{ kode: "1", perda: [{ id: "v", status: "berlaku" }] }, { kode: "2", perda: [] }]),
  });
  const v = Object.fromEntries(h.baris.map((b) => [b.label.id, b.v]));
  assert.deepEqual([v["Kendaraan listrik"], v.Penyimpanan, v.Insentif, v.Nuklir, h.ringkas.nilai], [1, 0, 1, 0, 1]);
});

test("umur saat dicabut: perda punya batang sendiri, jenis tanpa batang tidak masuk median", () => {
  const r = (id, jenis, tahun, ke) => ({ id, jenis, tahun, ikatan: ke && [{ ke, jenis: "mencabut" }] });
  const h = satu("umur-dicabut", { "regulasi.json": B([r("a", "perda", 2000), r("b", "lainnya", 1950), r("c", "perda", 2004, "a"), r("d", "uu", 2020, "b")]) });
  assert.deepEqual([h.baris.map((x) => x.v), h.ringkas.nilai, h.ringkas.nama], [[4], 4, "1"]);
});

test("angka cakupan yang ditulis di inti cocok dengan data", () => {
  const data = (id) => Object.fromEntries(K.find((a) => a.id === id).sumber.map((f) => [f, baca(f)]));
  const inti = (id) => K.find((a) => a.id === id).inti.id;
  const d = data("daerah-listrik-konsumsi"), h = hitung["daerah-listrik-konsumsi"](d);
  const desa = d["desa_listrik.json"].baris, total = (r) => r.reduce((s, x) => s + x.desa_non_pln, 0);
  const cakup = Math.round((total(desa.filter((x) => h.baris.some((b) => b.label === x.provinsi))) * 100) / total(desa));
  assert.ok(inti("daerah-listrik-konsumsi").includes(`dari ${h.baris.length} provinsi`));
  assert.ok(inti("daerah-listrik-konsumsi").includes(`${cakup} persen desa`));
  const a = data("daerah-hidro-kering"), f = (v) => Math.round(v).toLocaleString("id-ID");
  const mw = a["air_energi.json"].pembangkit.filter((x) => x.status === "beroperasi" && x.kelas && x.mw > 0).reduce((s, x) => s + x.mw, 0);
  const esdm = a["statistik_pln.json"].baris.reduce((s, x) => s + (x.kapasitas_terpasang_mw["PLTA/M"] || 0), 0);
  assert.ok(inti("daerah-hidro-kering").includes(`${f(mw)} MW yang terpetakan`) && inti("daerah-hidro-kering").includes(`${f(esdm)} MW`));
});

test("kawasan di pulau lain: tidak meminjam cadangan sistem provinsinya", () => {
  const z = (id) => ({ id, nama: id, kode: "19", kebutuhan_mw_kek: 10, tersedia_mw: 1 });
  const h = satu("kek-pasokan", { "keandalan.json": { sistem: [{ prov: ["19"], rm_persen: [49] }] }, "kawasan_industri.json": B([z("kek_tanjung-kelayang"), z("kek_morotai"), z("kek_lain")]) });
  assert.deepEqual(h.baris.map((r) => r.rm), [null, null, 49]);
});

test("porsi bila proyek jadi: operasi, batal, penyimpanan, nuklir tidak ditambahkan", () => {
  const p = (mw, status, tek = "surya") => ({ prov_kode: "1", mw, status, tek });
  const h = satu("rued-pipeline", {
    "rued_capaian.json": B([{ kode: "1", provinsi: "a", ebt_mw: 20, total_mw: 100, target_akhir: { persen: 50 } }]),
    "proyek_terpadu.json": B([p(100, "rencana"), p(999, "beroperasi"), p(999, "dibatalkan"), p(999, "izin", "penyimpanan"), p(999, "izin", "nuklir")]),
  });
  assert.deepEqual([h.baris[0].a, h.baris[0].b, h.ringkas.nilai], [20, 60, 1]);
});

test("umur aturan: hanya aturan pusat yang masih berlaku", () => {
  const r = (jenis, tahun, status = "berlaku") => ({ jenis, tahun, status });
  const h = satu("umur-aturan", { "regulasi.json": B([r("uu", 2025), r("pp", 2015), r("permen", 2000, "diubah"), r("permen", 2000, "dicabut"), r("perda", 2000)]) }, { kini: "2026-12-24" });
  assert.deepEqual(h.baris.map((b) => b.uu + b.pp + b.perpres + b.permen), [1, 0, 1, 1]);
  assert.equal(Math.round(h.ringkas.nilai), 67);
});

test("umur saat dicabut: median selisih tahun, mengubah tidak dihitung", () => {
  const h = satu("umur-dicabut", { "regulasi.json": B([
    { id: "a", jenis: "pp", tahun: 2000 }, { id: "b", jenis: "pp", tahun: 2010 },
    { id: "c", jenis: "pp", tahun: 2014, ikatan: [{ ke: "a", jenis: "mencabut" }, { ke: "b", jenis: "mencabut" }, { ke: "hilang", jenis: "mencabut" }] },
    { id: "d", jenis: "pp", tahun: 2030, ikatan: [{ ke: "c", jenis: "mengubah" }] },
  ]) });
  assert.deepEqual([h.ringkas.nilai, h.ringkas.nama, h.baris[0].v], [9, "2", 9]);
});

test("emisi per penduduk", () => {
  const h = satu("emisi-pltu", { "pltu.json": { dampak: { provinsi: [{ kode: "1", nama: "a", emisi_ct_t: 500 }, { kode: "2", nama: "b", emisi_ct_t: 900 }] } }, "kelistrikan.json": B([{ kode: "1", penduduk: 100 }, { kode: "2", penduduk: 900 }]) });
  assert.deepEqual(h.baris.map((r) => [r.label, r.v]), [["a", 5], ["b", 1]]);
});

test("kelompok pulau: Sumatera dan Kepulauan Riau satu kelompok, tumpukan tidak lewat 100", () => {
  const r = (kode, batubara, surya) => ({ kode, kapasitas_terpasang_mw: { "PLTU/MT": batubara, PLTS: surya } });
  const h = satu("bauran-pulau", { "statistik_pln.json": B([r("11", 20, 10), r("21", 40, 30), r("31", 100, 0)]) });
  assert.deepEqual(h.baris.map((b) => [b.label.id, b.batubara, b.ebt]), [["Sumatera", 60, 40], ["Jawa", 100, 0]]);
  assert.equal(h.ringkas.nilai, 20);
});
