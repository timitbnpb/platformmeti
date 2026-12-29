// Ruang acara (0084): akses, keuangan, undangan, pendaftaran lewat modul acara, risalah, setoran, muat massal, sambungan kalender dan arsip surat. D1 nyata lokal, data karangan.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { buatEnv, minta } from "./_bantu.mjs";
import { semuaPeran } from "./fixture/gelombang4.mjs";
import worker from "../src/worker.js";

let E, tutup, A;
const R2 = new Map();
const BERKAS = { put: async (k, v) => { R2.set(k, new Uint8Array(v)); }, get: async (k) => (R2.has(k) ? { body: new Response(R2.get(k)).body } : null), delete: async (k) => { R2.delete(k); } };
const ASSETS = { fetch: async (req) => new URL(req.url).pathname === "/data/kalender.json" ? Response.json({ baris: [] }) : new Response("x", { status: 404 }) };
before(async () => {
  ({ env: E, tutup } = await buatEnv({ tambahan: { BERKAS, ASSETS } }));
  A = await semuaPeran(E);
});
after(async () => { await tutup?.(); });

async function api(siapa, jalur, metode = "GET", badan) {
  const r = await worker.fetch(minta(jalur, { metode, badan, cookie: siapa ? A[siapa].cookie : undefined }), E, { waitUntil() {} });
  return { status: r.status, j: (r.headers.get("content-type") || "").includes("json") ? await r.json() : await r.text() };
}
const ok = async (siapa, jalur, metode, badan, status = 200) => { const r = await api(siapa, jalur, metode, badan); assert.equal(r.status, status, jalur + " " + JSON.stringify(r.j)); return r.j; };
const K = "/api/acara-ruang/rakernas-uji";

test("buat dari templat oleh admin; rancangan tertutup; akses mengikuti status", async () => {
  assert.equal((await api(null, "/api/acara-ruang")).status, 401);
  const badan = { kode: "rakernas-uji", nama: "Rakernas karangan", templat: "rakernas", akses: "semua", mulai: "2027-05-10T09:00",
    pilihan: [{ nama: "Pilihan A", biaya: "biaya karangan" }], tautan_daring: "https://rapat.example.org/x" };
  assert.equal((await api("pengurus", "/api/acara-ruang", "POST", badan)).status, 403);
  await ok("admin", "/api/acara-ruang", "POST", badan, 201);
  assert.equal((await api("anggota", K)).status, 404);
  const r = await ok("admin", K);
  assert.ok(r.tugas.length >= 5);
  assert.equal(r.tugas.find((t) => t.judul === "acara.tugas.undangan").tenggat, "2027-04-10");
  assert.equal(r.ruang.hitung_mundur, null);
  await ok("admin", K, "PUT", { status: "dikonfirmasi", mulai: "2027-05-20T09:00" });
  const a = await ok("anggota", K);
  assert.equal(a.ruang.hitung_mundur, "2027-05-20T09:00:00+07:00");
  assert.equal(a.ruang.tautan_daring, null);
  assert.equal(a.ruang.pilihan[0].biaya, undefined);
  assert.deepEqual([a.tugas, a.tim], [[], []]);
  assert.equal((await ok("admin", K)).tugas.find((t) => t.judul === "acara.tugas.undangan").tenggat, "2027-04-20");
});

