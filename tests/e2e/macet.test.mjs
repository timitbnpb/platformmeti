// G45-506: tinjauan peringatan proyek macet (fitur 71) pada worker.fetch utuh + D1 LOKAL nyata. Tujuh peran, abaikan tanpa alasan atau tanggal ditolak,
// putusan berlaku sampai tanggalnya, cache 5 menit (Cache API tiruan) dibersihkan saat putusan berubah.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { buatEnv } from "../_bantu.mjs";
import { semuaPeran, panggil } from "../fixture/gelombang4.mjs";
import * as hak from "../../src/hak.js";

const POTRET = JSON.stringify({ baris: [{ id: "pj_0001", skor: 0.54 }, { id: "pj_0002", skor: 0.3 }, { id: "pj_0003", skor: 0.8 }] });
const ASSETS = { fetch: async (req) => (new URL(req.url).pathname === "/data/proyek_macet.json" ? new Response(POTRET) : new Response("x", { status: 404 })) };
const hari = (d) => new Date(Date.now() + 7 * 3600e3 + d * 86400e3).toISOString().slice(0, 10);

let E, tutup, P;
const q = (s, ...b) => E.DB.prepare(s).bind(...b);
const j = (c, m, u, badan) => panggil(E, c, u, { metode: m, badan });
const ALASAN = "Data sumber keliru, menunggu koreksi pengembang";
const set = (peran, proyek, badan) => j(P[peran].cookie, "PUT", `/api/admin/macet/${proyek}`, badan);
const baris = async (proyek) => q("SELECT putusan, alasan, sampai FROM macet_tinjau WHERE proyek_id = ?", proyek).first();

before(async () => { ({ env: E, tutup } = await buatEnv({ tambahan: { ASSETS } })); P = await semuaPeran(E); });
after(async () => { await tutup?.(); delete globalThis.caches; });

test("tanpa sesi: tiga rute 401 (D19)", async () => {
  assert.equal((await j(null, "GET", "/api/macet/tinjauan")).status, 401);
  assert.equal((await j(null, "GET", "/api/admin/macet")).status, 401);
  assert.equal((await j(null, "PUT", "/api/admin/macet/pj_0001", {})).status, 401);
});

test("baca putusan aktif: semua peran yang masuk 200", async () => {
  for (const peran of ["anggota", "pengurus", "kurator", "wilayah", "admin", "super"]) assert.equal((await j(P[peran].cookie, "GET", "/api/macet/tinjauan")).status, 200, peran);
});

test("tulis: kurator, pengurus, admin, super; anggota dan wilayah 403 tanpa mengubah D1", async () => {
  for (const peran of ["anggota", "wilayah"]) {
    assert.equal((await set(peran, "pj_0001", { putusan: "pantau" })).status, 403, peran);
    assert.equal((await j(P[peran].cookie, "GET", "/api/admin/macet")).status, 403, peran);
  }
  assert.equal(await baris("pj_0001"), null, "ditolak = tidak ada baris");
  for (const [i, peran] of ["kurator", "pengurus", "admin", "super"].entries()) {
    assert.equal((await set(peran, "pj_0001", { putusan: "pantau" })).status, 200, peran);
    assert.equal((await j(P[peran].cookie, "GET", "/api/admin/macet")).status, 200, peran);
    assert.ok(i >= 0);
  }
});

test("abaikan wajib alasan dan sampai; tanggal nyata dan tidak di masa lalu; kunci asing ditolak", async () => {
  for (const badan of [
    { putusan: "abaikan" }, { putusan: "abaikan", alasan: ALASAN }, { putusan: "abaikan", sampai: hari(10) }, { putusan: "abaikan", alasan: "pdk", sampai: hari(10) },
    { putusan: "abaikan", alasan: ALASAN, sampai: hari(-1) }, { putusan: "abaikan", alasan: ALASAN, sampai: "2027-02-30" }, { putusan: "abaikan", alasan: ALASAN, sampai: "besok" },
    { putusan: "pantau", sampai: hari(10) }, { putusan: "hapus" }, { putusan: "pantau", skor: 1 }, {},
  ]) assert.equal((await set("kurator", "pj_0002", badan)).status, 422, JSON.stringify(badan));
  assert.equal(await baris("pj_0002"), null, "semua ditolak: tidak ada baris");
  assert.equal((await set("kurator", "pj_0002", { putusan: "abaikan", alasan: ALASAN, sampai: hari(0) })).status, 200, "sampai hari ini sah (batas tepat)");
  assert.deepEqual(await baris("pj_0002"), { putusan: "abaikan", alasan: ALASAN, sampai: hari(0) });
});

