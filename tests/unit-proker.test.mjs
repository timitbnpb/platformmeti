// Unit dan program kerja (0082) lewat worker.fetch utuh, D1 lokal nyata, R2 tiruan. Semua data karangan.
// Rute: GET /api/unit, GET /api/unit/:kode, PUT /api/unit/:kode, GET /api/unit/:kode/foto, POST /api/unit/:kode/foto, PUT /api/unit/:kode/pimpinan,
// DELETE /api/unit/:kode/pimpinan/:akun, GET /api/proker, GET /api/proker/:id, POST /api/proker, PUT /api/proker/:id, POST /api/proker/:id/bukti,
// POST /api/proker/:id/berkas, GET /api/proker/bukti/:id, DELETE /api/proker/bukti/:id, GET /api/admin/muat/proker, POST /api/admin/muat/proker, POST /api/admin/muat/proker/:id/batal
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import worker from "../src/worker.js";
import { buatEnv } from "./_bantu.mjs";
import { buatAkun, buatSesi, panggil, semuaPeran } from "./fixture/gelombang4.mjs";

const R2 = new Map();
const BERKAS = { put: async (k, b) => { R2.set(k, b); }, get: async (k) => (R2.has(k) ? { body: R2.get(k) } : null), delete: async (k) => { R2.delete(k); } };
const PDF = new TextEncoder().encode("%PDF-1.4\nuji");
const PNG = Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0, 0x49, 0x45, 0x4e, 0x44, 0xae, 0x42, 0x60, 0x82]);
let E, tutup, P, ketua;
before(async () => {
  ({ env: E, tutup } = await buatEnv({ tambahan: { BERKAS } }));
  P = await semuaPeran(E);
  const a = await buatAkun(E, "anggota"); ketua = { ...a, cookie: await buatSesi(E, a) };
});
after(async () => { await tutup?.(); });
const k = (siapa, jalur, metode = "GET", badan) => panggil(E, siapa?.cookie, jalur, { metode, badan });
const mentah = (siapa, jalur, badan) => worker.fetch(new Request("https://uji.test" + jalur, { method: "POST", headers: { cookie: siapa.cookie, origin: "https://uji.test", "x-pb": "1", "content-type": "application/octet-stream" }, body: badan }), E, { waitUntil() {} });

test("tamu ditolak; profil unit hanya admin yang mengisi, akun lain melihat yang terbit", async () => {
  assert.equal((await k(null, "/api/unit")).status, 401);
  assert.equal((await k(P.pengurus, "/api/unit/data", "PUT", { ringkas: "x" })).status, 403);
  assert.equal((await k(P.admin, "/api/unit/entah", "PUT", { ringkas: "x" })).status, 404);
  assert.equal((await k(P.admin, "/api/unit/data", "PUT", { ringkas: "Ringkas karangan", tugas: ["Tugas karangan"] })).status, 200);
  assert.equal((await k(P.anggota, "/api/unit/data")).json.unit.profil, null, "draf tidak terlihat");
  assert.equal((await k(P.admin, "/api/unit/data", "PUT", { status: "terbit" })).status, 200);
  assert.deepEqual((await k(P.anggota, "/api/unit/data")).json.unit.profil.tugas, ["Tugas karangan"]);
  assert.equal((await mentah(P.admin, "/api/unit/data/foto", PNG)).status, 201);
  assert.equal((await k(P.anggota, "/api/unit/data/foto")).status, 200);
});

test("pimpinan unit memperbarui program unitnya; pengesahan hanya admin", async () => {
  assert.equal((await k(ketua, "/api/proker", "POST", { unit: "data", judul: "Program karangan satu" })).status, 403);
  assert.equal((await k(P.pengurus, "/api/unit/data/pimpinan", "PUT", { akun_id: ketua.id, jabatan: "ketua" })).status, 403);
  assert.equal((await k(P.admin, "/api/unit/data/pimpinan", "PUT", { surel: ketua.surel, jabatan: "ketua" })).status, 200);
  const baru = await k(ketua, "/api/proker", "POST", { unit: "data", judul: "Program karangan satu", mulai: "2027-01-10", selesai: "2027-03-01" });
  assert.equal(baru.status, 201, baru.teks);
  const id = baru.json.id, url = `/api/proker/${id}`;
  assert.equal((await k(ketua, "/api/proker", "POST", { unit: "esg", judul: "Unit lain" })).status, 403);
  assert.equal((await k(ketua, "/api/proker", "POST", { unit: "data", judul: "Langsung sah", status: "disahkan" })).status, 403);
  assert.equal((await k(ketua, url, "PUT", { status: "disahkan" })).status, 403);
  assert.equal((await k(P.pengurus, url, "PUT", { status: "disahkan" })).status, 403);
  assert.equal((await k(P.anggota, url)).status, 404, "usulan tidak terlihat akun biasa");
  assert.equal((await k(P.admin, url, "PUT", { status: "disahkan" })).status, 200);
  assert.equal((await k(ketua, url, "PUT", { judul: "Judul diganti" })).status, 403);
  assert.equal((await k(ketua, url, "PUT", { status: "usulan" })).status, 403);
  assert.equal((await k(ketua, url, "PUT", { status: "berjalan", kemajuan: 40 })).status, 200);
  const d = (await k(ketua, url)).json;
  assert.deepEqual(d.riwayat.map((r) => r.ke), ["usulan", "disahkan", "berjalan"]);
  const umum = (await k(P.anggota, url)).json;
  assert.equal(umum.kemajuan, 40); assert.equal(umum.riwayat, undefined);
  assert.equal((await k(P.admin, url, "PUT", { selesai: "2026-01-01", mulai: "2027-01-01" })).status, 422);
});

