// REKOMENDASI-150 94, 95: /api/status memberi id versi tayang dan menandai tugas harian yang berhenti sukses. D1 lokal nyata.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import worker from "../src/worker.js";
import { catatTugas } from "../src/kesehatan.js";
import { buatEnv, minta } from "./_bantu.mjs";

let env, tutup;
before(async () => { ({ env, tutup } = await buatEnv()); });
after(() => tutup());
const status = async (e = env) => (await worker.fetch(minta("/api/status"), e, { waitUntil() {} })).json();
const jam = (n) => Math.floor(Date.now() / 1000) - n * 3600;
const catat = (nama, umur, ok) => env.DB.prepare("INSERT INTO tugas_jalan (nama, mulai, ms, ok) VALUES (?, ?, 1, ?)").bind(nama, jam(umur), ok ? 1 : 0).run();

test("versi = id versi Cloudflare, bukan dev", async () => {
  assert.equal((await status({ ...env, CF_VERSION_METADATA: { id: "0f9a-versi" } })).versi, "0f9a-versi");
  assert.equal((await status()).versi, "dev");
});

test("tugas harian: sehat saat baru sukses, turun saat sapu gagal dua hari, pengingat tiap jam tidak menutupi", async () => {
  assert.deepEqual([(await status()).tugas_terakhir, (await status()).tugas_sehat], [null, true]);   // belum pernah jalan
  await catat("sapu", 72, true); await catat("sosmed", 2, true);
  await env.DB.prepare("DELETE FROM tugas_jalan WHERE nama = 'sapu' AND ok = 0").run();
  await catat("sapu", 48, false); await catat("sapu", 24, false); await catat("pengingat-acara", 0, true);
  let s = await status();
  assert.equal(s.tugas_sehat, false);
  assert.ok(Math.abs(s.tugas_terakhir - jam(72)) < 5);
  await catatTugas(env, "sapu", async () => {});
  s = await status();
  assert.equal(s.tugas_sehat, true);
  await catat("rentang-ip", 1, false);   // tugas yang belum pernah sukses
  assert.deepEqual([(await status()).tugas_terakhir, (await status()).tugas_sehat], [0, false]);
});
