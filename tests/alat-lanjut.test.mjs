// Alat C01 sampai C12: rumus diuji dengan hitungan tangan, lalu tiap alat dengan data asli public/data.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { cbam, naikanBaku, cakupan2, ppaBeli, milikPlts, balikTetap, cadangan, geserPuncak, cuciPanel, rasioPerforma, rasioDcAc, iuranDesa, pompaSurya, bandingVendor } from "../public/inti/alat_rumus_lanjut.js";
import { ALAT, nilaiMedan } from "../public/alat/registri.js";

const baca = (n) => JSON.parse(readFileSync(`public/data/${n}.json`, "utf8"));
const dekat = (a, b, e = 0.01) => assert.ok(Math.abs(a - b) <= e, `${a} bukan ${b}`);
const LANJUT = ALAT.filter((x) => x.id[0] === "C");
const hitung = (id, isian = {}) => { const x = ALAT.find((a) => a.id === id), D = Object.fromEntries(x.data.map((n) => [n, baca(n)])); return x.hitung(nilaiMedan(x, D, isian), D); };
const angka = (r, k) => (r.utama[0] === k ? r.utama[1] : r.rinci.find((b) => b[0] === k)?.[1]);

test("C01 CBAM: yang dibayar = emisi - tolok ukur x faktor", () => {
  // 2030: 2 - 1 x 0,515 = 1,485 t; x 100 t = 148,5 sertifikat x EUR 80 = 11.880; x Rp20.000 = 237,6 juta; porsi 74,25%
  const r = cbam({ ton: 100, emisi: 2, tolok: 1, tahun: 2030, harga: 80, kurs: 20000 });
  dekat(r.sertifikat, 148.5); dekat(r.eur, 11880); dekat(r.rp, 237600000, 1); dekat(r.porsi, 74.25);
  assert.equal(cbam({ ton: 100, emisi: 0.5, tolok: 1, tahun: 2026, harga: 80, kurs: 20000 }).eur, 0);
  dekat(cbam({ ton: 100, emisi: 2, tolok: 1, tahun: 2034, harga: 80, kurs: 20000 }).sertifikat, 200);
  assert.equal(cbam({ ton: 100, emisi: null, tolok: 1, tahun: 2026, harga: 80, kurs: 20000 }), null);
  assert.equal(cbam({ ton: 100, emisi: 2, tolok: null, tahun: 2026, harga: 80, kurs: 20000 }), null);
  assert.deepEqual([2026, 2027, 2028, 2034].map((t) => naikanBaku(t)), [10, 20, 30, 30]); assert.equal(naikanBaku(2030, true), 1);
  // nilai baku sesudah kenaikan sama dengan tabel resmi: feronikel 6,765 / 7,380 / 7,995; amonia 2,303
  dekat(angka(hitung("C01"), "baku_naik"), 6.765, 1e-9); dekat(angka(hitung("C01", { th_cbam: "2028" }), "baku_naik"), 7.995, 1e-9);
  dekat(angka(hitung("C01", { barang: "amonia" }), "baku_naik"), 2.303, 0.0005);
  assert.equal(hitung("C01").utama[0], "cbam_baku"); assert.equal(hitung("C01", { emisi_nyata: "4" }).utama[0], "cbam_nyata");
  assert.equal(hitung("C01", { barang: "lain" }), null);
});

test("C02 Cakupan 2: REC hanya mengurangi angka berbasis pasar", () => {
  // 1.000 - 200 = 800 MWh; lokasi 800 x 0,8 = 640; pasar (800 - 300) x 0,8 = 400
  const r = cakupan2({ mwh: 1000, plts: 200, rec: 300, fe: 0.8 }); dekat(r.lokasi, 640); dekat(r.pasar, 400);
  const l = cakupan2({ mwh: 1000, plts: 200, rec: 900, fe: 0.8 }); assert.equal(l.pasar, 0); assert.equal(l.recLebih, 100);
  assert.equal(cakupan2({ mwh: 1000, plts: null, rec: 0, fe: 0.8 }), null);
  assert.equal(hitung("C02", { plts_pakai: "" }), null);
});

