// Isian data berskema (0092) lewat worker.fetch utuh, D1 LOKAL nyata, R2 tiruan, dan data asli public/data: hak, laju, isi berbahaya, penggabungan, tarik, D1 mati.
// Rute: GET /api/isian/saya, POST /api/isian, POST /api/isian/massal, POST /api/isian/:id/berkas, POST /api/isian/:id/tarik, GET /api/isian/berkas/:kunci, GET /api/admin/isian, POST /api/admin/isian/:id
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import worker from "../src/worker.js";
import { buatEnv, minta } from "./_bantu.mjs";
import { buatAkun, buatSesi, panggil, semuaPeran } from "./fixture/gelombang4.mjs";
import { BERKAS_ISIAN, gabungIsian, periksaIsian, SPEK, uraiIsian } from "../public/inti/isian/spek.js";
import { barisRinci } from "../public/inti/agregat_proyek.js";

const PUB = new URL("../public/", import.meta.url);
const data = (n) => JSON.parse(readFileSync(new URL(`data/${n}.json`, PUB)));
const ASSETS = { fetch: async (req) => {
  const p = new URL(req.url).pathname, f = /^\/[op]$/.test(p) ? p.slice(1) + ".html" : p.slice(1);
  try { return new Response(req.method === "HEAD" ? null : readFileSync(new URL(f, PUB)), { headers: { etag: '"asli"' } }); } catch { return new Response("x", { status: 404 }); }
} };
const R2 = new Map();
const BERKAS = { put: async (k, b) => { R2.set(k, b); }, get: async (k) => (R2.has(k) ? { body: R2.get(k) } : null), delete: async (k) => { R2.delete(k); } };
const PNG = Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0, 0x49, 0x45, 0x4e, 0x44, 0xae, 0x42, 0x60, 0x82]);
const SUMBER = "https://sumber.example.org/berita";
const PROYEK = { nama: "PLTS Uji Isian", teknologi: "surya", status: "konstruksi", kapasitas: 12.5, prov: "32", cod_target: 2028 };
const REGULASI = { jenis: "permen", nomor: "99", tahun: 2026, judul: "Aturan uji isian", instansi_penerbit: "Kementerian Uji", status: "berlaku", topik: ["surya"], ringkasan: "Ringkasan uji." };

let E, tutup, P;
before(async () => { ({ env: E, tutup } = await buatEnv({ tambahan: { ASSETS, BERKAS } })); P = await semuaPeran(E); });
after(async () => { await tutup?.(); });
const kirim = (siapa, badan, jalur = "/api/isian") => panggil(E, siapa?.cookie, jalur, { metode: "POST", badan });
const minggah = (siapa, id, badan) => worker.fetch(new Request(`https://uji.test/api/isian/${id}/berkas`, { method: "POST", headers: { cookie: siapa.cookie, origin: "https://uji.test", "x-pb": "1", "content-type": "application/octet-stream" }, body: badan }), E, { waitUntil() {} });
const ambil = (jalur, header = {}, env = E) => worker.fetch(minta(jalur, { cookie: P.anggota.cookie, header }), env, { waitUntil() {} });
const baca = async (n) => (await ambil(`/data/${n}.json?v=0123456789`)).json();
// terbit wajib membawa revisi yang dilihat admin; tanpa revisi di badan, ambil yang sekarang
const revisiKini = async (id) => (await E.DB.prepare("SELECT revisi FROM isian WHERE id = ?").bind(id).first())?.revisi ?? 0;
const putus = async (id, badan, siapa = P.admin) => kirim(siapa, badan.aksi === "terbit" ? { revisi: await revisiKini(id), ...badan } : badan, "/api/admin/isian/" + id);

