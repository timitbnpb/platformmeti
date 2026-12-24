// Kontak langsung dan kotak masuk (0063): permintaan, sikap, milik orang lain 404, lampiran, lapor, admin, laju, tabel belum ada.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { buatEnv } from "./_bantu.mjs";
import worker from "../src/worker.js";
import { bacaKe } from "../src/surat.js";
import { sha, acak } from "../src/util.js";

let E, tutup;
const sesi = {}, id = {}, R2 = new Map();
const BERKAS = { put: async (k, v) => { R2.set(k, new Uint8Array(v)); }, get: async (k) => (R2.has(k) ? { body: new Response(R2.get(k)).body } : null), delete: async (k) => { R2.delete(k); } };
async function masuk(env, nama, peran = "anggota") {
  const r = await env.DB.prepare("INSERT INTO akun (surel, nama, peran, status, garam, sandi, iterasi) VALUES (?,?,?, 'aktif', ?, ?, 100000)").bind(`${nama}@uji.test`, nama, peran, "a".repeat(32), "a".repeat(64)).run();
  const token = acak(32);
  await env.DB.prepare("INSERT INTO sesi (id_hash, akun_id, sampai) VALUES (?,?,?)").bind(await sha(token), r.meta.last_row_id, Math.floor(Date.now() / 1000) + 3600).run();
  sesi[nama] = "sesi=" + token; id[nama] = r.meta.last_row_id;
}
const minta = async (jalur, { metode = "GET", json, form, nama, env = E } = {}) => {
  const h = { origin: "https://uji.test", "cf-connecting-ip": "203.0.113.9" };
  if (nama) h.cookie = sesi[nama];
  if (metode !== "GET") h["x-pb"] = "1";
  if (json) h["content-type"] = "application/json";
  const r = await worker.fetch(new Request("https://uji.test" + jalur, { method: metode, headers: h, body: form ?? (json ? JSON.stringify(json) : undefined) }), env, { waitUntil() {} });
  const ct = r.headers.get("content-type") || "";
  return { status: r.status, j: ct.includes("json") ? await r.json().catch(() => ({})) : null, r };
};
const kirim = (nama, ke, isi = "Halo, saya ingin berkenalan.") => minta("/api/surat", { metode: "POST", json: { ke, isi }, nama });
const balas = (nama, c, isi = "Baik.") => minta(`/api/surat/${c}`, { metode: "POST", json: { isi }, nama });
const sikap = (nama, c, aksi) => minta(`/api/surat/${c}/sikap`, { metode: "POST", json: { aksi }, nama });
const pilihan = (nama, terima) => minta("/api/surat/pilihan", { metode: "POST", json: { terima }, nama });
const berkas = (nama, jalur, bytes, extra = {}) => { const fd = new FormData(); fd.set("isi", "lihat lampiran"); for (const [k, v] of Object.entries(extra)) fd.set(k, v); fd.set("berkas", new Blob([bytes]), "a.pdf"); return minta(jalur, { metode: "POST", form: fd, nama }); };

before(async () => {
  ({ env: E, tutup } = await buatEnv({ tambahan: { BERKAS } }));
  for (const n of ["ani", "budi", "cici", "dodi", "eko"]) await masuk(E, n);
  await masuk(E, "adm", "admin");
  await E.DB.prepare("INSERT INTO org_atur (organisasi_id, kursi) VALUES ('ix_arko', 5)").run();
  for (const n of ["cici", "dodi"]) await E.DB.prepare("INSERT INTO org_anggota (organisasi_id, akun_id, peran_org) VALUES ('ix_arko', ?, ?)").bind(id[n], n === "cici" ? "pemilik" : "pengelola").run();
});
after(async () => { await tutup?.(); });

test("sasaran dibaca ketat; masuk wajib; admin saja", async () => {
  assert.deepEqual(bacaKe("org:ix_arko"), { jenis: "org", ref: "ix_arko" });
  for (const s of ["akun:abc", "x:1", "org:a b", "org:ab:c", ""]) assert.equal(bacaKe(s), null, s);
  for (const [m, j] of [["GET", "/api/surat"], ["GET", "/api/surat/belum"], ["GET", "/api/surat/tujuan?ke=akun:1"], ["GET", "/api/surat/pilihan"], ["POST", "/api/surat/pilihan"], ["POST", "/api/surat"], ["GET", "/api/surat/1"], ["POST", "/api/surat/1"], ["POST", "/api/surat/1/sikap"], ["POST", "/api/surat/1/arsip"], ["POST", "/api/surat/1/lapor/1"], ["GET", "/api/surat/1/berkas/1"], ["GET", "/api/admin/surat"], ["GET", "/api/admin/surat/1"], ["POST", "/api/admin/surat/1"], ["GET", "/api/admin/surat/1/berkas/1"]])
    assert.equal((await minta(j, { metode: m, json: m === "POST" ? {} : undefined })).status, 401, m + j);
  for (const [m, j] of [["GET", "/api/admin/surat"], ["GET", "/api/admin/surat/1"], ["POST", "/api/admin/surat/1"], ["GET", "/api/admin/surat/1/berkas/1"]])
    assert.equal((await minta(j, { metode: m, json: m === "POST" ? {} : undefined, nama: "ani" })).status, 403, m + j);
});