test("C03 PPA: nilai kini dan tarif impas", () => {
  // tanpa diskonto dan susut: 1 kWp x 1.000 kWh x 10 th = 10.000 kWh. Beli 8 juta + 1% x 10 th = 8,8 juta -> impas Rp880; PPA Rp1.000 = 10 juta
  const p = { kwp: 1, pvout: 1000, naik: 0, harga: 8e6, om: 1, susut: 0, tenor: 10, diskonto: 0, inverterTahun: 12, inverterPersen: 8 };
  const r = ppaBeli({ ...p, tarif: 1000 }); dekat(r.impas, 880); dekat(r.selisih, 1200000, 1);
  dekat(ppaBeli({ ...p, tarif: 1000, inverterTahun: 5 }).beli, 9440000, 1);
  // diskonto 10%, 1 tahun: beli 8 juta + 80.000/1,1; bobot 1.000/1,1
  dekat(ppaBeli({ ...p, tenor: 1, diskonto: 10 }).impas, 8880);
  const k = ppaBeli({ ...p, tarif: null }); assert.equal(k.ppa, null); assert.equal(k.selisih, null); dekat(k.impas, 880);
});

test("C04 biaya memiliki: ganti alat, biaya per kWh, balik modal", () => {
  // 1 kWp, 1.000 kWh, Rp1.500, 10 th, tanpa diskonto: modal 6 + 2 = 8 juta; rawat 0,6 juta; inverter th 4 dan 8 = 1,2 juta; baterai th 5 = 2 juta -> 11,8 juta / 10.000 kWh = Rp1.180
  const p = { kwp: 1, pvout: 1000, harga: 6e6, om: 1, susut: 0, porsi: 100, tarif: 1500, umur: 10, diskonto: 0, inverterTahun: 4, inverterPersen: 10, baterai: 1, hargaBaterai: 2e6, bateraiTahun: 5 };
  const r = milikPlts(p); dekat(r.total, 11800000, 1); dekat(r.perKwh, 1180); dekat(r.npv, 3200000, 1);
  // tanpa ganti dan rawat: 6 juta / 1,5 juta = 4 tahun
  dekat(milikPlts({ ...p, om: 0, inverterTahun: 0, baterai: 0, hargaBaterai: null }).balik, 4);
  assert.equal(milikPlts({ ...p, hargaBaterai: null }), null); assert.equal(milikPlts({ ...p, tarif: 0 }).balik, null);
  assert.equal(milikPlts({ ...p, umur: 1e15 }), null);
  // saldo -10, 0, -5, 0: positif lagi baru di tahun ke-3
  assert.equal(balikTetap([-10, 10, -5, 5], 0), 3); assert.equal(balikTetap([-10, 4], 0), null);
});

test("C05 baterai cadangan", () => {
  // 2 kW x 4 jam = 8 kWh; / (0,8 x 0,8) = 12,5 kWh; rugi 8/0,8 - 8 = 2; inverter 2,5 kW
  const r = cadangan({ beban: 2, jam: 4, dod: 80, effb: 80, lebih: 25 }); dekat(r.kwh, 12.5); dekat(r.rugi, 2); dekat(r.inverter, 2.5);
  assert.equal(cadangan({ beban: 2, jam: 4, dod: 0, effb: 80, lebih: 25 }), null);
});

