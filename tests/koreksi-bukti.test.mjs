// Koreksi berbukti (0060): multipart wajib sumber + dokumen, pendamping koreksi_bukti, hak dokumen, terbit tanpa nama pengusul, tabel belum ada 503. D1 lokal nyata.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { buatEnv } from "./_bantu.mjs";
import worker from "../src/worker.js";
import { sha, acak } from "../src/util.js";

let E, tutup;
const sesi = {}, R2 = new Map();
const BERKAS = { put: async (k, v) => { R2.set(k, new Uint8Array(v)); }, get: async (k) => (R2.has(k) ? { body: new Response(R2.get(k)).body } : null), delete: async (k) => { R2.delete(k); } };
async function masuk(nama, peran = "anggota") {
  const r = await E.DB.prepare("INSERT INTO akun (surel, nama, peran, status, garam, sandi, iterasi) VALUES (?,?,?, 'aktif', ?, ?, 100000)").bind(`${nama}@uji.test`, nama, peran, "a".repeat(32), "a".repeat(64)).run();
  const token = acak(32);
  await E.DB.prepare("INSERT INTO sesi (id_hash, akun_id, sampai) VALUES (?,?,?)").bind(await sha(token), r.meta.last_row_id, Math.floor(Date.now() / 1000) + 3600).run();
  sesi[nama] = "sesi=" + token;
}
const minta = async (jalur, { nama, metode = "GET", json, form, env = E } = {}) => {
  const h = { origin: "https://uji.test", "cf-connecting-ip": "203.0.113.9" };
  if (nama) h.cookie = sesi[nama];
  if (metode !== "GET") h["x-pb"] = "1";
  if (json) h["content-type"] = "application/json";
  const r = await worker.fetch(new Request("https://uji.test" + jalur, { method: metode, headers: h, body: form ?? (json ? JSON.stringify(json) : undefined) }), env, { waitUntil() {} });
  const j = (r.headers.get("content-type") || "").includes("json") ? await r.json() : null;
  return { status: r.status, j, r };
};
const K = { entitas: "organisasi", entitas_id: "meti", kolom: "situs", nilai_usulan: "https://baru.example", alasan: "situs pindah", sumber_url: "https://baru.example/info" };
const PDF = "%PDF-1.4 uji";
const form = (ubah = {}, dok = PDF, nama = "bukti.pdf") => {
  const f = new FormData();
  for (const [k, v] of Object.entries({ ...K, ...ubah })) if (v !== undefined) f.set(k, v);
  if (dok !== null) f.set("dokumen", new File([dok], nama));
  return f;
};
const kirim = (nama, ...a) => minta("/api/koreksi", { nama, metode: "POST", form: form(...a) });
const putus = (nama, id, aksi = "setuju") => minta(`/api/admin/koreksi/${id}`, { nama, metode: "POST", json: { aksi, catatan: "diperiksa" } });
let id;

before(async () => {
  ({ env: E, tutup } = await buatEnv({ tambahan: { BERKAS } }));
  for (const n of ["ani", "budi", "cici"]) await masuk(n);
  await masuk("kur", "kurator"); await masuk("adm", "admin");
});
after(async () => { await tutup?.(); });

test("masuk wajib", async () => {
  for (const [m, j] of [["POST", "/api/koreksi"], ["GET", "/api/koreksi/saya"], ["GET", "/api/koreksi/1/dokumen"], ["GET", "/api/koreksi/terbit/organisasi/meti"]])
    assert.equal((await minta(j, { metode: m, json: m === "POST" ? {} : undefined })).status, 401, j);
});

test("wajib sumber, dokumen, nilai, alasan; JSON hanya untuk kebutuhan data; dokumen palsu 415", async () => {
  for (const [ubah, dok] of [[{ sumber_url: undefined }], [{ sumber_url: "http://x.example" }], [{ nilai_usulan: "" }], [{ alasan: "" }], [{ alasan: "hubungi a@b.example" }], [{}, null], [{ asing: "x" }]])
    assert.equal((await kirim("ani", ubah, dok === undefined ? PDF : dok)).status, 422, JSON.stringify(ubah) + dok);
  assert.equal((await kirim("ani", {}, "MZ bukan pdf", "bukti.pdf")).status, 415);
  // JPEG dengan EXIF ditolak
  assert.equal((await kirim("ani", {}, new Uint8Array([0xff, 0xd8, 0xff, 0xe1, 0, 8, 0x45, 0x78, 0x69, 0x66, 0, 0, 0xff, 0xd9]), "f.jpg")).status, 422);
  assert.equal((await kirim("ani", {}, "%PDF-" + "x".repeat(5 * 1024 * 1024))).status, 413);
  assert.equal((await minta("/api/koreksi", { nama: "ani", metode: "POST", json: K })).status, 422, "koreksi lewat JSON ditolak");
  assert.equal(R2.size, 0, "tidak ada berkas tersimpan dari kiriman yang ditolak");
  const butuh = { entitas: "dataset", entitas_id: "angka_kunci.json", kolom: "kebutuhan_data", nilai_tampil: "surya", nilai_usulan: "data surya", alasan: "tidak ketemu" };
  const env = { ...E, ASSETS: { fetch: async () => Response.json({ berkas: [{ berkas: "angka_kunci.json" }] }) } };
  assert.equal((await minta("/api/koreksi", { nama: "cici", metode: "POST", json: butuh, env })).status, 201);
});

