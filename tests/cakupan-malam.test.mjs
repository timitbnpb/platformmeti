// Jalur berhasil rute gelombang 0061-0073 yang di uji modulnya baru diuji penolakannya (atau belum dipanggil). D1 lokal nyata, R2 dan aset ditiru.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import worker from "../src/worker.js";
import { buatEnv } from "./_bantu.mjs";
import { semuaPeran, buatAkun, buatSesi, panggil } from "./fixture/gelombang4.mjs";

const R2 = new Map(), PDF = "%PDF-1.4 uji";
const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0, 0x49, 0x45, 0x4e, 0x44, 0, 0, 0, 0]);
const KAL = { baris: [{ slug: "forum-fiktif", judul: "Forum fiktif", tanggal: new Date(Date.now() + 10 * 86400e3).toISOString().slice(0, 10), jenis: "acara" }] };
let E, tutup, P, ani, budi, ip = 0;
const j = (o, m, u, badan) => panggil(E, o?.cookie ?? null, u, { metode: m, badan });
async function mentah(o, u, body, tipe) {
  const h = { cookie: o.cookie, origin: "https://uji.test", "x-pb": "1", "cf-connecting-ip": `192.0.2.${++ip}`, ...(tipe ? { "content-type": tipe } : {}) };
  const r = await worker.fetch(new Request("https://uji.test" + u, { method: "POST", headers: h, body }), E, { waitUntil() {} });
  return { status: r.status, json: await r.json().catch(() => null) };
}
const form = (isian) => { const f = new FormData(); for (const [k, v] of Object.entries(isian)) f.set(k, v); return f; };
const berkas = () => new File([PDF], "a.pdf");
const ok = async (o, u) => { const r = await j(o, "GET", u); assert.equal(r.status, 200, u + " " + r.teks); return r; };

before(async () => {
  ({ env: E, tutup } = await buatEnv());
  P = await semuaPeran(E);
  E.ASSETS = { fetch: async (req) => new Response(new URL(req.url).pathname === "/data/kalender.json" ? JSON.stringify(KAL) : "x") };
  E.BERKAS = { put: async (k, v) => { R2.set(k, v); }, get: async (k) => (R2.has(k) ? { body: R2.get(k) } : null), delete: async (k) => { R2.delete(k); } };
  const orang = async () => { const a = await buatAkun(E); return { ...a, cookie: await buatSesi(E, a) }; };
  ani = await orang(); budi = await orang();
});
after(async () => { await tutup?.(); });

test("daftar milik sendiri dan antrean admin", async () => {
  for (const u of ["/api/setoran/saya", "/api/suara", "/api/surat/pilihan", "/api/direktori-anggota/saya"]) await ok(ani, u);
  for (const u of ["/api/admin/saran", "/api/admin/direktori-anggota/sertifikat", "/api/admin/acara-bayar"]) await ok(P.admin, u);
});

test("sertifikat direktori: pemilik menghapus miliknya", async () => {
  const s = await j(ani, "POST", "/api/direktori-anggota/sertifikat", { nama: "Ahli surya", penerbit: "LSP fiktif", nomor: "62.001/2026" });
  assert.equal(s.status, 201);
  assert.equal((await j(ani, "DELETE", "/api/direktori-anggota/sertifikat/" + s.json.id)).status, 200);
});

test("halaman lembaga: admin membaca rinci, pemilik menghapus berkas", async () => {
  await E.DB.prepare("INSERT INTO org_klaim (akun_id, organisasi_id, status, diputus_pada, diputus_oleh) VALUES (?, 'ix_arko', 'setuju', 1, ?)").bind(ani.id, P.admin.id).run();
  const K = "/api/halaman-kelola/organisasi/ix_arko";
  const f = await mentah(ani, K + "/berkas", PNG, "application/octet-stream");
  assert.equal(f.status, 201);
  assert.equal((await j(budi, "DELETE", "/api/halaman-berkas/" + f.json.id)).status, 404, "bukan pengelola");
  assert.equal((await j(ani, "DELETE", "/api/halaman-berkas/" + f.json.id)).status, 200);
  assert.equal((await j(ani, "PUT", K, { blok: [{ jenis: "teks", judul: "Tentang", paragraf: "Uraian uji." }] })).status, 200);
  assert.equal((await j(ani, "POST", K + "/kirim")).status, 200);
  const [b] = (await ok(P.admin, "/api/admin/halaman")).json.baris;
  await ok(P.admin, "/api/admin/halaman/" + b.id);
});

test("bukti bayar acara dan bukti kas tersaji ke yang berhak", async () => {
  assert.equal((await j(P.admin, "PUT", "/api/acara/forum-fiktif/tarif", { anggota: 100000, umum: 100000 })).status, 200);
  await j(P.admin, "PUT", "/api/event/forum-fiktif/atur", { terbuka: true });
  assert.equal((await j(ani, "POST", "/api/event/forum-fiktif/daftar", { jumlah: 1 })).status, 201);
  const b = await mentah(ani, "/api/acara/forum-fiktif/bayar", PDF, "application/pdf");
  assert.equal(b.status, 201);
  await ok(ani, `/api/acara/bayar/${b.json.id}/bukti`);
  const k = await mentah(P.admin, "/api/admin/kas", form({ tanggal: "2026-12-01", arah: "masuk", kategori: "donasi", jumlah: "500000", uraian: "Donasi uji", berkas: berkas() }));
  assert.equal(k.status, 201);
  await ok(P.admin, `/api/admin/kas/${k.json.id}/bukti`);
});

test("pokja: admin mengubah dan membuka ruang, bukan anggota 404", async () => {
  const isi = { nama: "Pokja uji surya", uraian: "Uraian uji.", bidang: "surya" };
  const p = await j(P.admin, "POST", "/api/admin/pokja", isi);
  assert.equal(p.status, 201);
  assert.equal((await j(P.admin, "POST", "/api/admin/pokja/" + p.json.id, { ...isi, nama: "Pokja uji surya atap" })).status, 200);
  assert.equal((await j(ani, "GET", "/api/pokja/" + p.json.id)).status, 404, "bukan anggota");
  await ok(P.admin, "/api/pokja/" + p.json.id);
});

test("surat: lampiran hanya terbuka bagi admin sesudah dilaporkan", async () => {
  const a = await mentah(ani, "/api/surat", form({ ke: "akun:" + budi.id, isi: "Halo, lihat lampiran.", berkas: berkas() }));
  assert.equal(a.status, 201, JSON.stringify(a.json));
  const l = await j(budi, "POST", `/api/surat/${a.json.id}/lapor/${a.json.pesan_id}`, { alasan: "mengganggu" });
  assert.equal(l.status, 201, l.teks);
  await ok(P.admin, `/api/admin/surat/${l.json.id}/berkas/${a.json.pesan_id}`);
  assert.equal((await j(P.anggota, "GET", `/api/admin/surat/${l.json.id}/berkas/${a.json.pesan_id}`)).status, 403);
});