test("tim: kelola tidak melihat uang, keuangan tidak mengatur acara", async () => {
  await ok("admin", K + "/isi/tim", "POST", { akun_id: A.kurator.id, hak: "kelola" }, 201);
  await ok("admin", K + "/isi/tim", "POST", { surel: A.wilayah.surel, hak: "keuangan" }, 201);
  assert.equal((await api("kurator", K + "/isi/tim", "POST", { akun_id: A.kurator.id, hak: "keuangan" })).status, 403);
  const S = "/api/acara-sponsor/rakernas-uji";
  for (const s of ["kurator", "anggota", "pengurus"]) {
    assert.equal((await api(s, S)).status, 403, s);
    assert.equal((await api(s, S + "/isi/sponsor", "POST", { nama: "Sponsor karangan" })).status, 403, s);
  }
  const sp = await ok("wilayah", S + "/isi/sponsor", "POST", { nama: "Sponsor karangan", nilai_idr: 5 }, 201);
  await ok("wilayah", S + "/isi/booth", "POST", { nomor: "A1", sponsor_id: sp.id }, 201);
  assert.equal((await api("wilayah", S + "/isi/kewajiban", "POST", { sponsor_id: sp.id, uraian: "Pasang logo", status: "terpenuhi" })).status, 422);
  await ok("wilayah", S + "/isi/kewajiban", "POST", { sponsor_id: sp.id, uraian: "Pasang logo" }, 201);
  assert.equal((await ok("wilayah", S)).ringkas[0].nilai_idr, 5);
  assert.equal((await ok("admin", "/api/admin/acara-sponsor")).baris[0].n, 1);
  assert.equal((await api("wilayah", "/api/admin/acara-sponsor")).status, 403);
  assert.equal((await api("admin", S + "/dari-minat", "POST", { minat_id: 999 })).status, 404);
  assert.equal((await api("wilayah", K + "/isi/sesi", "POST", { judul: "Sesi" })).status, 403);
  const kel = await ok("kurator", K);
  assert.equal(JSON.stringify(kel).includes("nilai_idr"), false);
  await ok("kurator", K + "/isi/sesi", "POST", { judul: "Pleno karangan", mulai: "2027-05-20T10:00" }, 201);
  // sponsor lunas masuk kas pusat: tim keuangan tidak mengubah nilai/status atau menghapus, dan suntingan catatan tidak menggeser tanggal kas
  const J = S + "/isi/sponsor/" + sp.id, baris = () => E.DB.prepare("SELECT status, nilai_idr, diubah FROM acara_sponsor WHERE id = ?").bind(sp.id).first();
  // menjadikan lunas = menambah penerimaan kas: hanya admin, lewat tambah maupun ubah
  for (const r of [await api("wilayah", S + "/isi/sponsor", "POST", { nama: "Sponsor langsung lunas", nilai_idr: 900000000000, status: "lunas" }), await api("wilayah", J, "PUT", { status: "lunas" })]) assert.deepEqual([r.status, r.j.kode], [403, "sponsor_lunas_admin"]);
  await ok("admin", J, "PUT", { status: "lunas" });
  await E.DB.prepare("UPDATE acara_sponsor SET diubah = 1000 WHERE id = ?").bind(sp.id).run();
  for (const b of [{ nilai_idr: 6 }, { status: "pasti" }]) assert.equal((await api("wilayah", J, "PUT", b)).status, 403, JSON.stringify(b));
  assert.equal((await api("wilayah", J, "DELETE")).status, 403);
  await ok("wilayah", J, "PUT", { status: "lunas", nilai_idr: 5, catatan: "kuitansi" });
  await ok("admin", J, "PUT", { nilai_idr: 6 });
  assert.deepEqual(await baris(), { status: "lunas", nilai_idr: 6, diubah: 1000 });
  await ok("admin", J, "PUT", { status: "pasti" });
  assert.ok((await baris()).diubah > 1000);
});

