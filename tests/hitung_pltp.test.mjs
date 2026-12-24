// PLTP. Angka acuan dihitung tangan dari fixture; rasio sukses mengikuti IFC, Success of Geothermal Wells (2013).
import test from "node:test";
import assert from "node:assert/strict";
import { hitung, sumurAwal, jadwalMakeup, peluangTerbukti, teknologiUap, npvRisiko } from "../public/hitung/rumus/pltp.js";
import { alat } from "../public/hitung/alat/pltp.js";
import { buatD, nilaiAwal, jalankan } from "../public/hitung/nalar.js";

const dekat = (a, b, t = 0.005) => assert.ok(Math.abs(a - b) <= Math.abs(b) * t, `${a} != ${b}`);
const a = (nilai) => ({ nilai, rendah: nilai * 0.9, tinggi: nilai * 1.05, tingkat_bukti: "hipotesis" });
const berkas = { sumber: [], asumsi: Object.fromEntries(Object.entries({
  kurs_rp_usd: 10000, pltp_mw_per_sumur: 7.3, pltp_sumur_eksplorasi: 3, pltp_sukses_eksplorasi: 59, pltp_sukses_pengembangan: 74,
  pltp_sukses_operasi: 83, pltp_rasio_injeksi: 0.5, pltp_laju_turun: 3, pltp_faktor_kapasitas: 0.8, pltp_tahun_sampai_cod: 4,
  pltp_biaya_sumur: 4, pltp_capex: 4400, porsi_pinjaman: 70, bunga_bank: 11, tenor_pinjaman: 10, diskonto: 10, pltp_porsi_bor: 40,
  pltp_porsi_pipa_uap: 20, pltp_umur: 30, pltp_opex: 100000, pltp_opex_variabel: 0.3, pajak_badan: 22, faktor_emisi_grid: 0.8, faktor_emisi_grid_jawa_bali: 0.9, pltp_peluang_lapangan: 60, bpp_nasional: 1000,
}).map(([k, v]) => [k, a(v)])) };
const data = {
  potensi_atlas: { baris: [{ kode: "32", provinsi: "Jawa Barat" }] },
  peluang: {
    harga_patokan: { teknologi: { panas_bumi: { tingkat: [{ kapasitas: "s.d. 10 MW", koef_1_10: 10, tahun_11_dst: 8 }, { kapasitas: ">10 MW s.d. 50 MW", koef_1_10: 9, tahun_11_dst: 8 }, { kapasitas: ">50 MW s.d. 100 MW", koef_1_10: 8, tahun_11_dst: 7 }, { kapasitas: ">100 MW", koef_1_10: 7, tahun_11_dst: 6 }] } } },
    baris: [{ kode: "32", faktor_lokasi: { F: 1 }, potensi: { panas_bumi: { mw: 100 } } }, { kode: "31", potensi: { panas_bumi: { mw: 0 } } }],
  },
};
const D = buatD(data, berkas);
const awal = (ubah) => nilaiAwal(alat, D, { skema: "tunai", ...ubah }).m;

test("jumlah sumur, sumur tambahan, peluang", () => {
  // 55/7,3 = 7,5 -> 8 sumur jadi; 8/0,74 = 10,8 -> 11 dibor; injeksi 4 -> 4/0,74 = 5,4 -> 6 dibor
  assert.deepEqual(sumurAwal({ mw: 55, mwSumur: 7.3, suksesPeng: 0.74, rasioInjeksi: 0.5 }), { produksi: 8, injeksi: 4, borProduksi: 11, borInjeksi: 6 });
  // 58,4 MW x 0,97 = 56,6 (cukup); x 0,97 = 54,95 (kurang, tambah satu)
  const j = jadwalMakeup({ mw: 55, mwSumur: 7.3, laju: 0.03, umur: 3, awal: 8 });
  assert.deepEqual(j.map((x) => x.baru), [0, 1, 0]);
  dekat(j[1].uap, 62.25);
  dekat(peluangTerbukti(0.59, 3), 0.93108); // 1 - 0,41^3
  assert.equal(teknologiUap(150), "binari");
  assert.equal(teknologiUap(250), "flash");
});

test("acuan: 55 MW, sumur 4 juta USD, COD 4 tahun", () => {
  const h = hitung(awal(), D);
  const b = Object.fromEntries(h.capex.baris.map((x) => [x.id, x.nilai]));
  assert.equal(b.eksplorasi, 3 * 40e9);
  assert.equal(b.produksi, 11 * 40e9);
  assert.equal(b.injeksi, 6 * 40e9);
  dekat(b.pipa_uap + b.pembangkit, 4400 * 0.6 * 55000 * 10000, 1e-9); // 1.452 miliar
  const dasar = 3 * 40e9 + 17 * 40e9 + 1452e9;
  dekat(h.capex.total, dasar, 1e-9);
  dekat(h.produksi.tahunan_kwh, 385440000, 1e-9); // 55.000 x 8.760 x 0,8
  // tarif kelas >50-100 MW: 8 sen x 10.000 = 800 Rp/kWh; p = 0,6 x (1 - 0,41^3); risiko = p x max(NPV, -E) - (1 - p) x E
  const p = 0.6 * 0.931079;
  dekat(h.utama[3].nilai, p * Math.max(h.ukuran.npv, -120e9) - (1 - p) * 120e9, 1e-4);
  dekat(h.emisi.ton_per_tahun, 385440000 * 0.0009, 1e-9);
  assert.equal(h.arus.proyek.length, 31);
  assert.ok(!("bunga_konstruksi" in b), "tunai tanpa bunga");
});

test("bunga masa bangun memakai porsi dan bunga pinjaman", () => {
  const h = hitung(awal({ skema: "pinjaman", porsi_utang: 70, bunga: 11, diskonto: 25 }), D);
  const b = Object.fromEntries(h.capex.baris.map((x) => [x.id, x.nilai]));
  dekat(b.bunga_konstruksi, (3 * 40e9 + 17 * 40e9 + 1452e9) * 0.7 * (1.11 ** 2 - 1), 1e-9);
});

test("NPV dengan risiko: proyek rugi besar berhenti setelah eksplorasi", () => {
  assert.equal(npvRisiko(0.5, 1000, 100), 450);
  assert.equal(npvRisiko(0.5, -50, 100), -75);
  assert.equal(npvRisiko(0.5, -2000, 100), -100);
  const h = hitung(awal({ tarif_mode: "sendiri", tarif: 200 }), D);
  assert.equal(h.utama[3].nilai, -120e9);
  assert.ok(h.peringatan.some((x) => x.kunci === "ingat.tidak_diteruskan"));
});

test("eksplorasi dibor negara menurunkan biaya", () => {
  const h = hitung(awal({ bor_negara: true }), D);
  assert.equal(h.capex.baris[0].nilai, 0);
  assert.ok(h.capex.total < hitung(awal(), D).capex.total);
});

test("yang ditolak", () => {
  assert.equal(jalankan(alat, awal({ prov: "31" }), D).tolak[0].kunci, "tolak.potensi_nol");
  assert.equal(jalankan(alat, awal({ kapasitas: 150 }), D).tolak[0].kunci, "tolak.potensi");
  for (const [k, v] of [["suhu", 50], ["biaya_sumur", NaN], ["sukses_eks", 101], ["tarif_mode", "x"]]) assert.equal(jalankan(alat, awal({ [k]: v }), D).tolak[0].isian, k);
});
