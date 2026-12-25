// Halaman lembaga (0062): hak sunting organisasi dan wilayah, validasi blok, unggahan, tinjauan admin, versi terbit, tabel belum ada.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { buatEnv } from "./_bantu.mjs";
import worker from "../src/worker.js";
import { periksaHalaman } from "../src/halaman_lembaga.js";
import { sha, acak } from "../src/util.js";

let E, tutup;
const sesi = {}, id = {}, R2 = new Map();
const BERKAS = { put: async (k, v) => { R2.set(k, new Uint8Array(v)); }, get: async (k) => (R2.has(k) ? { body: new Response(R2.get(k)).body } : null), delete: async (k) => { R2.delete(k); } };
async function masuk(E, nama, peran = "anggota") {
  const r = await E.DB.prepare("INSERT INTO akun (surel, nama, peran, status, garam, sandi, iterasi) VALUES (?,?,?, 'aktif', ?, ?, 100000)").bind(`${nama}@uji.test`, nama, peran, "a".repeat(32), "a".repeat(64)).run();
  const token = acak(32);
  await E.DB.prepare("INSERT INTO sesi (id_hash, akun_id, sampai) VALUES (?,?,?)").bind(await sha(token), r.meta.last_row_id, Math.floor(Date.now() / 1000) + 3600).run();
  sesi[nama] = "sesi=" + token; id[nama] = r.meta.last_row_id;
}
const minta = async (jalur, { metode = "GET", json, badan, nama, env = E } = {}) => {
  const h = { origin: "https://uji.test", "cf-connecting-ip": "203.0.113.9" };
  if (nama) h.cookie = sesi[nama];
  if (metode !== "GET") h["x-pb"] = "1";
  if (json) h["content-type"] = "application/json";
  if (badan) h["content-type"] = "application/octet-stream";
  const r = await worker.fetch(new Request("https://uji.test" + jalur, { method: metode, headers: h, body: badan ?? (json ? JSON.stringify(json) : undefined) }), env, { waitUntil() {} });
  const ct = r.headers.get("content-type") || "";
  return { status: r.status, j: ct.includes("json") ? await r.json().catch(() => ({})) : null, r };
};
before(async () => {
  ({ env: E, tutup } = await buatEnv({ tambahan: { BERKAS } }));
  for (const n of ["ani", "budi", "wil"]) await masuk(E, n);
  for (const n of ["adm", "adm2"]) await masuk(E, n, "admin");
  await E.DB.prepare("INSERT INTO org_klaim (akun_id, organisasi_id, status, diputus_pada, diputus_oleh) VALUES (?, 'ix_arko', 'setuju', 1, ?)").bind(id.ani, id.adm).run();
  await E.DB.prepare("INSERT INTO wilayah_akun (akun_id, kode_prov) VALUES (?, '31')").bind(id.wil).run();
});
after(async () => { await tutup?.(); });

const K = "/api/halaman-kelola/organisasi/ix_arko", PUB = "/api/halaman/organisasi/ix_arko";
const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0, 0x49, 0x45, 0x4e, 0x44, 0, 0, 0, 0]);
const teksBlok = (p) => ({ jenis: "teks", judul: "Tentang", paragraf: p });

test("validasi blok: bentuk tetap, sumber wajib, data pribadi dan host ditolak", () => {
  assert.equal(periksaHalaman([teksBlok("Halo <b>dunia</b>"), { jenis: "video", judul: "V", url: "https://youtu.be/abcdefghijk" }]).blok.length, 2);
  for (const b of [
    { jenis: "html", isi: "<script>" }, teksBlok("hubungi 0812-3456-7890"), { jenis: "angka", butir: [{ label: "a", nilai: "1", tahun: 2026 }] },
    { jenis: "sampul", gambar: 1 }, { jenis: "galeri", judul: "G", butir: [{ gambar: 1, keterangan: "x" }] },
    { jenis: "tautan", butir: [{ jenis: "linkedin", url: "https://jahat.example" }] }, { jenis: "video", judul: "V", url: "https://youtube.com/channel/x" },
    { jenis: "tautan", butir: [{ jenis: "situs", url: "javascript:alert(1)" }] }, { jenis: "kontak", alamat: "Jl. A, budi@x.id" },
  ]) assert.throws(() => periksaHalaman([b]), (e) => e.status === 422, JSON.stringify(b));
  const angkaBlok = (nilai) => [{ jenis: "angka", butir: [{ label: "Investasi", nilai, tahun: 2026, sumber: "Laporan" }] }];
  assert.equal(periksaHalaman(angkaBlok("1.500.000.000")).blok[0].butir[0].nilai, "1.500.000.000");
  for (const n of ["081234567890", "3171234567890001"]) assert.throws(() => periksaHalaman(angkaBlok(n)), (e) => e.status === 422, n);
  assert.throws(() => periksaHalaman(Array.from({ length: 21 }, () => teksBlok("a"))), (e) => e.status === 422);
});

