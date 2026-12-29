// Alat D01 sampai D06: rumus diuji dengan hitungan tangan, lalu tiap alat dengan data asli public/data.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dayaReaktif, faktorDaya, tagihanWaktu, pjbl, desaBeban, tenagaKerja, sampaiLokasi, KVARH_BEBAS } from "../public/inti/alat_rumus_buku.js";
import { ALAT, nilaiMedan } from "../public/alat/registri.js";

const baca = (n) => JSON.parse(readFileSync(`public/data/${n}.json`, "utf8"));
const dekat = (a, b, e = 0.01) => assert.ok(Math.abs(a - b) <= e, `${a} bukan ${b}`);
const BUKU = ALAT.filter((x) => x.id[0] === "D");
const hitung = (id, isian = {}) => { const x = ALAT.find((a) => a.id === id), D = Object.fromEntries(x.data.map((n) => [n, baca(n)])); return x.hitung(nilaiMedan(x, D, isian), D); };
const angka = (r, k) => (r.utama[0] === k ? r.utama[1] : r.rinci.find((b) => b[0] === k)?.[1]);

test("D01 tagihan: WBP, LWBP, kVArh, dan PLTS siang", () => {
  // ambang 0,85: tan = akar(1 - 0,7225) / 0,85 = 0,6197
  dekat(KVARH_BEBAS, 0.61974, 1e-5);
  // WBP 1.000 x 1,5 x 1.000 = 1,5 juta; LWBP 9.000 x 1.000 = 9 juta; kVArh 7.000 - 6.197,4 = 802,6 x 1.000 = 802.557
  const p = { wbp: 1000, lwbp: 9000, k: 1.5, tarif: 1000, kvarh: 7000, tarifKvarh: 1000, plts: 4000 };
  const r = tagihanWaktu(p); dekat(r.tanpa.total, 11302557, 2);
  // sesudah PLTS: LWBP 5.000; kWh 6.000; bebas 3.718,5; kena 3.281,5
  dekat(r.dengan.total, 1500000 + 5000000 + 3281534, 2); dekat(r.hemat, r.tanpa.total - r.dengan.total, 1e-6); assert.equal(r.pltsLebih, 0);
  assert.equal(tagihanWaktu({ ...p, plts: 10000 }).pltsLebih, 1000);
  assert.equal(tagihanWaktu({ ...p, kvarh: null }), null); assert.equal(tagihanWaktu({ ...p, k: 0 }), null);
  assert.equal(hitung("D01", { kvarh: "" }), null); assert.equal(hitung("D01", { plts_siang: "" }), null);
});

test("D02 faktor daya: PLTS menurunkan faktor daya", () => {
  // 80 kWh dan 60 kVArh = 0,8; sesudah PLTS 35 kWh: 45 dan 60 = 0,6
  const r = faktorDaya({ kwh: 80, kvarh: 60, plts: 35, tarif: 1000 });
  dekat(r.sebelum.fd, 0.8, 1e-9); dekat(r.sesudah.fd, 0.6, 1e-9); dekat(r.sesudah.lebih, 60 - 45 * 0.61974);
  // tepat di ambang: tidak kena
  dekat(dayaReaktif(100, 100 * KVARH_BEBAS).fd, 0.85, 1e-9); assert.equal(dayaReaktif(100, 50).lebih, 0);
  assert.equal(dayaReaktif(0, 0), null); assert.equal(faktorDaya({ kwh: 0, kvarh: 0, plts: 0, tarif: 1 }), null); assert.equal(faktorDaya({ kwh: 80, kvarh: null, plts: 0, tarif: 1 }), null);
});