test("hak per peran: tamu ditolak, semua akun mengusulkan, hanya admin dan super memutus atau menerbitkan", async () => {
  assert.equal((await kirim(null, { jenis: "proyek", isi: PROYEK, sumber_url: SUMBER })).status, 401);
  const id = {};
  for (const p of ["anggota", "pengurus", "kurator", "wilayah", "admin", "super"]) {
    const r = await kirim(P[p], { jenis: "proyek", cara: "baru", isi: PROYEK, sumber_url: SUMBER });
    assert.equal(r.status, 201, p + r.teks); assert.equal(r.json.status, "menunggu"); id[p] = r.json.id;
  }
  for (const p of ["anggota", "pengurus", "kurator", "wilayah"]) {
    assert.equal((await kirim(P[p], { jenis: "proyek", isi: PROYEK, sumber_url: SUMBER, terbit: true })).status, 403, p);
    assert.equal((await kirim(P[p], { jenis: "proyek", baris: [] }, "/api/isian/massal")).status, 403, p);
    assert.equal((await putus(id.admin, { aksi: "terbit" }, P[p])).status, 403, p);
    assert.equal((await panggil(E, P[p].cookie, "/api/admin/isian")).status, 403, p);
  }
  assert.deepEqual((await panggil(E, P.anggota.cookie, "/api/isian/saya")).json.baris.map((b) => b.id), [id.anggota], "hanya milik sendiri");
  assert.equal((await kirim(P.pengurus, {}, `/api/isian/${id.anggota}/tarik`)).status, 404, "bukan miliknya");
  assert.equal((await kirim(P.anggota, {}, `/api/isian/${id.anggota}/tarik`)).status, 200);
  assert.equal((await kirim(P.anggota, {}, `/api/isian/${id.anggota}/tarik`)).status, 404, "sudah ditarik");
  const antre = await panggil(E, P.super.cookie, "/api/admin/isian?jenis=proyek");
  assert.equal(antre.json.total, 5); assert.equal(antre.json.baris[0].isi.nama, PROYEK.nama);
  const kotak = await panggil(E, P.admin.cookie, "/api/admin/kotak");
  assert.equal(kotak.json.hitung.isian, 5); assert.equal(kotak.json.butir.find((b) => b.jenis === "isian").judul, PROYEK.nama);
  for (const p of ["pengurus", "kurator", "wilayah", "admin", "super"]) assert.equal((await putus(id[p], { aksi: "tolak", alasan: "hanya uji hak" })).status, 200);
  assert.equal((await putus(id.super, { aksi: "terbit" })).status, 409, "sudah diputus");
  assert.equal((await E.DB.prepare("SELECT COUNT(*) AS n FROM jejak WHERE tabel = 'isian'").first()).n, 12, "6 kirim, 1 cabut, 5 tinjau");
});

test("isi berbahaya, data pribadi, dan bentuk salah ditolak per medan; tidak ada yang tersimpan", async () => {
  const jumlah = async () => (await E.DB.prepare("SELECT COUNT(*) AS n FROM isian").first()).n, awal = await jumlah();
  const coba = async (ubah, medan, kode, luar = {}) => {
    const r = await kirim(P.kurator, { jenis: "proyek", isi: { ...PROYEK, ...ubah }, sumber_url: SUMBER, ...luar });
    assert.equal(r.status, 422, r.teks); assert.ok(r.json.rinci.some((g) => g.medan === medan && g.kode === kode), JSON.stringify(r.json.rinci));
  };
  await coba({ nama: "<img src=x onerror=alert(1)>" }, "nama", "tanda");
  await coba({ nama: "PLTS \u202eterbalik" }, "nama", "tanda");
  await coba({ nama: "Hubungi 0812-3456-7890" }, "nama", "pribadi");
  await coba({ pemilik: "budi@example.org" }, "pemilik", "pribadi");
  await coba({ nama: "x".repeat(161) }, "nama", "maks");
  await coba({ nama: "" }, "nama", "wajib");
  await coba({ teknologi: "batu bara" }, "teknologi", "opsi");
  await coba({ prov: "00" }, "prov", "opsi");
  await coba({ prov: "constructor" }, "prov", "opsi");
  await coba({ kapasitas: "banyak" }, "kapasitas", "angka");
  await coba({ cod_target: 3000 }, "cod_target", "rentang");
  await coba({ lat: -6 }, "lng", "wajib");
  await coba({ id: "pj_0004" }, "id", "asing");
  for (const u of ["http://a.example.org", "javascript:alert(1)", "https://a:b@example.org/"]) await coba({}, "sumber_url", "tautan", { sumber_url: u });
  await coba({}, "sumber_url", "wajib", { sumber_url: "" });
  await coba({}, "jenis", "jenis_isian", { jenis: "statistik" });
  await coba({}, "bukti", "opsi", { bukti: "resmi" });
  await coba({}, "sasaran", "tidak_ada", { cara: "ubah", sasaran: "tidak-ada" });
  assert.equal((await kirim(P.kurator, { jenis: "proyek", isi: PROYEK, sumber_url: SUMBER, oleh: 1 })).status, 422);
  assert.equal(await jumlah(), awal);
});