test("masuk wajib; admin saja; bukan pengelola 404", async () => {
  for (const [m, j] of [["GET", PUB], ["GET", K], ["PUT", K], ["POST", K + "/kirim"], ["POST", K + "/berkas"], ["GET", "/api/halaman-berkas/1"], ["DELETE", "/api/halaman-berkas/1"], ["GET", "/api/admin/halaman"]])
    assert.equal((await minta(j, { metode: m })).status, 401, m + j);
  for (const [m, j] of [["GET", "/api/admin/halaman"], ["GET", "/api/admin/halaman/1"], ["POST", "/api/admin/halaman/1"]])
    assert.equal((await minta(j, { metode: m, json: m === "POST" ? {} : undefined, nama: "ani" })).status, 403, m + j);
  assert.equal((await minta(K, { nama: "budi" })).status, 404);
  assert.equal((await minta(K, { metode: "PUT", json: { blok: [] }, nama: "budi" })).status, 404);
  assert.equal((await minta(K + "/kirim", { metode: "POST", nama: "budi" })).status, 404);
  assert.equal((await minta(K + "/berkas", { metode: "POST", badan: PNG, nama: "budi" })).status, 404);
  assert.equal((await minta("/api/halaman-kelola/wilayah/32", { nama: "wil" })).status, 404, "provinsi lain");
  assert.equal((await minta("/api/halaman-kelola/wilayah/31", { nama: "wil" })).status, 200);
  assert.equal((await minta("/api/halaman-kelola/lain/31", { nama: "wil" })).status, 404);
});

