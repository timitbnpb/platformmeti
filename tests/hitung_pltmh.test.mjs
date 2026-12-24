// PLTMH. Angka acuan dihitung tangan dari fixture di bawah (bukan asumsi nyata).
import test from "node:test";
import assert from "node:assert/strict";
import { hitung, debitAndalan, rugiGesek, tebalPipa, pilihTurbin } from "../public/hitung/rumus/pltmh.js";
import { alat } from "../public/hitung/alat/pltmh.js";
import { buatD, nilaiAwal, jalankan } from "../public/hitung/nalar.js";

const dekat = (a, b, t = 0.005) => assert.ok(Math.abs(a - b) <= Math.abs(b) * t, `${a} != ${b}`);
const a = (nilai) => ({ nilai, rendah: nilai * 0.8, tinggi: nilai * 1.2, tingkat_bukti: "hipotesis" });
const berkas = { sumber: [], asumsi: Object.fromEntries(Object.entries({
  kurs_rp_usd: 10000, pltmh_hazen_baja: 120, pltmh_hazen_hdpe: 150, pltmh_harga_pipa_baja: 40000, pltmh_harga_pipa_hdpe: 50000,
  pltmh_tegangan_baja: 100, pltmh_tegangan_hdpe: 8, pltmh_cadangan_karat: 1.5, pltmh_faktor_hentak: 1, pltmh_kecepatan_maks: 4,
  pltmh_debit_min_pelton: 0.2, pltmh_debit_min_crossflow: 0.2, pltmh_debit_min_francis: 0.5, pltmh_debit_min_kaplan: 0.3,
  pltmh_ketersediaan: 100, pltmh_ganti_tahun: 25, pltmh_umur: 50, pltmh_sipil: 1000, pltmh_turbin: 800, pltmh_elektromekanik: 500,
  pltmh_capex: 2500, pltm_capex: 2000, pltmh_opex: 60000, pltm_opex: 50000, pltmh_opex_variabel: 0.5, pltmh_jaringan: 300000000,
  pltmh_efisiensi: 0.75, pltmh_debit_lingkungan: 10, porsi_pinjaman: 70, bunga_bank: 11, tenor_pinjaman: 10, kenaikan_tarif: 0,
  pajak_badan: 22, diskonto: 10, faktor_emisi_grid: 0.8, faktor_emisi_grid_sumatera: 0.7, bpp_nasional: 1000,
}).map(([k, v]) => [k, a(v)])) };
const data = {
  potensi_atlas: { baris: [{ kode: "13", provinsi: "Sumatera Barat" }] },
  peluang: {
    harga_patokan: { teknologi: { hidro: { tingkat: [{ kapasitas: "s.d. 1 MW", koef_1_10: 10, tahun_11_dst: 6 }, { kapasitas: ">1 MW", koef_1_10: 9, tahun_11_dst: 5 }] } } },
    baris: [{ kode: "13", faktor_lokasi: { F: 1.2 }, bpp: { nilai_rp_kwh: 1300 } }],
  },
};
const D = buatD(data, berkas);
const tetap = { debit: Array(12).fill(0.5), lingkungan: 0, head: 20, panjang: 100, diameter_mode: "manual", diameter: 0.6, jalur: 2, skema: "tunai" };
const awal = (ubah) => nilaiAwal(alat, D, { ...tetap, ...ubah }).m;

