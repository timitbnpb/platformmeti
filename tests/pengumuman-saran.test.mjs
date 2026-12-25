// Pengumuman (0065) dan saran (0068) di D1 lokal nyata, termasuk jalur bot WhatsApp.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import worker from "../src/worker.js";
import { buatEnv, minta } from "./_bantu.mjs";
import { semuaPeran, buatAkun, buatSesi, panggil } from "./fixture/gelombang4.mjs";
import { tautanPengumuman } from "../src/pengumuman.js";
import { buatBot } from "../scripts/wa/perintah.mjs";

let E, tutup, P;
const w = () => Math.floor(Date.now() / 1000), j = (c, m, u, badan) => panggil(E, c, u, { metode: m, badan });
const isi = (x = {}) => ({ judul: "Rapat anggota fiktif", isi: "Rapat berlangsung daring.", tingkat: "penting", sasaran: "semua", wa: true, selesai: w() + 86400, ...x });
before(async () => { ({ env: E, tutup } = await buatEnv()); E.WA_RAHASIA = "uji-" + "x".repeat(20); P = await semuaPeran(E); });
after(async () => { await tutup?.(); });

test("tautan pengumuman: halaman sendiri atau https", () => {
  assert.equal(tautanPengumuman("/kalender?bulan=1"), "/kalender?bulan=1"); assert.equal(tautanPengumuman(""), null);
  for (const x of ["//jahat.example", "javascript:alert(1)", "http://a.example", "/\\jahat"]) assert.throws(() => tautanPengumuman(x), undefined, x);
});
test("hanya admin membuat; sasaran disaring server; WhatsApp hanya untuk semua", async () => {
  for (const r of ["anggota", "pengurus", "kurator", "wilayah"]) assert.equal((await j(P[r].cookie, "POST", "/api/admin/pengumuman", isi())).status, 403, r);
  for (const x of [{ sasaran: "pengelola" }, { selesai: w() - 5 }, { tautan: "javascript:x" }, { judul: "a" }, { asing: 1 }]) assert.equal((await j(P.admin.cookie, "POST", "/api/admin/pengumuman", isi(x))).status, 422, JSON.stringify(x));
  assert.equal((await j(P.admin.cookie, "POST", "/api/admin/pengumuman", isi())).status, 201);
  const b = await j(P.admin.cookie, "POST", "/api/admin/pengumuman", isi({ wa: false, sasaran: "pengelola", judul: "Khusus pengelola" }));
  const n = async (r) => (await j(P[r].cookie, "GET", "/api/pengumuman")).json.baris.length;
  assert.deepEqual([await n("anggota"), await n("wilayah"), await n("pengurus"), await n("admin")], [1, 1, 2, 2]);
  await j(P.anggota.cookie, "POST", `/api/pengumuman/${b.json.id}/baca`, {});
  await j(P.pengurus.cookie, "POST", `/api/pengumuman/${b.json.id}/baca`, {});
  assert.equal((await j(P.admin.cookie, "GET", "/api/admin/pengumuman")).json.baris[0].dibaca, 1, "anggota bukan sasaran tidak tercatat membaca");
  await assert.rejects(() => E.DB.prepare("UPDATE pengumuman SET isi = 'diganti sesudah terbit'").run(), /tidak boleh/);
});
const bot = (badan, kunci = E.WA_RAHASIA) => worker.fetch(minta("/api/wa/pengumuman", { metode: "POST", badan, header: { authorization: "Bearer " + kunci } }), E, { waitUntil() {} });
test("bot: secret wajib; pengumuman terkirim sekali per nomor; yang menolak dilewati; dicabut tidak dikirim", async () => {
  assert.equal((await bot({ sejak: 0 }, "salah")).status, 401);
  assert.equal((await bot({ sejak: "0" })).status, 422);
  const rumah = mkdtempSync(join(tmpdir(), "wa-uji-"));
  writeFileSync(join(rumah, "nomor.json"), JSON.stringify(["080000000001", "080000000002"]));
  const tanya = async () => ""; tanya.pengumuman = async (sejak) => (await (await bot({ sejak })).json()).baris;
  const B = buatBot({ tanya, rumah }), ke = [], kirim = async (n, t) => { ke.push([n, t]); };
  assert.match(await B.jawab("080000000002", "berhenti pengumuman"), /tidak lagi/);
  assert.equal(await B.kirimPengumuman(kirim), 1); assert.equal(await B.kirimPengumuman(kirim), 0, "tidak berulang");
  assert.equal(ke[0][0], "6280000000001"); assert.match(ke[0][1], /^Pengumuman penting METI: Rapat anggota fiktif/); assert.ok(!/Khusus pengelola/.test(ke[0][1]));
  const c = await j(P.admin.cookie, "POST", "/api/admin/pengumuman", isi({ judul: "Dicabut segera" }));
  assert.equal((await j(P.admin.cookie, "POST", `/api/admin/pengumuman/${c.json.id}/cabut`, {})).status, 200);
  assert.equal((await j(P.admin.cookie, "POST", `/api/admin/pengumuman/${c.json.id}/cabut`, {})).status, 409);
  assert.equal(await B.kirimPengumuman(kirim), 0);
  rmSync(rumah, { recursive: true, force: true });
});
test("saran: milik sendiri, tayang sesudah pengelola, nama hanya bila dipilih, dukung sekali", async () => {
  const s = { jenis: "saran", topik: "data", judul: "Tambah data gardu", isi: "Mohon tambah data gardu Batam.", tampil_nama: false };
  assert.equal((await j(null, "POST", "/api/saran", s)).status, 401);
  assert.equal((await j(P.anggota.cookie, "POST", "/api/saran", { ...s, isi: "hubungi saya di a@b.co.id ya" })).status, 422);
  const r = await j(P.anggota.cookie, "POST", "/api/saran", s); assert.equal(r.status, 201);
  const u = `/api/saran/${r.json.id}/dukung`, a = `/api/admin/saran/${r.json.id}`;
  assert.equal((await j(P.pengurus.cookie, "GET", "/api/saran")).json.total, 0); assert.equal((await j(P.anggota.cookie, "GET", "/api/saran?milik=1")).json.total, 1);
  assert.equal((await j(P.pengurus.cookie, "POST", u, { dukung: true })).status, 404, "belum tayang");
  assert.equal((await j(P.pengurus.cookie, "POST", a, { status: "ditinjau", tayang: true })).status, 403);
  assert.equal((await j(P.admin.cookie, "POST", a, { status: "selesai", tayang: true })).status, 422, "selesai wajib tanggapan");
  assert.equal((await j(P.admin.cookie, "POST", a, { status: "dikerjakan", tayang: true, tanggapan: "Sedang dicari." })).status, 200);
  const t = (await j(P.pengurus.cookie, "GET", "/api/saran")).json.baris[0]; assert.equal(t.nama, null); assert.ok(!("akun_id" in t));
  assert.equal((await j(P.pengurus.cookie, "POST", u, { dukung: true })).json.dukung, 1); assert.equal((await j(P.pengurus.cookie, "POST", u, { dukung: true })).json.dukung, 1);
  assert.equal((await j(P.anggota.cookie, "POST", u, { dukung: true })).status, 404, "milik sendiri");
  assert.equal((await j(P.pengurus.cookie, "POST", u, { dukung: false })).json.dukung, 0);
});
