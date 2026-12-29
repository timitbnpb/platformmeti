// REKOMENDASI-150 136: putusan antrean pencocokan proyek (POST /api/admin/pasangan-proyek) di D1 lokal nyata, lalu dipakai pipa.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { buatEnv, minta } from "./_bantu.mjs";
import worker from "../src/worker.js";
import { sha, acak } from "../src/util.js";
import { badanPutusan, barisKoreksi, belumDiputus } from "../public/inti/pasangan_proyek.js";
import { bangun } from "../scripts/pipa/proyek_terpadu.mjs";
import { terapkanTerpadu } from "../scripts/pipa/proyek_koreksi.mjs";

let E, tutup;
const sesi = {};
before(async () => {
  ({ env: E, tutup } = await buatEnv());
  for (const peran of ["anggota", "pengurus", "kurator", "admin"]) {
    const r = await E.DB.prepare("INSERT INTO akun (surel, nama, peran, status, garam, sandi, iterasi) VALUES (?,?,?, 'aktif', ?, ?, 100000)").bind(`${peran}@uji.test`, peran, peran, "a".repeat(32), "a".repeat(64)).run();
    const token = acak(32);
    await E.DB.prepare("INSERT INTO sesi (id_hash, akun_id, sampai) VALUES (?,?,?)").bind(await sha(token), r.meta.last_row_id, Math.floor(Date.now() / 1000) + 3600).run();
    sesi[peran] = "sesi=" + token;
  }
});
after(async () => { await tutup?.(); });
const panggil = async (metode, jalur, peran, badan) => {
  const res = await worker.fetch(minta(jalur, { metode, badan, cookie: peran ? sesi[peran] : undefined }), E, { waitUntil() {} });
  const t = await res.text();
  return { status: res.status, ...(t ? JSON.parse(t) : {}) };
};
const putus = (peran, badan) => panggil("POST", "/api/admin/pasangan-proyek", peran, badan);
const B = { a: "rp_1", b: "pj_0001", aksi: "beda", sumber_url: "https://contoh.id/berita" };
const jumlah = async () => (await E.DB.prepare("SELECT COUNT(*) AS n FROM koreksi_usul").first()).n;

test("ditolak: peran tak berhak, tanpa sumber https, masukan salah; tidak ada baris tertulis", async () => {
  assert.equal((await putus(null, B)).status, 401);
  for (const p of ["anggota", "pengurus"]) assert.equal((await putus(p, B)).status, 403, p);
  for (const salah of [{ sumber_url: "" }, { sumber_url: undefined }, { sumber_url: "http://contoh.id/x" }, { aksi: "setuju" }, { a: "pj_0001" }, { a: "../x" }, { lain: 1 }]) {
    const r = await putus("admin", { ...B, ...salah });
    assert.equal(r.status, 422, JSON.stringify(salah));
  }
  assert.equal(await jumlah(), 0);
});

test("putusan tersimpan sekali per pasangan, berjejak, keluar sebagai baris koreksi, antrean menyusut", async () => {
  assert.equal((await putus("kurator", B)).status, 201);
  assert.equal((await putus("admin", { ...B, a: B.b, b: B.a, aksi: "gabung_ke" })).status, 409, "arah terbalik sama pasangan");
  assert.equal(await jumlah(), 1);
  assert.equal((await E.DB.prepare("SELECT COUNT(*) AS n FROM jejak WHERE tabel = 'koreksi_usul' AND aksi = 'tinjau'").first()).n, 1);
  const { baris } = await panggil("GET", "/api/admin/koreksi?status=setuju", "admin");
  const k = barisKoreksi(baris);
  assert.deepEqual(k.map((x) => [x.id, x.medan, x.nilai, x.sumber]), [["rp_1", "beda", "pj_0001", B.sumber_url]]);
  assert.match(k[0].tanggal, /^\d{4}-\d{2}-\d{2}$/);
  assert.deepEqual(belumDiputus([{ a: "pj_0001", b: "rp_1" }, { a: "rp_2", b: "pj_0001" }], baris), [{ a: "rp_2", b: "pj_0001" }]);
});

test("gabung mempertahankan id pj_", () => {
  assert.deepEqual(badanPutusan({ a: "pj_1", b: "rp_2" }, "gabung_ke"), { a: "rp_2", b: "pj_1", aksi: "gabung_ke" });
  assert.deepEqual(badanPutusan({ a: "rp_2", b: "pj_1" }, "gabung_ke"), { a: "rp_2", b: "pj_1", aksi: "gabung_ke" });
});

test("pipa: baris 'beda' dan 'gabung_ke' mengeluarkan pasangan dari antrean_tinjau", () => {
  const P = (id, nama) => ({ id, nama, teknologi: "hidro", lokasi: { provinsi: "Sumatera Utara" }, kapasitas: [{ nilai: 10, satuan: "MW" }] });
  const jalan = (koreksi) => bangun({ proyek: { baris: [P("pj_1", "PLTA Batang Toru 3"), P("pj_2", "PLTA Batang Toru 4")] }, ruptl: { baris: [] }, gem: { baris: [], meta: {} }, peristiwa: { baris: [] }, organisasi: { baris: [] }, koreksi }, "2026-12-29").antrean_tinjau;
  assert.equal(jalan([]).length, 1, "pasangan mirip masuk antrean");
  assert.equal(jalan([{ id: "pj_2", medan: "beda", nilai: "pj_1" }]).length, 0);
  assert.equal(jalan([{ id: "pj_2", medan: "gabung_ke", nilai: "pj_1" }]).length, 0);
});

test("pipa: gabung berantai A ke B, B ke C melebur ketiganya, apa pun urutan barisnya; putusan melingkar tidak menghapus semuanya", () => {
  const baris = () => ["a", "b", "c"].map((id) => ({ id, nama: id, asal: [id], mw: 10, status: "rencana" }));
  const g = (id, nilai) => ({ id, medan: "gabung_ke", nilai });
  for (const k of [[g("a", "b"), g("b", "c")], [g("b", "c"), g("a", "b")]]) {
    const h = terapkanTerpadu(baris(), k);
    assert.deepEqual(h.map((r) => [r.id, [...r.id_kembar].sort()]), [["c", ["a", "b"]]]);
  }
  assert.equal(terapkanTerpadu(baris(), [g("a", "b"), g("b", "a")]).length, 2);
});
