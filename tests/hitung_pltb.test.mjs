// PLTB. Angka acuan dihitung tangan; faktor kapasitas dicek dengan integral Simpson yang ditulis terpisah di sini.
import test from "node:test";
import assert from "node:assert/strict";
import { hitung, kecepatanHub, kerapatan, vNominal, lahanPerTurbin, jumlahTurbin } from "../public/hitung/rumus/pltb.js";
import { alat } from "../public/hitung/alat/pltb.js";
import { buatD, nilaiAwal, jalankan, kepekaan } from "../public/hitung/nalar.js";

const dekat = (a, b, t = 0.005) => assert.ok(Math.abs(a - b) <= Math.abs(b) * t, `${a} != ${b}`);
const a = (nilai) => ({ nilai, rendah: nilai * 0.9, tinggi: nilai * 1.1, tingkat_bukti: "hipotesis" });
const berkas = { sumber: [], asumsi: Object.fromEntries(Object.entries({
  kurs_rp_usd: 10000, pltb_geser_angin: 0.2, pltb_weibull_k: 2, pltb_turbin_mw: 3, pltb_rotor: 100, pltb_hub: 100, pltb_jarak: 8,
  pltb_rugi_wake: 10, pltb_ketersediaan: 100, pltb_rugi_listrik: 0, pltb_capex: 1500, pltb_opex: 40000, transmisi_biaya: 30,
  porsi_pinjaman: 70, bunga_bank: 11, tenor_pinjaman: 10, diskonto: 10, pltb_cut_in: 3, pltb_cut_out: 25, pltb_cp: 0.4,
  pltb_porsi_turbin: 65, pltb_porsi_sipil: 17, pltb_umur: 27, pltb_luas: 14000, pajak_badan: 22, faktor_emisi_grid: 0.8, faktor_emisi_grid_sulbagsel: 0.6, bpp_nasional: 1000,
}).map(([k, v]) => [k, a(v)])) };
const data = {
  potensi_atlas: { baris: [{ kode: "73", provinsi: "Sulawesi Selatan" }] },
  peluang: {
    harga_patokan: { teknologi: { bayu: { tingkat: [{ kapasitas: "s.d. 20 MW", koef_1_10: 10, tahun_11_dst: 6 }, { kapasitas: ">20 MW", koef_1_10: 9, tahun_11_dst: 5 }] } } },
    baris: [{ kode: "73", faktor_lokasi: { F: 1 }, bpp: { nilai_rp_kwh: 1100 } }],
  },
};
const D = buatD(data, berkas);
const awal = (ubah) => nilaiAwal(alat, D, { angin: 5, tinggi_ukur: 50, elevasi: 0, lahan: 200, skema: "tunai", ...ubah }).m;

test("angin hub, kerapatan, kecepatan nominal, lahan", () => {
  dekat(kecepatanHub(5, 50, 100, 0.2), 5.7435); // 5 x 2^0,2
  dekat(kerapatan(1000), 1.0880); // 1,225 x exp(-1000/8434)
  dekat(vNominal(3, 100, 0.4), 11.59); // (3e6 / (0,5 x 1,225 x 7854 x 0,4))^(1/3)
  assert.equal(lahanPerTurbin(8, 100), 32); // 800 m x 400 m
  assert.equal(jumlahTurbin(30, 3, 200, 32), 6);
  assert.equal(jumlahTurbin(8, 3, 200, 32), 2);
});

test("acuan: 6 turbin 3 MW, angin 5 m/s di 50 m", () => {
  const h = hitung(awal(), D);
  assert.equal(h.utama[0].nilai, 18);
  const v = 5 * 2 ** 0.2, c = v / (Math.sqrt(Math.PI) / 2), vr = vNominal(3, 100, 0.4); // gamma(1,5) = akar(pi)/2
  const p = (x) => (x < 3 || x >= 25 ? 0 : x >= vr ? 1 : (x ** 3 - 27) / (vr ** 3 - 27));
  const f = (x) => p(x) * (2 / c) * (x / c) * Math.exp(-((x / c) ** 2));
  const simpson = (lo, hi, n = 2000) => { const d = (hi - lo) / n; let s = f(lo) + f(hi - 1e-9); for (let i = 1; i < n; i++) s += (i % 2 ? 4 : 2) * f(lo + i * d); return (s * d) / 3; };
  const fk = (simpson(3, vr) + simpson(vr, 25)) * 0.9; // wake 10% pada jarak acuan
  dekat(h.utama[2].nilai, fk * 100, 0.01);
  dekat(h.produksi.tahunan_kwh, 18000 * 8760 * fk, 0.01);
  // 1.500 x 18.000 kW x 10.000 = 270 miliar, + transmisi 5 km x 30 miliar = 150 miliar
  dekat(h.capex.total, 420e9, 1e-9);
  assert.equal(h.opex.total, 40000 * 18 * 10000);
  dekat(h.grafik[1].seri[0].y.reduce((s, x) => s + x, 0), 8760, 0.001);
  assert.equal(h.peringatan.find((x) => x.kunci === "ingat.lahan").nilai.n, 6);
});

test("jarak rapat menambah wake, tempat tinggi mengurangi produksi", () => {
  const dasar = hitung(awal(), D).produksi.tahunan_kwh;
  assert.ok(hitung(awal({ elevasi: 2000 }), D).produksi.tahunan_kwh < dasar);
  assert.ok(hitung(awal({ jarak: 4, lahan: 50 * 6 }), D).utama[2].nilai < hitung(awal(), D).utama[2].nilai);
});

test("batas dan yang ditolak", () => {
  assert.equal(jalankan(alat, awal({ lahan: 20 }), D).tolak[0].kunci, "tolak.lahan");
  assert.equal(jalankan(alat, awal({ kapasitas: 2 }), D).tolak[0].kunci, "tolak.kapasitas");
  for (const [k, v] of [["angin", 1], ["angin", NaN], ["hub", 500], ["skema", "sewa"]]) assert.equal(jalankan(alat, awal({ [k]: v }), D).tolak[0].isian, k);
});

test("rotor terlalu besar ditolak, FK tinggi diperingatkan, emisi memakai sistem setempat", () => {
  assert.equal(jalankan(alat, awal({ turbin_mw: 1, rotor: 139 }), D).tolak[0].kunci, "tolak.rotor");
  const h = hitung(awal({ angin: 12 }), D);
  assert.ok(h.utama[2].nilai > 50 && h.peringatan.some((x) => x.kunci === "ingat.fk_tinggi"));
  dekat(h.emisi.ton_per_tahun, h.produksi.tahunan_kwh * 0.0006, 1e-9);
});

test("isian rancangan tidak ikut uji kepekaan dan skenario", () => {
  const id = kepekaan(alat, awal(), data, berkas).baris.map((b) => b.id);
  for (const k of ["turbin_mw", "rotor", "hub", "jarak", "pltb_turbin_mw", "pltb_rotor"]) assert.ok(!id.includes(k), k);
  assert.ok(id.includes("capex"));
});
