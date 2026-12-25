// Simulasi pajak karbon (/karbon), bursa karbon, pusat data (/industri#pusat-data), dan kesediaan membayar (/pasar-listrik-hijau#wtp).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { hitungPajak } from "../public/inti/karbon_pajak_rumus.js";
import { bangun, periksa } from "../scripts/pipa/karbon_pusat_data.mjs";

const baca = (f) => JSON.parse(readFileSync(new URL("../" + f, import.meta.url), "utf8"));
const salin = (f) => structuredClone(baca(f));
const sumberRiset = () => [salin("data/karbon/karbon_hulu_hilir.json"), salin("data/pusat_data/pusat_data.json"), salin("data/pusat_data/wtp.json")];
const dekat = (a, b) => assert.ok(Math.abs(a - b) <= Math.abs(b) * 1e-9 + 1e-9, `${a} != ${b}`);
const dasar = { tarifRpPerKg: 30, faktorTPerMwh: 1, listrikKenaMwh: 1000 };
const KELUAR = ["karbon_bursa", "karbon_pajak", "pusat_data", "wtp"];

test("pajak: hitungan tangan 1 GWh, 1 t/MWh, Rp30/kg", () => {
  const h = hitungPajak(dasar);
  dekat(h.penerimaanRp, 30e6); dekat(h.kenaikanRpPerKwh, 30);
});

test("pajak: batas gratis, porsi kena, porsi diteruskan, golongan subsidi", () => {
  const h = hitungPajak({ ...dasar, batasGratisTPerMwh: 0.9, porsiKena: 0.5, porsiDiteruskan: 0.5, penjualanMwh: 2000,
    golongan: [{ id: "subsidi", tarifRpPerKwh: 415, kwhBulan: 80, porsiDiteruskan: 0 }, { id: "umum", tarifRpPerKwh: 1000, kwhBulan: 100, porsiDiteruskan: 1 }] });
  dekat(h.penerimaanRp, 1.5e6); dekat(h.kenaikanRpPerKwh, 0.375); dekat(h.tidakDiteruskanRp, 0.75e6);
  assert.equal(h.golongan[0].kenaikanRpBulan, 0); dekat(h.golongan[1].kenaikanRpBulan, 75); dekat(h.golongan[1].persenTagihan, 0.075);
  assert.equal(hitungPajak({ ...dasar, batasGratisTPerMwh: 1.2 }).penerimaanRp, 0);
});

test("pajak: masukan salah ditolak", () => {
  for (const m of [{ porsiKena: 1.1 }, { porsiDiteruskan: -0.1 }, { tarifRpPerKg: -1 }, { faktorTPerMwh: NaN }, { penjualanMwh: 0 },
    { golongan: [{ id: "x", tarifRpPerKwh: 0, kwhBulan: 1 }] }]) assert.throws(() => hitungPajak({ ...dasar, ...m }), RangeError);
});

test("pajak: contoh setelan di berkas layar sama dengan keluaran rumus", () => {
  for (const s of baca("public/data/karbon_pajak.json").pajak.simulasi.skenario) {
    const h = hitungPajak(s.masukan);
    dekat(Math.round(h.penerimaanRp / 1e9), s.hasil.penerimaan_miliar_rp);
    assert.equal(+h.kenaikanRpPerKwh.toFixed(2), s.hasil.kenaikan_rp_per_kwh);
  }
});

test("berkas layar sama dengan keluaran pipa", () => {
  const b = bangun();
  for (const n of KELUAR) assert.deepEqual(baca(`public/data/${n}.json`), JSON.parse(JSON.stringify(b[n])), n);
});

test("pipa menolak angka tanpa sumber, sumber bukan https, dan angka kosong tanpa alasan", () => {
  const [k, p, w] = sumberRiset();
  delete k.bursa.idxcarbon_tahunan[0].volume_tco2e.sumber;
  assert.throws(() => bangun(k, p, w), /angka tanpa sumber/);
  const [k2, p2, w2] = sumberRiset();
  p2.antrean.sumber.url = "http://contoh.id";
  assert.throws(() => bangun(k2, p2, w2), /sumber/);
  assert.deepEqual(periksa({ nilai: null, satuan: "MW" }), [": kosong tanpa alasan"]);
});

test("tiap angka bersumber bertautan, tanpa catatan kerja, tanpa em dash", () => {
  for (const n of KELUAR) {
    const d = baca(`public/data/${n}.json`);
    assert.deepEqual(periksa(d), [], n);
    const teks = JSON.stringify(d).replace(/https:[^"]+/g, "");
    assert.doesNotMatch(teks, /\.json|\.mjs|\brepo\b|akses otomatis|automated access|\u2014/i, n);
    assert.match(d.dibangun_pada, /^\d{4}-\d\d-\d\d$/);
  }
});

test("jujur: temuan ERIA negatif tampil, tarif B-3 ditandai belum dicocokkan, kelompok tanpa angka tetap kosong", () => {
  const w = baca("public/data/wtp.json"), p = baca("public/data/pusat_data.json");
  assert.match(w.niat_survei.find((s) => s.id === "id-eria-2022").hasil.id, /Negatif/);
  assert.ok(w.belum_ada_data.every((x) => x.nilai === null && x.alasan.id));
  for (const x of [p.biaya_per_kwh[0], p.biaya_per_kwh[1], p.contoh_50mw.masukan.find((m) => /B-3/.test(m.label.id))]) {
    assert.match(x.catatan.id, /Belum dicocokkan/);
    assert.equal(x.sumber.tahun, x.tahun);
  }
});

test("label untuk tiap nilai data yang dipakai layar ada di kamus", () => {
  const id = baca("public/i18n/id.json"), p = baca("public/data/pusat_data.json"), md = baca("public/data/karbon_pajak.json").pajak.simulasi.masukan_dasar;
  const kunci = [...p.sumber_24_jam.map((s) => "rs.pd.s." + s.sumber), ...p.contoh_nyata.map((x) => "rs.pd.j." + x.jenis), ...Object.keys(md).map((k) => "rs.pj.m." + k)];
  assert.deepEqual(kunci.filter((k) => !(k in id)), []);
});

test("pipa menolak teks Indonesia tunggal di kolom layar dan sumber tarif yang usang", () => {
  for (const [rusak, pola] of [
    [(k, p, w) => { w.niat_survei[0].wilayah = "ID"; }, /harus \{id,en\}/],
    [(k, p, w) => { w.banding[2].jenis = "EST dari niat"; }, /harus \{id,en\}/],
    [(k, p) => { p.kebutuhan_kini[0].satuan = "TWh/tahun"; }, /teks Indonesia tunggal/],
    [(k, p) => { p.proyeksi[0].lembaga = "IEA, dunia"; }, /teks Indonesia tunggal/],
    [(k) => { delete k.pajak.simulasi.golongan[1].label; }, /golongan tanpa label/],
    [(k, p) => { p.biaya_per_kwh[0].sumber.tahun = 2020; }, /lebih tua/],
  ]) {
    const s = sumberRiset();
    rusak(...s);
    assert.throws(() => bangun(...s), pola);
  }
});
