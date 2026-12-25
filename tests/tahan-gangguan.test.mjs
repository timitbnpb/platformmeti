// Situs saat D1 mati: D1 lokal sungguhan (Miniflare), lalu binding DB diganti yang selalu gagal. Yang salah harus DITOLAK.
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { ambilCookie, buatEnv, minta } from "./_bantu.mjs";
import worker from "../src/worker.js";
import { lewatPutus, UMUR_JAGA } from "../src/tahan.js";
import { sha } from "../src/util.js";

const ctx = { waitUntil() {} };
const HTML = { accept: "text/html", "sec-fetch-mode": "navigate" };
const token = "a".repeat(64);
let env, tutup, jaga;
const mati = () => ({ ...env, DB: { prepare() { throw new Error("D1_ERROR: Network connection lost."); }, batch() { throw new Error("D1_ERROR: Network connection lost."); } } });
const buka = (e, jalur, cookie, opsi = {}) => worker.fetch(minta(jalur, { cookie, header: HTML, ...opsi }), e, ctx);

before(async () => {
  ({ env, tutup } = await buatEnv());
  await env.DB.prepare("INSERT INTO akun (id, surel, nama, peran, status, sandi, garam, iterasi) VALUES (901, 'jaga@uji.test', 'Uji Jaga', 'super', 'aktif', ?1, ?2, 100000), (902, 'lain@uji.test', 'Super Lain', 'super', 'aktif', ?1, ?2, 100000)").bind("a".repeat(64), "b".repeat(32)).run();
  await env.DB.prepare("INSERT INTO sesi (id_hash, akun_id, sampai) VALUES (?, 901, ?)").bind(await sha(token), Math.floor(Date.now() / 1000) + 86400).run();
  const r = await buka(env, "/proyek", "sesi=" + token);
  assert.equal(r.status, 200);
  jaga = ambilCookie(r, "jaga");
});
after(() => tutup());

test("D1 sehat: kuki jaga terbit sekali, HttpOnly, dan tidak diterbitkan ulang selama segar", async () => {
  assert.match(jaga, /^jaga=\d{10}\.[0-9a-f]{64}$/);
  assert.equal(ambilCookie(await buka(env, "/proyek", `sesi=${token}; ${jaga}`), "jaga"), null);
});

test("D1 mati, sesi baru dibuktikan: halaman dan data statis tetap terbuka, baca saja", async () => {
  const c = `sesi=${token}; ${jaga}`, e = mati();
  assert.equal((await buka(e, "/proyek", c)).status, 200);
  assert.equal((await buka(e, "/data/proyek.json", c)).status, 200);
  const s = await (await buka(e, "/api/saya", c)).json();
  assert.equal(s.baca_saja, true);
  assert.equal(s.peran, "publik");
});

test("D1 mati: layar kelola, data orang, API lain, dan tulis DITOLAK walau kuki jaga milik super", async () => {
  const c = `sesi=${token}; ${jaga}`, e = mati();
  for (const j of ["/admin", "/direktori", "/direktori-anggota", "/data/orang.json", "/data/cari/orang-1.json", "/api/admin/pantau", "/api/profil/901"]) assert.equal((await buka(e, j, c)).status, 503, j);
  const t = await worker.fetch(minta("/api/saran", { metode: "POST", badan: {}, cookie: c }), e, ctx);
  assert.equal(t.status, 503);
});

test("D1 mati: kuki jaga palsu, kedaluwarsa, milik sesi lain, atau tanpa sesi DITOLAK dengan halaman gangguan", async () => {
  const e = mati(), [exp, mac] = jaga.slice(5).split(".");
  const lewat = Math.floor(Date.now() / 1000) - 1;
  for (const [nama, c] of Object.entries({
    tanpaJaga: `sesi=${token}`, palsu: `sesi=${token}; jaga=${exp}.${"0".repeat(64)}`, diperpanjang: `sesi=${token}; jaga=${Number(exp) + 60}.${mac}`,
    kedaluwarsa: `sesi=${token}; jaga=${lewat}.${mac}`, sesiLain: `sesi=${"b".repeat(64)}; ${jaga}`,
  })) {
    const r = await buka(e, "/proyek", c);
    assert.equal(r.status, 503, nama);
    assert.equal(r.headers.get("clear-site-data"), null, nama);
    assert.ok(r.headers.get("retry-after"), nama);
  }
  const tamu = await buka(e, "/proyek", jaga);
  assert.equal(tamu.status, 302, "tanpa sesi tetap ke /masuk");
});

test("D1 hidup: kuki jaga tidak memberi apa pun; akun nonaktif atau sesi dicabut langsung keluar", async () => {
  await env.DB.prepare("UPDATE akun SET status = 'nonaktif' WHERE id = 901").run();
  const r = await buka(env, "/proyek", `sesi=${token}; ${jaga}`);
  assert.equal(r.status, 302);
  assert.match(r.headers.get("location"), /^\/masuk/);
  assert.equal((await buka(env, "/api/saya", `sesi=${token}; ${jaga}`).then((x) => x.json())).masuk, false);
  await env.DB.prepare("UPDATE akun SET status = 'aktif', wajib_ganti = 1 WHERE id = 901").run();
  assert.equal(ambilCookie(await buka(env, "/proyek", "sesi=" + token), "jaga"), null, "wajib ganti sandi tidak mendapat kuki jaga");
  assert.ok(UMUR_JAGA <= 7200);
});

test("D1 mati: Keluar tetap membuang kuki sesi, dan tanpa sesi halaman tidak bisa dibuka lagi", async () => {
  const c = `sesi=${token}; ${jaga}`, e = mati();
  const r = await worker.fetch(minta("/api/keluar", { metode: "POST", cookie: c, badan: {} }), e, ctx);
  assert.equal(r.status, 200);
  assert.match(r.headers.get("set-cookie"), /^sesi=;.*Max-Age=0/);
  const lagi = await buka(e, "/proyek", jaga);
  assert.equal(lagi.status, 302); assert.match(lagi.headers.get("location"), /masuk/);
});

test("halaman masuk dan status tetap menjawab saat D1 mati", async () => {
  const e = mati();
  assert.equal((await buka(e, "/masuk")).status, 200);
  assert.equal((await buka(e, "/api/status")).status, 503);
});

test("pemutus arus: dua gagal beruntun berhenti mencoba 10 detik, lalu mencoba lagi", async () => {
  const db = {}; let n = 0, jam = 0; const fn = async () => { n++; throw new Error("mati"); }, o = { sekarang: () => jam };
  for (let i = 0; i < 5; i++) await assert.rejects(lewatPutus(db, fn, o));
  assert.equal(n, 2);
  jam = 10001;
  assert.equal(await lewatPutus(db, async () => 7, o), 7);
  await assert.rejects(lewatPutus({}, () => new Promise(() => {}), { batas: 20 }), /terlalu lama/);
});
