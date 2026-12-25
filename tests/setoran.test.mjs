// Setor dokumen (0061): masuk wajib, jenis dari isi, batas menunggu, hak unduh, putus sekali, admin tidak memutus miliknya, tabel belum ada 503. D1 nyata lokal.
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
const minta = async (jalur, { metode = "GET", json, form, nama } = {}) => {
  const h = { origin: "https://uji.test", "cf-connecting-ip": "203.0.113.9" };
  if (nama) h.cookie = sesi[nama];
  if (metode !== "GET") h["x-pb"] = "1";
  if (json) h["content-type"] = "application/json";
  const r = await worker.fetch(new Request("https://uji.test" + jalur, { method: metode, headers: h, body: form ?? (json ? JSON.stringify(json) : undefined) }), E, { waitUntil() {} });
  const ct = r.headers.get("content-type") || "";
  return { status: r.status, j: ct.includes("json") ? await r.json().catch(() => ({})) : null, r };
};
const PDF = "%PDF-1.4 uji";
const form = (ganti = {}, isi = PDF, nama = "a.pdf") => {
  const f = new FormData();
  for (const [k, v] of Object.entries({ judul: "Laporan PLTS Atap", jenis: "laporan", topik: "surya", tahun: "2026", penerbit: "Lembaga Uji", uraian: "Isi laporan pemasangan PLTS atap.", berbagi: "semua", hak: "1", ...ganti })) if (v != null) f.set(k, v);
  f.set("berkas", new File([isi], nama));
  return f;
};
const kirim = (nama, ...a) => minta("/api/setoran", { metode: "POST", form: form(...a), nama });
const putus = (id, json, nama = "adm") => minta(`/api/admin/setoran/${id}`, { metode: "POST", json, nama });
before(async () => { ({ env: E, tutup } = await buatEnv({ tambahan: { BERKAS } })); for (const n of ["ani", "budi", "cici", "dodi"]) await masuk(n); await masuk("adm", "admin"); await masuk("pgr", "pengurus"); });
after(async () => { await tutup?.(); });

test("tamu 401, anggota bukan admin 403", async () => {
  for (const [m, j] of [["GET", "/api/setoran"], ["GET", "/api/setoran/saya"], ["POST", "/api/setoran"], ["GET", "/api/setoran/1/berkas"], ["DELETE", "/api/setoran/1"], ["GET", "/api/admin/setoran"], ["POST", "/api/admin/setoran/1"]])
    assert.equal((await minta(j, { metode: m, json: m === "POST" ? {} : undefined })).status, 401, m + j);
  for (const m of ["GET", "POST"]) assert.equal((await minta(m === "GET" ? "/api/admin/setoran" : "/api/admin/setoran/1", { metode: m, json: m === "POST" ? {} : undefined, nama: "ani" })).status, 403);
});

test("masukan salah 422, berkas palsu 415, gambar ber-EXIF 422, tanpa objek yatim", async () => {
  for (const g of [{ hak: null }, { judul: "x" }, { jenis: "buku" }, { topik: "fusi" }, { prov: "99" }, { tahun: "1800" }, { uraian: "hubungi a@b.com sekarang" }, { tautan: "http://x.example" }, { liar: "1" }])
    assert.equal((await kirim("ani", g)).status, 422, JSON.stringify(g));
  assert.equal((await kirim("ani", {}, "MZ\x00\x00", "a.pdf")).status, 415);
  assert.equal((await kirim("ani", {}, PDF, "a.exe")).status, 415);
  assert.equal((await kirim("ani", {}, "a,b\x00", "a.csv")).status, 415);
  const exif = new Uint8Array([0xff, 0xd8, 0xff, 0xe1, 0x00, 0x10, ...new TextEncoder().encode("Exif\0\0"), 0, 0, 0, 0, 0, 0, 0, 0, 0xff, 0xd9]);
  assert.equal((await kirim("ani", {}, exif, "a.jpg")).status, 422);
  assert.equal(R2.size, 0);
});

