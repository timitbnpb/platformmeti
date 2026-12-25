// B71 sampai B73: penyaringan data pribadi, penggabungan per sidik, hak baca admin, catatan tugas, dan jalan tanpa migrasi 0058. D1 lokal nyata.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { buatEnv, minta } from "./_bantu.mjs";
import worker from "../src/worker.js";
import { rute, catatTugas } from "../src/kesehatan.js";
import { bersihkanPesan, rapikanJalur } from "../public/inti/pantau_rumus.js";

let E, tutup;
before(async () => { ({ env: E, tutup } = await buatEnv()); });
after(async () => { await tutup?.(); });
const ADMIN = { akun: { id: 1, peran: "admin" } }, ANGGOTA = { akun: { id: 2, peran: "anggota" } };
const kirim = (badan, sesi = ANGGOTA) => rute["POST /api/pantau"](minta("/api/pantau", { metode: "POST", badan }), E, {}, sesi);
const lihat = async () => (await rute["GET /api/admin/pantau"](minta("/api/admin/pantau"), E, {}, ADMIN)).json();

test("penyaringan: surel, kutipan, token, angka, id, dan query dibuang", () => {
  const p = bersihkanPesan(`TypeError: Cannot read properties of undefined (reading 'nama') budi@contoh.id "isi rahasia" ${"a1".repeat(20)} 081234567 https://x.id/a?token=abc`);
  assert.match(p, /reading 'nama'/);
  assert.doesNotMatch(p, /budi|rahasia|a1a1|081234|token/);
  assert.equal(rapikanJalur("/anggota/12?x=1"), "/anggota/:id");
  assert.equal(rapikanJalur("/o/pertamina-nre#a"), "/o/:id");
  assert.equal(rapikanJalur("/daftar/lacak"), "/daftar/lacak");
});

test("galat sama digabung per sidik; cepat diagregat; hanya admin yang membaca", async () => {
  const galat = { j: "galat", pesan: "TypeError: x budi@contoh.id", berkas: "/a/h_admin-0123456789.js", baris: 3, halaman: "/anggota/7", versi: "0123456789", peramban: "chrome" };
  assert.equal((await kirim(galat)).status, 204);
  assert.equal((await kirim(galat)).status, 204);
  assert.equal((await kirim({ j: "cepat", halaman: "/", lcp: 1000, cls: 0.5, inp: -1 })).status, 204);
  assert.equal((await kirim({ j: "cepat", halaman: "/", lcp: 5000 })).status, 204);
  assert.equal((await kirim({ j: "lain" })).status, 422);
  const d = await lihat();
  assert.deepEqual([d.galat.length, d.galat[0].jumlah, d.galat[0].halaman], [1, 2, "/anggota/:id"]);
  assert.doesNotMatch(JSON.stringify(d), /budi/);
  const lcp = d.cepat.find((x) => x.metrik === "lcp");
  assert.deepEqual([lcp.n, lcp.baik, lcp.buruk, lcp.jumlah], [2, 1, 1, 6000]);
  assert.equal(d.cepat.some((x) => x.metrik === "inp"), false);
  await assert.rejects(async () => rute["GET /api/admin/pantau"](minta("/api/admin/pantau"), E, {}, ANGGOTA), /dilarang/);
});

test("tugas dicatat berhasil dan gagal tanpa melempar", async () => {
  await catatTugas(E, "uji-ok", async () => {});
  await catatTugas(E, "uji-gagal", async () => { throw new Error("rusak 'rahasia'"); });
  const t = Object.fromEntries((await lihat()).tugas.map((x) => [x.nama, x]));
  assert.deepEqual([t["uji-ok"].ok, t["uji-gagal"].ok, t["uji-gagal"].gagal], [1, 0, 1]);
  assert.doesNotMatch(t["uji-gagal"].catatan, /rahasia/);
});

test("lewat router: tanpa sesi 401, lintas situs 403", async () => {
  const req = (o) => worker.fetch(minta("/api/pantau", { metode: "POST", badan: { j: "lain" }, ...o }), E, {});
  assert.equal((await req({})).status, 401);
  assert.equal((await req({ origin: "https://jahat.test" })).status, 403);
  assert.equal((await req({ origin: null })).status, 403);
});

test("tanpa migrasi 0058: kirim dan tugas tetap jalan, baca admin 503", async () => {
  for (const t of ["pantau_galat", "pantau_cepat", "tugas_jalan"]) await E.DB.prepare("DROP TABLE " + t).run();
  assert.equal((await kirim({ j: "galat", pesan: "x", halaman: "/" })).status, 204);
  assert.equal((await kirim({ j: "cepat", halaman: "/", lcp: 1 })).status, 204);
  await catatTugas(E, "uji", async () => {});
  await assert.rejects(lihat, (e) => e.kode === "fitur_belum_aktif");
});
