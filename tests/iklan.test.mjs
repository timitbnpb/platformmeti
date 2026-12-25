// Iklan (0093) lewat worker.fetch utuh, D1 LOKAL nyata, R2 tiruan: hak, hanya iklan aktif yang keluar, gambar dari bita, pengalihan hanya ke tautan tersimpan, tayang dan klik agregat, jejak, D1 mati.
// Rute: GET /api/iklan, GET /api/iklan/gambar/:id, GET /api/iklan/:id/buka, POST /api/iklan/tayang, GET /api/admin/iklan, PUT /api/admin/iklan/:id, POST /api/admin/iklan/:id/gambar
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import worker from "../src/worker.js";
import * as hak from "../src/hak.js";
import { tglWIB } from "../src/lalin.js";
import { buatEnv, minta } from "./_bantu.mjs";
import { semuaPeran } from "./fixture/gelombang4.mjs";

const R2 = new Map();
const BERKAS = { put: async (k, b) => { R2.set(k, b); }, get: async (k) => (R2.has(k) ? { body: R2.get(k) } : null), delete: async (k) => { R2.delete(k); } };
const bita = (s) => new TextEncoder().encode(s);
const PNG = Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0, 0x49, 0x45, 0x4e, 0x44, 0xae, 0x42, 0x60, 0x82]);
const CHROME = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36";
const HARI = tglWIB(Date.now());
const ISI = { judul: "Iklan Uji", pemasang: "Lembaga Uji", alt: "Gambar iklan uji", tautan: "https://iklan.example.org/promo?x=1", letak: "samping", mulai: HARI, selesai: HARI };

let E, tutup, P;
before(async () => { ({ env: E, tutup } = await buatEnv({ tambahan: { BERKAS } })); P = await semuaPeran(E); });
after(async () => { await tutup?.(); });
const q = (s, ...v) => E.DB.prepare(s).bind(...v);
const mentah = (jalur, { siapa = P.anggota, metode = "GET", badan, ua = CHROME } = {}) =>
  worker.fetch(minta(jalur, { metode, badan, cookie: siapa?.cookie, header: { "user-agent": ua, "accept-language": "id-ID,id;q=0.9" } }), E, { waitUntil() {} });
const panggil = async (jalur, o) => { const r = await mentah(jalur, o), teks = await r.text(); let json = null; try { json = JSON.parse(teks); } catch { /* bukan JSON */ } return { status: r.status, json, teks, res: r }; };
const atur = (id, badan, siapa = P.admin) => panggil("/api/admin/iklan/" + id, { metode: "PUT", badan, siapa });
const unggah = (id, badan, siapa = P.admin) => worker.fetch(new Request(`https://uji.test/api/admin/iklan/${id}/gambar`, { method: "POST", headers: { ...(siapa && { cookie: siapa.cookie }), origin: "https://uji.test", "x-pb": "1", "content-type": "application/octet-stream" }, body: badan }), E, { waitUntil() {} });
const buat = async (badan = {}, tayang = true) => {
  const r = await atur("baru", { ...ISI, ...badan }); assert.equal(r.status, 201, r.teks);
  if (tayang) { assert.equal((await unggah(r.json.id, PNG)).status, 201); assert.equal((await atur(r.json.id, { status: "tayang" })).status, 200); }
  return r.json.id;
};
const hitung = async (id) => (await q("SELECT COALESCE(SUM(tayang), 0) AS tayang, COALESCE(SUM(klik), 0) AS klik FROM iklan_hitung WHERE iklan_id = ?", id).first());
const aktif = async (siapa = P.anggota) => (await panggil("/api/iklan", { siapa })).json.iklan.map((x) => x.id);

