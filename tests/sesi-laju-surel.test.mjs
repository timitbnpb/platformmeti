// Laju surel naik atomik sebelum PBKDF2, turun satu bila login benar (D1 lokal nyata); gantiJudul meng-escape; cn.svg publik.
import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import worker from "../src/worker.js";
import * as hak from "../src/hak.js";
import { hashSandi } from "../src/sandi.js";
import { gantiJudul, sha } from "../src/util.js";
import { buatEnv, minta } from "./_bantu.mjs";

let env, tutup, n = 0;
const ctx = { waitUntil() {} };
const kirim = (req) => worker.fetch(req, env, ctx);
const masuk = (surel, sandi, ip = `198.51.100.${++n}`) => kirim(minta("/api/masuk", { metode: "POST", badan: { surel, sandi }, ip }));
const kunci = async (surel) => `masuk-surel:${(await sha(surel)).slice(0, 32)}`;

before(async () => {
  ({ env, tutup } = await buatEnv());
  const h = await hashSandi("sandi-benar-1");
  await env.DB.prepare("INSERT INTO akun (surel, nama, peran, status, garam, sandi, iterasi) VALUES (?,?,?,?,?,?,?)")
    .bind("a@contoh.id", "A", "anggota", "aktif", h.garam, h.hash, h.iterasi).run();
});
after(async () => { await tutup(); });

test("login benar tidak menaikkan penghitung surel", async () => {
  for (let i = 0; i < 12; i++) assert.equal((await masuk("a@contoh.id", "sandi-benar-1")).status, 200);
  assert.equal(await hak.bacaLaju(env, await kunci("a@contoh.id"), 900), 0);
});

test("bacaLaju tidak menulis", async () => {
  const k = "masuk-surel:tidakada";
  assert.equal(await hak.bacaLaju(env, k, 900), 0);
  assert.equal(await hak.bacaLaju(env, k, 900), 0);
  assert.equal(await hak.catatLaju(env, k, 900), 1);
  assert.equal(await hak.bacaLaju(env, k, 900), 1);
});

const naikkan = async (surel, n) => { const k = await kunci(surel); for (let i = 0; i < n; i++) await hak.catatLaju(env, k, 900); };

test("satu IP yang menebak sampai terkunci tidak mengunci pemilik akun di IP lain", async () => {
  for (let i = 0; i < 10; i++) assert.equal((await masuk("a@contoh.id", "salah", "192.0.2.9")).status, 401);
  assert.equal((await masuk("a@contoh.id", "salah", "192.0.2.9")).status, 429);
  assert.equal((await masuk("a@contoh.id", "sandi-benar-1")).status, 200);
});

test("50 gagal dari banyak IP mengunci surel (429), termasuk untuk sandi benar; surel lain tetap bisa", async () => {
  await naikkan("a@contoh.id", 50 - (await hak.bacaLaju(env, await kunci("a@contoh.id"), 900)));
  assert.equal(await hak.bacaLaju(env, await kunci("a@contoh.id"), 900), 50);
  assert.equal((await masuk("a@contoh.id", "sandi-benar-1")).status, 429);
  assert.equal((await masuk("lain@contoh.id", "salah")).status, 401);
});

test("20 percobaan paralel ke satu surel: paling banyak 10 yang sampai PBKDF2, sisanya 429", async () => {
  const s = "paralel@contoh.id";
  await naikkan(s, 40);
  const hasil = await Promise.all(Array.from({ length: 20 }, () => masuk(s, "salah")));
  const kode = hasil.map((r) => r.status);
  assert.equal(kode.filter((k) => k === 401).length, 10);
  assert.equal(kode.filter((k) => k === 429).length, 10);
});

test("kurangiLaju turun satu dan tidak pernah di bawah 0", async () => {
  const k = "masuk-surel:kurang";
  await hak.catatLaju(env, k, 900);
  await hak.kurangiLaju(env, k, 900);
  await hak.kurangiLaju(env, k, 900);
  assert.equal(await hak.bacaLaju(env, k, 900), 0);
});

test("laju IP tetap menghitung semua percobaan", async () => {
  const ip = "198.51.100.250";
  for (let i = 0; i < 10; i++) await masuk(`b${i}@contoh.id`, "salah", ip);
  assert.equal((await masuk("b@contoh.id", "salah", ip)).status, 429);
});

test("gantiJudul meng-escape &<>\"' dan tidak membuang", () => {
  const h = gantiJudul("<html><title>x</title></html>", `A&B <i> "q" 'k'`);
  assert.equal(h, "<html><title>A&#38;B &#60;i&#62; &#34;q&#34; &#39;k&#39;</title></html>");
});

test("/img/bendera/cn.svg publik tanpa sesi (bukan alih ke /masuk)", async () => {
  assert.equal((await kirim(minta("/img/bendera/cn.svg"))).status, 200);
  assert.equal((await kirim(minta("/img/bendera/xx.svg"))).status, 302);
});