test("undangan: tamu hanya melihat miliknya, ditahan tak tampak, kuota wilayah, kursi unik, jawab", async () => {
  await ok("admin", K, "PUT", { kuota_wilayah: { 31: 1 } });
  const u1 = await ok("kurator", K + "/isi/undangan", "POST", { kelompok: "pengurus", akun_id: A.anggota.id, kode_prov: "31" }, 201);
  const u2 = await ok("kurator", K + "/isi/undangan", "POST", { kelompok: "pengurus", akun_id: A.pengurus.id, kode_prov: "31" }, 201);
  await ok("kurator", K + "/isi/undangan", "POST", { kelompok: "tamu", nama: "Tamu karangan", ditahan: true }, 201);
  await ok("kurator", K + "/kursi", "POST", { blok: "A", dari: 1, sampai: 3 }, 201);
  const kursi = (await ok("kurator", K)).kursi;
  await ok("kurator", K + "/isi/undangan/" + u1.id, "PUT", { kursi_id: kursi[0].id });
  assert.equal((await api("kurator", K + "/isi/undangan/" + u2.id, "PUT", { kursi_id: kursi[0].id })).status, 409);
  assert.equal((await api("super", K + "/jawab", "POST", { jawaban: "hadir" })).status, 404);
  await ok("anggota", K + "/jawab", "POST", { jawaban: "hadir" });
  assert.equal((await api("pengurus", K + "/jawab", "POST", { jawaban: "hadir" })).j.kode, "kuota_penuh");
  const a = await ok("anggota", K);
  assert.equal(a.undangan.length, 1);
  assert.equal(a.ruang.tautan_daring, "https://rapat.example.org/x");
  assert.equal((await ok("kurator", K)).hitung.menjawab_hadir, 1);
});

test("pendaftaran dan tiket memakai modul acara dengan id ruang-<kode>", async () => {
  await ok("admin", "/api/event/ruang-rakernas-uji/atur", "PUT", { terbuka: true }, 201);
  await ok("super", "/api/event/ruang-rakernas-uji/daftar", "POST", {}, 201);
  assert.equal((await ok("super", "/api/event/ruang-rakernas-uji/tiket")).terdaftar, true);
  assert.ok((await ok("anggota", "/api/event")).atur["ruang-rakernas-uji"]);
  await ok("admin", K, "PUT", { akses: "panitia" });
  assert.equal((await ok("super", "/api/event")).atur["ruang-rakernas-uji"] !== undefined, true);
  assert.equal((await api("super", "/api/event/ruang-tidak-ada/daftar", "POST", {})).status, 404);
  await ok("admin", K, "PUT", { akses: "semua" });
});

test("risalah: sidik, keberatan membuka revisi, sah tidak bisa ditimpa, masuk arsip surat", async () => {
  const r1 = await ok("kurator", K + "/risalah", "POST", { isi: "Putusan karangan nomor satu." }, 201);
  const aju = await ok("kurator", `/api/acara-risalah/${r1.id}/ajukan`, "POST", { penanda: [A.anggota.id, A.pengurus.id] });
  assert.equal((await api("kurator", `/api/acara-risalah/${r1.id}`, "PUT", { isi: "Diubah sesudah diajukan." })).status, 409);
  const putus = (s, id, badan) => api(s, `/api/acara-risalah/${id}/putusan`, "POST", badan);
  assert.equal((await putus("super", r1.id, { putusan: "setuju", sidik: aju.sidik })).status, 404);
  assert.equal((await putus("anggota", r1.id, { putusan: "setuju", sidik: "0".repeat(64) })).status, 409);
  assert.equal((await putus("anggota", r1.id, { putusan: "keberatan", sidik: aju.sidik })).status, 422);
  assert.equal((await putus("anggota", r1.id, { putusan: "keberatan", alasan: "Angka keliru", sidik: aju.sidik })).j.status, "direvisi");
  const r2 = (await ok("kurator", K)).risalah[0];
  assert.deepEqual([r2.revisi, r2.status], [2, "draf"]);
  const aju2 = await ok("kurator", `/api/acara-risalah/${r2.id}/ajukan`, "POST", { penanda: [A.anggota.id, A.pengurus.id] });
  assert.equal((await putus("anggota", r2.id, { putusan: "setuju", sidik: aju2.sidik })).j.status, "diajukan");
  assert.equal((await putus("anggota", r2.id, { putusan: "setuju", sidik: aju2.sidik })).status, 409);
  assert.equal((await putus("pengurus", r2.id, { putusan: "setuju", sidik: aju2.sidik })).j.status, "sah");
  assert.equal((await api("admin", `/api/acara-risalah/${r2.id}`, "PUT", { isi: "Menimpa yang sah." })).status, 409);
  const arsip = await ok("admin", "/api/persuratan/arsip?sumber=notulen");
  assert.ok(arsip.baris.some((x) => x.perihal.startsWith("Risalah Rakernas karangan")));
});

