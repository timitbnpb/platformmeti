// /berkas-proyek: isi 12 berkas lengkap, bersumber, tiga bahasa, dan isian hitungnya benar-benar jalan di alat /hitung.
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { URUTAN, pemain, nilaiDampak } from "../scripts/pipa/berkas_proyek.mjs";
import { periksa } from "./_butir.mjs";

const D = new URL("../public/data/", import.meta.url), J = (f) => JSON.parse(readFileSync(new URL(f, D), "utf8"));
const ADA = new URL("berkas_proyek/", D);
const isi = existsSync(ADA) ? readdirSync(ADA).filter((f) => !/^(indeks|pemain)\.json$/.test(f)).map((f) => J("berkas_proyek/" + f)) : [];
const MIN = { alasan: 3, pilihan_teknologi: 3, riset_terbuka: 3, integrasi: 3, pihak: 5, kerjasama: 3, pengembangan: 3, risiko: 3, ukur: 4 };

test("dua belas tipe proyek ada, dan indeksnya sama dengan berkasnya", () => {
  assert.deepEqual(isi.map((b) => b.id).sort(), [...URUTAN].sort());
  assert.deepEqual(J("berkas_proyek/indeks.json").baris.map((b) => b.id), URUTAN);
  assert.deepEqual(Object.keys(J("berkas_proyek/pemain.json").baris), URUTAN);
});
test("tiap berkas lengkap, tiga bahasa, bersumber, dan tautannya hidup", () => {
  for (const b of isi) {
    assert.deepEqual(periksa(b, { saran: true }), [], b.id);
    for (const [k, n] of Object.entries(MIN)) assert.ok(b[k].length >= n, `${b.id}.${k}: ${b[k].length} dari ${n}`);
  }
});
test("poin berangka atau menyebut aturan tanpa sumber ditolak, saran umum tidak", () => {
  const b = (id) => ({ isi: { id, en: "x", zh: "x" }, sumber: [] });
  for (const t of ["Hemat Rp5 juta", "Turun 12%", "Kapasitas 145 MW", "Sesuai Permen 2 tahun ini"]) assert.equal(periksa(b(t), { saran: true }).length, 1, t);
  assert.deepEqual(periksa(b("Uji bahan sebelum boiler dipesan."), { saran: true }), []);
  assert.equal(periksa(b("Uji bahan sebelum boiler dipesan.")).length, 1, "/kenapa tetap wajib bersumber");
});
test("isian alat dan SROI tiap berkas dikenal alatnya dan bernilai wajar", async () => {
  const sroi = (await import("../public/hitung/alat/sroi.js")).alat;
  const kunci = (a) => new Set(a.isian.map((x) => x.id));
  const kS = kunci(sroi);
  for (const b of isi) {
    const alat = (await import(`../public/hitung/alat/${b.alat}.js`)).alat, kA = kunci(alat);
    assert.ok(kA.size && kS.size, "kunci isian terbaca");
    assert.deepEqual(Object.keys(b.isian).filter((k) => !kA.has(k)), [], `${b.id} isian ${b.alat}`);
    assert.deepEqual(Object.keys(b.sroi).filter((k) => !kS.has(k)), [], `${b.id} sroi`);
    for (const [k, v] of Object.entries(b.sroi)) assert.ok(Number.isFinite(v) && v >= 0, `${b.id}.${k}`);
  }
});
test("pemain: hanya teknologi yang sama, proyek mati dibuang, yang cocok kata didahulukan", () => {
  const s = { proyek: [{ nama: "PLTS Desa A", tek: "surya", status: "rencana", mw: 1 }, { nama: "PLTS B", tek: "surya", status: "beroperasi", mw: 9 }, { nama: "PLTB C", tek: "bayu", status: "beroperasi" }, { nama: "PLTS Desa batal", tek: "surya", status: "batal" }], penyedia: [], riset: [], pakar: [], hibah: [], pendana: [] };
  assert.deepEqual(pemain({ teknologi: ["surya"], kata: ["desa"] }, s).proyek.map((p) => p.nama), ["PLTS Desa A", "PLTS B"]);
});
test("nilai rupiah dampak: rendah, tengah, tinggi berurut dan sama dengan asumsi alat hitung", () => {
  const h = J("hitung_asumsi.json"), n = nilaiDampak(h);
  for (const x of n) { assert.ok(x.rendah <= x.tengah && x.tengah <= x.tinggi, x.id); assert.equal(x.tengah, h.asumsi[x.asumsi].nilai); }
  assert.deepEqual(J("nilai_dampak.json").baris, JSON.parse(JSON.stringify(n)), "jalankan node scripts/pipa/berkas_proyek.mjs");
});
