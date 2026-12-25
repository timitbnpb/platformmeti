// Hak per objek (24 Des 2026): akun B mencoba benda milik akun A pada rute tulis bersesi non-admin yang belum diuji dua akun
// (tim organisasi, klub, perkenalan, lencana dan dana organisasi, berkas ajuan METI Wilayah). D1 lokal nyata.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { buatEnv, minta } from "./_bantu.mjs";
import worker from "../src/worker.js";
import { sha, acak } from "../src/util.js";

const R2 = new Map();
const BERKAS = { put: async (k, b) => { R2.set(k, b); }, get: async () => null, delete: async (k) => { R2.delete(k); } };
let E, tutup;
const AKUN = {}, sesi = {};
const q = (s, ...b) => E.DB.prepare(s).bind(...b);
const semua = async (t) => (await q(`SELECT * FROM ${t} ORDER BY rowid`).all()).results;
async function akun(nama) {
  const r = await q("INSERT INTO akun (surel, nama, peran, status, garam, sandi, iterasi) VALUES (?,?,'anggota','aktif', ?, ?, 100000)", `${nama}@uji.test`, nama, "a".repeat(32), "a".repeat(64)).run();
  const t = acak(32);
  await q("INSERT INTO sesi (id_hash, akun_id, sampai) VALUES (?,?,?)", await sha(t), r.meta.last_row_id, Math.floor(Date.now() / 1000) + 3600).run();
  AKUN[nama] = r.meta.last_row_id; sesi[nama] = "sesi=" + t;
}
const st = async (metode, jalur, siapa, badan) => (await worker.fetch(minta(jalur, { metode, badan, cookie: sesi[siapa] }), E, { waitUntil() {} })).status;
const ditolak = async (metode, jalur, badan) => { const s = await st(metode, jalur, "b", badan); assert.ok(s === 403 || s === 404, `${metode} ${jalur} -> ${s}`); };

before(async () => {
  ({ env: E, tutup } = await buatEnv({ tambahan: { BERKAS } }));
  await akun("a"); await akun("b"); await akun("pemutus");
  for (const [n, o] of [["a", "org_a"], ["b", "org_b"]]) {
    await q("INSERT INTO org_klaim (akun_id, organisasi_id, status, diputus_pada, diputus_oleh) VALUES (?, ?, 'setuju', unixepoch(), ?)", AKUN[n], o, AKUN.pemutus).run(); // pemutus harus orang lain (migrasi 0077)
    await q("INSERT OR IGNORE INTO org_anggota (organisasi_id, akun_id, peran_org) VALUES (?, ?, 'pemilik')", o, AKUN[n]).run();
  }
});
after(async () => { await tutup?.(); });

test("tim organisasi: B tidak bisa membaca atau mengubah tim dan undangan org_a, juga lewat jalur organisasinya sendiri", async () => {
  await q("INSERT INTO org_undangan (organisasi_id, surel_hash, peran_org, token_hash, dibuat_oleh, dibuat, kedaluwarsa) VALUES ('org_a', ?, 'anggota', ?, ?, unixepoch(), unixepoch() + 3600)", acak(32), acak(32), AKUN.a).run();
  const u = (await q("SELECT id FROM org_undangan").first()).id, mA = (await q("SELECT id FROM org_anggota WHERE organisasi_id = 'org_a'").first()).id;
  const awal = [await semua("org_anggota"), await semua("org_undangan")];
  await ditolak("GET", "/api/org/org_a/pengguna");
  await ditolak("POST", "/api/org/org_a/undangan", { surel: "d@uji.test", peran: "anggota" });
  for (const org of ["org_a", "org_b"]) {
    await ditolak("DELETE", `/api/org/${org}/undangan/${u}`);
    await ditolak("PATCH", `/api/org/${org}/pengguna/${mA}`, { peran: "anggota" });
    await ditolak("DELETE", `/api/org/${org}/pengguna/${mA}`);
    await ditolak("POST", `/api/org/${org}/pemilik`, { id: mA });
  }
  assert.deepEqual([await semua("org_anggota"), await semua("org_undangan")], awal);
});

test("klub, lencana, dana: B tidak bisa bertindak atas nama org_a", async () => {
  assert.equal(await st("POST", "/api/klub/gabung", "a", { organisasi_id: "org_a", tampil_nama: true, setuju: true }), 201);
  const awal = await semua("klub_anggota");
  await ditolak("POST", "/api/klub/gabung", { organisasi_id: "org_a", tampil_nama: false, setuju: true });
  await ditolak("POST", "/api/klub/keluar", { organisasi_id: "org_a" });
  assert.deepEqual(await semua("klub_anggota"), awal);
  await ditolak("POST", "/api/organisasi/org_a/lencana", { jenis: "sertifikat", bukti_url: "https://contoh.id/bukti", uraian: "Sertifikat ISO 50001 aktif" });
  await ditolak("POST", "/api/proyek/pj_0001/dana", { organisasi_id: "org_a", jumlah: 1000000, mata_uang: "USD", jenis: "ekuitas", uraian: "Ekuitas tahap konstruksi 20 MW" });
  assert.equal((await semua("lencana")).length + (await semua("proyek_dana")).length, 0);
});

test("perkenalan: B tidak bisa menarik atau menjawab milik A", async () => {
  const id = (await q("INSERT INTO perkenalan (dari_akun, ke_jenis, ke_ref, ke_nama, tujuan, pesan) VALUES (?, 'organisasi', 'org_x', 'PT X', 'riset', ?)", AKUN.a, "Ingin membahas riset bersama.").run()).meta.last_row_id;
  await ditolak("DELETE", `/api/perkenalan/${id}`);
  await ditolak("POST", `/api/perkenalan/${id}/jawab`, { ya: true });
  assert.equal((await q("SELECT status FROM perkenalan WHERE id = ?", id).first()).status, "baru");
});

test("METI Wilayah: B tidak bisa menambah berkas ke ajuan A", async () => {
  const r = await worker.fetch(minta("/api/meti-wilayah/ajuan", { metode: "POST", cookie: sesi.a, badan: { kode: "31", ketua: "Ketua A", sekretaris: "Sekretaris A", bendahara: "Bendahara A", sekretariat: "Jalan Uji 1", bidang: ["Surya"] } }), E);
  const { id } = await r.json();
  assert.ok(id, "ajuan A dibuat (" + r.status + ")");
  const s = (await worker.fetch(new Request(`https://uji.test/api/meti-wilayah/ajuan/${id}/berkas`, { method: "POST", body: "%PDF-1.7", headers: { "x-pb": "1", origin: "https://uji.test", cookie: sesi.b } }), E)).status;
  assert.equal(s, 404);
  assert.equal(R2.size, 0);
});