test("setoran memakai baris proker; dokumen menurut akses", async () => {
  const S = K + "/setoran/wilayah";
  assert.equal((await api("admin", S, "PUT", { status: "disetor" })).status, 422);
  await ok("admin", "/api/proker", "POST", { unit: "wilayah", judul: "Program karangan" }, 201);
  assert.equal((await api("anggota", S, "PUT", { status: "disetor" })).status, 403);
  await E.DB.prepare("INSERT INTO unit_pimpinan (unit, akun_id, jabatan) VALUES ('wilayah', ?, 'ketua')").bind(A.anggota.id).run();
  await ok("anggota", S, "PUT", { status: "disetor" });
  assert.equal((await api("anggota", S, "PUT", { status: "siap" })).status, 403);
  assert.equal((await api("kurator", S, "PUT", { status: "perbaikan" })).status, 422);
  await ok("kurator", S, "PUT", { status: "perbaikan", catatan: "Lengkapi ukuran" });
  const a = await ok("anggota", K);
  assert.equal(a.setoran[0].status, "perbaikan");
  assert.equal(a.proker[0].judul, "Program karangan");

  const unggah = (siapa, q, isi) => worker.fetch(new Request(`https://uji.test${K}/dokumen?${q}`, { method: "POST", body: isi, headers: { origin: "https://uji.test", "x-pb": "1", cookie: A[siapa].cookie } }), E, { waitUntil() {} });
  assert.equal((await unggah("anggota", "jenis=bahan&judul=Bahan&akses=semua&nama=a.pdf", "%PDF-1.4 x")).status, 403);
  assert.equal((await unggah("kurator", "jenis=bahan&judul=Bahan&akses=semua&nama=a.pdf", "bukan pdf")).status, 415);
  assert.equal((await unggah("kurator", "jenis=bahan&judul=Rahasia&akses=panitia&nama=a.pdf", "%PDF-1.4 x")).status, 201);
  const d = (await ok("kurator", K)).dokumen[0];
  assert.equal(d.unduh, `/api/acara-ruang-dokumen/${d.id}`);
  assert.equal((await api("anggota", d.unduh)).status, 404);
  assert.equal((await api("anggota", d.unduh, "DELETE")).status, 403);
  assert.equal((await ok("anggota", K)).dokumen.length, 0);
  assert.equal((await api("kurator", d.unduh)).status, 200);
});

test("kalender gabungan memuat ruang terkonfirmasi sesuai akses", async () => {
  const ada = async () => (await ok("super", "/api/kalender-gabungan?dari=2027-05-01&sampai=2027-05-31")).butir.some((b) => b.sumber === "ruang");
  assert.equal(await ada(), true);
  await ok("admin", K, "PUT", { status: "rancangan" });
  assert.equal(await ada(), false);
  await ok("admin", K, "PUT", { status: "dikonfirmasi" });
});

test("muat massal: pratinjau, simpan, batalkan", async () => {
  const dasar = { nama_berkas: "karangan.csv", sha256: "b".repeat(64) };
  const baris = [{ kode: "rtc-1", nama: "Seri karangan 1", templat: "seminar" }, { kode: "rakernas-uji", nama: "Sudah ada", templat: "rapat" }, { kode: "rtc-2", nama: "x", templat: "seminar" }];
  const pra = await ok("admin", "/api/admin/muat/acara-ruang", "POST", { ...dasar, baris });
  assert.deepEqual([pra.baru, pra.ganda, pra.galat.length], [1, [2], 1]);
  const s = await ok("admin", "/api/admin/muat/acara-ruang", "POST", { ...dasar, pratinjau: false, baris: baris.slice(0, 1) }, 201);
  assert.ok((await ok("admin", "/api/acara-ruang/rtc-1")).ruang.bagian.includes("agenda"));
  const t = await ok("admin", "/api/admin/muat/acara-ruang", "POST", { ...dasar, pratinjau: false, bagian: "sesi", kode: "rtc-1", baris: [{ judul: "Sesi muat" }] }, 201);
  assert.equal((await ok("admin", `/api/admin/muat/acara-ruang/${t.muatan_id}/batal`, "POST", {})).dibatalkan, 1);
  assert.equal((await ok("admin", `/api/admin/muat/acara-ruang/${s.muatan_id}/batal`, "POST", {})).dibatalkan, 1);
  assert.equal((await api("admin", "/api/acara-ruang/rtc-1")).status, 404);
});

