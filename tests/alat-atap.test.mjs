// PLTS atap dan alat terkait: tarif menurut daya, daya tersambung tidak memotong ukuran, /alat B01 = /hitung plts-rumah, isian alamat dibatasi.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { ALAT, nilaiMedan } from "../public/alat/registri.js";
import { alat as rumah, tarifDaya } from "../public/hitung/alat/plts-rumah.js";
import { alat as usaha } from "../public/hitung/alat/plts-usaha.js";
import { alat as darat } from "../public/hitung/alat/plts-darat.js";
import { buatD, nilaiAwal, jalankan, dariAlamat } from "../public/hitung/nalar.js";
import { hitungPltsAtap, kuotaAtap } from "../public/inti/plts_atap_rumus.js";
import { emisiProduk } from "../public/inti/alat_rumus.js";
import { kmSambung, tautanHitung, skorLokasi } from "../public/cek_lokasi_hitung.js";

const J = (n) => JSON.parse(readFileSync(`public/data/${n}.json`, "utf8"));
const H = J("hitung_asumsi"), tahun = new Date().getFullYear();
const terpandu = (alat, isian) => {
  const data = Object.fromEntries([...alat.data, "potensi_atlas"].map((n) => [n, J(n)])), D = buatD(data, H);
  const { m, info } = nilaiAwal(alat, D, isian);
  return { m, info, h: jalankan(alat, m, D) };
};
const x = (id) => ALAT.find((a) => a.id === id);
const kotak = (id, isian) => { const a = x(id), D = Object.fromEntries(a.data.map((n) => [n, J(n)])); const v = nilaiMedan(a, D, isian); return { v, r: a.hitung(v, D) }; };
const angka = (r, k) => (r.utama[0] === k ? r.utama[1] : r.rinci.find((b) => b[0] === k)?.[1]);
/* id golongan memuat triwulan, jadi dicari lewat namanya */
const gol = (re) => J("plts_atap_hitung").tarif.find((a) => re.test(a.golongan)).id;
const R2 = gol(/^R-2/), R3 = gol(/^R-3/);

test("17: tarif /hitung mengikuti daya, beserta golongannya", () => {
  for (const [daya, nilai, gol] of [[900, 1352, /900/], [2200, 1444.7, /2\.200/], [3500, 1699.53, /R-2/], [6600, 1699.53, /R-3/]]) {
    const { m, info } = terpandu(rumah, { daya });
    assert.equal(m.tarif, nilai, String(daya));
    assert.match(info.tarif.catatan, gol);
  }
  assert.equal(tarifDaya(3499), "tarif_r1_rumah");
  assert.equal(tarifDaya(6599), "tarif_r2");
});

test("19: daya tersambung tidak memotong ukuran, hanya peringatan; atap tetap membatasi", () => {
  const kecil = terpandu(rumah, { daya: 900, tagihan: 1000000 }).h, besar = terpandu(rumah, { daya: 200000, tagihan: 1000000 }).h;
  assert.ok(kecil.utama[1].nilai > 0.9);
  assert.ok(kecil.peringatan.some((p) => p.kunci === "ingat.daya"));
  assert.ok(!besar.peringatan.some((p) => p.kunci === "ingat.daya"));
  assert.ok(terpandu(rumah, { luas: 12, tagihan: 3000000 }).h.utama[1].nilai <= 2);
  const u = terpandu(usaha, { daya: 100 }).h;
  assert.ok(u.utama[1].nilai > 100 && u.peringatan.some((p) => p.kunci === "ingat.daya"));
  const r = hitungPltsAtap({ tarif: 1700, tagihan: 3000000, pvout: 1400, daya: 1300, asumsi: J("plts_atap_hitung").asumsi, kelompok: "rumah tangga" });
  assert.ok(r.melebihiDaya && r.kwp > 1.3);
});

test("20: /alat B01 dan /hitung plts-rumah memberi hasil sama untuk isian sama", () => {
  for (const [id, daya, tagihan] of [[R2, 3500, 1000000], [R3, 6600, 3000000], [gol(/1\.300/), 1300, 500000]]) {
    const { r } = kotak("B01", { gol: id, daya: String(daya), tagihan: String(tagihan), prov: "32" });
    const { h } = terpandu(rumah, { daya, tagihan, prov: "32" });
    const u = Object.fromEntries(h.utama.map((a) => [a.id, a.nilai]));
    for (const [a, b] of [["hemat_bulan", "hemat"], ["kwp", "kwp"], ["capex", "capex"], ["balik", "balik"]]) assert.ok(Math.abs(angka(r, a) - u[b]) < 1e-6, `${daya} ${a}: ${angka(r, a)} != ${u[b]}`);
  }
  /* contoh di rekomendasi: tagihan Rp1 juta, 3.500 VA, Jawa Barat, tanpa memilih golongan */
  const contoh = kotak("B01", { tagihan: "1000000", daya: "3500", prov: "32" }).r;
  assert.ok(Math.abs(angka(contoh, "hemat_bulan") - terpandu(rumah, { daya: 3500, tagihan: 1000000, prov: "32" }).h.utama[0].nilai) < 1e-6);
  /* /peluang (hitungPltsAtap) memberi penghematan yang sama, dan hanya pemakaian siang yang dihemat */
  const pel = hitungPltsAtap({ tarif: 1699.53, tagihan: 1000000, pvout: 1300, asumsi: J("plts_atap_hitung").asumsi, kelompok: "rumah tangga" });
  assert.ok(Math.abs(pel.penghematanTahun / 12 - angka(contoh, "hemat_bulan")) < 1e-6);
  assert.ok(Math.abs(angka(contoh, "hemat_bulan") - 1000000 * H.asumsi.plts_rumah_porsi_siang.nilai / 100) < 1e-6);
  assert.equal(kotak("B01", { siang: "0" }).r, null);
  assert.equal(kotak("B01", { tagihan: "-5" }).r, null);
  assert.equal(kotak("B01", { luas: "0" }).r, null);
});

