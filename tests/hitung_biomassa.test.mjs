// PLTBm dan co-firing. Kasus acuan dihitung tangan dari fixture di bawah (bukan asumsi nyata).
import test from "node:test";
import assert from "node:assert/strict";
import { hitung, lhvBasah } from "../public/hitung/rumus/biomassa.js";
import { alat } from "../public/hitung/alat/biomassa.js";
import { buatD, nilaiAwal, jalankan } from "../public/hitung/nalar.js";

const a = (nilai) => ({ nilai, rendah: nilai, tinggi: nilai, tingkat_bukti: "hipotesis" });
const berkas = { sumber: [], asumsi: Object.fromEntries(Object.entries({
  kurs_rp_usd: 16000, lhv_cangkang_sawit: 15, kadar_air_cangkang_sawit: 15, lhv_tandan_kosong: 5, kadar_air_tandan_kosong: 60, bahan_kerapatan: 0.4, tumpukan_tinggi: 4, biomassa_truk_muatan: 8, gudang_biaya: 1000000,
  cofiring_capex: 150, pltbm_capex: 2000, pltbm_porsi_boiler: 40, pltbm_porsi_turbin: 25, pltbm_porsi_penanganan: 12, pltbm_porsi_listrik: 10, desa_jaringan: 300000000,
  pltbm_opex: 50000, pltbm_opex_variabel: 3, pltbm_umur: 25, pltbm_efisiensi: 0.3, pltu_efisiensi: 0.35, nilai_kalor_batubara: 21, faktor_emisi_batubara: 95,
  harga_karbon_idx: 70000, faktor_emisi_grid: 0.8, boiler_pltbm_efisiensi: 0.85, uap_entalpi: 2.6, harga_biomassa_cangkang_sawit: 700000, harga_biomassa_tandan_kosong: 100000, cofiring_porsi_acuan: 20, angkut_biomassa: 2000,
  harga_batubara_pltu: 70, pajak_badan: 20, porsi_pinjaman: 70, bunga_bank: 11, tenor_pinjaman: 10, diskonto: 10,
}).map(([k, v]) => [k, a(v)])) };
const data = { potensi_atlas: { baris: [] }, peluang: { harga_patokan: { teknologi: { bioenergi: { tahun_maks: { PLTBm: 25 }, tingkat: [{ jenis: "PLTBm", kapasitas: ">3 MW s.d. 5 MW", koef_1_10: 10, tahun_11_dst: 8 }, { jenis: "PLTBm", kapasitas: ">10 MW", koef_1_10: 9, tahun_11_dst: 7 }] } } }, baris: [{ kode: "14", faktor_lokasi: { F: 1.2 } }] } };
const D = buatD(data, berkas);
const awal = (ubah) => nilaiAwal(alat, D, { fk: 80, ...ubah }).m;
const dekat = (x, y, e = 1e-6) => assert.ok(Math.abs(x - y) <= Math.abs(y) * e + 1e-9, `${x} != ${y}`);

test("koreksi kadar air", () => {
  dekat(lhvBasah(15, 0.15, 0.15), 15);
  // kering (15 + 2,44 x 0,15) / 0,85 = 18,0776; pada 40% = 18,0776 x 0,6 - 0,976 = 9,8706
  dekat(lhvBasah(15, 0.15, 0.4), 9.870588, 1e-5);
});

test("acuan: PLTBm 5 MW dari cangkang", () => {
  // 5 MW x 8760 x 80% = 35.040 MWh; bahan 35040 x 3,6 / (0,3 x 15) = 28.032 ton
  const h = hitung(awal({ pasokan: 100000 }), D);
  dekat(h.utama[1].nilai, 28032);
  dekat(h.produksi.tahunan_kwh, 35040000);
  // boiler..sipil 160 M + gudang 1,26 M + jaringan 1,5 M, cadangan 10%
  dekat(h.capex.total, 1.1 * (160e9 + 1.26e9 + 1.5e9));
  assert.equal(h.rancangan.find((r) => r.id === "truk").jumlah, 12);
  dekat(h.opex.total, 5 * 50000 * 16000 + 35040 * 3 * 16000 + 28032 * (700000 + 50 * 2000));
  assert.equal(h.arus.proyek.length, 26);
  assert.ok(h.arus.proyek[1] > 0 && h.arus.proyek[1] < 35040000 * 1920 - h.opex.total);
  dekat(h.emisi.ton_per_tahun, 28032);
});

test("pasokan kurang menurunkan produksi", () => {
  const h = hitung(awal({ pasokan: 14016 }), D);
  dekat(h.produksi.tahunan_kwh, 17520000);
  assert.ok(h.peringatan.some((p) => p.kunci === "ingat.kurang"));
});

test("acuan: co-firing 5% di PLTU 100 MW", () => {
  // energi bahan 35040 x 3,6 / 0,35 = 360.411 GJ; batu bara digantikan 360411 / 21 ton
  const h = hitung(awal({ mode: "cofiring", pasokan: 100000, harga_batubara: 50 }), D), gj = (35040 * 3.6) / 0.35;
  dekat(h.utama[1].nilai, gj / 15);
  dekat(h.rancangan.find((r) => r.id === "batubara").jumlah, gj / 21);
  dekat(h.emisi.ton_per_tahun, gj * 0.095);
  assert.equal(h.ukuran.lcoe, null);
  assert.ok(h.peringatan.some((p) => p.kunci === "ingat.rugi"));
  assert.ok(hitung(awal({ mode: "cofiring", karbon: true }), D).arus.proyek[1] > h.arus.proyek[1]);
});

test("capex co-firing mengikuti porsi; harga ikut bahan; skala kecil diperingatkan", () => {
  const capex = (p) => hitung(awal({ mode: "cofiring", porsi_cofiring: p }), D).capex.baris[0].nilai;
  dekat(capex(20), 100000 * 150 * 16000);
  dekat(capex(5), capex(20) / 4);
  assert.equal(awal({ mode: "cofiring" }).harga_batubara, 70);
  assert.equal(awal({ bahan: "tandan_kosong" }).harga_bahan, 100000);
  assert.ok(hitung(awal({ daya_mw: 0.5 }), D).peringatan.some((p) => p.kunci === "ingat.kecil"));
  assert.ok(!hitung(awal(), D).peringatan.some((p) => p.kunci === "ingat.kecil"));
});

test("ditolak", () => {
  for (const [k, v] of [["daya_mw", 0.1], ["pasokan", NaN], ["kadar_air", 70], ["bahan", "batu"]]) assert.equal(jalankan(alat, awal({ [k]: v }), D).tolak[0].isian, k);
});