test("hadir: panitia pengelola mencatat hadir hanya untuk event ruangnya sendiri", async () => {
  const H = "/api/event/ruang-rakernas-uji/hadir";
  const { kode } = await ok("super", "/api/event/ruang-rakernas-uji/tiket");
  // wilayah = tim keuangan, pengurus dan anggota bukan pengelola: ditolak sebelum kode diperiksa
  for (const s of ["wilayah", "pengurus", "anggota"]) assert.equal((await api(s, H, "POST", { kode })).status, 403, s);
  assert.equal((await api("kurator", "/api/event/acara-kalender/hadir", "POST", { kode })).status, 403);
  await ok("admin", "/api/acara-ruang", "POST", { kode: "ruang-lain", nama: "Ruang lain karangan", templat: "rapat" }, 201);
  assert.equal((await api("kurator", "/api/event/ruang-ruang-lain/hadir", "POST", { kode })).status, 404);
  assert.equal((await api("kurator", H, "POST", { kode: "1." + "0".repeat(32) })).status, 404);
  const r = await ok("kurator", H, "POST", { kode });
  assert.deepEqual([r.baru, typeof r.hadir_pada], [true, "number"]);
  assert.equal((await ok("kurator", H, "POST", { kode })).baru, false);
  assert.equal((await ok("kurator", K)).hitung.hadir_tercatat, 1);
  // kode tiket ruang ini tidak berlaku di ruang lain, juga bagi admin
  assert.equal((await api("admin", "/api/event/ruang-ruang-lain/hadir", "POST", { kode })).status, 404);
});

test("muat ruang: pilihan tanggal, status arsip, dan induk yang sudah ada", async () => {
  const dasar = { nama_berkas: "karangan.json", sha256: "c".repeat(64) };
  const baris = [
    { kode: "seri-1", nama: "Seri karangan satu", templat: "seminar", induk: "rakernas-uji", pilihan: [{ nama: "Pilihan satu", mulai: "2027-01-22" }, { nama: "Pilihan dua", mulai: "2027-01-29" }] },
    { kode: "arsip-1", nama: "Arsip karangan", templat: "konferensi", status: "selesai", mulai: "2026-09-02", selesai: "2026-09-04" },
    { kode: "seri-2", nama: "Induk tak dikenal", templat: "seminar", induk: "tidak-ada" },
    { kode: "seri-3", nama: "Pasti tanpa tanggal", templat: "seminar", status: "dikonfirmasi" },
  ];
  const pra = await ok("admin", "/api/admin/muat/acara-ruang", "POST", { ...dasar, baris });
  assert.deepEqual([pra.baru, pra.galat.map((g) => g.medan.join())], [2, ["induk", "mulai"]]);
  const s = await ok("admin", "/api/admin/muat/acara-ruang", "POST", { ...dasar, pratinjau: false, baris: baris.slice(0, 2) }, 201);
  const a = (await ok("admin", "/api/acara-ruang/seri-1")).ruang;
  assert.deepEqual([a.induk, a.status, a.pilihan.length, a.hitung_mundur], ["rakernas-uji", "rancangan", 2, null]);
  assert.equal((await ok("admin", "/api/acara-ruang/arsip-1")).ruang.status, "selesai");
  assert.equal((await ok("admin", `/api/admin/muat/acara-ruang/${s.muatan_id}/batal`, "POST", {})).dibatalkan, 2);
});
