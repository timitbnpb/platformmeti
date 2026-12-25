// Register mitra dan permintaan kerja sama (0090, PENGETAHUAN-MITRA K-10, K-11, K-12) di D1 lokal nyata: hanya hubungan terbukti yang tampil,
// penjajakan hanya untuk pengurus dan admin, logo hanya berizin, ajakan dijaga seperti minat sponsor, batas jawab bawaan 7 hari, yang lewat batas masuk kotak admin.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { buatEnv, minta } from "./_bantu.mjs";
import { panggil, semuaPeran } from "./fixture/gelombang4.mjs";
import worker from "../src/worker.js";

let E, tutup, P;
const R2 = new Map();
const BERKAS = { put: async (k, v) => { R2.set(k, new Uint8Array(v)); }, get: async (k) => (R2.has(k) ? { body: new Response(R2.get(k)).body } : null), delete: async (k) => { R2.delete(k); } };
before(async () => { ({ env: E, tutup } = await buatEnv({ tambahan: { BERKAS } })); P = await semuaPeran(E); });
after(async () => { await tutup?.(); });
const q = (s, ...p) => E.DB.prepare(s).bind(...p);
const adm = (jalur, badan, metode = "POST") => panggil(E, P.admin.cookie, jalur, { metode, badan });
const buat = async (tabel, badan) => { const r = await adm(`/api/admin/mitra/${tabel}/baru`, badan, "PUT"); assert.equal(r.status, 201, JSON.stringify(r.json)); return r.json.id; };
const LAIN = ["anggota", "pengurus", "kurator", "wilayah"];
const PNG = Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13, 0x49, 0x48, 0x44, 0x52, 0, 0, 0, 1, 0, 0, 0, 1, 8, 6, 0, 0, 0]);
const logo = (id, badan, siapa = P.admin) => worker.fetch(new Request(`https://uji.test/api/admin/mitra/${id}/logo`, { method: "POST", body: badan, headers: { origin: "https://uji.test", "x-pb": "1", cookie: siapa.cookie } }), E, { waitUntil() {} });
const AJAKAN = { lembaga: "Lembaga Uji", nama: "Nama Rahasia", jabatan: "Direktur", surel: "Rahasia@Example.org", telepon: "+62 800-0000-1234", negara: "Jerman", bentuk: "nota_kesepahaman", pesan: "Pesan rahasia ajakan kerja sama", setuju: true };
let M1, M2;

test("rute admin: tamu 401, selain admin 403", async () => {
  for (const [j, m] of [["/api/admin/mitra", "GET"], ["/api/admin/mitra/mitra/baru", "PUT"], ["/api/admin/mitra/masuk/1", "POST"], ["/api/admin/muat/mitra", "GET"], ["/api/admin/muat/mitra", "POST"], ["/api/admin/muat/mitra/1/batal", "POST"]]) {
    assert.equal((await panggil(E, null, j, { metode: m, badan: m === "GET" ? undefined : {} })).status, 401, j);
    for (const p of LAIN) assert.equal((await panggil(E, P[p].cookie, j, { metode: m, badan: m === "GET" ? undefined : {} })).status, 403, p + " " + j);
  }
  for (const p of LAIN) assert.equal((await logo(1, PNG, P[p])).status, 403);
  for (const j of ["/api/mitra", "/api/mitra/logo/1"]) assert.equal((await panggil(E, null, j)).status, 401);
  assert.equal((await panggil(E, null, "/api/mitra/ajakan", { metode: "POST", badan: AJAKAN })).status, 401);
});