test("20: asumsi kalkulator atap berasal dari hitung_asumsi.json", () => {
  const a = J("plts_atap_hitung").asumsi;
  for (const [nilai, kunci] of [[a.umum.umur_tahun, "plts_umur"], [a.umum.diskonto_persen, "diskonto_rumah"], [a.rumah.harga_per_kwp_idr, "plts_rumah_harga_kwp"], [a.rumah.pakai_sendiri_persen, "plts_rumah_pakai_sendiri"], [a.rumah.porsi_siang_persen, "plts_rumah_porsi_siang"], [a.industri.harga_per_kwp_idr, "plts_usaha_capex"]])
    assert.equal(nilai.nilai, H.asumsi[kunci].nilai, kunci);
});

test("18 dan 21: B02 memakai I-3 atau I-4; daya B01 mengikuti golongan", () => {
  const { v } = kotak("B02", {});
  assert.equal(v.tarif, H.asumsi.tarif_i3.nilai);
  assert.equal(kotak("B02", { gol: "i4" }).v.tarif, H.asumsi.tarif_i4.nilai);
  assert.equal(kotak("B02", { gol: "p2" }).v.tarif, H.asumsi.tarif_i3.nilai);
  const b02 = kotak("B02", {}).r;
  assert.ok(angka(b02, "luas") <= 3000 && b02.catatan.some((c) => c[0] === "dibatasi_atap"));
  assert.ok(angka(b02, "hemat_bulan") < 500000000 * 0.5);
  assert.equal(x("B02").medan(Object.fromEntries(x("B02").data.map((n) => [n, J(n)])), v).find((m) => m.k === "tarif").ikut, "gol");
  for (const [id, daya] of [[R2, 5500], [R3, 6600], [gol(/450 VA/), 450]]) assert.equal(kotak("B01", { gol: id }).v.daya, daya);
});

test("22: batu bara B23 memakai angka hitung_asumsi dan nilai kalor bisa diisi", () => {
  const k = H.asumsi.nilai_kalor_batubara.nilai, ef = H.asumsi.faktor_emisi_batubara.nilai;
  assert.ok(Math.abs(angka(kotak("B23", { pakai: "10000" }).r, "emisi_bakar") - (10000 * k * ef) / 1000) < 1e-6);
  assert.ok(Math.abs(angka(kotak("B23", { pakai: "10000", kalor: "25" }).r, "emisi_bakar") - (10000 * 25 * ef) / 1000) < 1e-6);
  assert.equal(kotak("B23", { pakai: "10000", kalor: "0" }).r, null);
  assert.equal(emisiProduk({ produksi: 1, listrik: 0, bersih: 0, fe: 1, bahan: "batubara", pakai: 1, proses: 0 }), null);
});

test("23: jarak sambungan diukur ke gardu, bukan saluran", () => {
  assert.equal(kmSambung({ gardu: { km: 60 }, saluran: { km: 1 } }), 60);
  assert.equal(kmSambung({ gardu: null, saluran: { km: 1 } }), null);
  const isi = { pvout: null, lahan: null, bahaya: null, bpp: null, bppSemua: [] };
  assert.equal(skorLokasi({ ...isi, jaringanKm: kmSambung({ gardu: { km: 60 }, saluran: { km: 1 } }) }).kom.jaringan.skor, 0);
});

test("24: tautan cek lokasi, dan isian alamat divalidasi", () => {
  const t = Object.fromEntries(tautanHitung({ prov: "32", pvout: 1400.4, km: 3.44 }).map((a) => [a.alat, new URLSearchParams(a.href.split("?")[1])]));
  assert.equal(t["plts-darat"].get("jarak"), "3.4");
  assert.equal(t["plts-darat"].get("gti"), null);
  assert.equal(t.pltb.get("jarak"), null);
  assert.equal(t["plts-usaha"].get("pvout"), "1400");
  assert.equal(tautanHitung({ prov: "32", pvout: undefined, km: 900 })[0].href, "/hitung#plts-darat?prov=32");
  assert.deepEqual(dariAlamat(darat, "prov=%3Cscript%3E&jarak=1e9&mwac=-4&skema=curang&lahan=abc"), { jarak: 100, mwac: 0.1 });
});

test("25: kuota tahun berjalan per wilayah; tanpa baris dikatakan tidak diketahui", () => {
  const d = J("plts_atap");
  assert.equal(kuotaAtap(d, "32", 2026).mw, 160);
  for (const r of d.regional) assert.ok(r.nama_en && r.nama_zh && r.nama_en !== r.nama_zh, r.kode);
  assert.deepEqual(kuotaAtap(d, "11", 2026).wilayah, { id: "Sumatera", en: "Sumatra", zh: "苏门答腊" });
  assert.equal(kuotaAtap(d, "32", 2099).mw, null);
  assert.equal(kuotaAtap(d, "", 2026), null);
  const p = terpandu(rumah, { prov: "32" }).h.peringatan.find((a) => a.kunci.startsWith("ingat.kuota"));
  assert.equal(p.kunci, kuotaAtap(d, "32", tahun)?.mw == null ? "ingat.kuota_tak_tahu" : "ingat.kuota");
  assert.ok(kotak("B01", {}).r.catatan.some((c) => c[0].startsWith("kuota")));
});
