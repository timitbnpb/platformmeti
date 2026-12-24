// Sampah jadi energi. Kasus acuan dihitung tangan dari fixture di bawah (bukan asumsi nyata).
import test from "node:test";
import assert from "node:assert/strict";
import { hitung, kalorCampuran } from "../public/hitung/rumus/sampah.js";
import { alat } from "../public/hitung/alat/sampah.js";
import { buatD, nilaiAwal, jalankan } from "../public/hitung/nalar.js";

const a = (nilai) => ({ nilai, rendah: nilai, tinggi: nilai, tingkat_bukti: "hipotesis" });
const nol = Object.fromEntries(["kertas", "kayu", "tekstil", "karet", "logam"].flatMap((f) => [["kalor_sampah_" + f, 10], ["air_sampah_" + f, 0]]));
const berkas = { sumber: [], asumsi: Object.fromEntries(Object.entries({
  ...nol, kurs_rp_usd: 16000, kalor_sampah_sisa_makanan: 4, air_sampah_makanan: 70, kalor_sampah_plastik: 30, air_sampah_plastik: 20, kalor_sampah_lain: 10, air_sampah_lain: 50,
  pltsa_efisiensi: 0.3, pltsa_parasit: 20, pltsa_ketersediaan: 0.8, pltsa_capex: 5000, pltsa_opex: 200000, pltsa_opex_variabel: 20, pltsa_umur: 25,
  rdf_capex: 600000000, rdf_om: 6, rdf_listrik: 30, rdf_umur: 15, rdf_kadar_air: 20, rdf_pungut: 80, tarif_i3: 1000, rdf_harga: 300000,
  tpa_gas_kwh_per_ton: 60, tpa_gas_ketersediaan: 0.8, tpa_gas_capex: 3000, tpa_gas_opex: 100000, tpa_gas_opex_variabel: 15,
  faktor_emisi_grid: 0.8, faktor_emisi_batubara: 90, sampah_abu: 20, sampah_kalor_min: 6, co2_fosil_plastik: 2.75, co2_fosil_tekstil: 0.4, co2_fosil_karet: 0.5, tarif_psel: 20, bpp_nasional: 1000, tipping_fee: 0,
  pajak_badan: 20, porsi_pinjaman: 70, bunga_bank: 11, tenor_pinjaman: 10, diskonto: 10,
}).map(([k, v]) => [k, a(v)])) };
const data = { potensi_atlas: { baris: [] }, peluang: { harga_patokan: { teknologi: { bioenergi: { tahun_maks: { PLTBg: 20 }, tingkat: [{ jenis: "PLTBg", kapasitas: ">3 MW s.d. 5 MW", koef_1_10: 9, tahun_11_dst: 5 }, { jenis: "PLTBg", kapasitas: ">10 MW", koef_1_10: 7, tahun_11_dst: 4 }] } } }, baris: [] } };
const D = buatD(data, berkas);
const komp = { k_makanan: 50, k_plastik: 30, k_kertas: 0, k_kayu: 0, k_tekstil: 0, k_karet: 0, k_logam: 0 };
const awal = (ubah) => nilaiAwal(alat, D, { ...komp, ...ubah }).m;
const dekat = (x, y, e = 1e-6) => assert.ok(Math.abs(x - y) <= Math.abs(y) * e + 1e-9, `${x} != ${y}`);
const KWH_TON = ((8.8 - 2.44 * 0.51) * 1000 / 3.6) * 0.3 * 0.8;

test("nilai kalor campuran", () => {
  // 0,5 x 0,8 x 30 + 0,5 x 0,3 x 4 = 12,6; air 0,45; 12,6 - 1,098 = 11,502
  dekat(kalorCampuran({ plastik: 0.5, makanan: 0.5 }, { plastik: 30, makanan: 4 }, { plastik: 0.2, makanan: 0.7 }).lhv, 11.502);
});

test("acuan: PLTSa 1.000 ton per hari", () => {
  // lain 20%: 0,6 + 7,2 + 1,0 = 8,8; air 0,51
  const h = hitung(awal(), D), kwh = KWH_TON * 365000;
  dekat(h.utama[1].nilai, 8.8 - 2.44 * 0.51);
  dekat(h.produksi.tahunan_kwh, kwh);
  dekat(h.utama[0].nilai, kwh / 1000 / (8760 * 0.8));
  dekat(h.capex.total, 1.1 * h.utama[0].nilai * 1000 * 5000 * 16000);
  assert.equal(awal().tarif, 3200);
  assert.equal(awal({ ton_hari: 500 }).tarif, 1000);
});

test("acuan: RDF dan gas TPA dari sampah yang sama", () => {
  // RDF: plastik 0,3 x 0,8 = 0,24 kering; 365.000 x 0,24 x 0,8 / 0,8 = 87.600 ton = 240 per hari
  const r = hitung(awal({ jalur: "rdf" }), D);
  dekat(r.utama[0].nilai, 240);
  // dikurangi CO2 plastik yang terpungut: 365.000 x 0,3 x 0,8 x 2,75 x 80%
  dekat(r.emisi.ton_per_tahun, 87600 * (30 * 0.8 - 2.44 * 0.2) * 0.09 - 365000 * 0.3 * 0.8 * 2.75 * 0.8);
  assert.equal(r.ukuran.lcoe, null);
  dekat(hitung(awal({ jalur: "tpa" }), D).produksi.tahunan_kwh, 21900000);
  assert.ok(hitung(awal({ tipping: 300000 }), D).arus.proyek[1] > hitung(awal(), D).arus.proyek[1]);
});

test("insinerasi: CO2 plastik dikurangkan; sampah terlalu basah ditolak", () => {
  const h = hitung(awal(), D);
  dekat(h.emisi.ton_per_tahun, (h.produksi.tahunan_kwh * 0.8) / 1000 - 365000 * 0.3 * 0.8 * 2.75);
  assert.ok(h.peringatan.some((p) => p.kunci === "ingat.emisi_naik"));
  assert.ok(!alat.lanjut(awal(), h).some((l) => l.alat === "karbon"));
  const basah = { k_makanan: 80, k_plastik: 0 };
  assert.equal(hitung(awal(basah), D).tolak[0].kunci, "tolak.basah");
  const r = hitung(awal({ ...basah, k_plastik: 10, jalur: "tpa" }), D);
  assert.ok(!r.grafik.find((g) => g.id === "banding_jual").x.includes("pilihan.jalur.insinerasi"));
});

test("ditolak: komposisi lebih dari 100%, di luar rentang; RDF tanpa bahan bakar", () => {
  assert.equal(jalankan(alat, awal({ k_makanan: 80, k_plastik: 35 }), D).tolak[0].kunci, "tolak.komposisi");
  for (const [k, v] of [["ton_hari", 1], ["k_plastik", 40], ["jalur", "bakar"]]) assert.equal(jalankan(alat, awal({ [k]: v }), D).tolak[0].isian, k);
  assert.equal(jalankan(alat, awal({ jalur: "rdf", k_plastik: 0 }), D).tolak[0].kunci, "tolak.rdf");
});
