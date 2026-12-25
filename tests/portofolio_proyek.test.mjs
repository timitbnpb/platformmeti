// Hitungan turunan proyek: janji RUPTL, proyek bernama per tahun COD, portofolio pemilik, titik WKP, peringatan macet dari daftar terpadu, pemangku dari transaksi.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { janjiRuptl, codBernama, portofolio, katJanji } from "../public/inti/portofolio_proyek.js";
import { titikWkp } from "../scripts/pipa/data_energi.mjs";
import { bangun as macet } from "../scripts/pipa/proyek_macet.mjs";
import { bangun as pemangku, muat } from "../scripts/pipa/pemangku.mjs";

const j = (f) => JSON.parse(fs.readFileSync(new URL("../public/data/" + f + ".json", import.meta.url), "utf8"));
const P = (id, status, x = {}) => ({ id, nama: id, status, tek: "surya", mw: 10, status_sumber: { jenis: "gem" }, ...x });
const T = (...baris) => ({ dibangun_pada: "2026-12-25", baris });

test("janji RUPTL: status yang hanya bersumber RUPTL tidak dihitung sebagai kemajuan, yang tak tertaut terpisah", () => {
  assert.equal(katJanji(P("a", "konstruksi", { status_sumber: { jenis: "ruptl" } })), "tanpa_kabar");
  assert.equal(katJanji(undefined), "tak_tertaut");
  const r = (proyek_id, th) => ({ proyek_id, cod_tahun: th, kapasitas_mw: 5 });
  const d = janjiRuptl({ baris: [r("a", [2026, 2030]), r("x", [2025]), r("a", [2029]), r("a", [])] }, T(P("a", "beroperasi")));
  assert.deepEqual(d.jatuh, { n: 2, total: 10, kat: { beroperasi: 5, tak_tertaut: 5 } });
  assert.deepEqual(d.tahun.map((t) => t.tahun), [2025, 2026, 2029]);
});

test("proyek bernama per COD: kumulatif; ragu, baterai, beroperasi, batal tidak ikut; tanpa tahun terpisah", () => {
  const d = codBernama(T(P("a", "rencana", { cod_rencana: 2024 }), P("b", "izin", { cod_terbaru: 2028, cod_rencana: 2025 }), P("c", "konstruksi"), P("d", "rencana", { cod_rencana: 2040 }),
    P("e", "rencana", { ragu: true, cod_rencana: 2027 }), P("f", "beroperasi", { cod_rencana: 2027 }), P("g", "dibatalkan", { cod_rencana: 2027 }), P("h", "rencana", { tek: "penyimpanan", cod_rencana: 2027 })));
  assert.deepEqual(d.kolom.map((k) => k.total).slice(0, 3), [10, 10, 20]);
  assert.equal(d.kolom.at(-1).total, 20);
  assert.deepEqual([d.mwTanpa, d.sesudah], [10, 10]);
});

test("portofolio: digabung per organisasi, tanpa pemilik tidak dikarang, yang hanya beroperasi tidak masuk peringkat pipeline", () => {
  const o = (nama, org_id) => ({ pemilik: { nama, org_id } });
  const d = portofolio(T(P("a", "rencana", o("A", "1")), P("b", "beroperasi", o("A lain", "1")), P("c", "konstruksi"), P("d", "beroperasi", o("B", "2")), P("e", "ditunda", o("C", "3"))));
  assert.deepEqual(d.baris.map((b) => [b.nama, b.pipa, b.total]), [["A", 10, 20]]);
  assert.deepEqual([d.mwPipa, d.mwBerpemilik], [20, 10]);
});

test("titik WKP: titik persis didahulukan, pusat provinsi DITOLAK", () => {
  const titik = new Map([["p", { lat: 1, lng: 2, presisi: "provinsi" }], ["k", { lat: 3, lng: 4, presisi: "kabupaten" }], ["t", { lat: 5, lng: 6, presisi: "titik_persis" }]]);
  assert.equal(titikWkp({ proyek_ids: ["p"] }, titik).lat, null);
  assert.equal(titikWkp({ proyek_ids: ["k", "t"] }, titik).koordinat_dari, "t");
  assert.equal(titikWkp({ koordinat_dari: "k" }, titik).koordinat_presisi, "kabupaten");
  assert.ok(j("wkp").baris.some((b) => b.lat != null), "lapisan WKP tidak boleh kosong");
});

test("peringatan macet memakai status proyek terpadu; potret dari sumber lama bukan pembanding naik", () => {
  const terbit = j("proyek_macet"), terpadu = j("proyek_terpadu"), masukan = { proyek: j("proyek"), terpadu, peristiwa: j("proyek_peristiwa"), risiko: j("risiko_proyek") };
  assert.deepEqual(macet({ ...masukan, sebelumnya: terbit }), terbit, "potret basi: jalankan node scripts/pipa/proyek_macet.mjs");
  const st = new Map(terpadu.baris.map((b) => [b.id, b.status]));
  assert.ok(terbit.baris.every((b) => st.get(b.id) === b.status));
  const lama = macet({ ...masukan, sebelumnya: { dibangun_pada: "2026-11-08", meta: { sumber: ["proyek.json"] }, baris: terbit.baris.map((b) => ({ id: b.id, kelas: "normal" })) } });
  assert.equal(lama.meta.naik, 0);
});

test("pemangku: transaksi batal dan pembeli saham tidak menjadi pendana atau pengembang", () => {
  const trx = (status, jenis, peran, nama) => ({ proyek_id: ["pj_x"], status, jenis, tingkat_bukti: "media", pihak: [{ peran, nama }], sumber: { url: "https://x.id/t", penerbit: "X" } });
  const D = { ...muat(), proyek: [{ id: "pj_x", nama: "PLTS X", teknologi: "surya", lokasi: { provinsi: "Aceh" } }], ruptl: [], transaksi: [trx("selesai", "pembiayaan", "pendana", "Bank Uji"), trx("selesai", "ma", "pembeli", "Pembeli Uji"), trx("batal", "pembiayaan", "pendana", "Bank Batal")] };
  const h = pemangku(D, "2026-12-25").hasil.get("pj_x");
  const nama = h.simpul.map((s) => s.nama);
  assert.ok(nama.includes("Bank Uji") && !nama.includes("Pembeli Uji") && !nama.includes("Bank Batal"));
});
