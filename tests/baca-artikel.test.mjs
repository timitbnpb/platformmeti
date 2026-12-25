// Jumlah dibaca artikel (0093) lewat worker.fetch utuh, D1 LOKAL nyata: sekali per pembaca per artikel per hari, bot tidak dihitung, laju, tanpa identitas tersimpan, D1 mati.
// Rute: GET /api/baca, POST /api/baca/:id
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import worker from "../src/worker.js";
import * as hak from "../src/hak.js";
import { tglWIB } from "../src/lalin.js";
import { buatEnv, minta } from "./_bantu.mjs";
import { semuaPeran } from "./fixture/gelombang4.mjs";

const SIARAN = { dibangun_pada: "2026-12-01", baris: [{ id: "sp-uji-1", jenis: "siaran_pers", judul: "Artikel uji satu" }, { id: "sp-uji-2", jenis: "siaran_pers", judul: "Artikel uji dua" }] };
const ASSETS = { fetch: async (req) => (new URL(req.url).pathname === "/data/siaran_pers.json" ? Response.json(SIARAN) : new Response("aset", { status: 200 })) };
const CHROME = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36";

let E, tutup, P;
before(async () => { ({ env: E, tutup } = await buatEnv({ tambahan: { ASSETS } })); P = await semuaPeran(E); });
after(async () => { await tutup?.(); });
const q = (s, ...v) => E.DB.prepare(s).bind(...v);
const panggil = async (jalur, { siapa = P.anggota, metode = "GET", ua = CHROME, bahasa = "id-ID,id;q=0.9" } = {}) => {
  const r = await worker.fetch(minta(jalur, { metode, cookie: siapa?.cookie, header: { "user-agent": ua, ...(bahasa && { "accept-language": bahasa }) } }), E, { waitUntil() {} });
  const teks = await r.text(); let json = null; try { json = JSON.parse(teks); } catch { /* bukan JSON */ }
  return { status: r.status, json, teks };
};
const baca = (id, o) => panggil("/api/baca/" + id, { metode: "POST", ...o });
const jumlah = async (id) => (await q("SELECT n FROM baca_artikel WHERE artikel = ?", id).first())?.n ?? 0;

test("tamu ditolak; belum ada pembacaan berarti daftar kosong, bukan angka karangan", async () => {
  assert.equal((await panggil("/api/baca", { siapa: null })).status, 401);
  assert.equal((await baca("sp-uji-1", { siapa: null })).status, 401);
  assert.deepEqual((await panggil("/api/baca")).json, { n: {} });
});

test("satu pembacaan per pembaca per artikel per hari; pembaca lain dan artikel lain dihitung sendiri", async () => {
  assert.deepEqual((await baca("sp-uji-1")).json, { ok: true, n: 1 });
  assert.deepEqual((await baca("sp-uji-1")).json, { ok: true, n: 1 }, "pembaca yang sama tidak dihitung dua kali");
  assert.deepEqual((await baca("sp-uji-1", { ua: CHROME + " Edg/131" })).json, { ok: true, n: 1 }, "ganti peramban bukan pembaca baru");
  assert.equal((await baca("sp-uji-1", { siapa: P.pengurus })).json.n, 2);
  assert.equal((await baca("sp-uji-2")).json.n, 1);
  assert.deepEqual((await panggil("/api/baca", { siapa: P.wilayah })).json, { n: { "sp-uji-1": 2, "sp-uji-2": 1 } });
});

test("perayap dan alat otomatis dibalas sukses tetapi tidak dihitung", async () => {
  for (const ua of ["Googlebot/2.1 (+http://www.google.com/bot.html)", "GPTBot/1.0", "curl/8.4.0", "Mozilla/5.0 HeadlessChrome/131.0", ""]) {
    const r = await baca("sp-uji-2", { siapa: P.kurator, ua });
    assert.equal(r.status, 200, ua); assert.deepEqual(r.json, { ok: true }, ua);
  }
  assert.deepEqual((await baca("sp-uji-2", { siapa: P.kurator, bahasa: null })).json, { ok: true }, "tanpa tanda peramban");
  assert.equal(await jumlah("sp-uji-2"), 1);
});

