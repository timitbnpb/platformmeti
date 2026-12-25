// Pompa air surya. Acuan dihitung tangan; Hazen-Williams satuan SI: hf = 10,67 L Q^1,852 / (C^1,852 D^4,87).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { hitung, kebutuhanAir, pilihDiameter, gesek, energiHidrolik } from "../public/hitung/rumus/pompa-surya.js";
import { alat } from "../public/hitung/alat/pompa-surya.js";
import { buatD, nilaiAwal, jalankan } from "../public/hitung/nalar.js";

const a = (nilai) => ({ nilai, rendah: nilai, tinggi: nilai, tingkat_bukti: "hipotesis" });
const berkas = { sumber: [], asumsi: Object.fromEntries(Object.entries({
  pompa_air_orang: 100, pompa_air_irigasi: 50, plts_modul_wp: 500, pompa_surya_capex: 18000000, pompa_tandon_biaya: 1500000, pompa_surya_opex: 1.5,
  harga_solar_nonsubsidi: 20000, harga_solar_subsidi: 6800, inflasi: 0, hibah_porsi: 50, porsi_pinjaman: 70, bunga_kur: 6, diskonto: 10, pompa_hazen_c: 140, pompa_efisiensi: 0.5,
  plts_pr: 0.8, pompa_pipa_biaya: 1500, pompa_solar_sfc: 0.4, pompa_solar_capex: 4000000, pompa_solar_om: 5, plts_umur: 25, pompa_ganti_tahun: 8,
  pompa_ganti_persen: 20, faktor_emisi_solar: 2.7,
}).map(([k, v]) => [k, a(v)])) };
const D = buatD({ potensi_atlas: { baris: [{ kode: "53", gti_optimal_kwh_per_m2_tahun: 1825 }] } }, berkas);
const awal = (ubah) => nilaiAwal(alat, D, ubah).m;

test("rumus dasar", () => {
  assert.equal(kebutuhanAir({ pakai: "rumah", orang: 300, liter: 100 }), 30);
  assert.equal(kebutuhanAir({ pakai: "irigasi", hektar: 5, air_ha: 50 }), 250);
  assert.equal(pilihDiameter(0.001667), 40); // 32 mm: 2,07 m/s; 40 mm: 1,33 m/s
  // L 100 m, Q 0,002 m3/s, D 50 mm, C 140: 10,67 x 100 x 1,003e-5 / (9434 x 4,61e-7) = 2,46 m
  assert.ok(Math.abs(gesek(100, 0.002, 0.05, 140) - 2.46) < 0.02);
  assert.ok(Math.abs(energiHidrolik(100, 36) - 9.81) < 1e-9);
});

test("acuan: 30 m3/hari, 5 jam surya, head 28 m + gesek", () => {
  const h = hitung(awal({}), D);
  const q = 30 / (5 * 3600), hf = 1.1 * gesek(200, q, 0.04, 140), head = 28 + hf, listrik = energiHidrolik(30, head) / 0.5;
  assert.equal(h.rancangan.find((r) => r.id === "pipa").nilai, "40 mm");
  const modul = Math.ceil(((listrik / 5 / 0.8) * 1000) / 500);
  assert.equal(h.rancangan.find((r) => r.id === "modul").jumlah, modul);
  assert.equal(h.capex.total, (modul / 2) * 18e6 + 30 * 1.5e6 + 200 * 40 * 1500);
  assert.ok(Math.abs(h.utama.find((u) => u.id === "solar").nilai - listrik * 365 * 0.4) < 1e-6);
  assert.equal(h.grafik[1].seri[0].y.length, 26);
  // hibah memperbesar NPV (hibah dari capex penuh, bisa melebihi selisih modal sehingga IRR tidak terdefinisi)
  assert.ok(hitung(awal({ skema: "hibah" }), D).ukuran.npv > h.ukuran.npv);
});

test("sumber air kurang dan di luar rentang ditolak", () => {
  const t = jalankan(alat, awal({ debit_sumur: 1 }), D).tolak[0];
  assert.equal(t.kunci, "tolak.debit");
  assert.equal(t.param.perlu, 1.67);
  for (const [k, v] of [["statis", 0], ["orang", NaN], ["pakai", "industri"]]) assert.equal(jalankan(alat, awal({ [k]: v }), D).tolak[0].isian, k);
});

test("ukuran uang memakai selisih modal terhadap pompa solar, sejalan dengan grafik biaya", () => {
  const m = awal({}), h = hitung(m, D);
  const [surya, diesel] = h.grafik[1].seri.map((s) => s.y);
  assert.ok(Math.abs(-h.arus.ekuitas[0] - (surya[0] - diesel[0]) * 1e6) < 1);
  h.arus.kumulatif.forEach((k, y) => assert.ok(Math.abs(k - (diesel[y] - surya[y]) * 1e6) < 1, "tahun " + y));
  // pipa dibutuhkan kedua pilihan: hanya head yang berubah, tandon dan pipa tidak masuk modal selisih
  const mesin = h.capex.total + h.arus.ekuitas[0];
  const bedaTandon = hitung(awal({ harga_tandon: 6000000 }), D);
  assert.ok(Math.abs(bedaTandon.arus.ekuitas[0] - h.arus.ekuitas[0]) < 1, String(mesin));
  assert.equal(bedaTandon.ukuran.lcoe, h.ukuran.lcoe);
  // hibah dan pinjaman dihitung dari capex penuh
  const hibah = hitung(awal({ skema: "hibah" }), D);
  assert.ok(Math.abs(hibah.arus.ekuitas[0] - h.arus.ekuitas[0] - h.capex.total / 2) < 1);
  // hibah melebihi selisih modal: tidak ada modal untuk dibalikkan, angka tetap terhingga
  const penuh = hitung(awal({ skema: "hibah", hibah: 100 }), D);
  assert.deepEqual([penuh.ukuran.roi, penuh.ukuran.irr, penuh.ukuran.balik], [null, null, null]);
  assert.ok(penuh.arus.ekuitas[0] > 0 && Number.isFinite(penuh.ukuran.npv));
});

test("jenis solar menentukan harga awal; irigasi awal diterima di semua provinsi", () => {
  assert.equal(awal({}).harga_solar, 20000);
  assert.equal(awal({ jenis_solar: "subsidi" }).harga_solar, 6800);
  const atlas = JSON.parse(readFileSync(new URL("../public/data/potensi_atlas.json", import.meta.url), "utf8"));
  const Dn = buatD({ potensi_atlas: atlas }, berkas);
  for (const { kode } of atlas.baris) assert.deepEqual(jalankan(alat, nilaiAwal(alat, Dn, { prov: kode, pakai: "irigasi" }).m, Dn).tolak, [], kode);
});
