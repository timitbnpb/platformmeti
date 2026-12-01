// G45-601: GET /api/konsultasi?tenggat=1 (fitur 84) pada worker.fetch utuh + D1 LOKAL nyata: hanya dokumen TERBIT bertenggat (draf dan arsip tidak, juga bagi staf),
// rentang tanggal, sisa dan kelas menurut ALGORITMA 6, tujuh peran, rute daftar lama tidak berubah.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { buatEnv } from "../_bantu.mjs";
import { semuaPeran, panggil } from "../fixture/gelombang4.mjs";
import { sisaTenggat } from "../../src/hak.js";

let E, tutup, P;
const q = (s, ...b) => E.DB.prepare(s).bind(...b);
const hari = (d) => new Date(Date.now() + 7 * 3600e3 + d * 86400e3).toISOString().slice(0, 10);
const dok = (id, status, tenggat) => q("INSERT INTO kons_dokumen (id, judul, jenis, instansi, tenggat, status, bentuk) VALUES (?, ?, 'ruu', 'Kementerian Fiktif', ?, ?, 'butir')", id, "Dokumen " + id, tenggat, status).run();
const get = (peran, u) => panggil(E, peran ? P[peran].cookie : null, u);

before(async () => {
  ({ env: E, tutup } = await buatEnv()); P = await semuaPeran(E);
  await dok("kons-lewat", "terbit", hari(-2)); await dok("kons-kritis", "terbit", hari(0)); await dok("kons-dekat", "terbit", hari(10)); await dok("kons-ada", "terbit", hari(30));
  await dok("kons-tanpa", "terbit", null); await dok("kons-draf", "draf", hari(5)); await dok("kons-arsip", "arsip", hari(6));
});
after(async () => { await tutup?.(); });

test("tamu 401", async () => assert.equal((await get(null, "/api/konsultasi?tenggat=1")).status, 401));

test("tiap peran yang masuk: hanya terbit bertenggat, urut tenggat; draf dan arsip tidak keluar juga bagi staf", async () => {
  for (const peran of ["anggota", "pengurus", "kurator", "wilayah", "admin", "super"]) {
    const r = await get(peran, "/api/konsultasi?tenggat=1");
    assert.equal(r.status, 200, peran);
    assert.deepEqual(r.json.baris.map((x) => x.id), ["kons-lewat", "kons-kritis", "kons-dekat", "kons-ada"], peran);
  }
});

test("sisa dan kelas menurut ALGORITMA 6 (lewat, kritis 0 sampai 3, dekat 4 sampai 14, ada di atas 14)", async () => {
  const r = (await get("anggota", "/api/konsultasi?tenggat=1")).json.baris;
  const kelas = Object.fromEntries(r.map((x) => [x.id, x.kelas]));
  assert.deepEqual(kelas, { "kons-lewat": "lewat", "kons-kritis": "kritis", "kons-dekat": "dekat", "kons-ada": "ada" });
  assert.ok(r.find((x) => x.id === "kons-lewat").sisa < 0);
  // batas murni: 0, 3, 4, 14, 15 hari tepat pada tengah hari WIB
  const siang = (t) => Date.parse(t + "T12:00:00+07:00");
  assert.equal(sisaTenggat("2026-12-10", siang("2026-12-10")), 1, "tenggat hari ini 12:00: tersisa sampai 23:59 = 1");
  assert.equal(sisaTenggat("2026-12-10", Date.parse("2026-12-10T23:58:00+07:00")), 1);
  assert.equal(sisaTenggat("2026-12-10", Date.parse("2026-12-11T00:00:00+07:00")), 0, "lewat 23:59 hari tenggat: masih 0 (kritis) sampai genap sehari berlalu");
  assert.equal(sisaTenggat("2026-12-10", Date.parse("2026-12-11T23:58:00+07:00")), 0);
  assert.equal(sisaTenggat("2026-12-10", Date.parse("2026-12-12T00:00:00+07:00")), -1, "lewat sehari penuh: lewat");
  assert.equal(sisaTenggat("2026-12-31", Date.parse("2026-12-17T00:00:00+07:00")), 15, "15 hari");
  assert.equal(sisaTenggat("2026-12-31", Date.parse("2026-12-17T23:59:00+07:00")), 14, "tepat 14 hari");
});

test("rentang dari dan sampai disaring di server; format salah atau terbalik 422", async () => {
  const a = await get("kurator", `/api/konsultasi?tenggat=1&dari=${hari(0)}&sampai=${hari(10)}`);
  assert.deepEqual(a.json.baris.map((x) => x.id), ["kons-kritis", "kons-dekat"], "batas tepat ikut");
  assert.deepEqual((await get("kurator", `/api/konsultasi?tenggat=1&dari=${hari(11)}`)).json.baris.map((x) => x.id), ["kons-ada"]);
  assert.deepEqual((await get("kurator", `/api/konsultasi?tenggat=1&sampai=${hari(-1)}`)).json.baris.map((x) => x.id), ["kons-lewat"]);
  for (const u of ["dari=besok", "sampai=2026-02-30", `dari=${hari(5)}&sampai=${hari(1)}`]) assert.equal((await get("kurator", "/api/konsultasi?tenggat=1&" + u)).status, 422, u);
});

test("bentuk baris: tanpa kolom milik pengguna lain; diikuti mengikuti akun peminta", async () => {
  await q("INSERT INTO ikuti (akun_id, jenis, ref) VALUES (?, 'regulasi', 'kons:kons-dekat')", P.anggota.id).run();
  const a = (await get("anggota", "/api/konsultasi?tenggat=1")).json.baris, b = (await get("admin", "/api/konsultasi?tenggat=1")).json.baris;
  assert.equal(a.find((x) => x.id === "kons-dekat").diikuti, true);
  assert.equal(b.find((x) => x.id === "kons-dekat").diikuti, false);
  assert.deepEqual(Object.keys(a[0]).sort(), ["diikuti", "id", "instansi", "judul", "jenis", "kelas", "sisa", "sumber_url", "tahap", "tenggat"].sort());
});

test("regresi: daftar lama tanpa tenggat tetap memuat draf bagi staf dan hanya terbit bagi anggota", async () => {
  const staf = (await get("admin", "/api/konsultasi")).json, anggota = (await get("anggota", "/api/konsultasi")).json;
  const ids = (r) => (r.dokumen ?? r.baris ?? r).map?.((x) => x.id) ?? [];
  assert.ok(ids(staf).includes("kons-draf"));
  assert.ok(!ids(anggota).includes("kons-draf") && ids(anggota).includes("kons-dekat"));
});
