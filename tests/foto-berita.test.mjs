// Rute GET /api/foto-berita/:id: hanya id tercatat, tanpa parameter url, header aman.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import worker from "../src/worker.js";
import { COOKIE_PALSU, DB_SESI_PALSU } from "./_bantu.mjs";

const data = JSON.parse(readFileSync(new URL("../public/data/berita_foto.json", import.meta.url), "utf8"));
const [id, asal] = Object.entries(data)[0];
const env = { DB: DB_SESI_PALSU, ASSETS: { fetch: async () => new Response(JSON.stringify(data)) } };
const panggil = (p) => worker.fetch(new Request("https://x.test" + p, { headers: { cookie: COOKIE_PALSU } }), env, {});
const fetchAsli = globalThis.fetch;

test("id tak dikenal 404; parameter url ditolak", async () => {
  assert.equal((await panggil("/api/foto-berita/zzzzzzzz")).status, 404);
  assert.equal((await panggil("/api/foto-berita/" + id + "?url=https://evil.test/a.png")).status, 404);
  assert.equal((await panggil("/api/foto-berita/" + encodeURIComponent("https://evil.test/a.png"))).status, 404);
});
test("id dikenal: fetch hanya ke url tercatat, header benar, non-gambar 404", async () => {
  const dipanggil = [];
  globalThis.fetch = async (u) => { dipanggil.push(String(u)); return new Response("PNG", { headers: { "content-type": "image/png" } }); };
  try {
    const r = await panggil("/api/foto-berita/" + id);
    assert.equal(r.status, 200);
    assert.deepEqual(dipanggil, [asal]);
    assert.equal(r.headers.get("x-content-type-options"), "nosniff");
    assert.match(r.headers.get("cache-control"), /private.*max-age=2592000/);
    assert.equal(r.headers.get("set-cookie"), null);
    globalThis.fetch = async () => new Response("<html>", { headers: { "content-type": "text/html" } });
    assert.equal((await panggil("/api/foto-berita/" + id)).status, 404);
  } finally { globalThis.fetch = fetchAsli; }
});
test("foto besar dikecilkan lewat binding IMAGES; galat kuota menyajikan byte asli", async () => {
  const besar = new Uint8Array(100 * 1024);
  const tiruan = (hasil) => ({ input: () => ({ transform: (o) => { assert.equal(o.width, 800); return { output: async () => { if (!hasil) throw new Error("9422"); return { response: () => new Response(hasil) }; } }; } }) });
  const minta = (IMAGES) => worker.fetch(new Request("https://x.test/api/foto-berita/" + id, { headers: { cookie: COOKIE_PALSU } }), { ...env, IMAGES }, {});
  globalThis.fetch = async () => new Response(besar, { headers: { "content-type": "image/jpeg" } });
  try {
    const a = await minta(tiruan("KECIL"));
    assert.equal(a.headers.get("content-type"), "image/webp"); assert.equal(await a.text(), "KECIL");
    const b = await minta(tiruan(null));
    assert.equal(b.headers.get("content-type"), "image/jpeg"); assert.equal((await b.arrayBuffer()).byteLength, besar.length);
  } finally { globalThis.fetch = fetchAsli; }
});
