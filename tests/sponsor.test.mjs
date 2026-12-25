// Sponsor (0078) lewat worker.fetch utuh, D1 LOKAL nyata, R2 tiruan: tamu hanya melihat yang terbit, minat tidak bocor, jebakan, laju, berkas dari bita, hak admin.
// Rute: GET /api/sponsor, GET /api/sponsor/proposal/:id, GET /api/sponsor/logo/:id, POST /api/sponsor/minat, GET /api/admin/sponsor, PUT /api/admin/sponsor/:tabel/:id, POST /api/admin/sponsor/:tabel/:id/berkas, POST /api/admin/sponsor/minat/:id
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import worker from "../src/worker.js";
import { buatEnv, minta } from "./_bantu.mjs";
import { panggil, semuaPeran } from "./fixture/gelombang4.mjs";

const R2 = new Map();
const BERKAS = { put: async (k, b) => { R2.set(k, b); }, get: async (k) => (R2.has(k) ? { body: R2.get(k) } : null), delete: async (k) => { R2.delete(k); } };
const bita = (s) => new TextEncoder().encode(s);
const PNG = Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0, 0x49, 0x45, 0x4e, 0x44, 0xae, 0x42, 0x60, 0x82]);
const PDF = bita("%PDF-1.4\nuji");
const MINAT = { lembaga: "Lembaga Uji", nama: "Orang Rahasia", jabatan: "Manajer", surel: "peminat-rahasia@example.org", telepon: "+62 800-0000-1234", bentuk: "dana", pesan: "Pesan rahasia\nbaris dua", setuju: true };

let E, tutup, P;
before(async () => { ({ env: E, tutup } = await buatEnv({ tambahan: { BERKAS } })); P = await semuaPeran(E); });
after(async () => { await tutup?.(); });
const q = (s, ...v) => E.DB.prepare(s).bind(...v);
const atur = (tabel, id, badan, siapa = P.admin) => panggil(E, siapa?.cookie, `/api/admin/sponsor/${tabel}/${id}`, { metode: "PUT", badan });
const buat = async (tabel, badan) => { const r = await atur(tabel, "baru", badan); assert.equal(r.status, 201, r.teks); return r.json.id; };
const unggah = (tabel, id, badan, siapa = P.admin, nama = "") => worker.fetch(new Request(`https://uji.test/api/admin/sponsor/${tabel}/${id}/berkas?nama=${encodeURIComponent(nama)}`, { method: "POST", headers: { ...(siapa && { cookie: siapa.cookie }), origin: "https://uji.test", "x-pb": "1", "content-type": "application/octet-stream" }, body: badan }), E, { waitUntil() {} });
const tamu = (jalur, opsi) => worker.fetch(minta(jalur, opsi), E, { waitUntil() {} });
const kirim = (badan, ip = "203.0.113.50") => tamu("/api/sponsor/minat", { metode: "POST", badan, ip });
const jumlahMinat = async () => (await q("SELECT COUNT(*) AS n FROM sponsor_minat").first()).n;

test("halaman dan asetnya terbuka untuk tamu; alamat mirip dan data acara tetap terkunci", async () => {
  for (const j of ["/sponsor", "/sponsor.js", "/sponsor.css"]) assert.equal((await tamu(j)).status, 200, j);
  for (const j of ["/sponsor/x", "/sponsorx", "/sponsor.json", "/data/event_mitra.json"]) assert.equal((await tamu(j)).status, 302, j);
  for (const j of ["/api/sponsor/minat/1", "/api/sponsor/logo/1/x"]) assert.equal((await tamu(j)).status, 404, j);
  for (const j of ["/api/sponsor/logo/abc", "/api/sponsor/proposal/1%20"]) assert.equal((await tamu(j)).status, 401, j);
  assert.deepEqual(await (await tamu("/api/sponsor")).json(), { acara: [], paket: [], logo: [] });
});

test("hak: selain admin dan super tidak membaca, mengisi, mengunggah, atau mengubah minat", async () => {
  for (const s of [null, P.anggota, P.pengurus, P.kurator, P.wilayah]) {
    const h = s ? 403 : 401;
    assert.equal((await panggil(E, s?.cookie, "/api/admin/sponsor")).status, h);
    assert.equal((await atur("acara", "baru", { nama: "Acara" }, s)).status, h);
    assert.equal((await unggah("acara", 1, PDF, s)).status, h);
    assert.equal((await panggil(E, s?.cookie, "/api/admin/sponsor/minat/1", { metode: "POST", badan: { status: "tidak" } })).status, h);
  }
  assert.equal((await q("SELECT COUNT(*) AS n FROM sponsor_acara").first()).n, 0); assert.equal(R2.size, 0);
});

