// Rekomendasi 60, 61, 64 sampai 67: rugi surya tidak dihitung dua kali, rekening minimum dan PPJ, CSV pemakaian, proyek saya,
// faktor emisi per provinsi, dan biaya kredit karbon. Angka diharapkan dihitung tangan.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { ALAT, nilaiMedan } from "../public/alat/registri.js";
import { alat as rumah } from "../public/hitung/alat/plts-rumah.js";
import { alat as usaha } from "../public/hitung/alat/plts-usaha.js";
import { buatD, nilaiAwal, jalankan } from "../public/hitung/nalar.js";
import { kwpPanel, offGrid } from "../public/inti/alat_rumus.js";
import { pompaSurya } from "../public/inti/alat_rumus_lanjut.js";
import { hemat, ASUMSI } from "../public/radar_rumus.js";
import { hitungPltsAtap, kwhMinimum } from "../public/inti/plts_atap_rumus.js";
import { uraiProfil, porsiJam, ukuranTerbaik, BATAS_BYTE } from "../public/inti/profil_beban.js";
import * as lib from "../public/inti/profil_beban.js";
import { rapikan, isiDariProyek } from "../public/inti/proyek_saya.js";

const J = (n) => JSON.parse(readFileSync(`public/data/${n}.json`, "utf8"));
const H = J("hitung_asumsi");
const terpandu = (alat, isian) => {
  const data = Object.fromEntries([...alat.data, "potensi_atlas"].map((n) => [n, J(n)])), D = buatD(data, H);
  const { m } = nilaiAwal(alat, D, isian);
  return { D, m, h: jalankan(alat, m, D) };
};
const kotak = (id, isian) => {
  const a = ALAT.find((x) => x.id === id), D = Object.fromEntries(a.data.map((n) => [n, J(n)])), v = nilaiMedan(a, D, isian);
  return { v, r: a.hitung(v, D) };
};
const angka = (r, k) => (r.utama[0] === k ? r.utama[1] : r.rinci.find((b) => b[0] === k)?.[1]);
const dekat = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) < e, `${a} != ${b}`);
const utama = (h) => Object.fromEntries(h.utama.map((u) => [u.id, u.nilai]));

test("60: satu fungsi ukuran panel untuk B03, C11, dan dedieselisasi", () => {
  /* tangan: PVOUT 1460 = 4 kWh/kWp/hari; 100 kWh / (4 x 0,8) = 31,25 kWp */
  dekat(kwpPanel(100, 1460, 0.8), 31.25);
  dekat(offGrid({ kwhHari: 100, pvout: 1460, hari: 2, dod: 0.8, effSistem: 0.8, effBaterai: 0.8 }).kwp, 31.25);
  const p = pompaSurya({ debit: 36, head: 50, eta: 50, psh: 4, effs: 80, hari: 100, sfc: 0.3, solar: 1 });
  dekat(p.kwp, kwpPanel(p.kwhHari, 1460, 0.8));
  /* 1 GWh x 100 persen / 365 hari; 1.000.000 kWh / (1460 x 0,88) = 778,4 kWp */
  dekat(hemat({ pltdGwh: 1, s: 1, hargaL: 1, pvout: 1460 }).mwp, 1000000 / (1460 * 0.88) / 1000);
  assert.equal(ASUMSI.efisiensi_sistem, J("dedieselisasi").asumsi.efisiensi_sistem);
  const A = J("alat_asumsi").asumsi;
  assert.ok(A.eff_sistem.nilai >= 85 && A.eff_sistem.nilai <= 90 && A.eff_kendali.nilai > A.eff_sistem.nilai);
  assert.equal(offGrid({ kwhHari: 100, pvout: 0, hari: 2, dod: 0.8, effSistem: 0.8, effBaterai: 0.8 }), null);
});

test("60: ukuran atap industri tidak mengejar pemakaian malam", () => {
  const as = J("plts_atap_hitung").asumsi;
  const r = hitungPltsAtap({ tarif: 1000, tagihan: 100e6, pvout: 1400, asumsi: as, kelompok: "industri" });
  /* 1,2 GWh setahun x 60 persen / (1400 x 95 persen) = 541,4 kWp */
  dekat(r.kwp, Math.ceil(((1200000 * 0.6) / (1400 * 0.95)) * 10) / 10);
  assert.ok(r.penghematanTahun <= 100e6 * 12 * 0.6 + 1e-6);
});