test("unggah, simpan, kirim, tinjau, terbit, cabut", async () => {
  assert.equal((await minta(K + "/berkas", { metode: "POST", badan: new TextEncoder().encode("<svg onload=x>"), nama: "ani" })).status, 415);
  assert.equal(R2.size, 0);
  const f = await minta(K + "/berkas?nama=sampul.exe", { metode: "POST", badan: PNG, nama: "ani" });
  assert.equal(f.status, 201);
  assert.equal(f.j.nama, "sampul.png");
  const gbr = `/api/halaman-berkas/${f.j.id}`;
  assert.equal((await minta(gbr, { nama: "budi" })).status, 404, "belum terbit: orang lain tidak melihat");
  for (const n of ["ani", "adm"]) assert.equal((await minta(gbr, { nama: n })).status, 200);

  assert.equal((await minta(K, { metode: "PUT", json: { blok: [teksBlok("")] }, nama: "ani" })).j.blok, 1);
  assert.equal((await minta(K, { metode: "PUT", json: { blok: [{ jenis: "sampul", gambar: 999, izin: true }] }, nama: "ani" })).status, 422, "berkas asing");
  assert.equal((await minta(K + "/kirim", { metode: "POST", nama: "ani" })).status, 409, "belum ada draf");
  const blok = [{ jenis: "sampul", gambar: f.j.id, izin: true, slogan: "Air untuk energi" }, teksBlok("Versi satu")];
  assert.equal((await minta(K, { metode: "PUT", json: { blok }, nama: "ani" })).status, 200);
  assert.equal((await minta(K + "/kirim", { metode: "POST", nama: "ani" })).status, 200);
  assert.equal((await minta(K + "/kirim", { metode: "POST", nama: "ani" })).status, 409);

  const antre = (await minta("/api/admin/halaman", { nama: "adm" })).j;
  assert.equal(antre.total, 1);
  const A = `/api/admin/halaman/${antre.baris[0].id}`, versi = antre.baris[0].versi;
  assert.equal((await minta(A, { metode: "POST", json: { aksi: "tolak", versi }, nama: "adm" })).status, 422, "tolak wajib catatan");
  assert.equal((await minta(A, { metode: "POST", json: { aksi: "setuju", versi: versi + 1 }, nama: "adm" })).status, 409, "versi basi");
  assert.equal((await minta(A, { metode: "POST", json: { aksi: "setuju", versi }, nama: "adm" })).status, 200);
  assert.equal((await minta(A, { metode: "POST", json: { aksi: "setuju", versi }, nama: "adm2" })).status, 409, "putus sekali");

  const p = (await minta(PUB, { nama: "budi" })).j;
  assert.equal(p.terbit.blok[1].paragraf, "Versi satu");
  assert.equal(p.kelola, false);
  const s = await minta(gbr, { nama: "budi" });
  assert.equal(s.status, 200);
  assert.match(s.r.headers.get("content-security-policy"), /sandbox/);
  assert.equal((await minta(gbr, { metode: "DELETE", nama: "ani" })).status, 409, "masih dipakai");

  // draf baru tidak mengubah versi terbit
  await minta(K, { metode: "PUT", json: { blok: [teksBlok("Versi dua")] }, nama: "ani" });
  await minta(K + "/kirim", { metode: "POST", nama: "ani" });
  assert.equal((await minta(PUB, { nama: "budi" })).j.terbit.blok[1].paragraf, "Versi satu");

  assert.equal((await minta(A, { metode: "POST", json: { aksi: "cabut" }, nama: "adm" })).status, 422, "cabut wajib catatan");
  assert.equal((await minta(A, { metode: "POST", json: { aksi: "cabut", catatan: "Keliru" }, nama: "adm" })).status, 200);
  assert.equal((await minta(A, { metode: "POST", json: { aksi: "cabut", catatan: "Timpaan" }, nama: "adm" })).status, 409);
  assert.equal((await minta(K, { nama: "ani" })).j.draf.catatan, "Keliru", "cabut kedua tidak menimpa catatan pertama");
  assert.equal((await minta(PUB, { nama: "budi" })).j.terbit, null);
  assert.equal((await minta(gbr, { nama: "budi" })).status, 404);
  const jej = (await E.DB.prepare("SELECT aksi FROM jejak WHERE tabel LIKE 'halaman_%'").all()).results.map((x) => x.aksi);
  for (const a of ["tambah", "ubah", "kirim", "tinjau", "cabut"]) assert.ok(jej.includes(a), a);
});

test("admin tidak bisa menyetujui kirimannya sendiri", async () => {
  await E.DB.prepare("INSERT INTO org_klaim (akun_id, organisasi_id, status, diputus_pada, diputus_oleh) VALUES (?, 'ix_adm', 'setuju', 1, ?)").bind(id.adm, id.adm2).run();
  const k = "/api/halaman-kelola/organisasi/ix_adm";
  await minta(k, { metode: "PUT", json: { blok: [teksBlok("x")] }, nama: "adm" });
  await minta(k + "/kirim", { metode: "POST", nama: "adm" });
  const b = (await minta("/api/admin/halaman", { nama: "adm" })).j.baris.find((x) => x.ref === "ix_adm");
  assert.equal((await minta(`/api/admin/halaman/${b.id}`, { metode: "POST", json: { aksi: "setuju", versi: b.versi }, nama: "adm" })).status, 403);
  assert.equal((await minta(`/api/admin/halaman/${b.id}`, { metode: "POST", json: { aksi: "setuju", versi: b.versi }, nama: "adm2" })).status, 200);
});

test("tabel belum ada = 503", async () => {
  for (const t of ["halaman_draf", "halaman_terbit", "halaman_berkas"]) await E.DB.prepare(`DROP TABLE ${t}`).run();
  for (const [j, n] of [[PUB, "ani"], [K, "ani"], ["/api/admin/halaman", "adm"], ["/api/halaman-berkas/1", "ani"]]) {
    const r = await minta(j, { nama: n });
    assert.equal(r.status, 503, j);
    assert.equal(r.j.kode, "fitur_belum_aktif");
  }
});