test("artikel tak dikenal, id rusak, dan butir admin yang belum terbit ditolak; butir admin yang terbit dihitung", async () => {
  for (const id of ["tidak-ada", "a", "sp%20uji", "x".repeat(61), "bm-2"]) assert.equal((await baca(id)).status, 404, id);
  await q("INSERT INTO berita_meti (ref, jenis, judul, tanggal, terbit, oleh) VALUES ('bm-1', 'siaran_pers', 'Butir admin terbit', '2026-12-01', 1, ?), ('bm-2', 'siaran_pers', 'Butir admin draf', '2026-12-01', 0, ?)", P.admin.id, P.admin.id).run();
  assert.equal((await baca("bm-2")).status, 404);
  assert.deepEqual((await baca("bm-1")).json, { ok: true, n: 1 });
  assert.equal(await jumlah("tidak-ada"), 0); assert.equal(await jumlah("bm-2"), 0);
});

test("tidak ada identitas tersimpan: sidik tidak memuat akun, garam hari lama dimusnahkan, dan hari baru dihitung lagi", async () => {
  const hari = tglWIB(Date.now()), sidik = (await q("SELECT tgl, h FROM baca_sidik").all()).results;
  assert.ok(sidik.length >= 4);
  for (const s of sidik) { assert.equal(s.tgl, hari); assert.match(s.h, /^[0-9a-f]{16}$/); }
  const semua = JSON.stringify(sidik) + JSON.stringify((await q("SELECT * FROM baca_artikel").all()).results);
  for (const a of Object.values(P)) assert.ok(!semua.includes(a.surel) && !semua.includes(a.nama), "data akun bocor ke tabel baca");
  assert.equal((await q("SELECT COUNT(*) AS n FROM jejak WHERE tabel LIKE 'baca%'").first()).n, 0, "pembacaan tidak masuk jejak");
  // hari berikutnya: garam baru, sidik lama dihapus, pembaca yang sama dihitung lagi
  const besok = "2099-01-01", buat = async (garam) => garam.slice(0, 16);
  const garamLama = (await q("SELECT garam FROM lalin_garam WHERE tgl = ?", hari).first()).garam;
  const r = await hak.bacaCatat(E, P.anggota, "sp-uji-1", besok, buat);
  assert.deepEqual(r, { n: 3, baru: true });
  assert.deepEqual((await q("SELECT DISTINCT tgl FROM baca_sidik").all()).results, [{ tgl: besok }]);
  assert.deepEqual((await q("SELECT tgl FROM lalin_garam").all()).results, [{ tgl: besok }]);
  assert.notEqual((await q("SELECT garam FROM lalin_garam WHERE tgl = ?", besok).first()).garam, garamLama);
  await assert.rejects(() => hak.bacaCatat(E, null, "sp-uji-1", besok, buat), (e) => e.status === 403);
  await assert.rejects(() => hak.bacaJumlah(E, null), (e) => e.status === 403);
  await assert.rejects(() => hak.bacaCatat(E, P.anggota, "sp uji", besok, buat), (e) => e.status === 422);
});

test("laju: lebih dari 120 pembacaan per jam per akun ditolak tanpa menambah angka", async () => {
  const awal = await jumlah("sp-uji-2");
  let akhir;
  for (let i = 0; i < 121; i++) akhir = await baca("tidak-ada", { siapa: P.super });
  assert.equal(akhir.status, 429);
  assert.equal((await baca("sp-uji-2", { siapa: P.super })).status, 429);
  assert.equal(await jumlah("sp-uji-2"), awal);
});

test("tabel belum ada: 503 fitur_belum_aktif, bukan 500 dan bukan angka nol", async () => {
  await q("DROP TABLE baca_artikel").run();
  for (const r of [await panggil("/api/baca"), await baca("sp-uji-1", { siapa: P.wilayah })]) { assert.equal(r.status, 503, r.teks); assert.equal(r.json.kode, "fitur_belum_aktif"); }
});