test("C06 geser beban puncak", () => {
  // 100 kWh x 80% x 300 = 24.000; isi / 0,8 = 30.000; 24.000 x 1.500 - 30.000 x 1.000 = 6 juta; rawat 1% x 20 juta = 0,2 juta; bersih 5,8 juta; balik 3,448 th; impas (2 + 0,2 juta) / 24.000 = Rp91,67
  const p = { kwh: 100, dod: 80, siklus: 300, eff: 80, lwbp: 1000, k: 1.5, harga: 200000, om: 1, umur: 10 };
  const r = geserPuncak(p); dekat(r.kotor, 6000000, 1); dekat(r.bersih, 5800000, 1); dekat(r.balik, 3.448, 0.001); dekat(r.selisihImpas, 91.67);
  assert.equal(geserPuncak({ ...p, k: 1 }).balik, null); assert.equal(geserPuncak({ ...p, k: null }), null);
});

test("C07 cuci panel: selang optimal menyamakan dua biaya", () => {
  // nilai harian 100 kWp x 3.650 / 365 x Rp1.000 = Rp1 juta; cuci Rp2 juta; laju 0,4% -> akar(4 juta / 4.000) = 31,62 hari
  const r = cuciPanel({ kwp: 100, pvout: 3650, tarif: 1000, laju: 0.4, biayaKwp: 20000 });
  dekat(r.nilaiHari, 1e6, 1e-3); dekat(r.selang, 31.623, 0.001); dekat(r.biayaTahun, r.hilangTahun, 1);
  assert.equal(cuciPanel({ kwp: 100, pvout: 3650, tarif: 1000, laju: 0, biayaKwp: 20000 }), null);
});

test("C08 rasio performa", () => {
  // 12.000 / (100 x 150) = 80%
  const p = { kwp: 100, iradiasi: 150, baik: 80, periksa: 70 };
  const r = rasioPerforma({ ...p, kwh: 12000 }); dekat(r.pr, 80); assert.equal(r.nilai, "baik");
  assert.deepEqual([11000, 9000, 16000].map((kwh) => rasioPerforma({ ...p, kwh }).nilai), ["cukup", "rendah", "tinggi"]);
  dekat(rasioPerforma({ ...p, kwh: 9000 }).hilang, 3000);
  assert.equal(rasioPerforma({ ...p, kwh: null }), null); assert.equal(rasioPerforma({ ...p, kwh: 1, iradiasi: 0 }), null);
});

test("C09 DC/AC dan string", () => {
  // 200 x 600 W = 120 kWp / 100 kW = 1,2; Voc 50 x (1 + 0,3% x 20) = 53 V; 1.000 / 53 = 18,87 -> 18 panel; 200 / 18 -> 12 string
  const p = { panel: 200, wp: 600, ac: 100, voc: 50, turunV: 0.3, tmin: 5, vmaks: 1000 };
  const r = rasioDcAc(p); dekat(r.rasio, 1.2, 1e-9); dekat(r.vocDingin, 53, 1e-9); assert.equal(r.maks, 18); assert.equal(r.string, 12);
  dekat(rasioDcAc({ ...p, tmin: -5 }).vocDingin, 54.5, 1e-9);
  const nol = rasioDcAc({ ...p, vmaks: 40 }); assert.equal(nol.maks, 0); assert.equal(nol.string, null);
  assert.equal(rasioDcAc({ ...p, tmin: null }), null);
  assert.ok(hitung("C09", { tmin: "-5" }), "suhu di bawah nol diterima");
});

test("C10 iuran desa: tagihan tertagih menutup biaya", () => {
  // baterai 12 juta / (10 x 12) = 100.000; total 900.000; setara 80 + 20 x 50% = 90; / 0,9 -> 900.000 / 81 = Rp11.111
  const p = { operator: 600000, rawat: 200000, baterai: 12e6, umurBat: 10, kk: 100, ringan: 20, porsi: 50, tunggak: 10 };
  const r = iuranDesa(p); dekat(r.penuh, 11111.11); dekat(r.ringan, 5555.56); dekat(r.tagihan * 0.9, r.total, 1e-6);
  assert.equal(iuranDesa({ ...p, ringan: 101 }), null); assert.equal(iuranDesa({ ...p, tunggak: 100 }), null); assert.equal(iuranDesa({ ...p, ringan: 100, porsi: 0 }), null);
});

