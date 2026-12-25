// Kepmen ESDM 264.K/EK.01/MEM.E/2026: tiap baris Lampiran I dan II diuji terhadap angka yang dibaca dari GAMBAR halaman 4 sampai 7
// PDF salinan (25 Des 2026). Tabel acuan di bawah diketik terpisah dari pembangun, urut seperti naskah, supaya salah salin tertangkap.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { bangun } from "../scripts/pipa/tarif_kepmen264.mjs";
import { hargaPatokan, barisTarif, faktorLokasi, hitung } from "../public/hitung/rumus/tarif.js";
import { alat } from "../public/hitung/alat/tarif.js";
import { buatD, nilaiAwal, jalankan } from "../public/hitung/nalar.js";

const J = (f) => JSON.parse(readFileSync(new URL("../public/data/" + f, import.meta.url), "utf8"));
const d = J("tarif_kepmen264.json");
const dekat = (a, b, pesan) => assert.ok(Math.abs(a - b) < 1e-9, `${pesan}: ${a} vs ${b}`);

// [nomor Lampiran I, halaman, jenis, [[kapasitas uji di dalam baris, patokan tertinggi sen USD/kWh], ...]]
const LAMPIRAN_I = [
  [1, 4, "pv_bess", [[1, 49.63], [3, 49.35], [5, 48.76], [10, 47.87], [10.01, 47.23]]],
  [2, 4, "air_pv", [[5, 10.40], [5.01, 10.03]]],
  [4, 5, "pv_bio", [[1, 20.23], [5, 19.31], [5.01, 18.57]]],
  [5, 5, "bio_pv_bess", [[5, 24.43], [5.01, 20.25]]],
  [6, 5, "bayu_pv_bess", [[5, 31.00], [5.01, 29.00]]],
  [7, 5, "pv_bess_diesel_70", [[1, 38.27], [3, 36.29], [5, 36.15], [10, 35.64], [10.01, 35.42]]],
  [8, 6, "pv_bess_diesel_50", [[1, 35.89], [3, 34.31], [5, 33.59], [10, 31.62], [10.01, 31.61]]],
  [9, 6, "pv_bess_diesel_30", [[1, 29.61], [3, 26.61], [5, 25.74], [10, 24.97], [10.01, 22.91]]],
];
// Lampiran II halaman 7, urut seperti naskah
const LAMPIRAN_II = [
  ["jamali", 1.00], ["jamali_pulau", 1.10], ["sumatera", 1.10], ["kepri", 1.20], ["mentawai", 1.20], ["babel", 1.10], ["sumatera_pulau", 1.15],
  ["kalimantan", 1.10], ["kalimantan_pulau", 1.15], ["sulawesi", 1.10], ["sulawesi_pulau", 1.15], ["nusra", 1.20], ["nusra_pulau", 1.25],
  ["malut", 1.25], ["malut_pulau", 1.30], ["maluku", 1.25], ["maluku_pulau", 1.30], ["papua", 1.50],
];