test("entri baru terbit tampil di data, daftar terpadu, /p/isian-<n>, dan potret direktori; ditarik hilang lagi", async () => {
  const asli = data("proyek"), polos = await ambil("/data/proyek.json?v=0123456789");
  assert.equal(polos.headers.get("cache-control"), "private, max-age=300, must-revalidate"); assert.ok(polos.headers.get("etag"));
  assert.equal(await polos.text(), readFileSync(new URL("data/proyek.json", PUB), "utf8"), "tanpa isian terbit: berkas asli persis");
  const { json: { id } } = await kirim(P.anggota, { jenis: "proyek", isi: PROYEK, sumber_url: SUMBER, catatan: "catatan pengusul" });
  assert.equal((await baca("proyek")).baris.length, asli.baris.length, "menunggu belum tampil");
  assert.equal((await putus(id, { aksi: "terbit", bukti: "media" })).status, 200);
  const r = await ambil("/data/proyek.json"), d = await r.json(), b = d.baris.at(-1);
  assert.equal(b.id, "isian-" + id); assert.equal(b.nama, PROYEK.nama); assert.equal(b.tingkat_bukti, "media"); assert.equal(b.sumber[0].url, SUMBER);
  assert.equal(d.jumlah, asli.baris.length + 1);
  assert.ok(!JSON.stringify(b).includes("catatan pengusul"));
  assert.equal(r.headers.get("cache-control"), "private, max-age=300, must-revalidate");
  assert.equal((await ambil("/data/proyek.json", { "if-none-match": r.headers.get("etag") })).status, 304);
  const rinci = barisRinci(await baca("proyek_terpadu"), d).find((x) => x.id === "isian-" + id);
  assert.equal(rinci.status[0].nilai, "konstruksi"); assert.equal(rinci.kapasitas[0].nilai, 12.5); assert.equal(rinci.lokasi.provinsi, "Jawa Barat"); assert.equal(rinci.profil, true);
  const hal = await ambil(`/p/isian-${id}`);
  assert.equal(hal.status, 200); assert.match(await hal.text(), /<title>PLTS Uji Isian \| /);
  const potret = await ambil("/api/direktori/potret/proyek");
  if (potret.status === 200) assert.ok((await potret.json()).baris.some((x) => x.id === "isian-" + id));
  else assert.fail("potret direktori " + potret.status);
  assert.equal((await putus(id, { aksi: "tarik", alasan: "sumber dicabut" })).status, 200);
  assert.equal(await (await ambil("/data/proyek.json")).text(), readFileSync(new URL("data/proyek.json", PUB), "utf8"));
  assert.equal((await ambil(`/p/isian-${id}`)).status, 404);
});

