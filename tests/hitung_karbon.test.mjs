// Karbon dan REC. Kasus acuan dihitung tangan dari fixture di bawah (bukan asumsi nyata).
import test from "node:test";
import assert from "node:assert/strict";
import { hitung, sistemProv } from "../public/hitung/rumus/karbon.js";
import { alat } from "../public/hitung/alat/karbon.js";
import { buatD, nilaiAwal, jalankan } from "../public/hitung/nalar.js";

const a = (nilai) => ({ nilai, rendah: nilai, tinggi: nilai, tingkat_bukti: "hipotesis" });
const D = buatD({ potensi_atlas: { baris: [] } }, { sumber: [], asumsi: Object.fromEntries(Object.entries({
  plts_degradasi: 0, faktor_emisi_grid_jawa_bali: 1, karbon_periode_verifikasi: 2, karbon_buffer: 0, karbon_biaya_tinjau_awal: 1000,
  karbon_biaya_registrasi: 2000, karbon_biaya_akun: 1000, karbon_biaya_verifikator: 10000, karbon_biaya_kinerja: 2000,
  karbon_biaya_terbit: 0.25, karbon_biaya_dokumen: 20000, harga_karbon_idx: 80000, rec_harga: 35000, kurs_rp_usd: 16000, pajak_badan: 0, diskonto: 0,
  pltd_sfc: 0.28, faktor_emisi_solar: 2.7, pajak_karbon_min: 30,
}).map(([k, v]) => [k, a(v)])) });
const awal = (ubah) => nilaiAwal(alat, D, { periode: 4, dokumen: 7000, ...ubah }).m;
const dekat = (x, y) => assert.ok(Math.abs(x - y) < 1e-6 * Math.max(1, Math.abs(y)), `${x} != ${y}`);

test("acuan kredit: 5 GWh, faktor 1, 4 tahun, verifikasi tiap 2 tahun", () => {
  const h = hitung(awal({}), D);
  // ton = 5000 per tahun; 20.000 kredit; pendapatan 20.000 x 80.000 = 1.600 juta
  assert.equal(h.utama[0].nilai, 5000);
  // persiapan (7000+1000+2000) USD x 16.000 = 160 juta
  assert.equal(h.capex.total, 160e6);
  // akun 4 x 16 jt + audit 2 x 12.000 USD = 384 jt + terbit 20.000 x 0,25 USD = 80 jt
  dekat(h.arus.kumulatif.at(-1), 1600e6 - 160e6 - 64e6 - 384e6 - 80e6);
  dekat(h.ukuran.npv, 912e6);
  dekat(h.utama[3].nilai, (160e6 + 528e6) / 20000);
  assert.equal(h.arus.proyek[1] < 0, true); // belum ada kredit terbit di tahun 1
});

test("acuan REC dan genset diesel", () => {
  const r = hitung(awal({ skema: "rec", rec_daftar: 2000, rec_terbit: 2000 }), D);
  dekat(r.arus.kumulatif.at(-1), 4 * 5000 * (35000 - 2000) - 2000 * 16000);
  const d = hitung(awal({ dasar: "diesel" }), D);
  dekat(d.utama[0].nilai, 5000 * 0.28 * 2.7); // 3.780 t
});

test("batas: proyek kecil rugi, cadangan mengurangi kredit, sistem per provinsi", () => {
  const kecil = hitung(awal({ produksi: 1000 }), D);
  assert.ok(kecil.ukuran.npv < 0 && kecil.peringatan.some((p) => p.kunci === "ingat.rugi"));
  dekat(hitung(awal({ buffer: 20 }), D).rancangan[1].jumlah, 16000);
  assert.equal(sistemProv("11"), "sumatera");
  assert.equal(sistemProv("53"), "timor");
});

test("ditolak", () => {
  for (const [k, v] of [["produksi", 0], ["harga_karbon", NaN], ["periode", 30], ["skema", "lain"], ["faktor", 2]]) assert.equal(jalankan(alat, awal({ [k]: v }), D).tolak[0].isian, k);
});