test("61: tagihan sesudah PLTS tidak di bawah rekening minimum, kecuali prabayar", () => {
  assert.equal(kwhMinimum(3500), 140);
  const as = J("plts_atap_hitung").asumsi, dasar = { tarif: 1000, tagihan: 1000000, pvout: 1400, daya: 20000, asumsi: as, kelompok: "industri" };
  /* 1000 kWh/bulan, minimum 40 x 20 kVA = 800 kWh: yang bisa dihemat hanya 200 kWh */
  const pasca = hitungPltsAtap({ ...dasar, minimum: true });
  dekat(pasca.penghematanTahun, 200 * 12 * 1000);
  assert.equal(pasca.rekeningMinimumBulan, 800000);
  assert.ok(hitungPltsAtap(dasar).penghematanTahun > pasca.penghematanTahun);
  /* PPJ 10 persen ada di dalam tagihan: kWh lebih sedikit, rupiah per kWh lebih mahal */
  const ppj = hitungPltsAtap({ ...dasar, tagihan: 1100000, minimum: true, ppj: 10 });
  dekat(ppj.penghematanTahun, 200 * 12 * 1000 * 1.1, 1e-3);
  /* sudah di bawah minimum: tidak ada hemat */
  assert.equal(hitungPltsAtap({ ...dasar, daya: 100000, minimum: true }).penghematanTahun, 0);

  const t = terpandu(rumah, { daya: 16500, tagihan: 1500000, tarif: 1500, siang: 100 }).h, u = utama(t);
  dekat(u.sesudah, 40 * 16.5 * 1500);
  assert.ok(t.peringatan.some((p) => p.kunci === "ingat.minimum" && p.nilai.rp === 990000));
  const pra = terpandu(rumah, { daya: 16500, tagihan: 1500000, tarif: 1500, siang: 100, prabayar: true }).h;
  assert.ok(utama(pra).sesudah < 990000 && !pra.peringatan.some((p) => p.kunci === "ingat.minimum"));
  assert.equal(terpandu(rumah, { ppj: -1 }).h.tolak[0].isian, "ppj");

  for (const [id, isi] of [["B01", { daya: "16500", tagihan: "1500000", siang: "100" }], ["B02", { daya: "10000", tagihan: "500000000", luas: "100000" }]]) {
    const { r } = kotak(id, isi);
    assert.ok(angka(r, "tagihan_sesudah") >= angka(r, "rek_minimum") - 1, id);
    assert.ok(angka(r, "rek_minimum") > 0, id);
    assert.equal(angka(kotak(id, { ...isi, bayar: "pra" }).r, "rek_minimum"), undefined, id);
  }
  assert.equal(kotak("B02", { siang: "0" }).r, null);
  assert.equal(kotak("B01", { ppj: "50" }).r, null);
});

test("66: emisi PLTS atap rumah memakai faktor sistem provinsi", () => {
  const sumatera = terpandu(rumah, { prov: "12" }).h.emisi, jawa = terpandu(rumah, { prov: "32" }).h.emisi;
  assert.equal(sumatera.asumsi, "faktor_emisi_grid_sumatera");
  assert.equal(jawa.asumsi, "faktor_emisi_grid_jawa_bali");
  assert.equal(terpandu(rumah, { prov: "53" }).h.emisi.asumsi, "faktor_emisi_grid_timor");
  assert.ok(sumatera.ton_per_tahun !== jawa.ton_per_tahun);
});

test("67: B07 menampilkan nilai bersih dan MW impas", () => {
  const { v, r } = kotak("B07", { mw: "10" });
  const biaya = angka(r, "biaya_tahun"), kotor = angka(r, "nilai_tahun");
  dekat(angka(r, "nilai_bersih"), kotor - biaya, 1e-3);
  assert.ok(biaya > 0);
  /* di ukuran impas nilai bersih nol */
  const impas = angka(r, "impas_mw");
  dekat(angka(kotak("B07", { mw: String(impas) }).r, "nilai_bersih"), 0, 1);
  /* tangan: tetap = (1000 + (15000 + 2000) / 2 + (20000 + 1000 + 2500) / umur) x kurs */
  const kurs = J("alat_asumsi").asumsi.kurs.nilai, tco2 = angka(r, "tco2");
  dekat(biaya, (1000 + 17000 / 2 + 23500 / v.umur) * kurs + tco2 * 0.25 * kurs, 1);
  const murah = kotak("B07", { harga: "1000" }).r;
  assert.equal(angka(murah, "impas_mw"), null);
  assert.ok(murah.catatan.some((c) => c[0] === "karbon_tak_impas"));
  assert.equal(kotak("B07", { verifikator: "" }).r, null);
});

const sehari = (f) => Array.from({ length: 24 }, (_, j) => f(j));
const csvJam = (a) => "waktu;kWh\n" + a.map((x, j) => `${String(j % 24).padStart(2, "0")}:00;${String(x).replace(".", ",")}`).join("\n");

