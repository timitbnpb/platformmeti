// Acara berbayar + materi (0072), direktori anggota (0073), pengingat iuran: D1 lokal nyata, R2 dan aset ditiru.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import worker from "../src/worker.js";
import { buatEnv, minta } from "./_bantu.mjs";
import { semuaPeran, buatAkun, buatSesi, buatKta, panggil } from "./fixture/gelombang4.mjs";

const hari = (n) => new Date(Date.now() + 7 * 3600e3 + n * 86400e3).toISOString().slice(0, 10);
const KAL = { baris: [{ slug: "forum-fiktif", judul: "Forum fiktif", tanggal: hari(10), jenis: "acara" }] };
const TARIF = { kategori: [{ kode: "individu", iuran_tahunan: 500000 }] };
const R2 = new Map();
const PDF = new TextEncoder().encode("%PDF-1.4 uji");

let E, tutup, P, ang, umum, lain;
const q = (s, ...b) => E.DB.prepare(s).bind(...b);
const j = (o, m, u, badan) => panggil(E, o?.cookie ?? null, u, { metode: m, badan });
async function mentah(o, u, data, tipe = "application/pdf") {
  const r = minta(u, { metode: "POST", cookie: o.cookie });
  const res = await worker.fetch(new Request(r.url, { method: "POST", headers: { ...Object.fromEntries(r.headers), ...(tipe ? { "content-type": tipe } : {}) }, body: data }), E, { waitUntil() {} });
  return { status: res.status, json: await res.json().catch(() => null) };
}
async function materi(o, isian) {
  const f = new FormData();
  for (const [k, v] of Object.entries(isian)) v instanceof File ? f.set(k, v) : f.set(k, v);
  return mentah(o, "/api/acara/forum-fiktif/materi", f, null);
}
async function orang(kta, sampai) {
  const a = await buatAkun(E, "anggota"); a.cookie = await buatSesi(E, a);
  if (kta) await buatKta(E, a, sampai ? { berlaku_sampai: sampai } : {});
  return a;
}
before(async () => {
  ({ env: E, tutup } = await buatEnv()); P = await semuaPeran(E);
  E.ASSETS = { fetch: async (req) => { const p = new URL(req.url).pathname; return p === "/data/kalender.json" ? new Response(JSON.stringify(KAL)) : p === "/data/keanggotaan.json" ? new Response(JSON.stringify(TARIF)) : new Response("x"); } };
  E.BERKAS = { put: async (k, v) => { R2.set(k, v); }, get: async (k) => (R2.has(k) ? { body: R2.get(k) } : null), delete: async (k) => { R2.delete(k); } };
  ang = await orang(true); umum = await orang(false); lain = await orang(true, hari(5));
});
after(async () => { await tutup?.(); });

test("tarif: admin saja; tiket berbayar baru keluar sesudah lunas", async () => {
  assert.equal((await j(null, "GET", "/api/acara/forum-fiktif")).status, 401);
  await j(P.admin, "PUT", "/api/event/forum-fiktif/atur", { terbuka: true });
  assert.equal((await j(umum, "POST", "/api/event/forum-fiktif/daftar", { jumlah: 2 })).status, 201);
  assert.ok((await j(umum, "GET", "/api/event/forum-fiktif/tiket")).json.kode, "tanpa tarif: gratis");
  assert.equal((await j(umum, "PUT", "/api/acara/forum-fiktif/tarif", { anggota: 0, umum: 1 })).status, 403);
  assert.equal((await j(P.admin, "PUT", "/api/acara/forum-fiktif/tarif", { anggota: -1, umum: 1 })).status, 422);
  assert.equal((await j(P.admin, "PUT", "/api/acara/forum-fiktif/tarif", { anggota: 0, umum: 100000 })).status, 200);
  const t = (await j(umum, "GET", "/api/acara/forum-fiktif")).json;
  assert.deepEqual([t.per, t.kurang, t.lunas], [100000, 200000, false]);
  assert.equal((await j(ang, "GET", "/api/acara/forum-fiktif")).json.per, 0);
  assert.equal((await j(umum, "GET", "/api/event/forum-fiktif/tiket")).json.kode, undefined);

  assert.equal((await mentah(umum, "/api/acara/forum-fiktif/bayar", new TextEncoder().encode("MZ"))).status, 415);
  const b = await mentah(umum, "/api/acara/forum-fiktif/bayar", PDF);
  assert.equal(b.status, 201);
  assert.equal((await mentah(umum, "/api/acara/forum-fiktif/bayar", PDF)).status, 409);
  assert.equal((await j(ang, "GET", `/api/acara/bayar/${b.json.id}/bukti`)).status, 404, "bukti orang lain");
  assert.equal((await j(umum, "GET", "/api/admin/acara-bayar")).status, 403);
  const putus = () => j(P.admin, "POST", "/api/admin/acara-bayar/" + b.json.id, { aksi: "setuju" });
  assert.equal((await putus()).status, 200);
  assert.equal((await putus()).status, 409);
  assert.ok((await j(umum, "GET", "/api/event/forum-fiktif/tiket")).json.kode);
});