test("pembetulan mengubah nilai yang tampil, hanya menyimpan medan yang beda, dan tarik mengembalikan nilai lama", async () => {
  const asli = data("proyek"), terpadu = data("proyek_terpadu"), lama = asli.baris.find((x) => x.id === "pj_0004"), lamaT = terpadu.baris.find((x) => x.id === "pj_0004");
  const kini = uraiIsian("proyek", "pj_0004", { proyek: asli, proyek_terpadu: terpadu });
  assert.equal(kini.status, lamaT.status, "yang diuraikan adalah status yang tampil");
  assert.equal((await kirim(P.admin, { jenis: "proyek", cara: "ubah", sasaran: "pj_0004", isi: kini, sumber_url: SUMBER })).json.rinci[0].kode, "sama");
  const r = await kirim(P.admin, { jenis: "proyek", cara: "ubah", sasaran: "pj_0004", isi: { ...kini, status: "konstruksi", kapasitas: 88 }, sumber_url: SUMBER, terbit: true });
  assert.equal(r.status, 201, r.teks); assert.equal(r.json.status, "terbit");
  assert.deepEqual((await panggil(E, P.admin.cookie, "/api/admin/isian?status=terbit")).json.baris[0].isi, { status: "konstruksi", kapasitas: 88 });
  const b = (await baca("proyek")).baris.find((x) => x.id === "pj_0004"), t = (await baca("proyek_terpadu")).baris.find((x) => x.id === "pj_0004");
  assert.equal(b.status[0].nilai, "konstruksi"); assert.equal(b.kapasitas[0].nilai, 88); assert.equal(b.nama, lama.nama); assert.deepEqual(b.pihak, lama.pihak);
  assert.equal(t.status, "konstruksi"); assert.equal(t.mw, 88); assert.equal(t.status_sumber.url, SUMBER); assert.equal(t.prov, lamaT.prov);
  assert.match(await (await ambil("/p/pj_0004")).text(), /88 MW, konstruksi/);
  assert.equal((await putus(r.json.id, { aksi: "tarik", alasan: "ternyata keliru" })).status, 200);
  assert.deepEqual((await baca("proyek")).baris.find((x) => x.id === "pj_0004"), lama);
  assert.deepEqual((await baca("proyek_terpadu")).baris.find((x) => x.id === "pj_0004"), lamaT);
});

test("regulasi: admin menyunting isi saat menerbitkan; D1 mati atau tabel hilang tetap menyajikan berkas asli", async () => {
  const { json: { id } } = await kirim(P.pengurus, { jenis: "regulasi", isi: REGULASI, sumber_url: SUMBER });
  assert.equal((await putus(id, { aksi: "terbit", isi: { ...REGULASI, judul: "" } })).status, 422);
  assert.equal((await putus(id, { aksi: "terbit", isi: { ...REGULASI, judul: "Judul hasil suntingan" } })).status, 200);
  const b = (await baca("regulasi")).baris.at(-1);
  assert.equal(b.judul, "Judul hasil suntingan"); assert.equal(b.url_sumber, SUMBER); assert.deepEqual(b.topik, ["surya"]);
  const teks = readFileSync(new URL("data/regulasi.json", PUB), "utf8"), galat = () => { throw new Error("D1_ERROR: no such table: isian"); };
  const mati = { ...E, ASSETS: { ...ASSETS }, DB: { ...E.DB, batch: (...a) => E.DB.batch(...a), prepare: (s) => (/isian/.test(s) ? { bind: () => ({ all: galat, first: galat }), all: galat } : E.DB.prepare(s)) } };
  const r = await ambil("/data/regulasi.json", {}, mati);
  assert.equal(r.status, 200); assert.equal(await r.text(), teks);
  const separuh = { ...mati, ASSETS: { ...ASSETS }, DB: { ...mati.DB, prepare: (s) => (/json_group_array/.test(s) ? { bind: () => ({ all: galat }) } : E.DB.prepare(s)) } };
  const s = await ambil("/data/regulasi.json", {}, separuh);
  assert.equal(s.status, 200); assert.equal(await s.text(), teks, "versi terbaca tetapi daftar gagal");
  await putus(id, { aksi: "tarik", alasan: "selesai diuji" });
});

