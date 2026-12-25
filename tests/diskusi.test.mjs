// diskusi.test.mjs: diskusi artikel (0064) lewat worker.fetch utuh di D1 lokal NYATA.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { buatEnv, pecahSql } from "./_bantu.mjs";
import worker from "../src/worker.js";
import * as hak from "../src/hak.js";
import { sha } from "../src/util.js";

let E, tutup;
const COOKIE = {}, AKUN = {};
const q = (s, ...b) => E.DB.prepare(s).bind(...b);
const cacah = async (t, w = "") => (await q(`SELECT count(*) AS n FROM ${t} ${w}`).first()).n;

async function tambahAkun(kunci, peran = "anggota") {
  const r = await q("INSERT INTO akun (surel, nama, peran, status, garam, sandi, iterasi) VALUES (?,?,?, 'aktif', ?, ?, 100000)", `${kunci}@diskusi.test`, "Nama " + kunci, peran, "a".repeat(32), "a".repeat(64)).run();
  const token = (Object.keys(COOKIE).length + 120).toString(16).padStart(2, "0").repeat(32);
  await hak.catatSesi(E, { idHash: await sha(token), akunId: r.meta.last_row_id, sampai: Math.floor(Date.now() / 1000) + 3600, ipHash: "h" });
  COOKIE[kunci] = `sesi=${token}`; AKUN[kunci] = r.meta.last_row_id;
}
async function panggil(metode, jalur, peran, badan, env = E) {
  const h = { origin: "https://uji.test", "cf-connecting-ip": "203.0.113.64" };
  if (peran) h.cookie = COOKIE[peran];
  if (metode !== "GET") h["x-pb"] = "1";
  let body;
  if (badan !== undefined) { body = JSON.stringify(badan); h["content-type"] = "application/json"; }
  return worker.fetch(new Request("https://uji.test" + jalur, { method: metode, headers: h, body }), env, { waitUntil() {} });
}
const st = async (...a) => (await panggil(...a)).status;
const isi = async (...a) => (await panggil(...a)).json();
const S = { jenis: "berita", id: "abc123" };
const tulis = async (peran, teks = "Menarik sekali ulasannya.", induk) => (await isi("POST", "/api/diskusi/komentar", peran, { ...S, isi: teks, ...(induk ? { induk } : {}) })).id;
const baca = (peran, urut = "baru") => isi("GET", `/api/diskusi?jenis=berita&id=abc123&urut=${urut}`, peran);

before(async () => {
  ({ env: E, tutup } = await buatEnv());
  await tambahAkun("admin", "admin");
  for (const k of ["a", "b", "c", "d"]) await tambahAkun(k);
});
after(async () => { await tutup?.(); });

test("migrasi 0064 dijalankan dua kali tanpa galat", async () => {
  for (const s of pecahSql(readFileSync(new URL("../migrations/0064_diskusi.sql", import.meta.url), "utf8"))) await E.DB.prepare(s).run();
});

test("tamu 401 di semua rute; bukan admin 403", async () => {
  for (const [m, j, b] of [["GET", "/api/diskusi/hitung?jenis=berita&id=a"], ["GET", "/api/diskusi/ringkas"], ["GET", "/api/diskusi?jenis=berita&id=a"], ["POST", "/api/diskusi/suka", {}],
    ["POST", "/api/diskusi/komentar", {}], ["PUT", "/api/diskusi/komentar/1", { isi: "ya" }], ["DELETE", "/api/diskusi/komentar/1"], ["POST", "/api/diskusi/komentar/1/suka", {}],
    ["POST", "/api/diskusi/komentar/1/lapor", {}], ["GET", "/api/admin/diskusi"], ["POST", "/api/admin/diskusi/1", {}]]) assert.equal(await st(m, j, null, b), 401, `${m} ${j}`);
  assert.equal(await st("GET", "/api/admin/diskusi", "a"), 403);
  assert.equal(await st("POST", "/api/admin/diskusi/1", "a", { sembunyi: true, alasan: "spam" }), 403);
});