test("hak: tamu tidak mendapat apa pun; selain admin dan super tidak membaca daftar admin, mengisi, atau mengunggah", async () => {
  for (const [j, o] of [["/api/iklan"], ["/api/iklan/gambar/1"], ["/api/iklan/1/buka"], ["/api/iklan/tayang", { metode: "POST", badan: { id: [1] } }], ["/api/admin/iklan"], ["/api/admin/iklan/baru", { metode: "PUT", badan: ISI }]])
    assert.equal((await panggil(j, { ...o, siapa: null })).status, 401, j);
  assert.equal((await unggah(1, PNG, null)).status, 401);
  for (const s of [P.anggota, P.pengurus, P.kurator, P.wilayah]) {
    assert.equal((await panggil("/api/admin/iklan", { siapa: s })).status, 403);
    assert.equal((await atur("baru", ISI, s)).status, 403);
    assert.equal((await unggah(1, PNG, s)).status, 403);
  }
  assert.equal((await q("SELECT COUNT(*) AS n FROM iklan").first()).n, 0); assert.equal(R2.size, 0);
  assert.deepEqual((await panggil("/api/iklan")).json, { iklan: [] }, "tidak ada iklan aktif berarti daftar kosong");
  await assert.rejects(() => hak.iklanAktif(E, null, HARI), (e) => e.status === 403);
  await assert.rejects(() => hak.iklanAdmin(E, P.anggota), (e) => e.status === 403);
  await assert.rejects(() => hak.iklanSimpan(E, P.kurator, null, ISI), (e) => e.status === 403);
});

test("isian admin: tautan bukan https, letak, tanggal, medan asing, dan tayang tanpa gambar ditolak", async () => {
  const tolak = async (b, medan, id = "baru") => { const r = await atur(id, { ...ISI, ...b }); assert.equal(r.status, 422, r.teks); if (medan) assert.deepEqual(r.json.medan, medan); };
  for (const t of ["http://iklan.example.org", "javascript:alert(1)", "//iklan.example.org", "https://pengguna:sandi@iklan.example.org", "data:text/html,x", ""]) await tolak({ tautan: t }, ["tautan"]);
  await tolak({ letak: "atas" }, ["letak"]);
  await tolak({ mulai: "2027-02-30" }, ["mulai"]);
  await tolak({ mulai: "2027-02-02", selesai: "2027-02-01" }, ["selesai"]);
  await tolak({ alt: " " }, ["alt"]);
  await tolak({ gambar_kunci: "iklan/x.png" }, ["gambar_kunci"]);
  await tolak({ status: "tayang" }, ["status"]);
  const r = await atur("baru", { judul: "Tanpa lainnya" }); assert.equal(r.status, 422); assert.deepEqual(r.json.medan, ["pemasang", "alt", "tautan", "letak", "mulai", "selesai"]);
  const id = await buat({}, false);
  assert.equal((await atur(id, { status: "tayang" })).status, 422, "belum bergambar");
  assert.equal((await atur(id, { selesai: "2000-01-01" })).status, 422, "selesai sebelum mulai yang tersimpan");
  assert.equal((await atur(9999, { judul: "Tidak ada" })).status, 404);
  assert.equal((await atur("abc", { judul: "Tidak ada" })).status, 404);
  assert.equal((await atur(id, { judul: "Judul Baru" })).status, 200);
  assert.deepEqual(await q("SELECT judul, pemasang, status, tautan FROM iklan WHERE id = ?", id).first(), { judul: "Judul Baru", pemasang: "Lembaga Uji", status: "draf", tautan: ISI.tautan });
});

test("gambar diperiksa dari bita: SVG, HTML, PDF, metadata, dan berkas besar ditolak; ganti gambar menghapus yang lama", async () => {
  const id = await buat({}, false), awal = R2.size;
  const exif = Uint8Array.from([0xff, 0xd8, 0xff, 0xe1, 0, 10, ...bita("Exif\0\0"), 0, 0, 0xff, 0xd9]);
  for (const b of [bita('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>'), bita("<!doctype html><script>alert(1)</script>"), bita("%PDF-1.4\nuji"), new Uint8Array(0)]) assert.equal((await unggah(id, b)).status, 415);
  assert.equal((await unggah(id, exif)).status, 422, "EXIF");
  const besar = new Uint8Array(2 * 1024 * 1024 + 1); besar.set(PNG);
  assert.equal((await unggah(id, besar)).status, 413);
  assert.equal((await unggah(9999, PNG)).status, 404);
  assert.equal(R2.size, awal);
  assert.equal((await unggah(id, PNG)).status, 201); const [lama] = [...R2.keys()].slice(-1);
  assert.match(lama, /^iklan\/[0-9a-f]{32}\.png$/);
  assert.equal((await unggah(id, PNG, P.super)).status, 201);
  assert.equal(R2.size, awal + 1); assert.ok(!R2.has(lama));
});

