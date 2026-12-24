// Listrik desa hibrida. Kasus acuan dihitung tangan dari fixture di bawah (bukan asumsi nyata).
import test from "node:test";
import assert from "node:assert/strict";
import { hitung, bbmJam, bebanHarian, simulasiHari } from "../public/hitung/rumus/desa-mandiri.js";
import { alat } from "../public/hitung/alat/desa-mandiri.js";
import { buatD, nilaiAwal, jalankan } from "../public/hitung/nalar.js";

const a = (nilai) => ({ nilai, rendah: nilai * 0.8, tinggi: nilai * 1.2, tingkat_bukti: "hipotesis" });
const berkas = { sumber: [], asumsi: Object.fromEntries(Object.entries({
  kurs_rp_usd: 10000, baterai_dod: 85, baterai_efisiensi: 90, pltd_sfc: 0.28, desa_beban_rumah: 2, desa_beban_puncak: 0.35,
  plts_rumah_harga_kwp: 15000000, baterai_harga_kwh: 6000000, harga_solar_nonsubsidi: 25000, desa_iuran_mampu: 75000, hibah_porsi: 30,
  bunga_lunak: 5, tenor_pinjaman: 10, inflasi: 0, diskonto: 10, bess_daya: 330, pltd_capex: 910, desa_jaringan: 350000000, pltd_opex: 9120,
  pltd_opex_variabel: 7.3, plts_rumah_om_persen: 1, bess_opex: 15000, plts_umur: 27, baterai_umur: 15, bess_siklus: 7500,
  plts_inverter_ganti_tahun: 12, faktor_emisi_solar: 2.7, plts_modul_wp: 550, plts_luas_per_kwp: 6, plts_degradasi: 0.5,
}).map(([k, v]) => [k, a(v)])) };
const data = { potensi_atlas: { baris: [{ kode: "53", provinsi: "NTT", pvout_kwh_per_kwp_tahun: 1460 }] } };
const D = buatD(data, berkas);
const dasar = { surya_bulan: Array(12).fill(100), profil: "merata", produktif: 0, ukuran_surya: 100, baterai_jam: 0, diesel_kw: 10 };
const awal = (ubah = {}) => nilaiAwal(alat, D, { ...dasar, ...ubah }).m;
const dekat = (x, y, tol = 0.01) => assert.ok(Math.abs(x - y) <= tol, `${x} != ${y}`);
const nilai = (h, id) => h.utama.find((u) => u.id === id).nilai;

test("rumus pembantu", () => {
  assert.equal(bbmJam(0, 10, 0.28), 0);
  dekat(bbmJam(10, 10, 0.28), 2.8, 1e-9); // beban penuh = sfc x kW
  dekat(bebanHarian(98, 16, "malam").reduce((s, x) => s + x, 0), 114, 1e-9);
});

test("acuan tanpa baterai: 100 rumah x 2 kWh, PSH 4 jam, 50 kWp, genset 10 kW", () => {
  // Beban rata 8,333 kW. Surya 200 kWh/hari setengah sinus: pv = 26,105 x sin -> 3,407; 9,99; ... ; terpakai langsung 90,148 kWh.
  // Diesel 200 - 90,148 = 109,852 kWh dalam 14 jam. BBM = 0,28 x (0,25 x 10 x 14 + 0,75 x 109,852) = 32,87 liter/hari.
  // Diesel saja: genset 35 kW, batas bawah 10,5 kW: 0,28 x (8,75 + 7,875) x 24 = 111,72 liter/hari.
  const h = hitung(awal(), D);
  assert.equal(h.rancangan[0].jumlah, 50);
  dekat(nilai(h, "ebt"), 45.074, 0.01);
  assert.equal(nilai(h, "padam"), 0);
  dekat(h.grafik[2].seri[0].y[0], 111.72 * 365, 0.5);
  dekat(h.grafik[2].seri[0].y[1], 32.869 * 365, 1);
  // capex: 50 x 15 jt + 3 km x 350 jt, genset sudah ada
  assert.equal(h.capex.total, 750000000 + 1050000000);
});

test("acuan tanpa genset: semua kekurangan jadi padam", () => {
  const h = hitung(awal({ diesel_kw: 0 }), D);
  assert.equal(nilai(h, "padam"), 14 * 365);
  dekat(h.produksi.tahunan_kwh, 90.148 * 365, 1);
  assert.ok(h.peringatan.some((p) => p.kunci === "ingat.padam"));
});