test("kolom angka dan tautan tidak jadi jalan nomor telepon; tiap kolom punya bentuk sendiri", async () => {
  const salah = [["kapasitas", "081234567890"], ["kapasitas", "081234567890 MW"], ["kapasitas", "MW"], ["koordinat", "0812, 34567890"], ["koordinat", "95, 106"], ["situs", "0812-3456-7890"],
    ["situs", "http://x.example"], ["logo", "https://wa.me/6281234567890"], ["url_pdf", "hubungi 081234567890"], ["url_sumber", "a@b.example"], ["nama", "Budi 081234567890"]];
  for (const [i, [kolom, nilai_usulan]] of salah.entries()) {
    await E.DB.prepare("DELETE FROM laju").run().catch(() => {});
    assert.equal((await kirim("budi", { kolom, nilai_usulan })).status, 422, `${i} ${kolom} ${nilai_usulan}`);
  }
  const ds = { entitas: "dataset", entitas_id: "angka_kunci.json", kolom: "kebutuhan_data", nilai_tampil: "surya", nilai_usulan: "telepon 081234567890", alasan: "tidak ketemu" };
  assert.equal((await minta("/api/koreksi", { nama: "budi", metode: "POST", json: ds })).status, 422, "jalur JSON juga disaring");
  for (const [kolom, nilai_usulan] of [["kapasitas", "145 MWp"], ["kapasitas", "1.500.000 ton/tahun"], ["koordinat", "-6.2000001, 106.816666"], ["situs", "https://lembaga.example/?id=123456789012"]])
    assert.equal((await kirim("cici", { kolom, nilai_usulan })).status, 201, `${kolom} ${nilai_usulan}`);
  await E.DB.prepare("DELETE FROM koreksi_bukti").run(); await E.DB.prepare("DELETE FROM koreksi_usul").run(); R2.clear();
});

test("kirim: 201, bukti dan jejak tercatat; milik sendiri di /saya; dokumen hanya pengusul dan peninjau", async () => {
  const r = await kirim("ani");
  assert.equal(r.status, 201, JSON.stringify(r.j)); id = r.j.id;
  const b = await E.DB.prepare("SELECT * FROM koreksi_bukti WHERE koreksi_id = ?").bind(id).first();
  assert.equal(b.tipe, "application/pdf"); assert.ok(b.kunci.startsWith("koreksi/") && R2.has(b.kunci));
  assert.ok(await E.DB.prepare("SELECT 1 AS x FROM jejak WHERE tabel = 'koreksi_bukti' AND aksi = 'kirim' AND baris_id = ?").bind(String(id)).first());
  assert.equal((await minta("/api/koreksi/saya", { nama: "ani" })).j.baris[0].id, id);
  assert.equal((await minta("/api/koreksi/saya", { nama: "budi" })).j.baris.length, 0);
  assert.equal((await minta(`/api/koreksi/${id}/dokumen`, { nama: "budi" })).status, 404);
  assert.equal((await minta("/api/koreksi/999/dokumen", { nama: "ani" })).status, 404);
  for (const n of ["ani", "kur", "adm"]) {
    const d = await minta(`/api/koreksi/${id}/dokumen`, { nama: n });
    assert.equal(d.status, 200, n);
    assert.match(d.r.headers.get("content-security-policy"), /default-src 'none'; sandbox/);
    assert.match(d.r.headers.get("content-disposition"), /^attachment/);
    assert.equal(await d.r.text(), PDF);
  }
});

test("admin saja; antrean memuat pengusul dan dokumen; usulan sendiri 403; putus dua kali 409; terbit tanpa nama", async () => {
  assert.equal((await minta("/api/admin/koreksi", { nama: "budi" })).status, 403);
  const x = (await minta("/api/admin/koreksi", { nama: "adm" })).j.baris.find((k) => k.id === id);
  assert.equal(x.pengusul, "ani"); assert.equal(x.dokumen_nama, "bukti.pdf");
  assert.equal((await minta("/api/koreksi/terbit/organisasi/meti", { nama: "budi" })).j.baris.length, 0, "belum disetujui");
  const sendiri = await kirim("adm", { nilai_usulan: "https://lain.example" });
  assert.equal((await putus("adm", sendiri.j.id)).status, 403);
  assert.equal((await putus("kur", id)).status, 200);
  assert.equal((await putus("adm", id, "tolak")).status, 409);
  const t = (await minta("/api/koreksi/terbit/organisasi/meti", { nama: "budi" })).j.baris;
  assert.deepEqual(Object.keys(t[0]).sort(), ["kolom", "nilai", "sumber_url", "tanggal"]);
  assert.equal(t[0].nilai, K.nilai_usulan);
  assert.equal((await minta("/api/koreksi/terbit/dataset/x.json", { nama: "budi" })).status, 404);
  assert.equal((await minta("/api/koreksi/saya", { nama: "ani" })).j.baris[0].catatan_admin, "diperiksa");
});

test("tabel bukti belum ada: 503 fitur_belum_aktif dan berkas tidak tertinggal", async () => {
  await E.DB.prepare("DROP TABLE koreksi_bukti").run();
  const n = R2.size;
  const r = await kirim("budi");
  assert.equal(r.status, 503); assert.equal(r.j.kode, "fitur_belum_aktif");
  assert.equal(R2.size, n);
  for (const j of ["/api/koreksi/saya", `/api/koreksi/${id}/dokumen`, "/api/koreksi/terbit/organisasi/meti"]) assert.equal((await minta(j, { nama: "ani" })).status, 503, j);
});