test("tamu hanya melihat yang terbit: paket milik acara draf ikut tersembunyi, berkas mati bersama barisnya, izin tidak keluar", async () => {
  const acara = await buat("acara", { nama: "Konferensi Uji", tanggal: "2027-05-01", tempat: "Jakarta", ringkas: "Baris satu\nbaris dua" });
  const paket = await buat("paket", { acara_id: acara, nama: "Paket Utama", harga_idr: 100000000, manfaat: ["Logo di panggung", "Stan"], kuota: 2, status: "terbit" });
  const umum = await buat("paket", { nama: "Paket Umum", status: "terbit" });
  const draf = await buat("paket", { nama: "Paket Rahasia", harga_idr: 777 });
  const logo = await buat("logo", { nama: "Lembaga Uji", situs: "https://uji.example.org", acara_id: acara, tahun: 2026, izin_catatan: "izin rahasia tertulis" });
  assert.equal((await unggah("acara", acara, PDF, P.admin, "Proposal ../Uji.exe")).status, 201);
  assert.equal((await unggah("logo", logo, PNG, P.super)).status, 201);
  const baca = async () => { const r = await tamu("/api/sponsor"), t = await r.text(); assert.equal(r.status, 200); assert.doesNotMatch(t, /rahasia|777|izin|kunci|sponsor\/[0-9a-f]{32}/i); return JSON.parse(t); };
  let d = await baca();
  assert.deepEqual([d.acara, d.paket.map((x) => x.id), d.logo], [[], [umum], []]);
  for (const j of [`proposal/${acara}`, `logo/${logo}`]) assert.equal((await tamu("/api/sponsor/" + j)).status, 404, j + " belum terbit");

  assert.equal((await atur("logo", logo, { status: "terbit" })).status, 200);
  assert.equal((await baca()).logo[0].acara_id, null, "acara draf tidak disebut");
  assert.equal((await atur("acara", acara, { status: "terbit" })).status, 200);
  d = await baca();
  assert.deepEqual(d.acara, [{ id: acara, nama: "Konferensi Uji", tanggal: "2027-05-01", tempat: "Jakarta", ringkas: "Baris satu\nbaris dua", proposal_nama: "Proposal .. Uji.pdf", proposal_url: `/api/sponsor/proposal/${acara}` }]);
  assert.deepEqual(d.paket.map((x) => x.id), [paket, umum]); assert.deepEqual(d.paket[0].manfaat, ["Logo di panggung", "Stan"]);
  assert.deepEqual(d.logo, [{ id: logo, nama: "Lembaga Uji", situs: "https://uji.example.org/", tahun: 2026, acara_id: acara, logo_url: `/api/sponsor/logo/${logo}` }]);
  const p = await tamu(d.acara[0].proposal_url), l = await tamu(d.logo[0].logo_url);
  assert.equal(p.headers.get("content-type"), "application/pdf"); assert.match(p.headers.get("content-disposition"), /^attachment; .*Uji\.pdf/);
  assert.equal(l.headers.get("content-type"), "image/png");
  for (const r of [p, l]) { assert.equal(r.status, 200); assert.equal(r.headers.get("x-content-type-options"), "nosniff"); assert.match(r.headers.get("content-security-policy"), /sandbox/); }
  assert.deepEqual(new Uint8Array(await p.arrayBuffer()), PDF);

  assert.equal((await atur("acara", acara, { status: "arsip" })).status, 200);
  assert.deepEqual((await baca()).paket.map((x) => x.id), [umum]);
  assert.equal((await tamu(`/api/sponsor/proposal/${acara}`)).status, 404, "diarsipkan");
  assert.equal((await kirim({ ...MINAT, paket_id: draf }, "203.0.113.60")).status, 422);
  assert.equal((await kirim({ ...MINAT, acara_id: acara }, "203.0.113.60")).status, 422, "acara arsip");
  assert.equal((await kirim({ ...MINAT, paket_id: 9999 }, "203.0.113.60")).status, 422);
  assert.equal(await jumlahMinat(), 0);
  const adm = (await panggil(E, P.admin.cookie, "/api/admin/sponsor")).json;
  assert.equal(adm.paket.length, 3); assert.equal(adm.acara[0].ada, true); assert.equal(adm.logo[0].izin_catatan, "izin rahasia tertulis");
});

