// Kotak aman (0089, E-70): isi di R2 bersandi, hak per peran, alasan dan dua langkah admin, catatan akses tetap, kuota, dan hapus otomatis. D1 nyata lokal.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { buatEnv, minta } from "./_bantu.mjs";
import { semuaPeran, buatAkun, buatSesi } from "./fixture/gelombang4.mjs";
import worker from "../src/worker.js";
import { sapuKotakAman } from "../src/kotak_aman.js";

let E, tutup, A;
const R2 = new Map();
const BERKAS = { put: async (k, v) => { R2.set(k, new Uint8Array(v)); }, get: async (k) => (R2.has(k) ? { body: new Response(R2.get(k)).body } : null), delete: async (k) => { R2.delete(k); } };
const RAHASIA = "uji-".repeat(10);
before(async () => {
  ({ env: E, tutup } = await buatEnv({ tambahan: { BERKAS, KOTAK_RAHASIA: RAHASIA } }));
  A = await semuaPeran(E);
  const lain = await buatAkun(E, "anggota", { surel: "lain@example.org" });
  A.lain = { ...lain, cookie: await buatSesi(E, lain) };
});
after(async () => { await tutup?.(); });
const q = (s, ...b) => E.DB.prepare(s).bind(...b);
async function panggil(siapa, jalur, { metode = "GET", badan, form } = {}) {
  const cookie = siapa ? A[siapa].cookie : undefined;
  const req = form ? new Request("https://uji.test" + jalur, { method: metode, body: form, headers: { origin: "https://uji.test", "x-pb": "1", cookie } }) : minta(jalur, { metode, badan, cookie });
  const r = await worker.fetch(req, E, { waitUntil() {} }), b = new Uint8Array(await r.arrayBuffer()), s = new TextDecoder().decode(b);
  let j = null; try { j = JSON.parse(s); } catch { /* berkas */ }
  return { status: r.status, h: r.headers, s, j };
}
const ISI = "%PDF-1.4 contoh berkas identitas";
const form = (ubah = {}, isi = ISI) => {
  const f = new FormData();
  for (const [k, v] of Object.entries({ jenis: "ktp", keperluan: "Syarat rekening wilayah", hari: "30", setuju: "1", ...ubah })) if (v !== null) f.set(k, v);
  f.set("berkas", new File([isi], "ktp.pdf"));
  return f;
};
const simpan = (siapa, ...a) => panggil(siapa, "/api/kotak-aman", { metode: "POST", form: form(...a) });
let id;

test("berkas tersimpan bersandi; pemilik membuka kembali isi aslinya", async () => {
  const r = await simpan("anggota");
  assert.equal(r.status, 201, r.s);
  id = r.j.id;
  const b = R2.get("kotak/" + id);
  assert.ok(b && !Buffer.from(b).includes("PDF") && !Buffer.from(b).includes("identitas"));
  const o = await panggil("anggota", `/api/kotak-aman/${id}/buka`, { metode: "POST" });
  assert.deepEqual([o.status, o.s, o.h.get("cache-control"), o.h.get("content-type")], [200, ISI, "private, no-store", "application/pdf"]);
  assert.match(o.h.get("content-disposition"), /^attachment/);
});

test("masukan salah ditolak tanpa objek tertinggal", async () => {
  const n = R2.size;
  for (const u of [{ setuju: null }, { jenis: "sim" }, { hari: "365" }, { keperluan: "x" }, { asing: "1" }]) assert.equal((await simpan("anggota", u)).status, 422, JSON.stringify(u));
  assert.equal((await simpan("anggota", {}, "MZ bukan pdf")).status, 415);
  assert.equal(R2.size, n);
});

test("orang lain, pengurus, kurator, dan wilayah tidak melihat, membuka, atau menghapus", async () => {
  for (const s of ["lain", "pengurus", "kurator", "wilayah"]) {
    assert.deepEqual((await panggil(s, "/api/kotak-aman")).j.berkas, []);
    assert.equal((await panggil(s, `/api/kotak-aman/${id}/buka`, { metode: "POST" })).status, 404);
    assert.equal((await panggil(s, `/api/kotak-aman/${id}`, { metode: "DELETE" })).status, 404);
    assert.equal((await panggil(s, "/api/admin/kotak-aman")).status, 403);
    assert.equal((await panggil(s, `/api/admin/kotak-aman/${id}/buka`, { metode: "POST", badan: { alasan: "ingin tahu saja isinya" } })).status, 403);
  }
  assert.equal((await panggil(null, "/api/kotak-aman")).status, 401);
  assert.ok(R2.has("kotak/" + id));
});