test("hanya hubungan terbukti atau disahkan yang tampil; penjajakan hanya pengurus dan admin; draf tidak tampil", async () => {
  M1 = await buat("mitra", { nama: "Lembaga Terbukti", negara: "Jerman", situs: "https://lembaga.example", status: "terbit" });
  M2 = await buat("mitra", { nama: "Lembaga Penjajakan", status: "terbit" });
  const M3 = await buat("mitra", { nama: "Lembaga Draf" });
  assert.equal((await adm("/api/admin/mitra/mitra/baru", { nama: "lembaga  TERBUKTI" }, "PUT")).status, 409, "nama sama");
  const H = { mitra_id: M1, jenis: "nota_kesepahaman", lingkup: "internasional", bentuk: "Nota kesepahaman", tujuan: "Pertukaran pengetahuan", kegiatan: "Lokakarya", mulai: "2026-09", status: "berjalan" };
  assert.deepEqual((await adm("/api/admin/mitra/hubungan/baru", { ...H, tampil: "publik" }, "PUT")).json.medan, ["tampil"], "publik tanpa bukti");
  assert.deepEqual((await adm("/api/admin/mitra/hubungan/baru", { ...H, tampil: "publik", bukti_url: "https://www.antaranews.com/x" }, "PUT")).json.medan, ["bukti_url", "tampil"]);
  assert.deepEqual((await adm("/api/admin/mitra/hubungan/baru", { mitra_id: M2, status: "berjalan" }, "PUT")).json.medan, ["jenis"], "bukan penjajakan wajib berjenis");
  assert.deepEqual((await adm("/api/admin/mitra/hubungan/baru", { mitra_id: M2, tampil: "publik", bukti_url: "https://bukti.example/a" }, "PUT")).json.medan, ["tampil"], "pertemuan saja bukan mitra");
  const h1 = await buat("hubungan", { ...H, tampil: "publik", bukti_url: "https://bukti.example/mou", bukti_catatan: "catatan dalam", bukti_periksa: "2026-12-25" });
  await buat("hubungan", { mitra_id: M1, jenis: "sponsor", status: "selesai", tampil: "publik", sah: true });
  await buat("hubungan", { mitra_id: M2, kegiatan: "Pertemuan perkenalan" });
  await buat("hubungan", { mitra_id: M3, jenis: "dukungan", status: "selesai", tampil: "publik", sah: true });
  assert.equal((await adm(`/api/admin/mitra/hubungan/${h1}`, { bukti_url: null }, "PUT")).status, 422, "CHECK 0090 menegakkan ulang saat diubah");
  for (const p of ["anggota", "kurator", "wilayah"]) {
    const d = await panggil(E, P[p].cookie, "/api/mitra");
    assert.deepEqual(d.json.mitra.map((m) => [m.nama, m.hubungan.length]), [["Lembaga Terbukti", 2]], p);
    assert.doesNotMatch(d.teks, /Penjajakan|Draf|catatan dalam|logo_izin|"sah"/);
    assert.equal(d.json.mitra[0].logo_url, null);
  }
  const g = (await panggil(E, P.pengurus.cookie, "/api/mitra")).json;
  assert.deepEqual(g.mitra.map((m) => m.nama), ["Lembaga Penjajakan", "Lembaga Terbukti"]);
  assert.deepEqual(g.mitra[0].hubungan.map((h) => [h.status, h.tampil, h.jenis]), [["penjajakan", "internal", null]]);
  const a = (await panggil(E, P.super.cookie, "/api/admin/mitra")).json;
  assert.deepEqual([a.mitra.length, a.hubungan.length, a.batas_hari], [3, 4, 7]);
});

test("logo: hanya gambar tanpa EXIF, hanya bila izin tercatat, hanya tersaji untuk mitra terbit", async () => {
  const exif = Uint8Array.from([0xff, 0xd8, 0xff, 0xe1, 0, 10, ...new TextEncoder().encode("Exif\0\0"), 0, 0, 0xff, 0xd9]);
  assert.equal((await logo(M1, new TextEncoder().encode('<svg xmlns="http://www.w3.org/2000/svg"></svg>'))).status, 415);
  assert.equal((await logo(M1, exif)).status, 422);
  const r = await logo(M1, PNG);
  assert.deepEqual([r.status, (await r.json()).kode, R2.size], [409, "logo_tanpa_izin", 0]);
  assert.equal((await adm(`/api/admin/mitra/mitra/${M1}`, { logo_izin: "Izin tertulis lembaga, 20 Desember 2026" }, "PUT")).status, 200);
  assert.equal((await logo(M1, PNG)).status, 201); assert.equal((await logo(M1, PNG)).status, 201); assert.equal(R2.size, 1, "logo lama dibuang");
  const d = (await panggil(E, P.anggota.cookie, "/api/mitra")).json.mitra[0];
  assert.equal(d.logo_url, `/api/mitra/logo/${M1}`);
  const b = await worker.fetch(minta(d.logo_url, { cookie: P.anggota.cookie }), E, { waitUntil() {} });
  assert.deepEqual([b.status, b.headers.get("content-type"), b.headers.get("x-content-type-options")], [200, "image/png", "nosniff"]);
  await adm(`/api/admin/mitra/mitra/${M1}`, { status: "arsip" }, "PUT");
  assert.equal((await panggil(E, P.anggota.cookie, d.logo_url)).status, 404);
  assert.deepEqual((await panggil(E, P.anggota.cookie, "/api/mitra")).json.mitra, []);
  await adm(`/api/admin/mitra/mitra/${M1}`, { status: "terbit" }, "PUT");
});

