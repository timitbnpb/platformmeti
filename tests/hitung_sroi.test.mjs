// SROI. Kasus acuan dihitung tangan (juta Rp per tahun): solar 300 x 90% = 270; usaha 180 x 50% = 90; waktu 100 x 50% = 50;
// emisi 3,216 x 90% = 2,8944; jumlah 412,8944. Anuitas 10 tahun 10% = 6,1445671. Dampak 2.537,06; biaya 1.500 + 50 x 6,1445671 = 1.807,23; SROI 1,4038.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { hitung, dampak } from "../public/hitung/rumus/sroi.js";
import { alat } from "../public/hitung/alat/sroi.js";
import { buatD, nilaiAwal, jalankan, kepekaan } from "../public/hitung/nalar.js";

const m = {
  penerima: 100, bbm: 20000, usaha: 15, kerja: 0, waktu: 100, sakit: 0, emisi: 53.6, sampah: 0, lahan: 0,
  harga_bbm: 15000, laba_usaha: 12e6, upah_bulan: 3e6, porsi_kerja: 50, upah_jam: 20000, porsi_waktu: 50, biaya_sakit: 3e5, harga_emisi: 60000, biaya_sampah: 2e5, hasil_lahan: 2e7,
  capex: 1.5e9, opex: 5e7, ganti: 0, ganti_tahun: 5, umur: 10, diskonto: 10,
  tanpa_ekonomi: 10, tanpa_sosial: 50, tanpa_lingkungan: 10, pindah: 0, andil_lain: 0, pudar: 0,
};
const acuan = { ...m, tanpa_ekonomi: 10, pindah: 400 / 9 }; // usaha: 0,9 x (1 - 0,4444) = 0,5
const sroi = (x) => hitung({ ...acuan, ...x }).utama[0].nilai;
const dekat = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) <= Math.abs(b) * e, `${a} bukan ${b}`);

test("kasus acuan yang dihitung tangan", () => {
  const h = hitung(acuan);
  dekat(h.utama[3].nilai, 412894400);
  dekat(h.utama[1].nilai, 2537057367, 1e-6);
  dekat(h.utama[2].nilai, 1807228355, 1e-6);
  dekat(h.utama[0].nilai, 1.40384, 1e-4);
  dekat(h.ukuran.npv, h.utama[1].nilai - h.utama[2].nilai);
});

test("satu tahun tanpa diskonto: dampak dibagi biaya", () => {
  const h = hitung({ ...m, bbm: 0, usaha: 0, waktu: 0, emisi: 0, kerja: 2, porsi_kerja: 50, umur: 1, diskonto: 0, tanpa_ekonomi: 0, capex: 9e6, opex: 9e6 });
  dekat(h.utama[0].nilai, 2); // 2 x 3 jt x 12 x 50% = 36 jt; biaya 18 jt
});

test("memudar, andil pihak lain, dan lahan yang hilang menurunkan SROI", () => {
  for (const x of [{ pudar: 10 }, { andil_lain: 20 }, { lahan: 1 }, { tanpa_ekonomi: 60 }]) assert.ok(sroi(x) < sroi({}), JSON.stringify(x));
  dekat(hitung({ ...acuan, umur: 2, diskonto: 0, pudar: 50 }).utama[1].nilai, 412894400 * 1.5);
  assert.equal(dampak({ ...m, lahan: 2 }).find((b) => b.id === "lahan").bersih, -4e7);
});

test("lahan yang hilang mengurangi dampak, bukan menambah biaya; penggantian tahun terakhir tidak dihitung", () => {
  assert.equal(hitung({ ...acuan, lahan: 1 }).utama[2].nilai, hitung(acuan).utama[2].nilai);
  dekat(hitung({ ...acuan, diskonto: 0, ganti: 1e8, ganti_tahun: 5 }).utama[2].nilai, 2e9 + 1e8);
});

test("air terjun berjumlah nilai sosial bersih; pihak berjumlah dampak sebelum kerugian lahan", () => {
  const h = hitung({ ...acuan, pudar: 8, lahan: 1, andil_lain: 15 });
  dekat(h.grafik[0].seri[0].y.reduce((a, b) => a + b, 0), h.ukuran.npv, 1e-6);
  dekat(h.grafik[2].seri[0].y.reduce((a, b) => a + b, 0), h.utama[3].nilai);
});

test("yang salah DITOLAK: tanpa dampak, tanpa biaya; hitung ganda diperingatkan", () => {
  assert.equal(hitung({ ...m, bbm: 0, usaha: 0, waktu: 0, emisi: 0 }).tolak[0].kunci, "tolak.dampak");
  assert.equal(hitung({ ...m, capex: 0, opex: 0 }).tolak[0].kunci, "tolak.biaya");
  assert.ok(hitung({ ...m, kerja: 3 }).peringatan.some((p) => p.kunci === "ingat.ganda"));
  assert.ok(!hitung(m).peringatan.some((p) => p.kunci === "ingat.ganda"));
});

test("tiap harga pengganti bersumber dan berentang; hasil punya skenario rendah dan tinggi", () => {
  const J = (f) => JSON.parse(readFileSync(new URL("../public/data/" + f, import.meta.url), "utf8"));
  const berkas = J("hitung_asumsi.json"), data = { potensi_atlas: J("potensi_atlas.json") }, D = buatD(data, berkas);
  for (const i of alat.isian.filter((x) => x.tahap === "rancangan")) { const a = i.asal(D, m); assert.ok(D.sumber(a.sumber)?.url, i.id); assert.ok(a.rendah < a.tinggi, i.id); }
  const { m: awal } = nilaiAwal(alat, D), k = kepekaan(alat, awal, data, berkas), s = (h) => h.utama[0].nilai;
  assert.ok(s(k.skenario.buruk) < s(jalankan(alat, awal, D)) && s(jalankan(alat, awal, D)) < s(k.skenario.baik));
});