test("alur: kirim, milik orang lain 404, setujui dengan pembetulan, terbit, tarik", async () => {
  const k = await kirim("ani", {}, "a,b\n1,2\n", "data.csv");
  assert.equal(k.status, 201);
  const id = k.j.id;
  assert.equal((await minta(`/api/setoran/${id}/berkas`, { nama: "budi" })).status, 404);
  assert.equal((await minta(`/api/setoran/${id}`, { metode: "DELETE", nama: "budi" })).status, 404);
  const u = await minta(`/api/setoran/${id}/berkas`, { nama: "adm" });
  assert.equal(u.status, 200);
  assert.equal(u.r.headers.get("content-security-policy"), "default-src 'none'; sandbox");
  assert.match(u.r.headers.get("content-disposition"), /^attachment; /);
  assert.equal((await minta("/api/setoran", { nama: "budi" })).j.total, 0, "belum disetujui");
  assert.equal((await putus(id, { aksi: "tolak" })).status, 422, "alasan wajib");
  assert.equal((await putus(id, { aksi: "setuju", judul: "Judul dibetulkan", jenis: "data" })).status, 200);
  assert.equal((await putus(id, { aksi: "setuju" })).status, 409);
  assert.equal((await putus(id, { aksi: "tolak", alasan: "terlambat" })).status, 409);
  assert.equal((await putus(9999, { aksi: "setuju" })).status, 404);
  const t = (await minta("/api/setoran?q=dibetulkan&jenis=data&topik=surya", { nama: "budi" })).j;
  assert.equal(t.total, 1);
  assert.equal(t.baris[0].penyetor, null, "nama tidak dipilih");
  assert.equal(t.baris[0].kunci, undefined);
  assert.equal((await minta(`/api/setoran/${id}/berkas`, { nama: "budi" })).status, 200);
  assert.equal((await minta(`/api/setoran/${id}`, { metode: "DELETE", nama: "ani" })).status, 200);
  assert.equal(R2.size, 0, "berkas dibuang saat ditarik");
  assert.equal((await minta("/api/setoran", { nama: "budi" })).j.total, 0);
  assert.equal((await minta(`/api/setoran/${id}/berkas`, { nama: "ani" })).status, 404);
  const jej = (await E.DB.prepare("SELECT aksi FROM jejak WHERE tabel = 'setoran' ORDER BY id").all()).results.map((x) => x.aksi);
  assert.deepEqual(jej, ["kirim", "tinjau", "cabut"]);
});

test("hanya METI: tersembunyi dari anggota; nama tampil bila dipilih", async () => {
  const id = (await kirim("budi", { berbagi: "meti", tampil_nama: "1" })).j.id;
  await putus(id, { aksi: "setuju" });
  assert.equal((await minta("/api/setoran", { nama: "cici" })).j.total, 0);
  assert.equal((await minta(`/api/setoran/${id}/berkas`, { nama: "cici" })).status, 404);
  assert.equal((await minta("/api/setoran", { nama: "pgr" })).j.baris[0].penyetor, "budi");
});

test("admin tidak memutus miliknya; batas 10 menunggu", async () => {
  const milik = (await kirim("adm")).j.id;
  assert.equal((await putus(milik, { aksi: "setuju" })).status, 403);
  for (let i = 0; i < 10; i++) assert.equal((await kirim("dodi")).status, 201);
  const n = R2.size, r = await kirim("dodi");
  assert.equal(r.status, 409);
  assert.equal(r.j.kode, "sd_penuh");
  assert.equal(R2.size, n);
  const a = (await minta("/api/admin/setoran?hal=2", { nama: "adm" })).j;
  assert.ok(a.total === 11 && a.baris.length === 1);
});

test("cabut yang sudah disetujui: wajib alasan, tercatat, tertutup bagi akun lain, penyetor menariknya", async () => {
  const id = (await kirim("cici")).j.id;
  assert.equal((await putus(id, { aksi: "cabut", alasan: "belum disetujui" })).status, 409);
  await putus(id, { aksi: "setuju" });
  assert.equal((await minta(`/api/setoran/${id}/berkas`, { nama: "budi" })).status, 200);
  assert.equal((await putus(id, { aksi: "cabut" })).status, 422);
  assert.equal((await putus(id, { aksi: "cabut", alasan: "x" }, "cici")).status, 403);
  assert.equal((await putus(id, { aksi: "cabut", alasan: "Hak cipta pihak lain" })).status, 200);
  assert.equal((await putus(id, { aksi: "cabut", alasan: "lagi" })).status, 409);
  assert.equal((await minta(`/api/setoran/${id}/berkas`, { nama: "budi" })).status, 404);
  assert.equal((await minta("/api/setoran", { nama: "budi" })).j.baris.some((x) => x.id === id), false);
  assert.equal((await E.DB.prepare("SELECT aksi FROM jejak WHERE tabel = 'setoran' AND baris_id = ? ORDER BY id DESC").bind(String(id)).first()).aksi, "cabut");
  const n = R2.size;
  assert.equal((await minta(`/api/setoran/${id}`, { metode: "DELETE", nama: "cici" })).status, 200, "yang ditolak boleh ditarik");
  assert.equal(R2.size, n - 1);
});

test("tabel belum ada: 503", async () => {
  await E.DB.prepare("DROP TABLE setoran").run();
  for (const [j, nama] of [["/api/setoran", "ani"], ["/api/setoran/saya", "ani"], ["/api/admin/setoran", "adm"]]) {
    const r = await minta(j, { nama });
    assert.equal(r.status, 503, j);
    assert.equal(r.j.kode, "fitur_belum_aktif");
  }
  assert.equal((await kirim("cici")).status, 503);
});