test("ajakan kerja sama: dijaga seperti minat sponsor; data pribadi tidak masuk jejak atau log", async (t) => {
  const log = []; for (const m of ["log", "warn", "error"]) t.mock.method(console, m, (...a) => log.push(a.map(String).join(" ")));
  const kirim = (badan, ip = "203.0.113.50") => worker.fetch(minta("/api/mitra/ajakan", { metode: "POST", badan, cookie: P.anggota.cookie, ip }), E, { waitUntil() {} });
  assert.equal((await kirim({ ...AJAKAN, setuju: false })).status, 422);
  assert.deepEqual((await (await kirim({ ...AJAKAN, surel: "bukan surel", bentuk: "pertemanan", pesan: "pendek" })).json()).medan.sort(), ["bentuk", "pesan", "surel"]);
  assert.equal((await kirim({ ...AJAKAN, status: "selesai" })).status, 422, "medan asing");
  const bot = await kirim({ ...AJAKAN, situs_web: "https://spam.example" });
  assert.deepEqual([bot.status, (await q("SELECT COUNT(*) AS n FROM mitra_masuk").first()).n], [201, 0], "jebakan madu: pura-pura sukses, tidak disimpan");
  const r = await kirim(AJAKAN);
  assert.deepEqual([r.status, await r.json()], [201, { ok: true, batas_hari: 7 }]);
  const b = await q("SELECT * FROM mitra_masuk").first();
  assert.deepEqual([b.surel, b.telepon, b.status, b.penanggung_jawab, b.akun_id, b.ip_hash.length, b.batas_jawab - b.dibuat], ["rahasia@example.org", "+6280000001234", "baru", null, P.anggota.id, 16, 7 * 86400]);
  // batas laju per koneksi: 5 per jam (4 percobaan di atas + 1 berhasil sudah terhitung)
  assert.equal((await kirim(AJAKAN)).status, 429);
  assert.equal((await kirim(AJAKAN, "203.0.113.51")).status, 201, "koneksi lain tidak ikut terblokir");
  assert.doesNotMatch((await panggil(E, P.pengurus.cookie, "/api/mitra")).teks, /Rahasia|rahasia|Lembaga Uji/);
  const jejak = (await q("SELECT peran, aksi, ke FROM jejak WHERE tabel = 'mitra_masuk'").all()).results;
  assert.deepEqual(jejak.map((j) => [j.peran, j.aksi]), [["anggota", "kirim"], ["anggota", "kirim"]]);
  assert.doesNotMatch(JSON.stringify(jejak) + log.join("\n"), /rahasia|0000001234|example\.org/i);
});

test("penanggung jawab dan batas jawab: bawaan 7 hari, bisa diatur; lewat batas masuk daftar perlu tindakan dan kotak admin", async () => {
  const [satu, dua] = (await q("SELECT id FROM mitra_masuk ORDER BY id").all()).results.map((x) => x.id);
  const ubah = (id, badan) => adm(`/api/admin/mitra/masuk/${id}`, badan);
  let a = (await panggil(E, P.admin.cookie, "/api/admin/mitra")).json;
  assert.deepEqual([a.masuk.length, a.perlu_tindakan, a.masuk[0].surel, "ip_hash" in a.masuk[0]], [2, 0, "rahasia@example.org", false]);
  assert.ok(a.penanggung.some((x) => x.id === P.pengurus.id) && !a.penanggung.some((x) => x.id === P.anggota.id));
  assert.equal((await panggil(E, P.admin.cookie, "/api/admin/kotak?hitung=1")).json.hitung.kerja_sama, 0);
  assert.equal((await ubah(satu, { penanggung_jawab: P.anggota.id })).status, 404, "penanggung jawab harus pengurus atau admin");
  assert.equal((await ubah(satu, { status: "hilang" })).status, 422);
  assert.equal((await ubah(satu, { batas_jawab: null })).status, 422);
  assert.equal((await ubah(9999, { status: "ditinjau" })).status, 404);
  assert.equal((await ubah(satu, { status: "ditinjau", penanggung_jawab: P.pengurus.id, catatan: "Telepon rahasia" })).status, 200);
  // batas jawab diatur ke tanggal yang sudah lewat = perlu tindakan
  assert.equal((await ubah(satu, { batas_jawab: "2026-01-02" })).status, 200);
  a = (await panggil(E, P.admin.cookie, "/api/admin/mitra")).json;
  assert.deepEqual([a.perlu_tindakan, a.masuk[0].id, a.masuk[0].lewat, a.masuk[0].penanggung_nama, a.masuk[0].catatan, a.masuk[1].lewat], [1, satu, true, P.pengurus.nama, "Telepon rahasia", false]);
  const kotak = (await panggil(E, P.admin.cookie, "/api/admin/kotak")).json;
  assert.equal(kotak.hitung.kerja_sama, 1);
  assert.doesNotMatch(JSON.stringify(kotak.butir.find((x) => x.jenis === "kerja_sama")), /rahasia|0000001234/i);
  assert.equal((await ubah(satu, { status: "dijawab" })).status, 200);
  assert.equal((await panggil(E, P.admin.cookie, "/api/admin/kotak?hitung=1")).json.hitung.kerja_sama, 0, "sudah dijawab");
  assert.deepEqual((await q("SELECT status, penanggung_jawab FROM mitra_masuk_riwayat WHERE masuk_id = ? ORDER BY id", satu).all()).results,
    [{ status: "baru", penanggung_jawab: null }, { status: "ditinjau", penanggung_jawab: P.pengurus.id }, { status: "ditinjau", penanggung_jawab: P.pengurus.id }, { status: "dijawab", penanggung_jawab: P.pengurus.id }]);
  assert.doesNotMatch(JSON.stringify((await q("SELECT * FROM jejak WHERE tabel = 'mitra_masuk'").all()).results), /rahasia/i);
  void dua;
});