test("permintaan: satu pesan sebelum diterima, orang lain 404, terima, belum dibaca, tanpa surel", async () => {
  assert.equal((await kirim("ani", "akun:" + id.ani)).status, 422, "diri sendiri");
  assert.equal((await kirim("ani", "akun:" + id.budi, "")).status, 422);
  const a = await kirim("ani", "akun:" + id.budi);
  assert.equal(a.status, 201);
  const c = a.j.id;
  assert.equal((await balas("ani", c)).status, 409, "hanya satu pesan");
  assert.equal((await balas("budi", c)).status, 409, "terima dulu");
  assert.equal((await kirim("budi", "akun:" + id.ani)).j.id, c, "arah balik memakai percakapan yang sama");
  for (const [m, j] of [["GET", `/api/surat/${c}`], ["POST", `/api/surat/${c}`], ["POST", `/api/surat/${c}/sikap`], ["POST", `/api/surat/${c}/arsip`], ["POST", `/api/surat/${c}/lapor/${a.j.pesan_id}`], ["GET", `/api/surat/${c}/berkas/${a.j.pesan_id}`]])
    assert.equal((await minta(j, { metode: m, json: m === "POST" ? { isi: "x", aksi: "terima", arsip: true, alasan: "coba" } : undefined, nama: "eko" })).status, 404, m + j);
  assert.deepEqual((await minta("/api/surat/belum", { nama: "budi" })).j, { belum: 1, permintaan: 1 });
  assert.equal((await minta("/api/surat?kotak=permintaan", { nama: "budi" })).j.total, 1);
  assert.equal((await minta("/api/surat?kotak=masuk", { nama: "budi" })).j.total, 0);
  assert.equal((await minta("/api/surat?kotak=masuk", { nama: "ani" })).j.total, 1);
  assert.equal((await sikap("ani", c, "terima")).status, 409, "pengirim tidak bisa menerima sendiri");
  assert.equal((await sikap("budi", c, "terima")).status, 200);
  assert.equal((await balas("budi", c)).status, 201);
  assert.equal((await minta("/api/surat/belum", { nama: "ani" })).j.belum, 1);
  const buka = await minta(`/api/surat/${c}`, { nama: "ani" });
  assert.equal(buka.j.pesan.length, 2);
  assert.ok(!JSON.stringify(buka.j).includes("@uji.test"), "surel tidak pernah tampil");
  assert.equal((await minta("/api/surat/belum", { nama: "ani" })).j.belum, 0);
  assert.equal((await minta(`/api/surat/${c}/arsip`, { metode: "POST", json: { arsip: true }, nama: "ani" })).status, 200);
  assert.equal((await minta("/api/surat?kotak=arsip", { nama: "ani" })).j.total, 1);
  await balas("budi", c);
  assert.equal((await minta("/api/surat?kotak=arsip", { nama: "ani" })).j.total, 0, "pesan baru keluar dari arsip");
});

