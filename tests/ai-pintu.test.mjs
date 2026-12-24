// ai_pintu: plafon bersama, catatan tanpa isi, galat = null, tabel belum ada tetap jalan, cache jawaban. D1 lokal nyata.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { buatEnv } from "./_bantu.mjs";
import { aiJalan, PLAFON_AI } from "../src/ai_pintu.js";
import { tanya } from "../src/tanya.js";

let E, tutup;
before(async () => { ({ env: E, tutup } = await buatEnv()); });
after(async () => { await tutup?.(); });
const baris = async () => (await E.DB.prepare("SELECT * FROM ai_log ORDER BY id").all()).results;

test("mencatat sidik, panjang, klaim; isi pertanyaan tidak tersimpan; galat jadi null", async () => {
  E.AI = { run: async () => ({ response: "ok" }) };
  const r = await aiJalan(E, { fitur: "uji", model: "m", masukan: {}, tanya: "rahasia sekali", periksa: () => ({ nilai: 7, sah: 2, dibuang: 1 }) });
  assert.equal(r, 7);
  E.AI = { run: async () => { throw new Error("mati"); } };
  assert.equal(await aiJalan(E, { fitur: "uji", model: "m", masukan: {} }), null);
  const [a, b] = await baris();
  assert.deepEqual([a.ok, a.sah, a.dibuang, a.panjang, a.sidik.length], [1, 2, 1, 14, 16]);
  assert.equal(b.ok, 0);
  assert.doesNotMatch(JSON.stringify([a, b]), /rahasia/);
});

test("plafon harian bersama: lewat batas, model tidak dipanggil", async () => {
  let n = 0; E.AI = { run: async () => { n++; return {}; } };
  await E.DB.prepare("UPDATE laju SET jumlah = ? WHERE kunci = 'ai-semua'").bind(PLAFON_AI).run();
  assert.equal(await aiJalan(E, { fitur: "uji", model: "m", masukan: {} }), null);
  assert.equal(n, 0);
  await E.DB.prepare("DELETE FROM laju WHERE kunci = 'ai-semua'").run();
});

test("tabel ai_log belum ada: AI tetap jalan", async () => {
  await E.DB.prepare("DROP TABLE ai_log").run();
  E.AI = { run: async () => "hasil" };
  assert.equal(await aiJalan(E, { fitur: "uji", model: "m", masukan: {}, tanya: "x" }), "hasil");
});

test("cache: pertanyaan sama (beda huruf dan tanda) tidak memanggil model dua kali; data berubah = panggil lagi", async () => {
  const peta = new Map();
  globalThis.caches = { default: { match: async (r) => peta.get(r.url)?.clone(), put: async (r, v) => { peta.set(r.url, v); } } };
  try {
    let n = 0; E.AI = { run: async () => { n++; return { response: { klaim: [] } }; } };
    E.ASSETS = { fetch: async (r) => new Response(r.url.endsWith("cari/proyek.json") ? JSON.stringify([{ j: "PLTU Suralaya", s: "6025 MW", u: "/p/1" }]) : "[]") };
    await tanya(E, { id: 1 }, "Berapa kapasitas Suralaya?");
    const d = await tanya(E, { id: 2 }, "berapa  KAPASITAS suralaya");
    assert.equal(n, 1); assert.equal(d.dari_cache, true); assert.equal(d.pertanyaan, "berapa KAPASITAS suralaya");
    E.CF_VERSION_METADATA = { id: "baru" };
    await tanya(E, { id: 1 }, "Berapa kapasitas Suralaya?");
    assert.equal(n, 2);
  } finally { delete globalThis.caches; delete E.CF_VERSION_METADATA; }
});
