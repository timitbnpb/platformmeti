// Biogas. Kasus acuan dihitung tangan dari fixture di bawah (bukan asumsi nyata).
import test from "node:test";
import assert from "node:assert/strict";
import { hitung, tarifBio, setaraLpg, volumeDigester } from "../public/hitung/rumus/biogas.js";
import { alat } from "../public/hitung/alat/biogas.js";
import { buatD, nilaiAwal, jalankan } from "../public/hitung/nalar.js";

const a = (nilai) => ({ nilai, rendah: nilai, tinggi: nilai, tingkat_bukti: "hipotesis" });
const berkas = { sumber: [], asumsi: Object.fromEntries(Object.entries({
  kurs_rp_usd: 16000, biogas_fraksi_metana: 0.6, metana_nilai_kalor: 36, kotoran_sapi: 25, kotoran_terkumpul: 80, biogas_metana_kotoran: 14, digester_air_kotoran: 1,
  pome_per_tbs: 0.5, biogas_pome: 25, biogas_metana_limbah_industri: 60, digester_porsi_isi: 0.8, genset_biogas_efisiensi: 0.25, pltbg_efisiensi: 0.35,
  kompor_biogas_efisiensi: 0.55, kompor_lpg_efisiensi: 0.55, nilai_kalor_lpg: 14, genset_biogas_harga: 5000000, genset_biogas_umur: 7, pltbg_capex: 2000, pltbg_opex: 100000, pltbg_umur: 25,
  pipa_kompor_harga: 1000000, digester_om: 2, digester_rumah_umur: 15, bioslurry_porsi: 0.3, pupuk_bioslurry_harga: 500, desa_jaringan: 300000000, pajak_badan: 20, kenaikan_tarif: 0,
  faktor_emisi_grid: 0.8, faktor_emisi_lpg: 3, harga_lpg_12kg: 240000, harga_lpg_3kg: 60000, saring_biogas_harga: 500000, tarif_b2: 1400, biogas_hrt_sapi: 40, biogas_hrt_pome: 30, biogas_hrt_limbah: 25,
  digester_rumah_capex: 1000000, laguna_capex: 400000, porsi_pinjaman: 70, bunga_bank: 11, tenor_pinjaman: 10, diskonto: 10,
}).map(([k, v]) => [k, a(v)])) };
const tingkat = [{ jenis: "PLTBm", kapasitas: "s.d. 1 MW", koef_1_10: 99, tahun_11_dst: 99 }, { jenis: "PLTBg", kapasitas: "s.d. 1 MW", koef_1_10: 10, tahun_11_dst: 6 }, { jenis: "PLTBg", kapasitas: ">1 MW s.d. 3 MW", koef_1_10: 9, tahun_11_dst: 5 }];
const data = { potensi_atlas: { baris: [] }, peluang: { harga_patokan: { teknologi: { bioenergi: { tahun_maks: { PLTBg: 20, PLTBm: 25 }, tingkat } } }, baris: [{ kode: "35", faktor_lokasi: { F: 1.2 } }] } };
const D = buatD(data, berkas);
const awal = (ubah) => nilaiAwal(alat, D, ubah).m;
const dekat = (x, y, e = 1e-6) => assert.ok(Math.abs(x - y) <= Math.abs(y) * e + 1e-9, `${x} != ${y}`);

test("rumus pembantu dan harga patokan", () => {
  assert.equal(volumeDigester(0.16, 40, 0.8), 8);
  dekat(setaraLpg(1.12, 36, 0.55, 14, 0.55), 0.8);
  dekat(tarifBio(D, "PLTBg", 1, "35")(1), 1920);
  dekat(tarifBio(D, "PLTBg", 1, "35")(11), 960);
  dekat(tarifBio(D, "PLTBg", 2, "99")(1), 1440);
});

test("acuan: 4 sapi untuk memasak", () => {
  // 4 x 25 kg x 80% = 0,08 ton; metana 1,12 m3; lumpur 0,16 m3 x 40 hari / 0,8 = 8 m3; LPG 0,8 kg/hari = 292 kg/tahun
  const h = hitung(awal(), D);
  dekat(h.utama[0].nilai, 292 / 12);
  dekat(h.utama[1].nilai, 8);
  dekat(h.capex.total, 9000000);
  dekat(h.opex.total, 180000);
  dekat(h.arus.proyek[1], 292 * 20000 - 180000);
  dekat(h.emisi.ton_per_tahun, 0.876);
  assert.equal(h.produksi.tahunan_kwh, null);
  assert.equal(h.ukuran.lcoe, null);
});

test("acuan: POME 800 ton TBS per hari dijual ke PLN", () => {
  // POME 400 m3; biogas 10.000 m3; metana 6.000 m3; 6000 x 36 x 0,35 / 3,6 = 21.000 kWh/hari; 21 jam = 1.000 kW
  const h = hitung(awal({ bahan: "pome", pakai: "listrik", jual: "pln", tbs_jam: 40, jam_genset: 21, jalur: 0 }), D);
  dekat(h.utama[0].nilai, 1000);
  dekat(h.produksi.tahunan_kwh, 6300000);
  dekat(h.capex.total, 32e9);
  dekat(h.opex.total, 1.6e9);
  assert.equal(h.arus.proyek.length, 21);
  // pendapatan 12,096 M; laba kena pajak 12,096 - 1,6 - 1,6 = 8,896 M; pajak 20%
  dekat(h.arus.proyek[1], 12.096e9 - 1.6e9 - 0.2 * 8.896e9);
});

test("batas: gas berlebih diperingatkan dan tidak dihargai; pupuk menambah arus", () => {
  const h = hitung(awal({ lpg_bulan: 10 }), D);
  dekat(h.utama[0].nilai, 10);
  assert.ok(h.peringatan.some((p) => p.kunci === "ingat.lebih"));
  assert.ok(hitung(awal({ pupuk: true }), D).arus.proyek[1] > hitung(awal(), D).arus.proyek[1]);
});

test("tabung awal: 3 kg untuk sapi, 12 kg untuk industri", () => {
  assert.equal(awal().harga_lpg, 20000);
  assert.equal(awal({ tabung: "12kg" }).harga_lpg, 20000);
  assert.equal(awal({ bahan: "pome" }).tabung, "12kg");
});

test("sapi ke listrik: penyaring masuk capex, kubah dibangun lagi di tahun 16", () => {
  const h = hitung(awal({ ekor: 2000, pakai: "listrik" }), D), b = Object.fromEntries(h.capex.baris.map((x) => [x.id, x.nilai]));
  dekat(b.saring, h.utama[0].nilai * 500000);
  // tahun 16 tidak ada ganti genset (7 tahunan: 8, 15, 22)
  dekat(h.arus.proyek[14] - h.arus.proyek[16], b.digester);
});

test("ditolak: di luar rentang dan pilihan tak dikenal", () => {
  for (const [k, v] of [["ekor", 0], ["lpg_bulan", NaN], ["retensi", 5], ["bahan", "ayam"]]) assert.equal(jalankan(alat, awal({ [k]: v }), D).tolak[0].isian, k);
});