test("isian admin: medan salah, asing, atau wajib kosong ditolak; sebagian medan tidak mengubah yang lain", async () => {
  const tolak = async (t, b, medan) => { const r = await atur(t, "baru", b); assert.equal(r.status, 422, r.teks); assert.deepEqual(r.json.medan, medan); };
  await tolak("acara", { tempat: "Jakarta" }, ["nama"]);
  await tolak("acara", { nama: "Acara", tanggal: "2027-02-30" }, ["tanggal"]);
  await tolak("acara", { nama: "Acara", proposal_kunci: "sponsor/x" }, ["proposal_kunci"]);
  await tolak("acara", { nama: "Acara", status: "tayang", urutan: null }, ["urutan", "status"]);
  await tolak("paket", { nama: "Paket", harga_idr: -1, manfaat: ["", "a"] }, ["harga_idr", "manfaat"]);
  await tolak("logo", { nama: "Logo", situs: "http://uji.example.org" }, ["situs", "izin_catatan"]);
  await tolak("logo", { nama: "Logo", situs: "javascript:alert(1)", izin_catatan: "izin tertulis" }, ["situs"]);
  for (const t of ["minat", "akun", "constructor"]) assert.equal((await atur(t, "baru", { nama: "Acara" })).status, 404, t);
  assert.equal((await atur("acara", 9999, { nama: "Acara" })).status, 404);
  const id = await buat("paket", { nama: "Paket Tetap", harga_idr: 5, manfaat: ["Satu"] });
  assert.equal((await atur("paket", id, { harga_idr: null })).status, 200);
  assert.deepEqual(await q("SELECT nama, harga_idr, manfaat, status FROM sponsor_paket WHERE id = ?", id).first(), { nama: "Paket Tetap", harga_idr: null, manfaat: '["Satu"]', status: "draf" });
});

test("berkas diperiksa dari bita: SVG, HTML, dan tipe silang ditolak; ganti berkas menghapus yang lama", async () => {
  const acara = await buat("acara", { nama: "Acara Berkas" }), logo = await buat("logo", { nama: "Logo Berkas", izin_catatan: "izin tertulis" }), awal = R2.size;
  const SVG = bita('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>'), HTML = bita("<!doctype html><script>alert(1)</script>");
  const exif = Uint8Array.from([0xff, 0xd8, 0xff, 0xe1, 0, 10, ...bita("Exif\0\0"), 0, 0, 0xff, 0xd9]);
  for (const b of [SVG, HTML, PDF, new Uint8Array(0)]) assert.equal((await unggah("logo", logo, b, P.admin, "logo.png")).status, 415);
  for (const b of [SVG, HTML, PNG]) assert.equal((await unggah("acara", acara, b, P.admin, "proposal.pdf")).status, 415);
  assert.equal((await unggah("logo", logo, exif)).status, 422, "EXIF");
  const besar = new Uint8Array(2 * 1024 * 1024 + 1); besar.set(PNG);
  assert.equal((await unggah("logo", logo, besar)).status, 413);
  assert.equal((await unggah("paket", 1, PDF)).status, 404); assert.equal((await unggah("acara", 9999, PDF)).status, 404);
  assert.equal(R2.size, awal);
  assert.equal((await unggah("logo", logo, PNG)).status, 201); const [lama] = [...R2.keys()].slice(-1);
  assert.equal((await unggah("logo", logo, PNG)).status, 201);
  assert.equal(R2.size, awal + 1); assert.ok(!R2.has(lama));
});