test("pilihan: tidak menerima sama dengan tanpa kotak masuk; sekretariat; blokir tampak sebagai ditolak", async () => {
  await pilihan("eko", "tidak");
  const t1 = await minta("/api/surat/tujuan?ke=akun:" + id.eko, { nama: "ani" }), t2 = await minta("/api/surat/tujuan?ke=akun:999999", { nama: "ani" });
  assert.deepEqual(t1.j, t2.j);
  const k1 = await kirim("ani", "akun:" + id.eko), k2 = await kirim("ani", "akun:999999"), k3 = await kirim("ani", "orang:tak_diklaim"), k4 = await kirim("ani", "org:ix_kosong");
  for (const k of [k2, k3, k4]) assert.deepEqual([k.status, k.j], [k1.status, k1.j]);
  assert.equal(k1.status, 404);
  assert.equal((await pilihan("eko", "ngawur")).status, 422);
  await pilihan("eko", "sekretariat");
  assert.equal((await kirim("ani", "akun:" + id.eko)).j.kode, "lewat_sekretariat");
  await pilihan("eko", "semua");
  await E.DB.prepare("INSERT INTO orang_klaim (akun_id, orang_id, bukti_url, status, diputus_pada, diputus_oleh) VALUES (?, 'o_eko', 'https://situs.example/b', 'setuju', 1, ?)").bind(id.eko, id.adm).run();
  const a = await kirim("ani", "orang:o_eko");
  assert.equal(a.status, 201);
  assert.equal((await sikap("eko", a.j.id, "blokir")).status, 200);
  assert.equal((await minta(`/api/surat/${a.j.id}`, { nama: "ani" })).j.percakapan.status, "ditolak");
  assert.equal((await sikap("ani", a.j.id, "terima")).status, 409);
  assert.equal((await balas("ani", a.j.id)).status, 409);
  assert.equal((await minta("/api/surat?kotak=arsip", { nama: "eko" })).j.total, 1);
  assert.equal((await sikap("eko", a.j.id, "terima")).status, 200, "pemblokir bisa membuka lagi");
  assert.equal((await minta("/api/surat?kotak=arsip", { nama: "eko" })).j.total, 0, "buka blokir keluar dari arsip");
});

test("diblokir pengirim: penerima tidak ditawari terima", async () => {
  await masuk(E, "fani"); await masuk(E, "gani");
  const c = (await kirim("fani", "akun:" + id.gani)).j.id;
  await sikap("gani", c, "terima");
  assert.equal((await sikap("fani", c, "blokir")).status, 200);
  assert.equal((await minta(`/api/surat/${c}`, { nama: "gani" })).j.percakapan.status, "berhenti");
  assert.equal((await sikap("gani", c, "terima")).status, 409);
});

test("lembaga: semua pengelola aktif melihat, orang luar 404", async () => {
  assert.equal((await kirim("cici", "org:ix_arko")).status, 422, "pengelola sendiri");
  const a = await kirim("ani", "org:ix_arko");
  assert.equal(a.status, 201);
  for (const n of ["cici", "dodi"]) assert.equal((await minta(`/api/surat/${a.j.id}`, { nama: n })).status, 200, n);
  assert.equal((await minta(`/api/surat/${a.j.id}`, { nama: "eko" })).status, 404);
  assert.equal((await sikap("dodi", a.j.id, "terima")).status, 200);
  assert.equal((await balas("cici", a.j.id)).status, 201);
  const p = (await minta(`/api/surat/${a.j.id}`, { nama: "dodi" })).j.pesan;
  assert.deepEqual(p.map((x) => x.milik), [false, true]);
});

test("lampiran: palsu 415, sah tersaji aman, orang lain 404", async () => {
  const c = (await minta("/api/surat?kotak=masuk", { nama: "budi" })).j.baris[0].id;
  assert.equal((await berkas("budi", `/api/surat/${c}`, new TextEncoder().encode("<svg onload=alert(1)>"))).status, 415);
  const n = R2.size;
  const r = await berkas("budi", `/api/surat/${c}`, new TextEncoder().encode("%PDF-1.4 uji"));
  assert.equal(r.status, 201);
  assert.equal(R2.size, n + 1);
  const g = await minta(`/api/surat/${c}/berkas/${r.j.pesan_id}`, { nama: "ani" });
  assert.equal(g.status, 200);
  assert.match(g.r.headers.get("content-security-policy"), /sandbox/);
  assert.match(g.r.headers.get("content-disposition"), /^attachment/);
  assert.equal((await minta(`/api/surat/${c}/berkas/${r.j.pesan_id}`, { nama: "eko" })).status, 404);
  const tolak = await berkas("dodi", "/api/surat", new TextEncoder().encode("%PDF-1.4"), { ke: "akun:999999" });
  assert.equal(tolak.status, 404);
  const exif = new Uint8Array([0xff, 0xd8, 0xff, 0xe1, 0x00, 0x10, ...new TextEncoder().encode("Exif\0\0"), 0, 0, 0, 0, 0, 0, 0, 0, 0xff, 0xd9]);
  const foto = await berkas("budi", `/api/surat/${c}`, exif);
  assert.deepEqual([foto.status, foto.j.kode], [422, "foto_bermetadata"], "foto ber-EXIF ditolak server");
  assert.equal(R2.size, n + 1, "objek ditolak tidak tertinggal");
});

