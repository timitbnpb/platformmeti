/* Jalur masuk investasi (GM-10): sambungan rujukan ke data nyata; masukan salah ditolak; batas kepemilikan asing tidak dikarang. */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { langkahJalur, barisProvinsi, bacaPilihan, perProvinsi, perKelas } from "../public/inv_jalur_hitung.js";

const J = (f) => JSON.parse(fs.readFileSync(new URL("../public/data/" + f, import.meta.url), "utf8"));
const K = J("jalur_masuk.json");
const D = { izin: J("izin_kontrak.json"), panduan: J("panduan.json"), insentif: J("insentif.json") };

test("tiap kombinasi teknologi x asal tersusun dengan rujukan nyata dan dua bahasa", () => {
  for (const tek of K.teknologi) for (const asal of K.asal) {
    const l = langkahJalur(K, { tek, asal }, D);
    assert.deepEqual(l.map((x) => x.no), l.map((_, i) => i + 1));
    for (const x of l) for (const b of ["id", "en"]) assert.ok(x.judul[b] && x.instansi[b], `${tek} ${asal} ${x.id}`);
    assert.ok(l.find((x) => x.id === "pjbl").tanya.length >= 2);
    assert.ok(l.find((x) => x.id === "insentif").insentif.every((r) => r.status_berlaku === "berlaku" && r.sumber_url));
  }
});

test("asing mendapat langkah kepemilikan tanpa angka batas; domestik tidak", () => {
  const a = langkahJalur(K, { tek: "surya", asal: "asing" }, D), d = langkahJalur(K, { tek: "surya", asal: "domestik" }, D);
  assert.equal(a.length, d.length + 1);
  assert.equal(d.some((x) => x.kepemilikan), false);
  const m = a.find((x) => x.kepemilikan).kepemilikan;
  assert.equal(m.terverifikasi, false); assert.ok(m.peraturan.length); assert.doesNotMatch(JSON.stringify(m), /%|persen/);
});

test("teknologi menentukan tanya kontrak dan insentif khusus", () => {
  const ambil = (tek, id) => langkahJalur(K, { tek, asal: "domestik" }, D).find((x) => x.id === id);
  assert.equal(ambil("panas-bumi", "pjbl").tanya[0].id, "panas-bumi");
  assert.equal(ambil("bayu", "pjbl").tanya[0].id, "surya-bayu-ipp");
  assert.ok(ambil("panas-bumi", "insentif").insentif.some((r) => r.id === "ins_ppn_panas_bumi"));
  assert.ok(!ambil("surya", "insentif").insentif.some((r) => r.id === "ins_ppn_panas_bumi"));
});

test("masukan salah ditolak; rujukan hilang melempar", () => {
  for (const s of [{}, { tek: "nuklir", asal: "asing" }, { tek: "surya", asal: "lain" }, undefined]) assert.equal(langkahJalur(K, s, D), null);
  assert.throws(() => langkahJalur(K, { tek: "surya", asal: "domestik" }, { ...D, izin: { tanya: [] } }), /rujukan/);
});

test("provinsi: kode nyata ketemu, kode asing null", () => {
  const P = J("perizinan_provinsi.json");
  assert.equal(barisProvinsi(P, 32).nama, "Jawa Barat");
  assert.equal(barisProvinsi(P, "00"), null);
});

test("teks_investasi: kunci id dan en sama", () => {
  const t = J("teks_investasi.json");
  assert.deepEqual(Object.keys(t.id).sort(), Object.keys(t.en).sort());
});

test("pilihan dari URL: nilai tak dikenal diabaikan, pilihan sah bertahan", () => {
  const sah = { teknologi: K.teknologi, asal: K.asal, prov: ["32"] };
  assert.deepEqual(bacaPilihan("?tek=bayu&asal=asing&prov=32", sah), { tek: "bayu", asal: "asing", prov: "32" });
  assert.deepEqual(bacaPilihan("?tek=nuklir&asal=<b>&prov=99", sah), {});
  assert.deepEqual(bacaPilihan("", sah), {});
});

test("grafik proyek: MW dan jumlah per kelas sama dengan data", () => {
  const V = J("investasi.json"), p = perProvinsi(V.baris), k = perKelas(V.baris, V.metode.kelas_ukuran);
  const mw = V.baris.reduce((a, b) => a + b.mw, 0);
  assert.equal(p.atas.length, 10);
  assert.ok(Math.abs(p.atas.reduce((a, x) => a + x.mw, 0) + p.sisa.mw - mw) < 1e-6);
  assert.equal(p.atas.reduce((a, x) => a + x.n, 0) + p.sisa.n, V.baris.length);
  assert.equal(k.reduce((a, x) => a + Object.values(x.ukuran).reduce((s, n) => s + n, 0), 0), V.baris.length);
  for (const b of V.baris) assert.equal(perKelas([b], V.metode.kelas_ukuran)[0].ukuran[b.ukuran], 1, b.id);
  assert.deepEqual(perKelas([{ tek: "surya", mw: null }], V.metode.kelas_ukuran), []);
  assert.deepEqual(perProvinsi([{ tek: "surya", mw: -1, prov_kode: "32" }]).atas, []);
});