test("minat: tersimpan, masuk kotak, tidak pernah ke tamu, dan data pribadinya tidak masuk jejak atau log", async (t) => {
  const log = []; for (const m of ["log", "warn", "error"]) t.mock.method(console, m, (...a) => log.push(a.map(String).join(" ")));
  const acara = await buat("acara", { nama: "Acara Minat", status: "terbit" }), lain = await buat("acara", { nama: "Acara Lain", status: "terbit" }), paket = await buat("paket", { acara_id: acara, nama: "Paket Minat", status: "terbit" });
  const r = await kirim({ ...MINAT, acara_id: acara, paket_id: paket });
  assert.equal(r.status, 201); assert.deepEqual(await r.json(), { ok: true });
  assert.equal((await kirim({ ...MINAT, acara_id: lain, paket_id: paket })).status, 422, "paket milik acara lain");
  const baris = await q("SELECT * FROM sponsor_minat").first();
  assert.equal(baris.telepon, "+6280000001234"); assert.equal(baris.status, "baru"); assert.equal(baris.ip_hash.length, 16);
  const kotak = (await panggil(E, P.admin.cookie, "/api/admin/kotak")).json;
  assert.equal(kotak.hitung.minat_sponsor, 1);
  const butir = kotak.butir.find((b) => b.jenis === "minat_sponsor");
  assert.equal(butir.judul, "Lembaga Uji"); assert.doesNotMatch(JSON.stringify(butir), /rahasia|0000001234/i);
  const isiTamu = await (await tamu("/api/sponsor")).text(); assert.doesNotMatch(isiTamu, /rahasia|surel|telepon|catatan"/i); assert.deepEqual(Object.keys(JSON.parse(isiTamu)), ["acara", "paket", "logo"]);
  const adm = (await panggil(E, P.super.cookie, "/api/admin/sponsor")).json;
  assert.equal(adm.minat[0].surel, MINAT.surel); assert.ok(!("ip_hash" in adm.minat[0]));

  const ubah = (badan) => panggil(E, P.admin.cookie, `/api/admin/sponsor/minat/${baris.id}`, { metode: "POST", badan });
  assert.equal((await ubah({ status: "dihubungi", catatan: "Telepon rahasia +6280000001234" })).status, 200);
  assert.equal((await ubah({ status: "sepakat" })).status, 200);
  assert.equal((await q("SELECT catatan FROM sponsor_minat WHERE id = ?", baris.id).first()).catatan, "Telepon rahasia +6280000001234", "catatan tidak ikut terhapus");
  assert.equal((await ubah({ status: "hilang" })).status, 422); assert.equal((await ubah({ status: "tidak", surel: "x@example.org" })).status, 422);
  assert.equal((await panggil(E, P.admin.cookie, "/api/admin/sponsor/minat/9999", { metode: "POST", badan: { status: "tidak" } })).status, 404);
  assert.equal((await panggil(E, P.admin.cookie, "/api/admin/kotak")).json.hitung.minat_sponsor, 0, "sudah ditangani");
  const jejak = (await q("SELECT * FROM jejak WHERE tabel LIKE 'sponsor%'").all()).results;
  assert.deepEqual(jejak.filter((j) => j.tabel === "sponsor_minat").map((j) => [j.peran, j.aksi]), [["publik", "kirim"], ["admin", "tinjau"], ["admin", "tinjau"]]);
  assert.doesNotMatch(JSON.stringify(jejak) + log.join("\n"), /rahasia|0000001234|example\.org/i);
});

test("minat: tanpa persetujuan atau isian rusak ditolak, jebakan pura-pura sukses, lima per jam per koneksi", async () => {
  const awal = await jumlahMinat();
  let n = 0; const ip = () => `203.0.113.${100 + ++n}`;
  for (const [ubah, medan] of [[{ setuju: "true" }, "setuju"], [{ setuju: undefined }, "setuju"], [{ surel: "bukan surel" }, "surel"], [{ lembaga: "" }, "lembaga"], [{ nama: "a\u0000b" }, "nama"], [{ telepon: "telepon saya" }, "telepon"], [{ pesan: "x".repeat(2001) }, "pesan"], [{ paket_id: "1 OR 1" }, "paket_id"]]) {
    const r = await kirim({ ...MINAT, ...ubah }, ip()); assert.equal(r.status, 422, medan); assert.deepEqual((await r.json()).medan, [medan]);
  }
  const bot = await kirim({ ...MINAT, situs_web: "https://bot.example.org" }, ip());
  assert.equal(bot.status, 201); assert.deepEqual(await bot.json(), { ok: true }, "sama dengan kiriman sah");
  assert.equal((await tamu("/api/sponsor/minat", { metode: "POST", badan: MINAT, ip: ip(), header: { "x-pb": "0" } })).status, 403);
  assert.equal((await tamu("/api/sponsor/minat", { metode: "POST", badan: MINAT, ip: ip(), origin: "https://jahat.example.org" })).status, 403);
  assert.equal(await jumlahMinat(), awal);
  const status = []; for (let i = 0; i < 6; i++) status.push((await kirim(MINAT, "192.0.2.9")).status);
  assert.deepEqual(status, [201, 201, 201, 201, 201, 429]);
  assert.equal(await jumlahMinat(), awal + 5);
});