test("acuan baterai besar: diesel nol, ukuran baterai = jam x beban / kedalaman pakai", () => {
  // 24 jam x 200/24 = 200 kWh terpakai; 200 / 0,85 = 235,3 -> 236 kWh
  const h = hitung(awal({ baterai_jam: 24, ukuran_surya: 150 }), D);
  assert.equal(h.rancangan.find((r) => r.id === "baterai").jumlah, 236);
  assert.equal(nilai(h, "padam"), 0);
  assert.equal(h.grafik[2].seri[0].y[1], 0);
  dekat(nilai(h, "ebt"), 100, 1e-6);
});

test("kekekalan energi per jam dan isi baterai tidak membuat energi", () => {
  const jam = simulasiHari({ pv: Array(24).fill(0).map((_, h) => (h >= 8 && h < 16 ? 30 : 0)), beban: Array(24).fill(8), pakai: 50, eff: 0.81, pcs: 30, genset: 0, sfc: 0.28 });
  for (const j of jam) dekat(j.langsung + j.lepas + j.diesel + j.padam, j.beban, 1e-9);
  // 16 jam malam butuh 128 kWh, baterai 50 kWh x akar(0,81) = 45 kWh keluar
  dekat(jam.reduce((s, j) => s + j.lepas, 0), 45, 1e-6);
});

test("iuran impas: membayar persis sebesar itu membuat NPV nol", () => {
  const h = hitung(awal({ dasar: "iuran", hibah: 30 }), D);
  const z = hitung(awal({ dasar: "iuran", hibah: 30, iuran: nilai(h, "iuran_impas") }), D);
  dekat(z.ukuran.npv, 0, 100);
});

test("ditolak: di luar rentang dan pilihan tak dikenal", () => {
  for (const [k, v] of [["rumah", 0], ["beban_rumah", -1], ["baterai_jam", 100], ["profil", "siang"], ["surya_bulan", [1, 2]]]) assert.equal(jalankan(alat, awal({ [k]: v }), D).tolak[0].isian, k);
});

test("energi genset yang lewat baterai tidak dihitung sebagai surya", () => {
  const h = hitung(awal({ ukuran_surya: 10, baterai_jam: 14 }), D);
  assert.ok(nilai(h, "ebt") <= 100 * (5 * 1460) / 73000 + 1e-6, String(nilai(h, "ebt")));
  const [langsung, lepas] = h.grafik[1].seri.map((s) => s.y.reduce((a, b) => a + b, 0));
  dekat((100 * (langsung + lepas)) / 73000, nilai(h, "ebt"), 1e-6);
});

test("genset hibrida yang lebih besar tidak membuat acuan diesel lebih boros", () => {
  const acuan = (kw) => hitung(awal({ diesel_kw: kw }), D).grafik[2].seri[0].y[0];
  assert.equal(acuan(5000), acuan(10));
});

test("susut modul menaikkan solar tahun-tahun akhir", () => {
  const h = hitung(awal({ naik_bbm: 0, baterai_jam: 14, ukuran_surya: 120, porsi_utang: 0 }), D);
  const tanpa = hitung(awal({ naik_bbm: 0, baterai_jam: 14, ukuran_surya: 120 }), buatD(data, { ...berkas, asumsi: { ...berkas.asumsi, plts_degradasi: a(0) } }));
  assert.ok(h.arus.proyek[27] < tanpa.arus.proyek[27]);
  dekat(h.arus.proyek[1], tanpa.arus.proyek[1], 1e-6);
});

test("nilai awal: dasar iuran, genset sebesar puncak simulasi, asumsi acuan ditulis", () => {
  const { m } = nilaiAwal(alat, D, { rumah: 2000, beban_rumah: 5, produktif: 500 });
  assert.equal(m.dasar, "iuran");
  assert.equal(m.diesel_kw, Math.ceil(Math.max(...bebanHarian(10000, 500, "malam"))));
  const kunci = hitung(m, D).peringatan.map((p) => p.kunci);
  assert.ok(kunci.includes("ingat.acuan") && kunci.includes("ingat.produktif"));
});