test("lapor dan admin: hanya pesan sekitar, putus sekali, hentikan hak kirim", async () => {
  const c = (await minta("/api/surat?kotak=masuk", { nama: "budi" })).j.baris[0].id;
  for (let i = 0; i < 10; i++) await balas("ani", c, "pesan " + i);
  const semua = (await minta(`/api/surat/${c}`, { nama: "budi" })).j.pesan;
  const sasar = semua.at(-6);
  assert.equal((await minta(`/api/surat/${c}/lapor/${sasar.id}`, { metode: "POST", json: { alasan: "x" }, nama: "budi" })).status, 422);
  assert.equal((await minta(`/api/surat/${c}/lapor/${sasar.id}`, { metode: "POST", json: { alasan: "mengganggu" }, nama: "ani" })).status, 404, "pesan sendiri");
  const l = await minta(`/api/surat/${c}/lapor/${sasar.id}`, { metode: "POST", json: { alasan: "mengganggu" }, nama: "budi" });
  assert.equal(l.status, 201);
  assert.equal((await minta(`/api/surat/${c}/lapor/${sasar.id}`, { metode: "POST", json: { alasan: "mengganggu" }, nama: "budi" })).status, 409);
  assert.equal((await minta("/api/admin/surat", { nama: "adm" })).j.total, 1);
  const d = (await minta(`/api/admin/surat/${l.j.id}`, { nama: "adm" })).j;
  assert.equal(d.pesan.length, 6, "dilaporkan + 5 sekitarnya");
  assert.ok(d.pesan.length < semua.length && d.pesan.some((x) => x.dilaporkan));
  const putus = (json) => minta(`/api/admin/surat/${l.j.id}`, { metode: "POST", json, nama: "adm" });
  assert.equal((await putus({ aksi: "tindak" })).status, 422);
  // satu batch: bila henti gagal, percakapan tidak tertutup dan laporan tetap bisa diputus
  await E.DB.prepare("CREATE TRIGGER uji_henti BEFORE INSERT ON surat_henti BEGIN SELECT RAISE(ABORT, 'uji'); END").run();
  assert.ok((await putus({ aksi: "tindak", tutup: true, hari: 7 })).status >= 400);
  assert.equal((await E.DB.prepare("SELECT status FROM surat_lapor WHERE id = ?").bind(l.j.id).first()).status, "baru");
  assert.equal((await minta(`/api/surat/${c}`, { nama: "budi" })).j.percakapan.status, "aktif");
  await E.DB.prepare("DROP TRIGGER uji_henti").run();
  assert.equal((await putus({ aksi: "tindak", tutup: true, hari: 7 })).status, 200);
  assert.equal((await putus({ aksi: "abaikan" })).status, 409);
  assert.equal((await minta(`/api/surat/${c}`, { nama: "budi" })).j.percakapan.status, "ditutup");
  assert.equal((await kirim("ani", "akun:" + id.cici)).j.kode, "kirim_dihentikan");
  const jej = (await E.DB.prepare("SELECT ke FROM jejak WHERE tabel LIKE 'surat%'").all()).results;
  assert.ok(jej.length > 5 && !jej.some((x) => String(x.ke).includes("berkenalan")), "jejak tanpa isi");
});

test("laju: 10 percakapan baru per hari", async () => {
  await masuk(E, "rajin");
  for (let i = 0; i < 11; i++) await masuk(E, "t" + i);
  for (let i = 0; i < 10; i++) assert.equal((await kirim("rajin", "akun:" + id["t" + i])).status, 201, String(i));
  assert.equal((await kirim("rajin", "akun:" + id.t10)).status, 429);
});

test("tabel belum ada = 503", async () => {
  const { env, tutup: t2 } = await buatEnv();
  for (const t of ["surat_lapor", "surat_henti", "surat_pilihan", "surat_keadaan", "surat_pesan", "surat_percakapan"]) await env.DB.prepare("DROP TABLE " + t).run();
  await masuk(env, "zed"); await masuk(env, "zadm", "admin");
  for (const [j, nama] of [["/api/surat", "zed"], ["/api/surat/belum", "zed"], ["/api/surat/1", "zed"], ["/api/surat/pilihan", "zed"], ["/api/admin/surat", "zadm"]]) {
    const r = await minta(j, { nama, env });
    assert.deepEqual([r.status, r.j.kode], [503, "fitur_belum_aktif"], j);
  }
  assert.equal((await minta("/api/surat", { metode: "POST", json: { ke: "akun:1", isi: "a" }, nama: "zed", env })).status, 503);
  await t2();
});
