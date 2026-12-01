// Tinjauan keamanan lanjutan: tanpaTabel galat keras, cabut ICS, daftar putih host foto, saring vektor, x-permintaan.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { buatEnv } from "./_bantu.mjs";
import worker from "../src/worker.js";
import * as hak from "../src/hak.js";
import { sha } from "../src/util.js";
import { HOST_FOTO } from "../src/foto_berita.js";
import { vektorBoleh } from "../src/tanya.js";

let E, tutup, cookie, akunId;
const H = { origin: "https://uji.test", "x-pb": "1", "cf-connecting-ip": "203.0.113.9" };
const minta = (m, p, { masuk = true, h = {} } = {}) => worker.fetch(new Request("https://uji.test" + p, { method: m, headers: { ...H, ...(masuk ? { cookie } : {}), ...h } }), E, { waitUntil() {} });
const icsToken = async (r) => new URL((await r.json()).url).searchParams.get("t");

before(async () => {
  ({ env: E, tutup } = await buatEnv());
  E.ASSETS = { fetch: async () => new Response("BEGIN:VCALENDAR", { status: 200 }) };
  E.ICS_RAHASIA = "r".repeat(32);
  const r = await E.DB.prepare("INSERT INTO akun (surel, nama, peran, status, garam, sandi, iterasi) VALUES (?,?,?, 'aktif', ?, ?, 100000)").bind("k@uji.test", "K", "anggota", "a".repeat(32), "a".repeat(64)).run();
  akunId = r.meta.last_row_id;
  const token = "e".repeat(64);
  await hak.catatSesi(E, { idHash: await sha(token), akunId, peran: "anggota", sampai: Math.floor(Date.now() / 1000) + 3600, ipHash: "h" });
  cookie = `sesi=${token}`;
});
after(async () => { await tutup?.(); });

test("tanpaTabel: tabel hilang = log berlabel + galat 503 fitur_belum_aktif, tanpa SQL di pesan", async () => {
  const log = []; const asli = console.error; console.error = (...a) => log.push(a.join(" "));
  try {
    await E.DB.exec("DROP TABLE koreksi_usul");
    await assert.rejects(hak.koreksiDaftar(E, { id: 1, peran: "super" }, "menunggu"), (e) => e.status === 503 && e.kode === "fitur_belum_aktif" && !/SELECT|FROM|koreksi_usul/i.test(e.message));
  } finally { console.error = asli; }
  assert.ok(log.some((l) => /skema: tabel koreksi_usul belum ada, migrasi belum diterapkan/.test(l)), log.join("|"));
});

test("ICS: token lama sah di versi 0, cabut mematikannya, token baru sah", async () => {
  const lama = await icsToken(await minta("GET", "/api/kalender/tautan"));
  assert.match(lama, /^\d+\.[0-9a-f]{64}$/);
  const ics = (t) => minta("GET", "/kalender.ics?t=" + t, { masuk: false });
  assert.equal((await ics(lama)).status, 200);
  assert.equal((await minta("POST", "/api/kalender/tautan/cabut", { masuk: false })).status, 401);
  assert.equal((await minta("POST", "/api/kalender/tautan/cabut", { h: { "x-pb": "0" } })).status, 403);
  const baru = await icsToken(await minta("POST", "/api/kalender/tautan/cabut"));
  assert.match(baru, /^\d+\.1\.[0-9a-f]{64}$/);
  assert.equal((await ics(lama)).status, 401);
  assert.equal((await ics(baru)).status, 200);
  assert.equal((await ics(baru.replace(".1.", ".0."))).status, 401);
  assert.equal(await icsToken(await minta("GET", "/api/kalender/tautan")), baru);
  const j = await E.DB.prepare("SELECT aksi FROM jejak WHERE tabel = 'akun_ics'").all();
  assert.equal(j.results.length, 1);
});

test("foto berita: tiap host di data masuk daftar putih; host lain 404 tanpa fetch keluar", async () => {
  const data = JSON.parse(readFileSync(new URL("../public/data/berita_foto.json", import.meta.url), "utf8"));
  const luput = [...new Set(Object.values(data).map((u) => new URL(u).hostname))].filter((h) => !HOST_FOTO.has(h));
  assert.deepEqual(luput, [], "host baru di berita_foto.json: tambahkan ke HOST_FOTO (src/foto_berita.js)");
  E.ASSETS = { fetch: async () => new Response(JSON.stringify({ abcdef12: "https://evil.example/x.jpg" })) };
  const orig = globalThis.fetch; let keluar = 0; globalThis.fetch = async () => { keluar++; return new Response("x"); };
  try { assert.equal((await minta("GET", "/api/foto-berita/abcdef12")).status, 404); } finally { globalThis.fetch = orig; }
  assert.equal(keluar, 0);
});

test("vektor: peran rendah tidak menerima metadata lapis anggota/orang", () => {
  const m = (jenis, url) => ({ jenis, teks: "t", url });
  assert.equal(vektorBoleh(m("PLTU", "/peta?l=pltu")), true);
  for (const x of [m("Orang", "/orang/1"), m("Pakar", "/pakar/2"), m("PLTU", "/anggota/3"), m("Anggota", "/profil/4"), { jenis: "PLTU", url: "/p/1" }]) assert.equal(vektorBoleh(x), false, JSON.stringify(x));
});

test("x-permintaan memakai cf-ray bila ada, UUID bila tidak", async () => {
  const a = await minta("GET", "/api/status", { masuk: false, h: { "cf-ray": "8abc123-CGK" } });
  assert.equal(a.headers.get("x-permintaan"), "8abc123-CGK");
  const b = await minta("GET", "/api/status", { masuk: false });
  assert.match(b.headers.get("x-permintaan"), /^[0-9a-f-]{36}$/);
});
