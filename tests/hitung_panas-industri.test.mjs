// Panas industri. Angka acuan dihitung tangan dari fixture di bawah (bukan asumsi nyata).
import test from "node:test";
import assert from "node:assert/strict";
import { hitung, entalpiUap, kebutuhanPanas, copPompaKalor, efisiensiKolektor } from "../public/hitung/rumus/panas-industri.js";
import { alat } from "../public/hitung/alat/panas-industri.js";
import { buatD, nilaiAwal, jalankan } from "../public/hitung/nalar.js";

const dekat = (a, b, t = 0.001) => assert.ok(Math.abs(a - b) <= Math.abs(b) * t, `${a} != ${b}`);
const a = (nilai) => ({ nilai, rendah: nilai * 0.8, tinggi: nilai * 1.2, tingkat_bukti: "hipotesis" });
const bangunD = (data, nilai) => buatD(data, { sumber: [], asumsi: Object.fromEntries(Object.entries(nilai).map(([k, v]) => [k, a(v)])) });
const D = bangunD({ potensi_atlas: { baris: [{ kode: "32", ghi_kwh_per_m2_tahun: 1700, suhu_udara_c: 26 }] } }, {
  kurs_rp_usd: 10000, kurs_rp_eur: 20000, harga_gas_industri: 7, harga_batubara_industri: 90, harga_biomassa: 700000, tarif_i3: 1100, bunga_bank: 11, diskonto: 10,
  boiler_gas_efisiensi: 0.88, boiler_batubara_efisiensi: 0.78, nilai_kalor_batubara: 21, faktor_emisi_gas: 50, faktor_emisi_batubara: 92, faktor_emisi_grid_jawa_bali: 1,
  pompa_kalor_suhu_maks: 160, pompa_kalor_fraksi_carnot: 0.5, pompa_kalor_capex: 1.5, pompa_kalor_uap_tambahan: 0.2, pompa_kalor_om: 2, pompa_kalor_umur: 20,
  kolektor_eta0_datar: 0.75, kolektor_a1_datar: 4, kolektor_eta0_tabung: 0.62, kolektor_a1_tabung: 1.8, kolektor_iradiasi_kerja: 600, kolektor_rugi_sistem: 20,
  kolektor_surya_capex: 400, kolektor_surya_opex: 4, kolektor_umur: 25, kolektor_faktor_lahan: 2, tandon_panas_l_m2: 60, tandon_panas_harga: 5000000,
  lhv_cangkang_sawit: 15, boiler_margin: 1.15, boiler_biomassa_efisiensi: 0.8, boiler_biomassa_capex: 4000000, boiler_biomassa_om: 4, boiler_biomassa_umur: 20,
  angkut_biomassa: 2500, biomassa_stok_hari: 14, biomassa_densitas: 450, gudang_harga: 750000, truk_muatan: 8, panas_kontingensi: 10, porsi_pinjaman: 70, pajak_badan: 22,
});
const awal = (ubah) => nilaiAwal(alat, D, { rugi: 0, ...ubah }).m;

test("entalpi uap dekat tabel, kebutuhan panas, COP, dan kolektor", () => {
  // tabel uap jenuh: 2676 (100 C), 2746 (150 C), 2793 (200 C) kJ/kg
  dekat(entalpiUap(100), 2676, 0.002);
  dekat(entalpiUap(150), 2746, 0.002);
  dekat(entalpiUap(200), 2793, 0.002);
  // 100 m3/hari, 30 ke 80 C: 30.000 t x 209,3 kJ / 3600 = 1.744.167 kWh; 6.250 kg/jam x 209,3 / 3600 = 363,4 kW
  const q = kebutuhanPanas(awal());
  dekat(q.kwh, 1744166.7);
  dekat(q.puncak, 363.37);
  // 0,5 x 358,15 / 60 = 2,985
  dekat(copPompaKalor(80, 30, 0.5), 2.9846);
  dekat(efisiensiKolektor({ eta0: 0.75, a1: 4 }, 55, 26, 600), 0.55667);
});

test("acuan: boiler biomassa mengganti gas", () => {
  const h = hitung(awal(), D);
  // ton = 1.744.167 / 0,8 / (15 x 277,78) = 523,25; harga tiba 700.000 + 50 x 2.500 = 825.000
  dekat(h.rancangan.find((r) => r.id === "bahan").jumlah, 523.25);
  dekat(h.opex.baris[0].nilai, 523.25 * 825000);
  // gas lama: 1.744.167 / 0,88 / 293,071 = 6.762,9 MMBTU x USD 7 x Rp10.000 = 473,4 juta
  dekat(h.rancangan.find((r) => r.id === "gas_lama").jumlah, 6762.9);
  dekat(h.utama[0].nilai, 6762.9 * 70000 - h.opex.total);
  dekat(h.capex.baris[0].nilai, 363.37 * 1.15 * 4000000);
  dekat(h.emisi.ton_per_tahun, (1744166.7 / 0.88) * 0.0036 * 0.05);
  assert.equal(h.grafik[0].x.length, 4);
});

test("surya dan pompa kalor", () => {
  const s = hitung(awal({ tek: "surya" }), D);
  // hasil 1700 x 0,5567 x 0,8 = 757,07 kWh/m2; luas = 40% x 1.744.167 / 757,07 = 921,5 m2
  dekat(s.rancangan.find((r) => r.id === "kolektor").jumlah, 921.5);
  assert.equal(s.rancangan.find((r) => r.id === "kolektor").nilai, "kolektor.datar");
  const p = hitung(awal({ tek: "pompa" }), D);
  dekat(p.opex.baris[0].nilai, (1744166.7 / 2.9846) * 1100);
  assert.ok(p.emisi.ton_per_tahun < 0 && p.peringatan.some((x) => x.kunci === "ingat.emisi_naik"));
});

test("batas dan penolakan", () => {
  assert.equal(jalankan(alat, awal({ suhu_pakai: 40, suhu_masuk: 40 }), D).tolak[0].kunci, "tolak.suhu");
  assert.equal(jalankan(alat, awal({ jenis: "uap", suhu_pakai: 90 }), D).tolak[0].kunci, "tolak.uap");
  assert.equal(jalankan(alat, awal({ tek: "pompa", jenis: "uap", suhu_pakai: 180 }), D).tolak[0].kunci, "tolak.pompa");
  assert.equal(jalankan(alat, awal({ tek: "surya", jenis: "uap", suhu_pakai: 200 }), D).tolak[0].kunci, "tolak.surya");
  assert.equal(jalankan(alat, awal({ air_m3: -1 }), D).tolak[0].isian, "air_m3");
  // suhu di atas batas pompa kalor: pompa hilang dari banding, biomassa tetap dihitung
  assert.deepEqual(hitung(awal({ jenis: "uap", suhu_pakai: 180 }), D).grafik[0].x, ["banding.lama", "banding.surya", "banding.biomassa"]);
});

test("rugi diperingatkan walau hemat bahan bakar positif, dan hanya satu angka biaya panas", () => {
  const h = hitung(awal({ tek: "surya" }), D);
  assert.ok(h.utama[0].nilai > 0 && h.ukuran.npv < 0);
  assert.ok(h.peringatan.some((x) => x.kunci === "ingat.rugi"));
  const n = hitung(awal({ harga_biomassa: 100000, jarak: 0, naik: 10 }), D);
  assert.ok(n.ukuran.npv > 0 && !n.peringatan.some((x) => x.kunci === "ingat.rugi"));
  assert.equal(n.ukuran.lcoe, null);
});