test("masukan salah 422", async () => {
  for (const b of [{ ...S, jenis: "lain", isi: "halo" }, { ...S, id: "a b", isi: "halo" }, { ...S, isi: "x" }, { ...S, isi: "surel saya a@b.id" }, { ...S, isi: "halo", akun_id: 1 }, { ...S, isi: "halo", induk: "1" }])
    assert.equal(await st("POST", "/api/diskusi/komentar", "a", b), 422, JSON.stringify(b));
  assert.equal(await st("GET", `/api/diskusi/hitung?jenis=berita&id=${Array.from({ length: 51 }, (_, i) => "x" + i)}`, "a"), 422);
  assert.equal(await st("POST", "/api/diskusi/suka", "a", { ...S, suka: 1 }), 422);
});

test("suka: satu per akun, bisa dicabut; hitung banyak sekaligus", async () => {
  await panggil("POST", "/api/diskusi/suka", "a", { ...S, suka: true });
  assert.deepEqual(await isi("POST", "/api/diskusi/suka", "a", { ...S, suka: true }), { suka: 1, saya: true });
  await panggil("POST", "/api/diskusi/suka", "b", { ...S, suka: true });
  assert.deepEqual(await isi("POST", "/api/diskusi/suka", "b", { ...S, suka: false }), { suka: 1, saya: false });
  const h = (await isi("GET", "/api/diskusi/hitung?jenis=berita&id=abc123,lain", "a")).hitung;
  assert.deepEqual(h, { abc123: { suka: 1, komentar: 0, saya: true }, lain: { suka: 0, komentar: 0, saya: false } });
});

test("komentar, balasan satu tingkat, urut paling disukai, sunting dan hapus milik sendiri", async () => {
  const k1 = await tulis("a"), k2 = await tulis("b", "Komentar kedua."), balas = await tulis("b", "Setuju sekali.", k1);
  assert.ok(k1 && k2 && balas);
  assert.equal(await st("POST", "/api/diskusi/komentar", "a", { ...S, isi: "balas balasan", induk: balas }), 404);
  assert.equal(await st("POST", "/api/diskusi/komentar", "a", { ...S, id: "lain", isi: "sasaran beda", induk: k1 }), 404);
  await panggil("POST", `/api/diskusi/komentar/${k1}/suka`, "c", { suka: true });
  assert.deepEqual((await baca("a")).baris.map((x) => x.id), [k2, k1]);
  const d = await baca("c", "suka");
  assert.deepEqual(d.baris.map((x) => x.id), [k1, k2]);
  assert.equal(d.baris[0].disukai, true);
  assert.deepEqual(d.baris[0].balasan.map((x) => x.id), [balas]);
  assert.equal(await st("PUT", `/api/diskusi/komentar/${k1}`, "b", { isi: "bukan milik" }), 404);
  assert.equal(await st("DELETE", `/api/diskusi/komentar/${k1}`, "b"), 404);
  assert.equal(await st("PUT", `/api/diskusi/komentar/${k1}`, "a", { isi: "Sudah disunting." }), 200);
  await q("UPDATE diskusi_komentar SET dibuat = dibuat - 1000 WHERE id = ?", k1).run();
  assert.equal(await st("PUT", `/api/diskusi/komentar/${k1}`, "a", { isi: "Terlambat." }), 409);
  assert.equal(await st("DELETE", `/api/diskusi/komentar/${k1}`, "a"), 200);
  const s = (await baca("c")).baris.find((x) => x.id === k1);
  assert.equal(s.dihapus, true); assert.equal(s.isi, null); assert.equal(s.balasan.length, 1);
});

test("tiga laporan berbeda menyembunyikan; admin memutus sekali", async () => {
  const k = await tulis("a", "Komentar yang dilaporkan.");
  const lapor = (p) => st("POST", `/api/diskusi/komentar/${k}/lapor`, p, { alasan: "iklan berulang" });
  assert.equal(await lapor("a"), 404, "milik sendiri");
  await lapor("b"); await lapor("b"); await lapor("c");
  assert.equal((await q("SELECT tersembunyi AS t FROM diskusi_komentar WHERE id = ?", k).first()).t, 0);
  await lapor("d");
  assert.equal((await q("SELECT tersembunyi AS t FROM diskusi_komentar WHERE id = ?", k).first()).t, 2);
  assert.ok(!(await baca("b")).baris.some((x) => x.id === k));
  assert.ok((await isi("GET", "/api/admin/diskusi", "admin")).baris.some((x) => x.id === k && x.laporan === 3));
  assert.equal(await st("POST", `/api/admin/diskusi/${k}`, "admin", { sembunyi: false }), 200);
  assert.equal(await st("POST", `/api/admin/diskusi/${k}`, "admin", { sembunyi: false }), 409);
  assert.ok((await baca("b")).baris.some((x) => x.id === k));
  assert.equal(await st("POST", `/api/admin/diskusi/${k}`, "admin", { sembunyi: true }), 422, "alasan wajib");
  assert.equal(await st("POST", `/api/admin/diskusi/${k}`, "admin", { sembunyi: true, alasan: "iklan" }), 200);
  assert.equal(await st("POST", `/api/admin/diskusi/${k}`, "admin", { sembunyi: true, alasan: "iklan" }), 409);
  const milik = await tulis("admin", "Komentar admin sendiri.");
  await panggil("POST", `/api/admin/diskusi/${milik}`, "admin", { sembunyi: true, alasan: "uji sendiri" });
  assert.equal(await st("POST", `/api/admin/diskusi/${milik}`, "admin", { sembunyi: false }), 403);
  assert.ok(await cacah("jejak", "WHERE tabel = 'diskusi_komentar' AND aksi = 'tinjau'") >= 3);
});