test("C11 pompa air tenaga surya", () => {
  // 9,81 x 36 x 50 / 3.600 = 4,905; / 50% = 9,81 kWh/hari; / (4 x 0,8) = 3,066 kWp; x 100 hari x 0,3 = 294,3 liter
  const r = pompaSurya({ debit: 36, head: 50, eta: 50, psh: 4, effs: 80, hari: 100, sfc: 0.3, solar: 10000 });
  dekat(r.kwhHari, 9.81, 1e-9); dekat(r.kwp, 3.0656, 1e-4); dekat(r.liter, 294.3); dekat(r.hemat, 2943000, 1);
  assert.equal(pompaSurya({ debit: 36, head: 50, eta: 0, psh: 4, effs: 80, hari: 100, sfc: 0.3, solar: 1 }), null);
});

test("C12 banding vendor: tanda di luar kisaran, penawaran kosong dilewati", () => {
  // A 50 juta / 5 = 10 juta per kWp, 10 th x 5.000 kWh = 50.000 kWh, rawat 1% x 10 th -> 55 juta / 50.000 = Rp1.100
  const o = { pvout: 1000, susut: 0, umur: 10, om: 1, rendah: 11e6, tinggi: 15e6 };
  const r = bandingVendor([{ harga: 50e6, kwp: 5 }, { harga: null, kwp: null }, { harga: 64e6, kwp: 4 }], o);
  assert.equal(r.baris.length, 2); dekat(r.baris[0].perKwh, 1100); assert.deepEqual(r.baris.map((b) => b.tanda), ["rendah", "tinggi"]); assert.equal(r.terbaik.i, 0);
  assert.equal(bandingVendor([{ harga: 50e6, kwp: null }], o), null); assert.equal(bandingVendor([{ harga: null, kwp: null }], o), null);
});

test("alat C: tiap medan dikosongkan tidak membuat NaN atau tak hingga; tiap kunci hasil berkamus", () => {
  const kamus = ["id", "en", "zh"].map((b) => JSON.parse(readFileSync(`public/i18n/${b}.json`, "utf8")));
  assert.equal(LANJUT.length, 12);
  for (const x of LANJUT) {
    const D = Object.fromEntries(x.data.map((n) => [n, baca(n)]));
    const coba = [{}, ...x.medan(D, {}).flatMap((m) => (m.opsi ? m.opsi.map((o) => ({ [m.k]: o.v })) : ["", "0", "1", "1e15"].map((n) => ({ [m.k]: n }))))];
    if (x.id === "C01") coba.push({ emisi_nyata: "4", th_cbam: "2032" });
    if (x.id === "C03") coba.push({ tarif_ppa: "900" }, { tarif_ppa: "5000" });
    if (x.id === "C12") coba.push({ harga_a: "1e6", harga_b: "1e6", harga_c: "1e6" }, { harga_a: "1e9", harga_b: "1e9", harga_c: "1e9" });
    for (const isian of coba) {
      const r = x.hitung(nilaiMedan(x, D, isian), D);
      if (!r) continue;
      for (const [k, n, sat] of [r.utama, ...r.rinci]) {
        assert.ok(n == null || sat === "teks" || Number.isFinite(n), `${x.id} ${JSON.stringify(isian)} ${k}: ${n}`);
        for (const d of kamus) assert.ok(d["alat.h." + k] && (sat === "teks" || d["alat.sat." + sat]), `${x.id} ${k} ${sat}`);
      }
      for (const [c] of r.catatan) for (const d of kamus) assert.ok(d["alat.c." + c], `${x.id} ${c}`);
      for (const [k] of r.batang ? [[r.batang.judul], ...r.batang.baris] : []) for (const d of kamus) assert.ok(d["alat.h." + k], `${x.id} ${k}`);
    }
  }
});