test("kurva durasi, rugi gesek, tebal pipa, pilihan turbin", () => {
  const q = [12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1];
  assert.equal(debitAndalan(q, 0), 12);
  assert.equal(debitAndalan(q, 100), 1);
  assert.equal(debitAndalan(q, 50), 6.5); // posisi 5,5 pada urutan turun: antara 7 dan 6
  // 10,67 x 100 x 0,5^1,852 / (120^1,852 x 0,6^4,87) = 0,50 m
  dekat(rugiGesek(0.5, 0.6, 100, 120), 0.5018, 0.01);
  // tekanan 0,196 MPa: 0,59 + 1,5 = 2,09 mm, kalah oleh tebal minimum (600 + 508) / 400 = 2,77 mm
  dekat(tebalPipa({ jenis: "baja", d: 0.6, head: 20, hentak: 1, tegangan: 100, karat: 1.5 }), 2.77);
  assert.equal(pilihTurbin(200, 0.2, 300), "pelton");
  assert.equal(pilihTurbin(30, 0.5, 100), "crossflow");
  assert.equal(pilihTurbin(60, 4, 2000), "francis");
  assert.equal(pilihTurbin(6, 2, 90), "kaplan");
  assert.equal(pilihTurbin(100, 18, 14000), "francis"); // head tinggi, debit besar
  assert.equal(pilihTurbin(400, 5, 16000), "pelton");
});

test("acuan: 0,5 m3/s, head 20 m, pipa 0,6 m sepanjang 100 m", () => {
  const h = hitung(awal(), D);
  // P = 9,81 x 0,5 x (20 - 0,502) x 0,75 = 71,73 kW; energi = P x 24 x 365,25 = 628.800 kWh
  dekat(h.utama[0].nilai, 71.73);
  dekat(h.produksi.tahunan_kwh, 628800);
  assert.equal(h.produksi.bulanan_kwh.length, 12);
  const b = Object.fromEntries(h.capex.baris.map((x) => [x.id, x.nilai]));
  dekat(b.sipil, 71.73 * 1000 * 10000);
  dekat(b.pipa, Math.PI * 0.60277 * 0.00277 * 100 * 7850 * 40000);
  assert.equal(b.jaringan, 600000000);
  dekat(h.capex.total, (b.sipil + b.pipa + b.turbin + b.elektromekanik + b.jaringan) * 1.1, 1e-9);
  // tarif = 10 sen x F 1,2 x 10.000 = 1.200 Rp/kWh
  const om = 60000 * 0.07173 * 10000 + 0.5 * 628.8 * 10000, laba = 628800 * 1200 - om;
  dekat(h.arus.proyek[1], laba - (laba - h.capex.total / 30) * 0.22, 0.01);
  assert.equal(h.arus.proyek.length, 31);
});

test("debit musiman: di bawah debit terkecil turbin mati, lingkungan mengurangi", () => {
  const h = hitung(awal({ debit: [2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 0.1, 0.1], andalan: 50, lingkungan: 10 }), D);
  assert.equal(h.produksi.bulanan_kwh[10], 0);
  dekat(h.rancangan[0].jumlah, 1.8);
});

test("diameter otomatis: ukuran standar dengan biaya pipa + energi hilang terkecil", () => {
  const h = hitung(awal({ diameter_mode: "otomatis" }), D);
  const d = h.rancangan.find((r) => r.id === "diameter").jumlah;
  assert.ok(d > 0.4 && d < 1.2, "diameter " + d);
  const g = h.grafik.find((x) => x.id === "pipa"), i = g.x.indexOf(d + " m");
  assert.equal(g.seri[2].y[i], Math.min(...g.seri[2].y));
});

test("jual setempat memakai BPP provinsi dan porsi terpakai", () => {
  const m = awal({ penjualan: "lokal" });
  assert.equal(m.tarif, 1300);
  const h = hitung(m, D);
  assert.equal(h.arus.proyek.length, 51);
  dekat(h.emisi.ton_per_tahun, 628800 * 0.7 * 0.0007); // faktor sistem Sumatera, bukan nasional
  assert.equal(h.emisi.asumsi, "faktor_emisi_grid_sumatera");
});

test("batas dan yang ditolak", () => {
  assert.equal(jalankan(alat, awal({ debit: Array(12).fill(0) }), D).tolak[0].kunci, "tolak.debit");
  assert.equal(jalankan(alat, awal({ diameter: 0.1 }), D).tolak[0].kunci, "tolak.gesek");
  for (const [k, v] of [["head", 1], ["panjang", NaN], ["debit", [1, 2]], ["jenis_pipa", "kayu"]]) assert.equal(jalankan(alat, awal({ [k]: v }), D).tolak[0].isian, k);
});