test("64: CSV diurai, yang salah ditolak", () => {
  const bulan = uraiProfil("bulan,kwh\n" + Array.from({ length: 12 }, (_, i) => `${i + 1},100`).join("\n"));
  assert.equal(bulan.jenis, "bulan");
  assert.equal(bulan.tahunan, 1200);
  assert.equal(uraiProfil(Array(12).fill("1.250").join("\n") + "\n;").tahunan, undefined);
  assert.equal(uraiProfil("x;kwh\n" + Array(12).fill("a;1.250").join("\n")).tahunan, 15000);
  const jam = uraiProfil(csvJam(sehari((j) => (j >= 7 && j < 17 ? 4.5 : 1))));
  assert.equal(jam.jenis, "jam");
  dekat(jam.tahunan, (45 + 14) * 365);
  dekat(porsiJam(jam.jam, 7, 17), 45 / 59);
  assert.equal(uraiProfil("").galat, "isi");
  assert.equal(uraiProfil("a\nb").galat, "isi");
  assert.equal(uraiProfil(Array(12).fill("-5").join("\n")).galat, "isi");
  assert.equal(uraiProfil(Array(24).fill("0").join("\n")).galat, "isi");
  assert.equal(uraiProfil(Array(13).fill("1").join("\n")).galat, "jumlah");
  assert.equal(uraiProfil(Array(12).fill("4,2").join("\n")).galat, "isi", "desimal koma tanpa titik koma");
  assert.equal(uraiProfil(Array.from({ length: 24 }, () => "13:00;1").join("\n")).galat, "isi", "waktu tidak berurutan");
  assert.equal(uraiProfil("1".repeat(BATAS_BYTE + 1)).galat, "besar");
  assert.equal(uraiProfil(Array(9100).fill("1").join("\n")).galat, "besar");
});

test("64: CSV per jam mengubah porsi terpakai dan kWp yang disarankan", () => {
  const profil = (alat, f, isian) => {
    const a = terpandu(alat, isian), isi = alat.profil(uraiProfil(csvJam(sehari(f))), a.m, a.D, lib).isi;
    return { isi, sebelum: a.h, sesudah: terpandu(alat, { ...isian, ...isi }).h };
  };
  const isian = { luas: 200, tarif: 1500 };
  const siang = profil(rumah, (j) => (j >= 8 && j < 16 ? 3 : 0.2), isian), malam = profil(rumah, (j) => (j >= 18 || j < 6 ? 2 : 0.2), isian);
  assert.ok(siang.isi.siang > malam.isi.siang);
  assert.ok(utama(siang.sesudah).kwp > utama(malam.sesudah).kwp);
  assert.notEqual(utama(siang.sesudah).kwp, utama(siang.sebelum).kwp);
  /* energi terpakai dari mesin alat = yang dihitung per jam (selisih hanya pembulatan modul) */
  const pakai = siang.sesudah.grafik[0].seri[0].y[0];
  assert.ok(Math.abs(pakai / ((3 * 8 + 0.2 * 16) * 365) - siang.isi.siang / 100) < 0.05);
  const u = profil(usaha, (j) => (j >= 7 && j < 17 ? 100 : 10), {});
  dekat(u.isi.siang, Math.round((1000 / 1140) * 1000) / 10);
  assert.equal(u.isi.pakai_bulan, Math.round((1140 * 365) / 12));
  assert.notEqual(utama(u.sesudah).kwp, utama(u.sebelum).kwp);
  assert.equal(ukuranTerbaik({ jam: [], bentuk: [], perKwp: 1400, nilaiKwh: 1500, biayaKwp: 1, batasKwp: 1 }), null);
});

test("65: proyek saya mengisi alat menurut satuan, dan menolak isian tak sah", () => {
  assert.equal(rapikan(null), null);
  assert.equal(rapikan({ prov: "x", tagihan: -1, lat: 200, daya: "abc" }), null);
  const p = rapikan({ nama: " Gudang ", prov: "12", tagihan: "2000000", daya: "5500", luas: "80", lat: "3.5", lng: "98.6", jahat: "<b>" });
  assert.deepEqual(p, { nama: "Gudang", prov: "12", tagihan: 2000000, daya: 5500, luas: 80, lat: 3.5, lng: 98.6 });
  const b01 = ALAT.find((a) => a.id === "B01"), D = Object.fromEntries(b01.data.map((n) => [n, J(n)]));
  const isiAlat = isiDariProyek(p, b01.medan(D, nilaiMedan(b01, D)).map((m) => ({ k: m.k, sat: m.sat })));
  assert.deepEqual(isiAlat, { tagihan: "2000000", daya: "5500", prov: "12", luas: "80" });
  const isiHitung = isiDariProyek(p, rumah.isian.map((i) => ({ k: i.id, sat: i.satuan ?? i.jenis, angka: ["angka", "persen", "rupiah"].includes(i.jenis) })));
  assert.deepEqual(isiHitung, { prov: "12", tagihan: 2000000, daya: 5500, luas: 80 });
  assert.equal(terpandu(rumah, isiHitung).h.tolak.length, 0);
  assert.equal(isiDariProyek(p, [{ k: "daya", sat: "kva" }]).daya, "5.5");
  assert.deepEqual(isiDariProyek({ capex: 1e9 }, [{ k: "capex", sat: "usd_kw" }]), {});
});
