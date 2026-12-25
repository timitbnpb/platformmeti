// Rencana energi daerah. Kasus acuan dihitung tangan dari fixture: beban 10.000 GWh tetap, tanpa susut, porsi awal 10%,
// target 30% pada 2036 (10 tahun bangun) = 2.000 GWh baru, surya faktor kapasitas 16% = 1.426,94 MW.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { hitung, bebanDasar, ebtAwal } from "../public/hitung/rumus/bauran-daerah.js";
import { alat } from "../public/hitung/alat/bauran-daerah.js";
import { buatD, nilaiAwal, jalankan } from "../public/hitung/nalar.js";

const J = (f) => JSON.parse(readFileSync(new URL("../public/data/" + f, import.meta.url), "utf8"));
const data = Object.fromEntries([...alat.data, "potensi_atlas"].map((n) => [n, J(n + ".json")]));
const a = (nilai) => ({ nilai, rendah: nilai, tinggi: nilai, tingkat_bukti: "hipotesis" });
const D = buatD(data, { sumber: [], asumsi: Object.fromEntries(Object.entries({
  beban_tumbuh: 0, rugi_jaringan: 0, pltb_faktor_kapasitas: 0.27, kurs_rp_usd: 10000, bpp_nasional: 1000, diskonto: 0,
  pltmh_faktor_kapasitas: 0.5, pltp_faktor_kapasitas: 0.8, plts_darat_capex: 800, plts_darat_opex: 0, tenaga_kerja_plts: 10,
  faktor_emisi_grid_jawa_bali: 1, plts_luas_darat: 10000, pltm_capex: 2500, pltm_opex: 0, tenaga_kerja_hidro: 10, transmisi_biaya: 30,
  bess_daya: 100, bess_energi: 200, bess_proyek_lain: 0, bess_opex: 0, baterai_umur: 15,
}).map(([k, v]) => [k, a(v)])) });
const awal = (ubah) => nilaiAwal(alat, D, {
  beban: 10000, ebt_awal: 10, target: 30, tahun_akhir: 2036, porsi_surya: 100, porsi_hidro: 0, porsi_bumi: 0, porsi_bayu: 0, porsi_bio: 0,
  cf_surya: 16, baterai: 0, transmisi: 0, nilai_listrik: 1000, ...ubah,
}).m;
const dekat = (x, y) => assert.ok(Math.abs(x - y) < 1e-6 * Math.max(1, Math.abs(y)), `${x} != ${y}`);

test("acuan: 2.000 GWh surya baru", () => {
  const h = hitung(awal({}), D), mw = 2000e3 / (8760 * 0.16), capex = mw * 1000 * 800 * 10000;
  dekat(h.utama[0].nilai, mw);
  dekat(h.utama[1].nilai, capex);
  dekat(h.utama[3].nilai, mw * 10);
  dekat(h.emisi.ton_per_tahun, 2e6);
  dekat(h.rancangan.find((r) => r.id === "lahan").jumlah, mw);
  // arus: 10 tahap capex; energi naik rata 1..10 (jumlah 5,5 tahun penuh) lalu 20 tahun penuh
  const manfaat = 2000e6 * 1000 * (5.5 + 20);
  dekat(h.arus.kumulatif.at(-1), manfaat - capex);
  dekat(h.ukuran.roi, (manfaat - capex) / capex);
  assert.equal(h.arus.kumulatif.length, 31);
  dekat(h.grafik[0].seri[0].y.at(-1), 3000);
});

test("campuran dua teknologi dibagi menurut bobot", () => {
  const h = hitung(awal({ porsi_surya: 30, porsi_hidro: 10 }), D);
  dekat(h.rancangan.find((r) => r.id === "hidro").jumlah, 500e3 / (8760 * 0.5));
  dekat(h.capex.total, h.capex.baris.reduce((s, b) => s + b.nilai, 0));
});

test("data repo: beban gabungan dibagi dan semua provinsi punya nilai awal", () => {
  const kaltim = bebanDasar("64", data), kaltara = bebanDasar("65", data);
  assert.ok(kaltim.dibagi && kaltara.dibagi);
  dekat(kaltim.gwh + kaltara.gwh, data.statistik_pln.wilayah_pln.find((w) => w.id === "kaltimtara").penjualan_gwh);
  // Jateng dan DIY punya angka resmi sendiri; jumlahnya tetap sama dengan wilayah PLN gabungannya
  const jateng = bebanDasar("33", data), jogja = bebanDasar("34", data);
  assert.ok(!jateng.dibagi && !jogja.dibagi);
  assert.ok(Math.abs(jateng.gwh + jogja.gwh - data.statistik_pln.wilayah_pln.find((w) => w.id === "jateng-diy").penjualan_gwh) < 0.1);
  for (const p of data.potensi_atlas.baris) {
    assert.ok(bebanDasar(p.kode, data).gwh > 100, p.provinsi);
    const e = ebtAwal(p.kode, data);
    assert.ok(e >= 0 && e <= 100, p.provinsi);
  }
});

test("ditolak: target sudah tercapai, porsi nol, di luar rentang", () => {
  assert.equal(jalankan(alat, awal({ target: 5 }), D).tolak[0].kunci, "tolak.target");
  assert.equal(jalankan(alat, awal({ porsi_surya: 0 }), D).tolak[0].kunci, "tolak.porsi");
  for (const [k, v] of [["beban", 0], ["tumbuh", 20], ["tahun_akhir", 2027], ["cf_surya", NaN]]) assert.equal(jalankan(alat, awal({ [k]: v }), D).tolak[0].isian, k);
});

test("bagian energi baterai diganti tiap tahap setelah 15 tahun", () => {
  const h = hitung(awal({ baterai: 25, baterai_jam: 4 }), D), tanpa = hitung(awal({}), D);
  const mwh = (2000e3 / (8760 * 0.16)) * 0.25 * 4, energi = mwh * 200 * 1000 * 10000;
  // 10 tahap dipasang tahun 0..9, diganti tahun 15..24, semuanya di dalam 30 tahun
  dekat(tanpa.arus.kumulatif.at(-1) - h.arus.kumulatif.at(-1), h.capex.total - tanpa.capex.total + energi);
  dekat(h.arus.proyek[14] - h.arus.proyek[15], energi / 10);
  dekat(h.arus.proyek[25] - h.arus.proyek[24], energi / 10);
});