test("D03 PJBL dua tahap: IRR dan DSCR minimum", () => {
  // 1 MW x 8.760 x 50% = 4.380.000 kWh; 10 sen x Rp10.000 = Rp1.000/kWh = 4,38 M; tahap 2 = 2,19 M; O&M 0; modal 1.000 USD/kW = 10 M
  const p = { mw: 1, fk: 50, awal: 10, lanjut: 5, capex: 1000, opex: 0, kontrak: 30, utang: 50, bunga: 0, tenor: 10, kurs: 10000 };
  const r = pjbl(p); dekat(r.modal, 1e10, 1); dekat(r.pendapatan, 4.38e9, 1); dekat(r.pendapatanLanjut, 2.19e9, 1);
  // cicilan 5 M / 10 = 0,5 M; DSCR 8,76; NPV tanpa diskonto = -10 + 43,8 + 43,8 M
  dekat(r.dscr, 8.76, 1e-9); dekat(r.npv, 7.76e10, 10); assert.ok(r.irr > 40 && r.irr < 45);
  // pinjaman melewati tahun ke-10: DSCR minimum memakai tahap 2
  dekat(pjbl({ ...p, tenor: 20 }).dscr, 2.19e9 / 2.5e8, 1e-9);
  assert.equal(pjbl({ ...p, utang: 0 }).dscr, null); assert.equal(pjbl({ ...p, lanjut: null }), null); assert.equal(pjbl({ ...p, kontrak: 1e15 }), null); assert.equal(pjbl({ ...p, tenor: 31 }), null); assert.equal(pjbl({ ...p, capex: 0 }), null);
  assert.ok(hitung("D03")); assert.equal(hitung("D03", { tek: "PLTA" }), null);
  // lama kontrak mengikuti tahap 2 lampiran; varian tanpa tahap 2 tidak ditawarkan
  const d3 = ALAT.find((a) => a.id === "D03"), D = Object.fromEntries(d3.data.map((n) => [n, baca(n)])), bio = nilaiMedan(d3, D, { tek: "PLTBg" });
  assert.equal(bio.kontrak, 20); assert.equal(nilaiMedan(d3, D, { tek: "PLTBg", kontrak: "25" }).kontrak, null);
  assert.ok(!d3.medan(D, {}).find((m) => m.k === "varian").opsi.some((o) => o.v === "excess power"));
});

test("D04 PLTS desa dari beban produktif", () => {
  // giling 5 kW x 4 jam siang = 20; dingin 1 kW x (6 + 4) = 10; rumah 10 x 1 = 10 -> 40 kWh/hari; malam 10 x 50% + 4 = 9
  const p = { beban: [{ kw: 5, siang: 4, malam: 0 }, { kw: 1, siang: 6, malam: 4 }], kk: 10, kwhKk: 1, rumahMalam: 50, pvout: 1460, hari: 2, dod: 80, effs: 80, effb: 90 };
  const r = desaBeban(p); dekat(r.harian, 40); dekat(r.malam, 9); dekat(r.kwp, (31 + 10) / (4 * 0.8)); dekat(r.baterai, 18 / 0.72);
  assert.equal(desaBeban({ ...p, effs: 0 }), null); assert.equal(desaBeban({ ...p, beban: [{ kw: 1, siang: 20, malam: 5 }] }), null); assert.equal(desaBeban({ ...p, beban: [{ kw: null, siang: 1, malam: 0 }] }), null);
});

test("D05 tenaga kerja", () => {
  // 100 MW x 13 x 2,4 = 3.120 orang-tahun; operasi 100 x 0,7 x 2,4 = 168 orang; x 25 th = 4.200
  const r = tenagaKerja({ mw: 100, konstruksi: 13, om: 0.7, pengali: 2.4, tahunOm: 25 }); dekat(r.bangun, 3120); dekat(r.tetap, 168); dekat(r.total, 7320);
  assert.equal(tenagaKerja({ mw: null, konstruksi: 13, om: 0.7, pengali: 2.4, tahunOm: 25 }), null);
  dekat(angka(hitung("D05", { tek: "bayu" }), "kerja_bangun"), 100 * 3.2 * 2.4);
});

