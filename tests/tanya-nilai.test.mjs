// B64: POST /api/tanya/nilai lewat worker.fetch dengan D1 lokal; tanpa isi pertanyaan atau akun, tetap jalan tanpa tabel 0059.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { buatEnv, pecahSql } from "./_bantu.mjs";
import worker from "../src/worker.js";
import * as hak from "../src/hak.js";
import { sha } from "../src/util.js";

let E, tutup, cookie;
before(async () => {
  ({ env: E, tutup } = await buatEnv());
  const r = await E.DB.prepare("INSERT INTO akun (surel, nama, peran, status, garam, sandi, iterasi) VALUES (?,?,?, 'aktif', ?, ?, 100000)").bind("n@uji.test", "Uji", "anggota", "a".repeat(32), "a".repeat(64)).run();
  const token = "e".repeat(64);
  await hak.catatSesi(E, { idHash: await sha(token), akunId: r.meta.last_row_id, peran: "anggota", sampai: Math.floor(Date.now() / 1000) + 3600, ipHash: "h" });
  cookie = `sesi=${token}`;
});
after(async () => { await tutup?.(); });

const panggil = (badan, masuk = true) => worker.fetch(new Request("https://uji.test/api/tanya/nilai", { method: "POST",
  headers: { origin: "https://uji.test", "x-pb": "1", "content-type": "application/json", ...(masuk ? { cookie } : {}) }, body: JSON.stringify(badan) }), E, { waitUntil() {} });
const dasar = { pertanyaan: "rahasia sekali pertanyaannya", naik: false, alasan: "salah", mode: "data", alat: "angka_nasional", jalur: "/wilayah/32" };

test("tamu 401; alasan wajib dari daftar untuk turun; tersimpan tanpa isi", async () => {
  assert.equal((await panggil(dasar, false)).status, 401);
  for (const b of [{ ...dasar, alasan: "bebas" }, { ...dasar, naik: "ya" }, { ...dasar, pertanyaan: "" }]) assert.equal((await panggil(b)).status, 422);
  assert.deepEqual(await (await panggil(dasar)).json(), { tersimpan: true });
  assert.equal((await panggil({ ...dasar, naik: true, alasan: "salah", jalur: "bebas" })).status, 200);
  const baris = (await E.DB.prepare("SELECT * FROM ai_nilai ORDER BY id").all()).results;
  assert.deepEqual(baris.map((x) => [x.naik, x.alasan, x.jalur]), [[0, "salah", "/wilayah"], [1, null, null]]);
  assert.doesNotMatch(JSON.stringify(baris), /rahasia|akun/);
});

test("batas laju 40 per jam; skema 0059 idempoten; tanpa tabel tetap 200", async () => {
  for (const s of pecahSql(readFileSync(new URL("../migrations/0059_ai_nilai.sql", import.meta.url), "utf8"))) await E.DB.prepare(s).run();
  await E.DB.prepare("DROP TABLE ai_nilai").run();
  assert.deepEqual(await (await panggil(dasar)).json(), { tersimpan: false });
  let status;
  for (let i = 0; i < 40; i++) status = (await panggil(dasar)).status;
  assert.equal(status, 429);
});