test("akun hanya menerima iklan aktif: draf, dihentikan, belum mulai, dan sudah lewat tidak keluar; tautan dan angka tidak ikut", async () => {
  const a = await buat({ letak: "sela" }), draf = await buat({ judul: "Iklan Draf" }, false), nanti = await buat({ mulai: "2099-01-01", selesai: "2099-01-31" }), lewat = await buat({ mulai: "2000-01-01", selesai: "2000-01-31" });
  const henti = await buat({ letak: "popup" });
  assert.equal((await atur(henti, { status: "henti" })).status, 200);
  const r = await panggil("/api/iklan", { siapa: P.wilayah });
  assert.deepEqual(r.json.iklan, [{ id: a, judul: "Iklan Uji", pemasang: "Lembaga Uji", alt: "Gambar iklan uji", letak: "sela", gambar: `/api/iklan/gambar/${a}`, buka: `/api/iklan/${a}/buka` }]);
  assert.doesNotMatch(r.teks, /iklan\.example\.org|tayang|klik|kunci|oleh|[0-9a-f]{32}/);
  const g = await mentah(`/api/iklan/gambar/${a}`);
  assert.equal(g.status, 200); assert.equal(g.headers.get("content-type"), "image/png"); assert.equal(g.headers.get("x-content-type-options"), "nosniff"); assert.match(g.headers.get("content-security-policy"), /sandbox/);
  assert.deepEqual(new Uint8Array(await g.arrayBuffer()), PNG);
  for (const id of [draf, nanti, lewat, henti, 9999, "abc"]) {
    assert.equal((await mentah(`/api/iklan/gambar/${id}`)).status, 404, "gambar " + id);
    assert.equal((await mentah(`/api/iklan/${id}/buka`)).status, 404, "buka " + id);
  }
  assert.equal((await mentah(`/api/iklan/gambar/${henti}`, { siapa: P.admin })).status, 200, "admin tetap bisa pratinjau");
  assert.equal((await mentah(`/api/iklan/gambar/${draf}`, { siapa: P.admin })).status, 404, "draf belum bergambar");
  assert.equal((await atur(henti, { status: "tayang" })).status, 200);
  assert.deepEqual(await aktif(), [henti, a], "dihidupkan lagi langsung tampil");
});

test("klik: pengalihan hanya ke tautan tersimpan, parameter permintaan diabaikan; klik orang dihitung, perayap tidak", async () => {
  const id = await buat({ tautan: "https://tujuan.example.org/halaman" });
  for (const ekor of ["", "?ke=https://jahat.example.com", "?url=//jahat.example.com&next=javascript:alert(1)"]) {
    const r = await mentah(`/api/iklan/${id}/buka${ekor}`);
    assert.equal(r.status, 302); assert.equal(r.headers.get("location"), "https://tujuan.example.org/halaman"); assert.equal(r.headers.get("referrer-policy"), "no-referrer");
    assert.match(r.headers.get("cache-control"), /no-store/);
  }
  assert.equal((await mentah(`/api/iklan/${id}/buka`, { ua: "Googlebot/2.1" })).status, 302);
  assert.equal((await mentah(`/api/iklan/${id}/buka`, { ua: "curl/8.4.0" })).status, 302);
  assert.deepEqual(await hitung(id), { tayang: 0, klik: 3 });
  assert.equal((await atur(id, { status: "henti" })).status, 200);
  assert.equal((await mentah(`/api/iklan/${id}/buka`)).status, 404);
  assert.deepEqual(await hitung(id), { tayang: 0, klik: 3 });
});