test("berkas terbit sama dengan pembangun dan memuat identitas peraturan", () => {
  assert.deepEqual(d, bangun());
  assert.equal(d.peraturan.nomor, "264.K/EK.01/MEM.E/2026");
  assert.equal(d.peraturan.ditetapkan, "2026-06-24");
  assert.equal(d.peraturan.rasio_terendah, 0.8);
  assert.equal(d.baris.length, 29);
  assert.equal(d.faktor.length, 18);
  assert.equal(d.jenis.length, 10);
  assert.match(d.peraturan.sifat.id, /bukan harga kontrak/i);
  for (const s of d.sumber) assert.ok(s.url === null || (/^https:\/\//.test(s.url) && !/antaranews/.test(s.url)), s.id);
  assert.ok(d.meta.celah.length);
});

for (const [no, hal, jenis, tingkat] of LAMPIRAN_I) for (const [i, [kap, patokan]] of tingkat.entries()) {
  test(`Lampiran I nomor ${no} baris ${i + 1} (${jenis}, sampai ${kap}): ${patokan}`, () => {
    const b = barisTarif(d, jenis, kap);
    assert.equal(b.no, i + 1);
    assert.equal(b.halaman, hal);
    assert.equal(b.patokan_tertinggi_sen_usd_kwh, patokan);
    assert.equal(d.jenis.find((j) => j.id === jenis).no, no);
    // tepat di batas atas masih baris ini; sedikit di atasnya pindah ke baris berikut
    if (b.kapasitas_sampai != null) {
      assert.equal(barisTarif(d, jenis, b.kapasitas_sampai).no, i + 1);
      assert.equal(barisTarif(d, jenis, b.kapasitas_sampai + 0.001).no, i + 2);
    } else assert.equal(barisTarif(d, jenis, 1e6).no, i + 1);
    // harga tertinggi dan terendah untuk tiap faktor lokasi
    for (const [w, f] of LAMPIRAN_II) {
      const h = hargaPatokan(d, { jenis, kapasitas: kap, wilayah: w });
      dekat(h.tertinggi, patokan * f, `${jenis} ${w} tertinggi`);
      dekat(h.terendah, patokan * 0.8 * f, `${jenis} ${w} terendah`);
    }
  });
}

for (const [i, [w, f]] of LAMPIRAN_II.entries()) test(`Lampiran II baris ${i + 1}: ${w} = ${f}`, () => {
  assert.equal(faktorLokasi(d, w), f);
  assert.equal(d.faktor[i].id, w, "urutan naskah");
  assert.equal(d.faktor[i].halaman, 7);
});

test("jumlah baris tabel sama dengan acuan dan tidak ada baris tambahan", () => {
  assert.equal(LAMPIRAN_I.reduce((n, x) => n + x[3].length, 0), d.baris.length);
  assert.deepEqual(d.jenis.filter((j) => j.dasar === "bpp_diesel").map((j) => j.no), [3, 10]);
});

test("gabungan dengan pembangkit hidrogen: tertinggi = BPP diesel setempat, terendah 0,8 kalinya, tanpa F", () => {
  for (const jenis of ["pv_h2_bess", "diesel_h2_bess"]) {
    const h = hargaPatokan(d, { jenis, kapasitas: 3, wilayah: "papua", bpp: 40 });
    assert.equal(h.tertinggi, 40);
    assert.equal(h.terendah, 32);
    assert.equal(h.f, 1);
  }
});

test("alat tarif: contoh hitung PLTS dengan baterai 1 MWp di Nusa Tenggara", () => {
  const D = buatD({ tarif_kepmen264: d, potensi_atlas: J("potensi_atlas.json") }, J("hitung_asumsi.json"));
  const { m } = nilaiAwal(alat, D, { wilayah: "nusra", jenis: "pv_bess", kapasitas: 1, kurs: 18000 });
  const h = jalankan(alat, m, D);
  assert.deepEqual(h.tolak, []);
  const u = Object.fromEntries(h.utama.map((x) => [x.id, x.nilai]));
  dekat(u.tertinggi, 59.556, "49,63 x 1,20");
  dekat(u.terendah, 47.6448, "49,63 x 0,8 x 1,20");
  assert.equal(u.faktor, 1.2);
  dekat(u.tertinggi_rp, 10720.08, "59,556 sen x Rp18.000");
  assert.equal(h.peringatan[0].kunci, "ingat.patokan");
  // pulau kecil dan Papua
  assert.equal(hitung({ ...m, wilayah: "nusra_pulau" }, D).utama[2].nilai, 1.25);
  dekat(hitung({ ...m, wilayah: "papua", kapasitas: 12 }, D).utama[0].nilai, 47.23 * 1.5, "Papua di atas 10 MWp");
});

test("teks alat menyebut harga patokan menurut peraturan, bukan harga kontrak", () => {
  const t = J("hitung/tarif.json");
  for (const b of ["id", "en"]) {
    assert.match(t[b]["hasil.tertinggi"], /patokan|benchmark/i);
    assert.match(t[b]["ingat.patokan"], /bukan harga kontrak|not a contract price/i);
  }
});

test("biaya pokok diesel tidak punya nilai awal: hasil ditolak sampai diisi", () => {
  const D = { data: { tarif_kepmen264: d } }, m = { jenis: "diesel_h2_bess", kapasitas: 3, wilayah: "papua", kurs: 16000 };
  assert.equal(alat.isian.find((i) => i.id === "bpp").asal(D).nilai, null);
  assert.equal(jalankan(alat, { ...m, bpp: null }, D).tolak[0].isian, "bpp");
  assert.equal(jalankan(alat, { ...m, bpp: 40 }, D).utama[0].nilai, 40);
});
