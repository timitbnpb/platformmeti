// G45-1405 (bagian D1): tur pertama masuk (fitur 94) pada worker.fetch utuh + D1 LOKAL nyata. Selesai dan lewati tersimpan lintas sesi, versi baru tampil lagi, jalur menurut peran, milik sendiri.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { buatEnv } from "../_bantu.mjs";
import { semuaPeran, buatAkun, buatSesi, buatKlaimSetuju, panggil } from "../fixture/gelombang4.mjs";

let versi = { dasar: 1, organisasi: 1, pengurus: 1, admin: 1 };
const ASSETS = { fetch: async (req) => (new URL(req.url).pathname === "/data/teks_tur.json" ? new Response(JSON.stringify({ versi })) : new Response("x", { status: 404 })) };
let E, tutup, P;
const q = (s, ...b) => E.DB.prepare(s).bind(...b);
const j = (c, m, u, badan) => panggil(E, c, u, { metode: m, badan });
const jalur = async (c) => Object.fromEntries((await j(c, "GET", "/api/tur")).json.tur.map((t) => [t.tur, t]));

before(async () => { ({ env: E, tutup } = await buatEnv({ tambahan: { ASSETS } })); P = await semuaPeran(E); });
after(async () => { await tutup?.(); });

test("tanpa sesi 401 (D19)", async () => {
  assert.equal((await j(null, "GET", "/api/tur")).status, 401);
  assert.equal((await j(null, "POST", "/api/tur/dasar/selesai", {})).status, 401);
});

test("jalur menurut peran: semua dasar; pengurus tambah pengurus; admin dan super tambah admin; pengelola organisasi tambah organisasi", async () => {
  assert.deepEqual(Object.keys(await jalur(P.anggota.cookie)), ["dasar"]);
  assert.deepEqual(Object.keys(await jalur(P.kurator.cookie)), ["dasar"]);
  assert.deepEqual(Object.keys(await jalur(P.wilayah.cookie)), ["dasar"]);
  assert.deepEqual(Object.keys(await jalur(P.pengurus.cookie)), ["dasar", "pengurus"]);
  for (const p of ["admin", "super"]) assert.deepEqual(Object.keys(await jalur(P[p].cookie)), ["dasar", "admin"]);
  const o = await buatAkun(E, "anggota"); await buatKlaimSetuju(E, o, "org-tur", P.admin);
  assert.deepEqual(Object.keys(await jalur(await buatSesi(E, o))), ["dasar", "organisasi"]);
  assert.ok((await jalur(P.anggota.cookie)).dasar.tampil, "belum pernah: tampil");
});

test("selesai dan lewati tersimpan lintas sesi dan tidak tampil lagi pada versi yang sama", async () => {
  assert.equal((await j(P.anggota.cookie, "POST", "/api/tur/dasar/selesai", { versi: 1, hasil: "selesai" })).status, 200);
  const sesiBaru = await buatSesi(E, P.anggota); // sesi lain, akun sama
  assert.deepEqual([(await jalur(sesiBaru)).dasar.tampil, (await jalur(sesiBaru)).dasar.hasil], [false, "selesai"]);
  assert.equal((await j(P.pengurus.cookie, "POST", "/api/tur/pengurus/selesai", { versi: 1, hasil: "lewati" })).status, 200);
  assert.deepEqual([(await jalur(P.pengurus.cookie)).pengurus.tampil, (await jalur(P.pengurus.cookie)).pengurus.hasil], [false, "lewati"]);
  assert.equal((await jalur(P.pengurus.cookie)).dasar.tampil, true, "tur lain tidak ikut");
  assert.equal((await q("SELECT COUNT(*) AS n FROM tur_selesai WHERE akun_id = ?", P.anggota.id).first()).n, 1, "milik sendiri");
});

test("versi baru tampil lagi; menyelesaikan ulang tidak menurunkan versi; versi melebihi berkas teks 422", async () => {
  versi = { ...versi, dasar: 2 };
  assert.equal((await jalur(P.anggota.cookie)).dasar.tampil, true, "versi 2 belum diselesaikan");
  assert.equal((await j(P.anggota.cookie, "POST", "/api/tur/dasar/selesai", { versi: 3, hasil: "selesai" })).status, 422, "versi di atas berkas teks");
  assert.equal((await j(P.anggota.cookie, "POST", "/api/tur/dasar/selesai", { versi: 2, hasil: "lewati" })).status, 200);
  assert.deepEqual([(await jalur(P.anggota.cookie)).dasar.tampil, (await jalur(P.anggota.cookie)).dasar.hasil], [false, "lewati"]);
  await j(P.anggota.cookie, "POST", "/api/tur/dasar/selesai", { versi: 1, hasil: "selesai" });
  assert.equal((await q("SELECT versi FROM tur_selesai WHERE akun_id = ? AND tur = 'dasar'", P.anggota.id).first()).versi, 2, "versi lama tidak menimpa");
});

test("tur di luar jalur 403; masukan salah 422; akun lain tidak terpengaruh; tanpa baris ganda", async () => {
  assert.equal((await j(P.anggota.cookie, "POST", "/api/tur/admin/selesai", { versi: 1, hasil: "selesai" })).status, 403);
  assert.equal((await j(P.anggota.cookie, "POST", "/api/tur/organisasi/selesai", { versi: 1, hasil: "selesai" })).status, 403);
  for (const badan of [{}, { versi: 0, hasil: "selesai" }, { versi: 1.5, hasil: "selesai" }, { versi: 1, hasil: "tunda" }, { versi: 1, hasil: "selesai", akun_id: 5 }]) assert.equal((await j(P.anggota.cookie, "POST", "/api/tur/dasar/selesai", badan)).status, 422, JSON.stringify(badan));
  assert.equal((await j(P.anggota.cookie, "POST", "/api/tur/Besar!/selesai", { versi: 1, hasil: "selesai" })).status, 422);
  assert.equal((await jalur(P.kurator.cookie)).dasar.tampil, true, "kurator belum menyelesaikan");
  assert.equal((await q("SELECT COUNT(*) AS n FROM tur_selesai WHERE akun_id = ?", P.anggota.id).first()).n, 1);
});

test("tujuh peran: tiap peran yang masuk dapat menyelesaikan tur dasarnya sendiri", async () => {
  for (const peran of ["anggota", "pengurus", "kurator", "wilayah", "admin", "super"]) assert.equal((await j(P[peran].cookie, "POST", "/api/tur/dasar/selesai", { versi: 1, hasil: "selesai" })).status, 200, peran);
});