test("muat massal mitra: pratinjau, simpan, pertemuan saja masuk sebagai penjajakan internal, batal", async () => {
  const baris = [
    { nama: "Mitra Muat Satu", negara: "Indonesia", jenis: "kerja_sama_acara", status: "selesai", mulai: "2026-09-02", kegiatan: "Pameran bersama", bukti_url: "https://bukti.example/acara", bukti_periksa: "2026-12-25", tampil: "publik" },
    { nama: "Mitra Muat Satu", jenis: "nota_kesepahaman", lingkup: "internasional", status: "berjalan", mulai: "2026", bukti_url: "https://bukti.example/nota", tampil: "publik" },
    { nama: "Mitra Muat Dua", kegiatan: "Pertemuan perkenalan", bukti_catatan: "hanya pertemuan" },
    { nama: "Lembaga Terbukti", jenis: "nota_kesepahaman", mulai: "2026-09" },
    { nama: "Mitra Tanpa Bukti", jenis: "sponsor", status: "selesai", tampil: "publik" },
  ];
  const badan = (b, simpan) => ({ nama_berkas: "mitra.json", sha256: "c".repeat(64), ...(simpan ? { pratinjau: false } : {}), baris: b });
  const p = await adm("/api/admin/muat/mitra", badan(baris));
  assert.deepEqual([p.status, p.json.baru, p.json.ganda, p.json.galat], [200, 3, [4], [{ baris: 5, medan: ["tampil"] }]]);
  const s = await adm("/api/admin/muat/mitra", badan(baris.slice(0, 4), true));
  assert.deepEqual([s.status, s.json.baru], [201, 3]);
  assert.deepEqual((await q("SELECT m.nama, h.jenis, h.status, h.tampil, h.sah FROM mitra_hubungan h JOIN mitra m ON m.id = h.mitra_id WHERE h.muatan_id = ? ORDER BY h.id", s.json.muatan_id).all()).results, [
    { nama: "Mitra Muat Satu", jenis: "kerja_sama_acara", status: "selesai", tampil: "publik", sah: 0 },
    { nama: "Mitra Muat Satu", jenis: "nota_kesepahaman", status: "berjalan", tampil: "publik", sah: 0 },
    { nama: "Mitra Muat Dua", jenis: null, status: "penjajakan", tampil: "internal", sah: 0 },
  ]);
  assert.deepEqual((await panggil(E, P.anggota.cookie, "/api/mitra")).json.mitra.map((m) => m.nama), ["Lembaga Terbukti", "Mitra Muat Satu"]);
  assert.ok((await panggil(E, P.pengurus.cookie, "/api/mitra")).json.mitra.some((m) => m.nama === "Mitra Muat Dua"));
  const b = await adm(`/api/admin/muat/mitra/${s.json.muatan_id}/batal`, {});
  assert.deepEqual([b.status, b.json], [200, { dibatalkan: 5, dipertahankan: 0 }]);
  assert.deepEqual((await panggil(E, P.anggota.cookie, "/api/mitra")).json.mitra.map((m) => m.nama), ["Lembaga Terbukti"]);
});

test("tabel belum ada: 503 fitur_belum_aktif", async () => {
  await q("DROP TABLE mitra_masuk_riwayat").run(); await q("DROP TABLE mitra_masuk").run(); await q("DROP TABLE mitra_hubungan").run(); await q("DROP TABLE mitra").run();
  for (const [siapa, j] of [["anggota", "/api/mitra"], ["admin", "/api/admin/mitra"]]) {
    const r = await panggil(E, P[siapa].cookie, j);
    assert.deepEqual([r.status, r.json.kode], [503, "fitur_belum_aktif"], j);
  }
  const r = await worker.fetch(minta("/api/mitra/ajakan", { metode: "POST", badan: AJAKAN, cookie: P.wilayah.cookie, ip: "203.0.113.77" }), E, { waitUntil() {} });
  assert.equal(r.status, 503);
});