test("D06 sampai lokasi: tarif kosong tidak jadi nol", () => {
  // CIF (100 + 10) x 10.000 = 1,1 juta; bea 10% = 110.000; nilai 1.210.000; PPN 10% 121.000; PPh 2,5% 30.250; lokal 8.750 -> 1.370.000
  const p = { harga: 100, ongkos: 10, kurs: 10000, bm: 10, ppn: 10, pph: 2.5, lokal: 8750, kwp: 1 };
  const r = sampaiLokasi(p); dekat(r.total, 1370000); dekat(r.perWp, 1370); assert.equal(sampaiLokasi({ ...p, kwp: 0 }).perWp, null);
  assert.deepEqual(sampaiLokasi({ ...p, bm: null }), { cif: 1100000, lengkap: false });
  assert.equal(sampaiLokasi({ ...p, ongkos: null }), null);
  assert.equal(hitung("D06").utama[0], "cif"); assert.equal(hitung("D06", { bm: "0", ppn: "11", pph: "2.5" }).utama[0], "sampai_lokasi");
});

test("D06: memilih barang mengisi tarif resmi bertaut sumber; barang lain tetap kosong", () => {
  const x = ALAT.find((a) => a.id === "D06"), D = Object.fromEntries(x.data.map((n) => [n, baca(n)]));
  for (const [barang, bm] of [["modul", 5], ["inverter", 10], ["baterai", 10]]) {
    const v = nilaiMedan(x, D, { barang }); assert.deepEqual([v.bm, v.ppn, v.pph], [bm, 11, 2.5], barang);
    assert.equal(x.hitung(v, D).utama[0], "sampai_lokasi");
    for (const m of x.medan(D, v).filter((m) => ["bm", "ppn", "pph"].includes(m.k))) assert.ok(/^https:\/\/peraturan\.bpk\.go\.id\//.test(m.asal.url) && m.asal.sumber.includes("diperiksa 2026-"), m.k);
  }
  for (const isian of [{}, { barang: "mobil" }]) { const v = nilaiMedan(x, D, isian); assert.deepEqual([v.bm, v.ppn, v.pph], [null, null, null]); assert.equal(x.hitung(v, D).utama[0], "cif"); }
  assert.equal(nilaiMedan(x, D, { barang: "modul", bm: "0" }).bm, 0);
});

test("alat D: tiap medan dikosongkan tidak membuat NaN atau tak hingga; tiap kunci hasil berkamus", () => {
  const kamus = ["id", "en", "zh"].map((b) => JSON.parse(readFileSync(`public/i18n/${b}.json`, "utf8")));
  assert.equal(BUKU.length, 6);
  for (const x of BUKU) {
    const D = Object.fromEntries(x.data.map((n) => [n, baca(n)]));
    const coba = [{}, ...x.medan(D, {}).flatMap((m) => (m.opsi ? m.opsi.map((o) => ({ [m.k]: o.v })) : ["", "0", "1", "1e15"].map((n) => ({ [m.k]: n }))))];
    if (x.id === "D06") coba.push({ bm: "5", ppn: "11", pph: "2.5" }, { bm: "5", ppn: "11", pph: "2.5", ukuran_kwp: "0" });
    for (const m of x.medan(D, {})) for (const d of kamus) assert.ok(d["alat.m." + (m.lb || m.k)], `${x.id} ${m.k}`);
    for (const isian of coba) {
      const r = x.hitung(nilaiMedan(x, D, isian), D);
      if (!r) continue;
      for (const [k, n, sat] of [r.utama, ...r.rinci]) {
        assert.ok(n == null || Number.isFinite(n), `${x.id} ${JSON.stringify(isian)} ${k}: ${n}`);
        for (const d of kamus) assert.ok(d["alat.h." + k] && d["alat.sat." + sat], `${x.id} ${k} ${sat}`);
      }
      for (const [c] of r.catatan) for (const d of kamus) assert.ok(d["alat.c." + c], `${x.id} ${c}`);
      for (const [k] of r.batang ? [[r.batang.judul], ...r.batang.baris] : []) for (const d of kamus) assert.ok(d["alat.h." + k], `${x.id} ${k}`);
    }
  }
});