test("bukti: tautan https dan berkas dari bita; unduh hanya yang berhak", async () => {
  const id = (await k(ketua, "/api/proker?unit=data")).json.baris[0].id;
  assert.equal((await k(ketua, `/api/proker/${id}/bukti`, "POST", { url: "http://x.example", nama: "a" })).status, 422);
  assert.equal((await k(P.anggota, `/api/proker/${id}/bukti`, "POST", { url: "https://x.example/a", nama: "a" })).status, 403);
  assert.equal((await k(ketua, `/api/proker/${id}/bukti`, "POST", { url: "https://x.example/a", nama: "Bukti karangan" })).status, 201);
  assert.equal((await mentah(ketua, `/api/proker/${id}/berkas?nama=catatan`, new TextEncoder().encode("bukan pdf"))).status, 415);
  const r = await mentah(ketua, `/api/proker/${id}/berkas?nama=catatan`, PDF);
  assert.equal(r.status, 201);
  const bukti = (await r.json()).id;
  assert.equal((await k(P.anggota, `/api/proker/bukti/${bukti}`)).status, 404);
  assert.equal((await k(P.pengurus, `/api/proker/bukti/${bukti}`)).status, 200);
  assert.equal((await k(P.anggota, `/api/proker/bukti/${bukti}`, "DELETE", {})).status, 403);
  assert.equal((await k(ketua, `/api/proker/bukti/${bukti}`, "DELETE", {})).status, 200);
});

test("muat program kerja: pratinjau tidak menyimpan, ganda dilewati, batal menyisakan yang sudah disunting", async () => {
  const badan = { nama_berkas: "karangan.xlsx", sha256: "a".repeat(64), baris: [{ unit: "esg", judul: "Muat satu" }, { unit: "esg", judul: "Muat dua" }, { unit: "esg", judul: "muat SATU" }] };
  assert.equal((await k(P.pengurus, "/api/admin/muat/proker", "POST", badan)).status, 403);
  const pra = await k(P.admin, "/api/admin/muat/proker", "POST", badan);
  assert.deepEqual([pra.json.pratinjau, pra.json.baru, pra.json.ganda], [true, 2, [3]]);
  assert.equal((await k(P.admin, "/api/proker?unit=esg")).json.baris.length, 0);
  const salah = await k(P.admin, "/api/admin/muat/proker", "POST", { ...badan, pratinjau: false, baris: [{ unit: "entah", judul: "x", anggaran: 1 }] });
  assert.equal(salah.status, 422);
  const r = await k(P.admin, "/api/admin/muat/proker", "POST", { ...badan, pratinjau: false });
  assert.equal(r.status, 201, r.teks);
  const b = (await k(P.admin, "/api/proker?unit=esg")).json.baris;
  assert.deepEqual(b.map((x) => x.status), ["usulan", "usulan"]);
  await k(P.admin, `/api/proker/${b[0].id}`, "PUT", { catatan: "disunting" });
  const batal = await k(P.admin, `/api/admin/muat/proker/${r.json.muatan_id}/batal`, "POST", {});
  assert.deepEqual(batal.json, { dibatalkan: 1, dipertahankan: 1 });
  assert.equal((await k(P.admin, `/api/admin/muat/proker/${r.json.muatan_id}/batal`, "POST", {})).status, 409);
  assert.equal((await k(P.admin, "/api/admin/muat/proker")).json.baris[0].status, "dibatalkan");
});

test("pimpinan dilepas kehilangan hak tulis", async () => {
  assert.equal((await k(P.admin, `/api/unit/data/pimpinan/${ketua.id}`, "DELETE", {})).status, 200);
  assert.equal((await k(ketua, "/api/proker", "POST", { unit: "data", judul: "Sesudah dilepas" })).status, 403);
});

test("tabel belum ada: 503 fitur_belum_aktif", async () => {
  const k2 = await buatEnv({ migrasi: false });
  try {
    for (const f of ["0001_akun.sql", "0002_jejak.sql", "0006_laju.sql"]) {
      const { pecahSql } = await import("./_bantu.mjs"), { readFileSync } = await import("node:fs");
      for (const s of pecahSql(readFileSync(new URL("../migrations/" + f, import.meta.url), "utf8"))) await k2.env.DB.prepare(s).run();
    }
    const a = await buatAkun(k2.env, "admin"), cookie = await buatSesi(k2.env, a);
    for (const j of ["/api/unit", "/api/proker", "/api/adart", "/api/adart/kewajiban"]) {
      const r = await panggil(k2.env, cookie, j);
      assert.deepEqual([r.status, r.json?.kode], [503, "fitur_belum_aktif"], j);
    }
  } finally { await k2.tutup(); }
});
