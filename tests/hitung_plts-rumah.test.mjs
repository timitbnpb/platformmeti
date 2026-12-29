// PLTS atap rumah. Kasus acuan dihitung tangan dari fixture di bawah (bukan asumsi nyata).
import test from "node:test";
import assert from "node:assert/strict";
import { hitung, faktorArah, jumlahModul } from "../public/hitung/rumus/plts-rumah.js";
import { alat } from "../public/hitung/alat/plts-rumah.js";
import { buatD, nilaiAwal, jalankan, batasLayak, kepekaan, keAlamat, dariAlamat } from "../public/hitung/nalar.js";

const a = (nilai) => ({ nilai, rendah: nilai * 0.8, tinggi: nilai * 1.2, tingkat_bukti: "hipotesis" });
const berkas = { sumber: [], asumsi: Object.fromEntries(Object.entries({
  plts_rumah_harga_kwp: 15000000, plts_rumah_om_persen: 1, plts_rumah_pakai_sendiri: 70, plts_rumah_porsi_siang: 100, plts_degradasi: 0.5, plts_umur: 25,
  plts_inverter_ganti_tahun: 12, plts_inverter_ganti_persen: 8, plts_luas_per_kwp: 6, plts_rasio_dc_ac: 1.2,
  plts_rugi_arah_timur_barat: 3, plts_rugi_arah_belakang: 6, tarif_r1_rumah: 1445, tarif_r2: 1700, tarif_r3: 1700, kenaikan_tarif: 0, diskonto_rumah: 8,
  bunga_bank: 11, faktor_emisi_grid_jawa_bali: 0.8, baterai_harga_kwh: 7000000, baterai_dod: 80, baterai_efisiensi: 90, baterai_umur: 10,
}).map(([k, v]) => [k, a(v)])) };
const data = {
  potensi_atlas: { baris: [{ kode: "32", provinsi: "Jawa Barat", titik: { lat: -6.9 }, pvout_kwh_per_kwp_tahun: 1400 }] },
};
const D = buatD(data, berkas);
const awal = (ubah) => nilaiAwal(alat, D, { bayangan: 0, miring: 15, ...ubah }).m;

test("arah atap dan jumlah modul", () => {
  const rugi = { timurBarat: 3, belakang: 6 };
  assert.equal(faktorArah("utara", 15, -6, rugi), 1);
  assert.equal(faktorArah("selatan", 15, -6, rugi), 0.94);
  assert.equal(faktorArah("selatan", 30, 4, rugi), 1);
  assert.equal(faktorArah("timur", 30, -6, rugi), 0.94);
  assert.equal(jumlahModul(2.2, 3.5, 550), 4);
  assert.equal(jumlahModul(9, 3.5, 550), 6);
  assert.equal(jumlahModul(9, 0.5, 550), 0);
});

test("acuan: tagihan Rp1.700.000, tarif 1.700, PVOUT 1.400", () => {
  // kebutuhan 12.000 kWh; ideal 12000 / (1400 x 0,7) = 12,24 kWp; dibatasi atap 21 m2 / 6 = 3,5 kWp: floor(3500/550) = 6 modul = 3,3 kWp
  const h = hitung(awal({ tagihan: 1700000, luas: 21 }), D);
  assert.equal(h.rancangan[0].jumlah, 6);
  assert.ok(Math.abs(h.produksi.tahunan_kwh - 4620) < 1e-9);
  assert.equal(h.capex.total, 49500000);
  assert.equal(h.opex.total, 495000);
  assert.ok(Math.abs(h.utama[0].nilai - (3234 * 1700) / 12) < 1e-6); // 4620 x 70% x 1700 / 12
  assert.equal(h.peringatan[0].kunci, "ingat.atap");
  assert.ok(Math.abs(h.emisi.ton_per_tahun - 3234 * 0.0008) < 1e-9);
  assert.equal(h.arus.proyek.length, 26);
});

test("baterai menambah listrik terpakai dan biaya", () => {
  const dasar = hitung(awal({ tagihan: 1700000 }), D), b = hitung(awal({ tagihan: 1700000, baterai: true }), D);
  assert.equal(b.capex.total, dasar.capex.total + 5 * 7000000);
  assert.ok(b.utama[0].nilai > dasar.utama[0].nilai);
});

test("ditolak: atap sempit, di luar rentang, pilihan tak dikenal", () => {
  assert.equal(jalankan(alat, awal({ luas: 3 }), D).tolak[0].kunci, "tolak.luas");
  for (const [k, v] of [["luas", -1], ["tagihan", NaN], ["bayangan", 61], ["arah", "atas"]]) assert.equal(jalankan(alat, awal({ [k]: v }), D).tolak[0].isian, k);
});

test("daya kecil memakai tarif R-1; batas layak, kepekaan, dan tautan", () => {
  assert.equal(awal({ daya: 1300 }).tarif, 1445);
  // prabayar: tanpa rekening minimum, sehingga susut modul tetap memengaruhi hemat pada pemakaian sekecil ini
  const m = awal({ tagihan: 500000, prabayar: true });
  const b = batasLayak(alat, m, data, berkas, "harga_kwp");
  assert.equal(b.arah, "bawah");
  assert.ok(Math.abs(jalankan(alat, { ...m, harga_kwp: b.nilai }, D).ukuran.npv) < 1);
  const p = kepekaan(alat, m, data, berkas);
  assert.ok(p.baris.some((x) => x.id === "harga_kwp") && p.baris.some((x) => x.id === "plts_degradasi"));
  assert.ok(p.skenario.buruk.ukuran.npv < p.skenario.tengah.ukuran.npv && p.skenario.tengah.ukuran.npv < p.skenario.baik.ukuran.npv);
  const u = { prov: "32", tagihan: 500000, baterai: true };
  assert.deepEqual(dariAlamat(alat, keAlamat(u)), u);
});

test("tanpa ekspor: hemat dibatasi pemakaian siang dan ukuran mengikutinya", () => {
  const penuh = hitung(awal({ tagihan: 1000000 }), D), siang = hitung(awal({ tagihan: 1000000, siang: 40 }), D);
  assert.ok(Math.abs(siang.utama[0].nilai - 400000) < 1e-6, String(siang.utama[0].nilai));
  assert.ok(siang.utama[1].nilai < penuh.utama[1].nilai);
  assert.equal(jalankan(alat, awal({ siang: 0 }), D).tolak[0].isian, "siang");
});
