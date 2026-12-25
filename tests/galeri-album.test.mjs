// Album foto acara (0091): izin tayang, ganda SHA-256, mirip menurut jarak Hamming, metadata ditolak. D1 nyata lokal.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { buatEnv, minta } from "./_bantu.mjs";
import { semuaPeran } from "./fixture/gelombang4.mjs";
import worker from "../src/worker.js";
import { jarakSidik } from "../src/hak.js";

let E, tutup, A, album;
const R2 = new Map();
const BERKAS = { put: async (k, v) => { R2.set(k, new Uint8Array(v)); }, get: async (k) => (R2.has(k) ? { body: new Response(R2.get(k)).body } : null), delete: async (k) => { R2.delete(k); } };
before(async () => { ({ env: E, tutup } = await buatEnv({ tambahan: { BERKAS } })); A = await semuaPeran(E); });
after(async () => { await tutup?.(); });

async function panggil(siapa, jalur, { metode = "GET", badan, form } = {}) {
  let req = minta(jalur, { metode, badan, cookie: siapa ? A[siapa].cookie : undefined });
  if (form) req = new Request("https://uji.test" + jalur, { method: metode, body: form, headers: { origin: "https://uji.test", "x-pb": "1", cookie: A[siapa].cookie } });
  const r = await worker.fetch(req, E, { waitUntil() {} });
  return { status: r.status, j: (r.headers.get("content-type") || "").includes("json") ? await r.json() : null };
}
const jpg = (isi) => new Uint8Array([0xff, 0xd8, 0xff, 0xda, isi, 0xff, 0xd9]);
const foto = (isi, sidik, besar = jpg(isi)) => {
  const f = new FormData();
  for (const [k, v] of Object.entries({ sidik, lebar: "1600", tinggi: "900" })) f.set(k, v);
  f.set("foto", new File([besar], "a.jpg"));
  f.set("kecil", new File([jpg(isi + 100)], "k.jpg"));
  return panggil("admin", `/api/admin/galeri/album/${album}/foto`, { metode: "POST", form: f });
};

test("jarak Hamming", () => {
  assert.equal(jarakSidik("0000000000000000", "00000000000000ff"), 8);
  assert.equal(jarakSidik("ffffffffffffffff", "0000000000000000"), 64);
});

test("unggah, ganda, mirip, izin tayang, buang", async () => {
  assert.equal((await panggil("pengurus", "/api/admin/galeri/album", { metode: "POST", badan: { judul: "Rapat uji" } })).status, 403);
  album = (await panggil("admin", "/api/admin/galeri/album", { metode: "POST", badan: { judul: "Rapat uji", tanggal: "2026-12-01", kategori: "rapat" } })).j.id;
  const a = await foto(1, "0000000000000000");
  assert.deepEqual([a.status, a.j.kembar_dari], [201, null]);
  const b = await foto(2, "00000000000000ff"); // jarak 8: mirip
  assert.equal(b.j.kembar_dari, a.j.id);
  const c = await foto(3, "000000000001ffff"); // jarak 17 ke a, 9 ke b: bukan mirip
  assert.equal(c.j.kembar_dari, null);
  const n = R2.size, g = await foto(1, "0000000000000000");
  assert.deepEqual([g.status, g.j.kode, g.j.id], [409, "foto_ganda", a.j.id]);
  const exif = new Uint8Array([0xff, 0xd8, 0xff, 0xe1, 0x00, 0x10, ...new TextEncoder().encode("Exif\0\0"), 0, 0, 0, 0, 0, 0, 0, 0, 0xff, 0xd9]);
  assert.equal((await foto(4, "0000000000000000", exif)).status, 422);
  assert.equal(R2.size, n);

  // belum berizin: tak terlihat di daftar, rincian, maupun berkas
  assert.deepEqual((await panggil("anggota", "/api/galeri/album")).j.baris, []);
  assert.equal((await panggil("anggota", `/api/galeri/album/${album}`)).status, 404);
  assert.equal((await panggil("anggota", `/api/galeri/foto/${a.j.id}`)).status, 404);
  assert.equal((await panggil("admin", `/api/galeri/foto/${a.j.id}?kecil=1`)).status, 200);
  assert.equal((await panggil("admin", "/api/galeri/album")).j.baris[0].kembar, 1);
  assert.equal((await panggil("admin", "/api/galeri/album")).j.baris[0].kategori, "rapat");
  assert.equal((await panggil("admin", `/api/admin/galeri/album/${album}`, { metode: "PATCH", badan: { kategori: "asing" } })).status, 422);

  assert.equal((await panggil("admin", "/api/admin/galeri/foto", { metode: "POST", badan: { ids: [a.j.id], izin: "tayang" } })).j.jumlah, 1);
  const r = (await panggil("anggota", `/api/galeri/album/${album}`)).j;
  assert.deepEqual(r.foto.map((x) => x.id), [a.j.id]);
  assert.ok(!("kembar_dari" in r.foto[0]) && !("izin" in r.foto[0]));
  assert.equal((await panggil("anggota", `/api/galeri/foto/${a.j.id}`)).status, 200);
  assert.equal((await panggil("anggota", `/api/galeri/foto/${b.j.id}`)).status, 404);
  assert.equal((await panggil(null, `/api/galeri/foto/${a.j.id}`)).status, 401);

  await panggil("admin", `/api/admin/galeri/album/${album}`, { metode: "PATCH", badan: { status: "ditarik" } });
  assert.equal((await panggil("anggota", `/api/galeri/foto/${a.j.id}`)).status, 404);

  assert.equal((await panggil("admin", `/api/admin/galeri/foto/${a.j.id}`, { metode: "DELETE" })).status, 200);
  assert.equal(R2.size, n - 2);
  assert.equal((await panggil("admin", `/api/galeri/album/${album}`)).j.foto.find((x) => x.id === b.j.id).kembar_dari, null);
});
