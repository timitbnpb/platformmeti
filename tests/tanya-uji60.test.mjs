// Set uji tests/fixture/ai_uji.json: lapisan alat data dijalankan TANPA AI atas berkas data nyata. Kunci dihitung di sini dari berkas, lepas dari kode alat.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { jawabAlat } from "../src/tanya_alat.js";

const baca = (f) => JSON.parse(readFileSync(new URL(`../public/data/${f}.json`, import.meta.url), "utf8"));
const D = { angka: baca("angka_kunci").angka, lembar: baca("lembar_fakta").lembar, wilayah: baca("wilayah").baris, proyek: baca("proyek_terpadu").baris, regulasi: baca("regulasi").baris };
const { soal } = JSON.parse(readFileSync(new URL("./fixture/ai_uji.json", import.meta.url), "utf8"));
const id = (n) => n.toLocaleString("id-ID", { maximumFractionDigits: 2 });
const lf = (c, k) => D.lembar.find((l) => l.ref === c).angka.find((a) => a.id === k).nilai;

// Pulau = daftar kode provinsi yang ditulis di sini, lepas dari kode alat.
const PULAU = { sumatera: "11 12 13 14 15 16 17 18 19 21", jawa: "31 32 33 34 35 36", kalimantan: "61 62 63 64 65", sulawesi: "71 72 73 74 75 76",
  papua: "91 92 93 94 95 96", maluku: "81 82", nusatenggara: "52 53" };
const salah1 = (mau, ada) => mau && ![].concat(mau).includes(ada);
export function jalankan(s) {
  let sebelum = "";
  for (const p of s.sebelum || []) sebelum = jawabAlat(D, p, sebelum)?.maksud || p;
  return jawabAlat(D, s.q, sebelum);
}

export function benar(s, r) {
  if (s.diam) return r === null;
  if (!r) return false;
  const t = r.jawaban, ada = (v) => t.includes(id(v));
  if (s.ak) return r.alat === "angka_nasional" && r.klaim[0].pernyataan.includes(id(D.angka.find((a) => a.id === s.ak).nilai));
  if (s.lf) return r.alat === "angka_provinsi" && r.klaim.some((k) => k.pernyataan.includes(id(lf(...s.lf))));
  if (s.wl) return ada(D.wilayah.find((w) => w.kode === s.wl[0])[s.wl[1]].nilai);
  if (s.banding) return r.alat === "banding_provinsi" && ada(lf(s.banding[0], s.banding[2])) && ada(lf(s.banding[1], s.banding[2]));
  if (s.pr) {
    const prov = s.pr.pulau ? PULAU[s.pr.pulau].split(" ") : s.pr.prov;
    const h = D.proyek.filter((x) => !x.ragu && !salah1(prov, x.prov_kode) && !salah1(s.pr.tek, x.tek) && !salah1(s.pr.status, x.status));
    const mw = Math.round(h.reduce((a, x) => a + (x.mw || 0), 0) * 100) / 100;
    return r.alat === "cari_proyek" && (h.length ? r.klaim[0].pernyataan.startsWith(`Tercatat ${id(h.length)} proyek`) && r.klaim[0].pernyataan.includes(`total ${id(mw)} MW`) : /Belum ada/.test(t));
  }
  if (s.reg) return r.klaim.some((k, i) => r.potongan[i].url.endsWith(encodeURIComponent(s.reg[0])) && k.pernyataan.endsWith(`berstatus ${s.reg[1]}.`));
  return false;
}

test("set uji: minimal 100 soal, semua tepat di lapisan alat", () => {
  assert.ok(soal.length >= 100);
  const salah = soal.filter((s) => !benar(s, jalankan(s))).map((s) => s.q);
  console.log(`ketepatan alat data: ${soal.length - salah.length}/${soal.length}`);
  assert.deepEqual(salah, []);
});

test("tiap jawaban alat: klaim bersitasi ke potongan bertautan, tiga saran", () => {
  for (const s of soal) {
    const r = jalankan(s); if (!r) continue;
    for (const k of r.klaim) assert.ok(r.potongan.find((p) => p.n === k.n), s.q);
    assert.ok(r.potongan.every((p) => p.url === "" || p.url.startsWith("/")) && r.potongan.some((p) => p.url), s.q);
    assert.equal(r.saran.length, 3, s.q);
    for (const x of r.saran) assert.ok(jawabAlat(D, x), "saran tak terjawab: " + x);
  }
});

test("pertanyaan lanjutan meminjam maksud sebelumnya", () => {
  const riau = jawabAlat(D, "kalau di Riau?", "Berapa rasio elektrifikasi NTT?");
  assert.equal(riau.klaim.length, 1); assert.match(riau.jawaban, /^Rasio elektrifikasi Riau/);
  assert.match(jawabAlat(D, "bagaimana dengan surya?", "Proyek panas bumi di Jawa Barat").jawaban, /proyek surya di Jawa Barat/);
  assert.equal(jawabAlat(D, "Berapa proyek terlacak?", "Berapa rasio elektrifikasi NTT?").alat, "angka_nasional");
});

test("porsi status mati disebut; argumen wilayah tidak menghasilkan angka karangan", () => {
  assert.match(jawabAlat(D, "Berapa proyek di Jawa?").jawaban, /termasuk \d+ proyek ditunda atau dibatalkan .* tanpa data provinsi tidak ikut dihitung/);
  assert.doesNotMatch(jawabAlat(D, "Proyek surya yang beroperasi di Riau").jawaban, /ditunda/);
});

test("dua angka dalam satu tanya: diam, bukan dijawab separuh", () => {
  const L = (f, k = "baris") => JSON.parse(readFileSync(new URL(`../public/data/${f}.json`, import.meta.url)))[k];
  const d = { angka: L("angka_kunci", "angka"), lembar: L("lembar_fakta", "lembar"), wilayah: L("wilayah"), proyek: L("proyek_terpadu"), regulasi: L("regulasi") };
  for (const q of ["berapa kapasitas surya dan bayu terpasang", "berapa kapasitas surya, panas bumi", "berapa rasio elektrifikasi dan desa berlistrik",
    "emisi listrik dan dana JETP", "berapa kapasitas terbarukan dan kapasitas pembangkit", "berapa penduduk dan PDRB Riau", "kapasitas surya dan bayu Jawa Barat"]) assert.equal(jawabAlat(d, q), null, q);
});