test("massal: 200 baris sekaligus, satu salah berarti tidak ada yang tersimpan", async () => {
  const baris = Array.from({ length: 200 }, (_, i) => ({ isi: { ...PROYEK, nama: `PLTS Massal ${i + 1}` }, sumber_url: SUMBER }));
  const kali = (b, x = {}) => kirim(P.admin, { jenis: "proyek", baris: b, ...x }, "/api/isian/massal");
  assert.equal((await kali([...baris, baris[0]])).status, 422, "201 baris");
  const rusak = structuredClone(baris); rusak[6].isi.prov = "xx";
  const g = await kali(rusak, { terbit: true });
  assert.equal(g.status, 422); assert.deepEqual(g.json.rinci, [{ baris: 7, medan: "prov", kode: "opsi" }]);
  const n = data("proyek").baris.length;
  assert.equal((await baca("proyek")).baris.length, n);
  const r = await kali(baris, { terbit: true });
  assert.equal(r.status, 201, r.teks); assert.equal(r.json.jumlah, 200);
  const d = await baca("proyek");
  assert.equal(d.baris.length, n + 200); assert.equal(d.baris.at(-1).nama, "PLTS Massal 200"); assert.equal(new Set(d.baris.map((x) => x.id)).size, d.baris.length);
  assert.equal((await E.DB.prepare("SELECT COUNT(*) AS n FROM jejak WHERE tabel = 'isian' AND aksi = 'impor'").first()).n, 1);
});

test("berkas: gambar saja, paling banyak 4, dibuka pemilik dan admin selagi menunggu, semua akun sesudah terbit", async () => {
  const { json: { id } } = await kirim(P.wilayah, { jenis: "proyek", isi: PROYEK, sumber_url: SUMBER });
  assert.equal((await minggah(P.anggota, id, PNG)).status, 404, "bukan miliknya");
  assert.equal((await minggah(P.wilayah, id, new TextEncoder().encode("<svg onload=alert(1)>"))).status, 415);
  const u = [];
  for (let i = 0; i < 4; i++) { const r = await minggah(i ? P.wilayah : P.admin, id, PNG); assert.equal(r.status, 201); u.push((await r.json()).url); }
  assert.equal((await minggah(P.wilayah, id, PNG)).status, 409); assert.equal(R2.size, 4, "unggahan ditolak tidak tertinggal di R2");
  const lihat = (siapa) => worker.fetch(minta(u[0], { cookie: siapa.cookie }), E, { waitUntil() {} });
  assert.deepEqual([(await lihat(P.wilayah)).status, (await lihat(P.admin)).status, (await lihat(P.anggota)).status], [200, 200, 404]);
  assert.equal((await ambil("/api/isian/berkas/..%2Fsetoran%2Fx.png")).status, 404);
  await putus(id, { aksi: "terbit" });
  const r = await lihat(P.anggota);
  assert.equal(r.status, 200); assert.equal(r.headers.get("content-type"), "image/png"); assert.equal(r.headers.get("x-content-type-options"), "nosniff");
  assert.equal((await minggah(P.wilayah, id, PNG)).status, 409, "sesudah terbit");
});

test("batas: 30 menunggu per akun, lalu laju per jam", async () => {
  const a = await buatAkun(E, "anggota"), siapa = { cookie: await buatSesi(E, a) }, status = [];
  for (let i = 0; i < 61; i++) status.push((await kirim(siapa, { jenis: "proyek", isi: PROYEK, sumber_url: SUMBER })).status);
  assert.deepEqual([status.filter((s) => s === 201).length, status[30], status[59], status[60]], [30, 409, 409, 429]);
});