test("admin: wajib dua langkah dan alasan; pemilik melihat siapa yang membuka", async () => {
  const buka = (badan) => panggil("admin", `/api/admin/kotak-aman/${id}/buka`, { metode: "POST", badan });
  const alasan = "Verifikasi pembukaan rekening wilayah";
  assert.equal((await panggil("admin", "/api/admin/kotak-aman")).j.kode, "totp_wajib");
  assert.equal((await buka({ alasan })).j.kode, "totp_wajib");
  // Jalur pemilik tidak bisa dipakai admin untuk melewati alasan.
  assert.equal((await panggil("admin", `/api/kotak-aman/${id}/buka`, { metode: "POST" })).status, 404);
  await q("INSERT INTO akun_totp (akun_id, rahasia_enc, aktif, aktif_pada) VALUES (?, ?, 1, 1)", A.admin.id, "r".repeat(60)).run();
  assert.equal((await buka({})).status, 422);
  assert.equal((await buka({ alasan: "cek" })).status, 422);
  const r = await buka({ alasan });
  assert.deepEqual([r.status, r.s], [200, ISI]);
  const d = (await panggil("admin", "/api/admin/kotak-aman")).j;
  assert.deepEqual([d.total, d.berkas[0].id, d.berkas[0].dibuka], [1, id, 1]);
  const saya = (await panggil("anggota", "/api/kotak-aman")).j.akses;
  assert.deepEqual([saya[0].aksi, saya[0].alasan, saya[0].sendiri], ["buka", alasan, false]);
});

test("catatan akses tidak bisa diubah atau dihapus", async () => {
  await assert.rejects(q("UPDATE kotak_aman_akses SET alasan = NULL").run());
  await assert.rejects(q("DELETE FROM kotak_aman_akses").run());
});

test("objek yang ditukar atau kunci yang berganti tidak terbaca", async () => {
  const b = (await simpan("lain")).j.id, asli = R2.get("kotak/" + b);
  R2.set("kotak/" + b, R2.get("kotak/" + id));
  assert.equal((await panggil("lain", `/api/kotak-aman/${b}/buka`, { metode: "POST" })).status, 503);
  R2.set("kotak/" + b, asli);
  E.KOTAK_RAHASIA = "lain".repeat(10);
  assert.equal((await panggil("lain", `/api/kotak-aman/${b}/buka`, { metode: "POST" })).status, 503);
  E.KOTAK_RAHASIA = "";
  assert.equal((await panggil("lain", "/api/kotak-aman")).j?.kode, "fitur_belum_aktif");
  assert.deepEqual([(await panggil("lain", "/api/kotak-aman")).status, (await simpan("lain")).status], [503, 503]);
  E.KOTAK_RAHASIA = RAHASIA;
  assert.equal((await panggil("lain", `/api/kotak-aman/${b}`, { metode: "DELETE" })).status, 200);
  assert.ok(!R2.has("kotak/" + b));
});

test("kuota sepuluh berkas aktif", async () => {
  for (let i = 0; i < 10; i++) assert.equal((await simpan("kurator")).status, 201);
  const n = R2.size, r = await simpan("kurator");
  assert.deepEqual([r.status, r.j.kode, R2.size], [409, "kotak_penuh", n]);
});

test("hapus otomatis saat lewat batas atau akun dinonaktifkan; keperluan ikut hilang", async () => {
  await q("UPDATE kotak_aman SET dibuat = unixepoch() - 864000, hapus_pada = unixepoch() - 1 WHERE id = ?", id).run();
  assert.equal((await panggil("anggota", `/api/kotak-aman/${id}/buka`, { metode: "POST" })).status, 404); // sebelum disapu pun sudah tertutup
  await q("UPDATE akun SET status = 'nonaktif' WHERE id = ?", A.kurator.id).run();
  assert.equal(await sapuKotakAman(E), 11);
  assert.equal(R2.size, 0);
  const r = await q("SELECT dihapus, keperluan FROM kotak_aman WHERE id = ?", id).first();
  assert.ok(r.dihapus && r.keperluan === null);
  assert.equal((await q("SELECT aksi FROM kotak_aman_akses WHERE berkas_id = ? ORDER BY id DESC LIMIT 1", id).first()).aksi, "kedaluwarsa");
  assert.equal(await sapuKotakAman(E), 0);
});