test("proyek di luar potret peringatan 404; id berpola salah 422", async () => {
  assert.equal((await set("kurator", "pj_9999", { putusan: "pantau" })).status, 404);
  assert.equal((await set("kurator", "p", { putusan: "pantau" })).status, 422);
});

test("putusan berlaku sampai tanggalnya: besok masih tampil, lusa hilang dari baca tetapi tetap di tinjauan kurator", async () => {
  assert.equal((await set("admin", "pj_0003", { putusan: "abaikan", alasan: ALASAN, sampai: hari(1) })).status, 200);
  const dapat = async (h) => (await hak.macetTinjauDaftar(E, { ...P.anggota, status: "aktif" }, h)).map((x) => x.proyek_id);
  assert.ok((await dapat(hari(0))).includes("pj_0003"));
  assert.ok((await dapat(hari(1))).includes("pj_0003"), "hari terakhir masih berlaku");
  assert.ok(!(await dapat(hari(2))).includes("pj_0003"), "sesudah tanggalnya peringatan muncul lagi");
  const adm = await hak.macetTinjauAdmin(E, P.admin, hari(2));
  assert.equal(adm.find((x) => x.proyek_id === "pj_0003").lewat, true);
});

test("bentuk respons baca: tanpa alasan dan tanpa pemutus; admin memuat alasan dan nama pemutus", async () => {
  const baca = await j(P.anggota.cookie, "GET", "/api/macet/tinjauan");
  assert.ok(baca.json.baris.length >= 2);
  for (const x of baca.json.baris) assert.deepEqual(Object.keys(x).sort(), ["proyek_id", "putusan", "sampai"]);
  assert.ok(!baca.teks.includes("menunggu koreksi pengembang"));
  const adm = await j(P.kurator.cookie, "GET", "/api/admin/macet");
  const r = adm.json.baris.find((x) => x.proyek_id === "pj_0002");
  assert.equal(r.alasan, ALASAN);
  assert.ok(r.oleh_nama);
  assert.ok(!("oleh" in r) && !adm.teks.includes("@"), "tanpa id akun dan surel");
});

test("ganti putusan = satu baris per proyek; jejak mencatat tiap perubahan tanpa alasan", async () => {
  await set("kurator", "pj_0001", { putusan: "selesai" });
  assert.equal((await q("SELECT COUNT(*) AS n FROM macet_tinjau WHERE proyek_id = 'pj_0001'").first()).n, 1);
  assert.equal((await baris("pj_0001")).putusan, "selesai");
  const jejak = (await q("SELECT aksi, tabel, baris_id, ke FROM jejak WHERE tabel = 'macet_tinjau' AND baris_id = 'pj_0001'").all()).results;
  assert.ok(jejak.length >= 2 && jejak.every((x) => x.aksi === "tinjau"));
  assert.ok(!JSON.stringify(jejak).includes("menunggu koreksi"));
});

test("cache 5 menit: baca kedua kena cache, tulis membersihkannya (Cache API tiruan)", async () => {
  const simpan = new Map();
  globalThis.caches = { default: {
    match: async (k) => simpan.get(k.url)?.clone(),
    put: async (k, r) => { simpan.set(k.url, r.clone()); },
    delete: async (k) => simpan.delete(k.url),
  } };
  try {
    const waitUntil = async (res) => res;
    const worker = (await import("../../src/worker.js")).default, { minta } = await import("../_bantu.mjs");
    const baca = async () => { const r = await worker.fetch(minta("/api/macet/tinjauan", { cookie: P.anggota.cookie }), E, { waitUntil: (p) => p }); await new Promise((s) => setTimeout(s, 20)); return r; };
    const a = await baca();
    assert.equal(a.headers.get("x-cache"), null);
    assert.equal(a.headers.get("cache-control"), "private, no-store", "klien tetap menerima PRIVAT");
    await new Promise((s) => setTimeout(s, 20));
    const b = await baca();
    assert.equal(b.headers.get("x-cache"), "hit");
    await set("kurator", "pj_0001", { putusan: "pantau" });
    const c = await baca();
    assert.equal(c.headers.get("x-cache"), null, "putusan baru membersihkan cache");
    assert.equal((await c.json()).baris.find((x) => x.proyek_id === "pj_0001").putusan, "pantau");
    assert.ok(waitUntil);
  } finally { delete globalThis.caches; }
});