test("yang sedang dilaporkan tidak bisa disunting; dihapus penulis isinya tetap di antrean", async () => {
  const k = await tulis("b", "Isi yang dipersoalkan.");
  await panggil("POST", `/api/diskusi/komentar/${k}/lapor`, "c", { alasan: "menghina orang" });
  assert.equal((await baca("b")).baris.find((x) => x.id === k).bisaSunting, false);
  assert.equal(await st("PUT", `/api/diskusi/komentar/${k}`, "b", { isi: "Sudah saya ganti." }), 409);
  assert.equal(await st("DELETE", `/api/diskusi/komentar/${k}`, "b"), 200);
  assert.equal((await baca("c")).baris.find((x) => x.id === k).isi, null);
  const a = (await isi("GET", "/api/admin/diskusi", "admin")).baris.find((x) => x.id === k);
  assert.equal(a.isi, "Isi yang dipersoalkan.");
  assert.equal(a.dihapus, 1);
  assert.equal(await st("POST", `/api/admin/diskusi/${k}`, "admin", { sembunyi: true, alasan: "menghina" }), 200);
  assert.ok(!(await isi("GET", "/api/admin/diskusi", "admin")).baris.some((x) => x.id === k));
  const bersih = await tulis("b", "Dihapus tanpa laporan.");
  await panggil("DELETE", `/api/diskusi/komentar/${bersih}`, "b");
  assert.equal((await q("SELECT isi FROM diskusi_komentar WHERE id = ?", bersih).first()).isi, "dihapus");
});

test("sasaran yang tidak ada di data publik ditolak 404", async () => {
  const env = { ...E, ASSETS: { fetch: async () => Response.json({ baris: [{ id: "abc123" }] }) } };
  for (const jenis of ["berita", "siaran"]) {
    assert.equal(await st("POST", "/api/diskusi/komentar", "c", { jenis, id: "karangan", isi: "halo" }, env), 404, jenis);
    assert.equal(await st("POST", "/api/diskusi/suka", "c", { jenis, id: "karangan", suka: true }, env), 404, jenis);
  }
  assert.equal(await st("POST", "/api/diskusi/suka", "c", { ...S, suka: true }, env), 200);
});

test("ringkas: ramai pekan ini dan komentar terbaru tanpa yang tersembunyi", async () => {
  const r = await isi("GET", "/api/diskusi/ringkas", "a");
  assert.equal(r.ramai[0].id, "abc123");
  assert.ok(r.terbaru.length && r.terbaru.every((x) => x.isi !== "dihapus"));
});

test("20 komentar per jam", async () => {
  for (let i = 0; i < 20; i++) assert.equal(await st("POST", "/api/diskusi/komentar", "d", { ...S, isi: "komentar " + i }), 201);
  assert.equal(await st("POST", "/api/diskusi/komentar", "d", { ...S, isi: "kelebihan" }), 429);
});

test("tabel belum ada = 503", async () => {
  for (const t of ["diskusi_lapor", "diskusi_suka_komentar", "diskusi_suka", "diskusi_komentar"]) await q(`DROP TABLE ${t}`).run();
  const r = await panggil("GET", "/api/diskusi?jenis=berita&id=abc123", "a");
  assert.equal(r.status, 503);
  assert.equal((await r.json()).kode, "fitur_belum_aktif");
  assert.equal(await st("GET", "/api/diskusi/ringkas", "a"), 503);
});