test("spek: tiap spek lengkap, tiap medan berlabel, dan uraian baris asli lolos pemeriksaannya sendiri", () => {
  const K = JSON.parse(readFileSync(new URL("i18n/id.json", PUB)));
  for (const [kode, s] of SPEK) {
    assert.ok(K["is.j." + kode], "is.j." + kode); assert.ok(BERKAS_ISIAN.get(s.berkas).includes(kode));
    for (const m of s.medan) { assert.ok(K["is.m." + m.nama], "is.m." + m.nama); for (const o of m.opsi || []) assert.ok(K[`is.o.${m.nama}.${o}`], `is.o.${m.nama}.${o}`); }
  }
  for (const kode of ["proyek", "regulasi"]) {
    const s = SPEK.get(kode), berkas = Object.fromEntries([s.berkas, ...(s.ikut || []).map((b) => b.berkas)].map((n) => [n, data(n)]));
    const salah = berkas[s.berkas].baris.flatMap((b) => periksaIsian(kode, uraiIsian(kode, b.id, berkas), "ubah").galat.map((g) => `${b.id} ${g.medan} ${g.kode}`));
    assert.deepEqual(salah, []);
  }
  const d = data("regulasi"), beku = JSON.stringify(d);
  gabungIsian("regulasi", d, [{ id: 1, jenis: "regulasi", cara: "ubah", sasaran: d.baris[0].id, isi: { judul: "Lain" }, sumber_url: SUMBER, bukti: "klaim", tanggal: "2026-12-25" }]);
  assert.equal(JSON.stringify(d), beku, "data asli tidak berubah");
});

test("gabung: baris berkunci nama dan baris tambahan tetap bisa dibetulkan berulang, kode berkas tidak ganda", () => {
  for (const [nama, kode] of BERKAS_ISIAN) assert.equal(new Set(kode).size, kode.length, nama);
  const d = data("libur"), s = SPEK.get("libur"), awal = ambilBaris(s, d), x = (id, cara, sasaran, isi) => ({ id, jenis: "libur", cara, sasaran, isi, sumber_url: SUMBER, bukti: "klaim", tanggal: "2026-12-25" });
  const contoh = { ...s.urai(awal[0]) }, kunci = String(awal[0][s.kunci]);
  const h = ambilBaris(s, gabungIsian("libur", d, [x(1, "baru", null, { ...contoh, tanggal: "2031-01-02" }), x(2, "ubah", "2031-01-02", { nama: "Kedua" }), x(3, "ubah", kunci, { tanggal: "2031-01-03" }), x(4, "ubah", "2031-01-03", { nama: "Ketiga" }), x(5, "ubah", kunci, { singkat: "K3" })]));
  assert.equal(h.length, awal.length + 1);
  assert.equal(h.find((b) => b[s.kunci] === "2031-01-02").nama, "Kedua");
  assert.deepEqual([h[0][s.kunci], h[0].nama, h[0].singkat], ["2031-01-03", "Ketiga", "K3"]);
});
const ambilBaris = (s, d) => s.jalur.reduce((o, k) => o[k], d);

test("gambar yang masuk sesudah usulan ditinjau tidak ikut terbit: revisi naik, terbit dengan revisi lama 409", async () => {
  const { json: { id } } = await kirim(P.kurator, { jenis: "proyek", isi: PROYEK, sumber_url: SUMBER });
  const dilihat = await revisiKini(id); // yang tampil di layar tinjau
  const r = await minggah(P.kurator, id, PNG);
  assert.equal(r.status, 201); assert.equal((await r.json()).revisi, dilihat + 1);
  assert.equal((await kirim(P.admin, { aksi: "terbit" }, "/api/admin/isian/" + id)).status, 422, "revisi wajib");
  const basi = await kirim(P.admin, { aksi: "terbit", revisi: dilihat }, "/api/admin/isian/" + id);
  assert.deepEqual([basi.status, basi.json.kode], [409, "usulan_berubah"]);
  assert.equal((await E.DB.prepare("SELECT status FROM isian WHERE id = ?").bind(id).first()).status, "menunggu");
  assert.equal((await kirim(P.admin, { aksi: "terbit", revisi: dilihat + 1 }, "/api/admin/isian/" + id)).status, 200);
  await putus(id, { aksi: "tarik", alasan: "selesai diuji" });
});