test("tayang: hanya iklan aktif yang dihitung, agregat per hari; angka hanya terlihat admin", async () => {
  const a = await buat(), b = await buat(), mati = await buat({}, false);
  const kirim = (badan, o) => panggil("/api/iklan/tayang", { metode: "POST", badan, ...o });
  assert.deepEqual((await kirim({ id: [a, b, mati, 9999] })).json, { ok: true });
  assert.deepEqual((await kirim({ id: [a, a] }, { siapa: P.pengurus })).json, { ok: true });
  assert.deepEqual((await kirim({ id: [a] }, { ua: "GPTBot/1.0" })).json, { ok: true }, "perayap dibalas sama");
  for (const badan of [{}, { id: [] }, { id: "1" }, { id: [0] }, { id: [1.5] }, { id: ["1"] }, { id: Array.from({ length: 11 }, (_, i) => i + 1) }]) assert.equal((await kirim(badan)).status, 422, JSON.stringify(badan));
  assert.deepEqual(await hitung(a), { tayang: 2, klik: 0 }); assert.deepEqual(await hitung(b), { tayang: 1, klik: 0 }); assert.deepEqual(await hitung(mati), { tayang: 0, klik: 0 });
  assert.deepEqual((await q("SELECT tgl FROM iklan_hitung WHERE iklan_id = ?", a).all()).results, [{ tgl: HARI }], "satu baris per iklan per hari");
  assert.equal((await mentah(`/api/iklan/${a}/buka`)).status, 302);
  const adm = (await panggil("/api/admin/iklan", { siapa: P.super })).json;
  assert.equal(adm.hari, HARI);
  const ra = adm.iklan.find((x) => x.id === a);
  assert.deepEqual([ra.tayang, ra.klik, ra.ada, ra.tautan, ra.status], [2, 1, true, ISI.tautan, "tayang"]);
  assert.equal(adm.iklan.find((x) => x.id === mati).ada, false);
  const kol = (await q("SELECT name FROM pragma_table_info('iklan_hitung')").all()).results.map((x) => x.name);
  assert.deepEqual(kol, ["iklan_id", "tgl", "tayang", "klik"], "penghitung tanpa kolom identitas");
});

test("jejak: tiap tambah, ubah, dan pasang gambar tercatat atas nama admin; tayang dan klik tidak", async () => {
  const sebelum = (await q("SELECT COUNT(*) AS n FROM jejak WHERE tabel = 'iklan'").first()).n;
  const id = await buat();
  const j = (await q("SELECT siapa, peran, aksi, ke FROM jejak WHERE tabel = 'iklan' AND baris_id = ? ORDER BY id", String(id)).all()).results;
  assert.deepEqual(j.map((x) => [x.siapa, x.peran, x.aksi, JSON.parse(x.ke).ringkas]), [[P.admin.id, "admin", "tambah", "letak samping, status draf"], [P.admin.id, "admin", "ubah", "pasang gambar"], [P.admin.id, "admin", "ubah", "status tayang"]]);
  await panggil("/api/iklan/tayang", { metode: "POST", badan: { id: [id] } }); await mentah(`/api/iklan/${id}/buka`);
  assert.equal((await q("SELECT COUNT(*) AS n FROM jejak WHERE tabel = 'iklan'").first()).n, sebelum + 3);
  assert.equal((await q("SELECT COUNT(*) AS n FROM jejak WHERE tabel = 'iklan_hitung'").first()).n, 0);
  assert.equal((await atur(9999, { status: "henti" })).status, 404);
  assert.equal((await q("SELECT COUNT(*) AS n FROM jejak WHERE tabel = 'iklan'").first()).n, sebelum + 3, "ubah yang gagal tidak berjejak");
});

test("tabel belum ada: 503 fitur_belum_aktif di semua rute, bukan 500", async () => {
  await q("DROP TABLE iklan_hitung").run(); await q("DROP TRIGGER iklan_tanpa_hapus").run(); await q("DROP TABLE iklan").run();
  for (const r of [await panggil("/api/iklan"), await panggil("/api/iklan/1/buka"), await panggil("/api/iklan/gambar/1"), await panggil("/api/iklan/tayang", { metode: "POST", badan: { id: [1] } }),
    await panggil("/api/admin/iklan", { siapa: P.admin }), await atur("baru", ISI)]) { assert.equal(r.status, 503, r.teks); assert.equal(r.json.kode, "fitur_belum_aktif"); }
});