test("materi: judul terlihat semua, isi hanya yang berhak", async () => {
  assert.equal((await materi(umum, { judul: "Slide uji", akses: "akun" })).status, 403);
  assert.equal((await materi(P.admin, { judul: "Palsu", akses: "akun", berkas: new File(["MZ"], "a.pdf") })).status, 415);
  const a = await materi(P.admin, { judul: "Slide anggota", akses: "anggota", berkas: new File([PDF], "a.pdf") });
  assert.equal(a.status, 201);
  assert.equal((await materi(P.admin, { judul: "Rekaman", akses: "peserta", url: "https://example.org/v" })).status, 201);
  assert.equal((await materi(P.admin, { judul: "Rekaman", akses: "peserta", url: "http://example.org/v" })).status, 422);
  const m = (await j(umum, "GET", "/api/acara/forum-fiktif")).json.materi;
  assert.deepEqual(m.map((x) => [x.boleh, x.url]), [[false, null], [false, null]]);
  assert.equal((await j(umum, "GET", `/api/acara/materi/${a.json.id}/berkas`)).status, 404);
  assert.equal((await j(ang, "GET", `/api/acara/materi/${a.json.id}/berkas`)).status, 200);
  assert.equal((await j(P.admin, "DELETE", "/api/acara/materi/" + a.json.id)).status, 200);
});

test("direktori anggota: sukarela, hanya KTA berlaku, alasan kecocokan, sertifikat diperiksa orang lain", async () => {
  const isi = { ikut: true, subsektor: ["surya"], keahlian: [], provinsi: "51", peran: ["pemasok"], cari_peran: ["investor"], cari_subsektor: [], cari: null };
  assert.equal((await j(ang, "PUT", "/api/direktori-anggota/saya", { ...isi, subsektor: ["batu"] })).status, 422);
  assert.equal((await j(ang, "PUT", "/api/direktori-anggota/saya", isi)).status, 200);
  assert.equal((await j(lain, "PUT", "/api/direktori-anggota/saya", { ...isi, ikut: false, peran: [], cari_peran: ["pemasok"] })).status, 200);
  assert.equal((await j(umum, "GET", "/api/direktori-anggota")).status, 403);
  const r = await j(lain, "GET", "/api/direktori-anggota");
  assert.deepEqual(r.json.baris.map((x) => x.akun_id), [ang.id]);
  assert.ok(r.json.baris[0].alasan.some((a) => a.k === "dicari") && !r.teks.includes("@example.org"));
  assert.equal((await j(ang, "GET", "/api/direktori-anggota")).json.total, 0, "yang tidak ikut tidak tampil");
  const s = await j(ang, "POST", "/api/direktori-anggota/sertifikat", { nama: "Ahli surya", penerbit: "LSP fiktif", nomor: "62.001/2026" });
  assert.equal(s.status, 201);
  assert.equal((await j(lain, "DELETE", "/api/direktori-anggota/sertifikat/" + s.json.id)).status, 404);
  assert.equal((await j(ang, "POST", "/api/admin/direktori-anggota/sertifikat/" + s.json.id, { status: "diperiksa" })).status, 403);
  const p = () => j(P.admin, "POST", "/api/admin/direktori-anggota/sertifikat/" + s.json.id, { status: "diperiksa" });
  assert.equal((await p()).status, 200);
  assert.equal((await p()).status, 409);
});

test("pengingat iuran: tahap, nomor tagihan tetap, admin saja", async () => {
  assert.equal((await j(ang, "GET", "/api/iuran-ingat/saya")).json.ingat, null);
  assert.equal((await j(lain, "GET", "/api/iuran-ingat/saya")).json.ingat.tahap, "h7");
  assert.equal((await j(lain, "GET", "/api/admin/iuran-ingat")).status, 403);
  const b = (await j(P.admin, "GET", "/api/admin/iuran-ingat")).json.baris;
  assert.equal(b.length, 1);
  assert.match(b[0].tagihan, /^TGH-\d{4}-\d{6}$/);
  assert.equal(b[0].tarif, 500000);
});

test("tabel belum ada: 503, tiket acara tetap jalan", async () => {
  for (const t of ["acara_tarif", "acara_materi", "dir_profil"]) await q("DROP TABLE " + t).run();
  assert.equal((await j(umum, "GET", "/api/acara/forum-fiktif")).status, 503);
  assert.equal((await j(ang, "GET", "/api/direktori-anggota")).status, 503);
  assert.ok((await j(umum, "GET", "/api/event/forum-fiktif/tiket")).json.kode);
});
