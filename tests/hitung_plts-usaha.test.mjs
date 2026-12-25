// PLTS atap usaha. Acuan dihitung tangan dari fixture di bawah (bukan asumsi nyata).
import test from "node:test";
import assert from "node:assert/strict";
import { hitung, bentukSurya, bentukBeban, terpakaiSetahun } from "../public/hitung/rumus/plts-usaha.js";
import { alat } from "../public/hitung/alat/plts-usaha.js";
import { buatD, nilaiAwal, jalankan } from "../public/hitung/nalar.js";

const a = (nilai) => ({ nilai, rendah: nilai, tinggi: nilai, tingkat_bukti: "hipotesis" });
const berkas = { sumber: [], asumsi: Object.fromEntries(Object.entries({
  plts_usaha_capex: 10000000, plts_usaha_om_persen: 1, plts_modul_wp: 500, plts_rugi_bayangan: 0, porsi_pinjaman: 70, bunga_bank: 10, margin_sewa: 14,
  diskon_ppa: 15, pajak_badan: 22, kenaikan_tarif: 0, diskonto: 10, tarif_b3: 1000, plts_umur: 25, plts_degradasi: 0, plts_luas_per_kwp: 6,
  plts_modul_inverter: 0.41, plts_struktur_kabel: 0.27, plts_pemasangan: 0.12, plts_inverter_ganti_tahun: 12, plts_inverter_ganti_persen: 8,
  plts_susut_pajak: 8, plts_tegangan_maks: 1100, plts_modul_voc: 49.9, plts_rasio_dc_ac: 1.2, plts_berat_atap: 15, faktor_emisi_grid_jawa_bali: 1, faktor_emisi_grid_timor: 1.5,
}).map(([k, v]) => [k, a(v)])) };
const D = buatD({ potensi_atlas: { baris: [{ kode: "32", pvout_kwh_per_kwp_tahun: 1400 }] } }, berkas);
const awal = (ubah) => nilaiAwal(alat, D, ubah).m;

test("profil 24 jam berjumlah satu dan batas terpakai", () => {
  const jml = (x) => x.reduce((s, v) => s + v, 0);
  assert.ok(Math.abs(jml(bentukSurya()) - 1) < 1e-9);
  assert.ok(Math.abs(jml(bentukBeban(60)) - 1) < 1e-9);
  // produksi kecil terpakai semua; produksi sangat besar terpakai paling banyak seluruh beban jam surya
  const m = { siang: 60, hari: 7, libur: 0 };
  assert.ok(Math.abs(terpakaiSetahun(1000, 365000, m).terpakai - 1000) < 1e-6);
  // beban 1000 kWh/hari: jam 07..16 60 per jam, jam 06 dan 17 masing-masing 400/14
  const besar = terpakaiSetahun(1e12, 365000, m).terpakai;
  assert.ok(Math.abs(besar - 365 * (600 + 800 / 14)) < 1, String(besar));
});

test("acuan: atap membatasi, 600 m2 / 6 = 100 kWp = 200 modul 500 Wp", () => {
  const h = hitung(awal({ luas: 600, pakai_bulan: 200000, daya: 2000 }), D);
  assert.equal(h.rancangan[0].jumlah, 200);
  assert.equal(h.produksi.tahunan_kwh, 140000);
  assert.equal(h.capex.total, 1e9);
  assert.equal(h.opex.total, 1e7);
  assert.ok(Math.abs(h.capex.baris[0].nilai - (1e9 * 41) / 80) < 1);
  // string: floor(1100 / (49,9 x 1,05)) = 20 modul, 200 / 20 = 10 rangkaian; inverter ceil(83,3 / 100) = 1
  assert.equal(h.rancangan[1].jumlah, 10);
  assert.equal(h.rancangan[2].jumlah, 1);
  assert.equal(h.peringatan[0].kunci, "ingat.atap");
  // beban jauh di atas produksi: semua terpakai, hemat bulanan = (140000 x 1000 - 1e7) / 12
  assert.ok(Math.abs(h.utama[0].nilai - (1.4e8 - 1e7) / 12) < 1);
  assert.ok(Math.abs(h.emisi.ton_per_tahun - 140) < 1e-6);
});

test("sewa dan PPA tanpa biaya awal; PPA membayar 85 persen tarif", () => {
  const ubah = { luas: 600, pakai_bulan: 200000, daya: 2000 };
  const ppa = hitung(awal({ ...ubah, skema: "ppa" }), D), sewa = hitung(awal({ ...ubah, skema: "sewa" }), D);
  assert.equal(ppa.capex.total, 0);
  assert.ok(Math.abs(ppa.opex.total - 140000 * 850) < 1);
  assert.equal(ppa.ukuran.balik, null);
  // cicilan sewa 1e9, 14 persen, 15 tahun = 162.808.969
  assert.ok(Math.abs(sewa.opex.total - 162808969) < 1000);
  assert.equal(sewa.nilaiSistem, 1e9);
  const biaya = sewa.grafik[1].seri[0].y;
  assert.equal(biaya[0], 200000 * 12 * 1000 * 25);
  assert.ok(biaya.slice(1).every((v) => v > 0 && v < biaya[0]));
});

test("ditolak", () => {
  assert.equal(jalankan(alat, awal({ luas: 20, modul_wp: 750, pakai_bulan: 200000 }), buatD(D.data, { ...berkas, asumsi: { ...berkas.asumsi, plts_luas_per_kwp: a(40) } })).tolak[0].kunci, "tolak.luas");
  // beban sangat kecil tetap mendapat satu modul, bukan angka nol
  assert.equal(jalankan(alat, awal({ pakai_bulan: 500, siang: 10 }), D).rancangan[0].jumlah, 1);
  for (const [k, v] of [["daya", 1], ["siang", NaN], ["golongan", "r1"], ["hari", 8]]) assert.equal(jalankan(alat, awal({ [k]: v }), D).tolak[0].isian, k);
});

test("inverter awal mengikuti ukuran sistem", () => {
  for (const [ubah, kw] of [[{ daya: 6, luas: 20 }, 5], [{ daya: 23, luas: 100, pakai_bulan: 3000 }, 15], [{ luas: 600, pakai_bulan: 200000, daya: 2000 }, 100]]) {
    const m = awal(ubah), h = hitung(m, D);
    assert.equal(m.inverter_kw, kw, JSON.stringify(ubah));
    assert.equal(h.rancangan[2].jumlah, 1);
  }
});

test("cicilan lebih besar dari hemat diperingatkan", () => {
  const ubah = { luas: 600, pakai_bulan: 200000, daya: 2000 };
  const h = hitung(awal({ ...ubah, skema: "pinjaman", tenor: 3 }), D);
  assert.ok(h.arus.ekuitas[1] < 0);
  assert.deepEqual(h.peringatan[0], { kunci: "ingat.cicilan", nilai: { kurang: Math.round(-h.arus.ekuitas[1] / 12) } });
  assert.ok(!hitung(awal(ubah), D).peringatan.some((p) => p.kunci === "ingat.cicilan"));
});

test("faktor emisi mengikuti sistem provinsi", () => {
  const ubah = { luas: 600, pakai_bulan: 200000, daya: 2000 };
  const ntt = hitung(awal({ ...ubah, prov: "53", pvout: 1400 }), D);
  assert.equal(ntt.emisi.asumsi, "faktor_emisi_grid_timor");
  assert.ok(Math.abs(ntt.emisi.ton_per_tahun - 210) < 1e-6);
});
