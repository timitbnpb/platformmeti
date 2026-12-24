// PLTS terapung. Acuan dihitung tangan dari fixture; harga patokan dari public/data/peluang.json.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { hitung, mwpDariLuas, faktorDalam } from "../public/hitung/rumus/plts-terapung.js";
import { rantaiRugi } from "../public/hitung/rumus/plts-darat.js";
import { alat } from "../public/hitung/alat/plts-terapung.js";
import { buatD, nilaiAwal, jalankan } from "../public/hitung/nalar.js";

const peluang = JSON.parse(readFileSync(new URL("../public/data/peluang.json", import.meta.url), "utf8"));
const a = (nilai) => ({ nilai, rendah: nilai, tinggi: nilai, tingkat_bukti: "hipotesis" });
const nilai = {
  plts_terapung_genangan: 5, plts_rasio_dc_ac: 1.25, plts_modul_wp: 500, plts_rugi_kotor: 3, plts_terapung_capex: 1000, plts_terapung_opex: 9000, kurs_rp_usd: 16000,
  porsi_pinjaman: 70, bunga_bank: 10, tenor_pinjaman: 10, pajak_badan: 22, diskonto: 10, plts_luas_terapung: 10000, plts_terapung_pr: 0.9, plts_pr: 0.86,
  plts_noct: 45, plts_iradiasi_efektif: 800, plts_koef_suhu: 0.4, plts_rugi_kabel: 3, plts_efisiensi_inverter: 98, plts_puncak_iradiasi: 0.95, plts_rugi_ac: 1.5,
  plts_ketersediaan: 99, plts_umur: 25, plts_degradasi: 0.5, plts_inverter_ganti_tahun: 12, plts_inverter_ganti_persen: 8, plts_susut_pajak: 8,
  plts_modul_inverter: 0.41, plts_terapung_pelampung: 0.36, plts_biaya_dalam: 1, plts_kabel_air: 3e6, pltmh_jaringan: 4e8, plts_jaringan_150kv: 5e9,
  plts_darat_capex: 800, plts_luas_darat: 9000, plts_harga_lahan: 1e5, plts_darat_opex: 7500, plts_anker_per_mwp: 60, plts_tali_faktor: 3,
  evaporasi_waduk: 1.4, evaporasi_hemat: 60, faktor_emisi_grid_jawa_bali: 1, faktor_emisi_grid_timor: 1.5,
};
const berkas = { sumber: [], asumsi: Object.fromEntries(Object.entries(nilai).map(([k, v]) => [k, a(v)])) };
const D = buatD({ potensi_atlas: { baris: [{ kode: "32", gti_optimal_kwh_per_m2_tahun: 1800, suhu_udara_c: 25 }] }, peluang }, berkas);
const awal = (ubah) => nilaiAwal(alat, D, ubah).m;

test("ukuran dari genangan dan faktor kedalaman", () => {
  assert.equal(mwpDariLuas(500, 5, 10000), 25);
  assert.equal(faktorDalam(10, 1), 1);
  assert.equal(faktorDalam(50, 1), 1.3);
});

test("acuan 25 MWp: capex per komponen, produksi lebih tinggi dari darat", () => {
  const m = awal({ kedalaman: 30, jarak_darat: 500, jarak: 5, bayangan: 0 });
  const h = hitung(m, D), nilaiBaris = Object.fromEntries(h.capex.baris.map((b) => [b.id, b.nilai]));
  assert.equal(nilaiBaris.modul_inverter, 25000 * 410 * 16000);
  assert.ok(Math.abs(nilaiBaris.pelampung - 25000 * 360 * 1.1 * 16000) < 1);
  assert.ok(Math.abs(nilaiBaris.pemasangan - 25000 * 230 * 16000) < 1);
  assert.equal(nilaiBaris.kabel_air, 500 * 2 * 3e6); // 20 MWac = 2 sirkuit
  assert.equal(nilaiBaris.jaringan, 25e9); // 150 kV, 5 km
  const darat = rantaiRugi(m, (k) => nilai[k]).pr;
  assert.ok(Math.abs(h.produksi.tahunan_kwh - 25000 * 1800 * darat * (0.9 / 0.86)) < 1e-6);
  assert.equal(h.utama.find((u) => u.id === "air").nilai, 25 * 10000 * 1.4 * 0.6);
  assert.equal(h.rancangan.find((r) => r.id === "anker").jumlah, 1500);
  assert.equal(h.rancangan.find((r) => r.id === "tali").jumlah, 1500 * 90);
});

test("peringatan dan penolakan", () => {
  const h = hitung(awal({ genangan: 30, kedalaman: 10 }), D);
  assert.ok(h.peringatan.some((p) => p.kunci === "ingat.genangan"));
  assert.ok(h.peringatan.some((p) => p.kunci === "ingat.fluktuasi"));
  assert.equal(jalankan(alat, awal({ luas: 1, genangan: 1 }), D).tolak[0].kunci, "tolak.kecil");
  for (const [k, v] of [["genangan", 90], ["kedalaman", 0], ["luas", NaN]]) assert.equal(jalankan(alat, awal({ [k]: v }), D).tolak[0].isian, k);
});

test("faktor emisi mengikuti sistem provinsi", () => {
  const h = hitung(awal({ prov: "53", gti: 1800, suhu: 25 }), D);
  assert.equal(h.emisi.asumsi, "faktor_emisi_grid_timor");
  assert.ok(Math.abs(h.emisi.ton_per_tahun - (h.produksi.tahunan_kwh * 1.5) / 1000) < 1e-6);
});
