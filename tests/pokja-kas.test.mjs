// Kelompok kerja (0070) dan buku kas (0071) di D1 lokal nyata: hak ruang, unggahan, notulen beku, kas append-only.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { buatEnv } from "./_bantu.mjs";
import { semuaPeran, buatAkun, buatSesi, panggil } from "./fixture/gelombang4.mjs";
import worker from "../src/worker.js";

let E, tutup, P, ketua, anggota, luar;
const R2 = new Map();
const BERKAS = { put: async (k, v) => void R2.set(k, v), get: async (k) => (R2.has(k) ? { body: R2.get(k) } : null), delete: async (k) => void R2.delete(k) };
const j = (c, m, u, badan) => panggil(E, c?.cookie ?? null, u, { metode: m, badan });
const q = (s, ...b) => E.DB.prepare(s).bind(...b);
let ip = 0;
async function unggah(c, url, isian, isi, nama) {
  const fd = new FormData();
  for (const [k, v] of Object.entries(isian)) fd.append(k, v);
  if (isi) fd.append("berkas", new File([isi], nama));
  const res = await worker.fetch(new Request("https://uji.test" + url, { method: "POST", headers: { cookie: c.cookie, origin: "https://uji.test", "x-pb": "1", "cf-connecting-ip": `192.0.2.${++ip % 250}` }, body: fd }), E, { waitUntil() {} });
  return { status: res.status, json: await res.json() };
}
const orang = async (peran = "anggota") => { const a = await buatAkun(E, peran); return { ...a, cookie: await buatSesi(E, a) }; };
before(async () => {
  ({ env: E, tutup } = await buatEnv({ tambahan: { BERKAS } })); P = await semuaPeran(E);
  ketua = await orang(); anggota = await orang(); luar = await orang();
});
after(async () => { await tutup?.(); });

let pid;
const pokja = { nama: "Pokja uji surya", uraian: "Uraian uji.", bidang: "surya" };
test("pokja: wajib masuk, hanya admin membuat, masukan salah 422", async () => {
  assert.equal((await j(null, "GET", "/api/pokja")).status, 401);
  for (const r of ["anggota", "pengurus", "kurator", "wilayah"]) {
    assert.equal((await j(P[r], "POST", "/api/admin/pokja", pokja)).status, 403, r);
    assert.equal((await j(P[r], "GET", "/api/admin/pokja")).status, 403, r);
  }
  assert.equal((await j(P.admin, "POST", "/api/admin/pokja", { ...pokja, bidang: "gas" })).status, 422);
  const b = await j(P.admin, "POST", "/api/admin/pokja", pokja);
  assert.equal(b.status, 201); pid = b.json.id;
  assert.equal((await j(P.admin, "POST", "/api/admin/pokja/999", pokja)).status, 404);
});

test("pokja: ruang 404 bagi bukan anggota; minta, setujui sekali, peran hanya admin", async () => {
  const atur = (c, a, aksi) => j(c, "POST", `/api/pokja/${pid}/anggota/${a.id}`, { aksi });
  assert.equal((await j(ketua, "POST", `/api/pokja/${pid}/gabung`, {})).status, 201);
  assert.equal((await j(ketua, "POST", `/api/pokja/${pid}/gabung`, {})).status, 409);
  assert.equal((await j(ketua, "GET", `/api/pokja/${pid}`)).status, 404, "masih menunggu");
  assert.equal((await atur(ketua, ketua, "setujui")).status, 404, "tidak bisa menyetujui diri");
  assert.equal((await atur(P.admin, ketua, "setujui")).status, 200);
  assert.equal((await atur(P.admin, ketua, "setujui")).status, 409, "putus sekali");
  assert.equal((await atur(P.admin, ketua, "ketua")).status, 200);
  await j(anggota, "POST", `/api/pokja/${pid}/gabung`, {});
  assert.equal((await atur(ketua, anggota, "setujui")).status, 200);
  assert.equal((await atur(ketua, anggota, "ketua")).status, 403, "peran hanya admin");
  assert.equal((await atur(anggota, ketua, "keluarkan")).status, 403);
  assert.equal((await j(luar, "GET", `/api/pokja/${pid}`)).status, 404);
  const d = (await j(luar, "GET", "/api/pokja")).json.baris[0];
  assert.equal(d.anggota, 2, "daftar dan jumlah terlihat semua akun");
});

test("pokja: dokumen hanya anggota, jenis dari byte awal", async () => {
  const url = `/api/pokja/${pid}/dokumen`;
  assert.equal((await unggah(luar, url, { judul: "Berkas luar" }, "%PDF-1.4 x", "a.pdf")).status, 404);
  assert.equal((await unggah(anggota, url, { judul: "Berkas palsu" }, "MZ bukan pdf", "a.pdf")).status, 415);
  assert.equal(R2.size, 0);
  const b = await unggah(anggota, url, { judul: "Kajian uji" }, "%PDF-1.4 x", "a.pdf");
  assert.equal(b.status, 201);
  assert.equal((await j(luar, "GET", `${url}/${b.json.id}`)).status, 404);
  const res = await worker.fetch(new Request(`https://uji.test${url}/${b.json.id}`, { headers: { cookie: ketua.cookie } }), E, { waitUntil() {} });
  assert.equal(res.status, 200);
  assert.match(res.headers.get("content-security-policy"), /sandbox/);
});

test("pokja: jatah dokumen dijaga, berkas yang ditolak tidak tertinggal di R2", async () => {
  const n = R2.size;
  await E.DB.batch(Array.from({ length: 60 }, (_, i) => q("INSERT INTO pokja_dok (pokja_id, akun_id, judul, kunci, tipe, ukuran) VALUES (?, ?, 'Penuh', ?, 'pdf', 9)", pid, luar.id, "pokja/jatah-uji-" + i)));
  await q("UPDATE pokja_dok SET akun_id = ? WHERE judul = 'Penuh'", anggota.id).run();
  const r = await unggah(anggota, `/api/pokja/${pid}/dokumen`, { judul: "Lewat jatah" }, "%PDF-1.4 x", "a.pdf");
  assert.equal(r.status, 409); assert.equal(r.json.kode, "jatah_penuh"); assert.equal(R2.size, n);
  await q("DELETE FROM pokja_dok WHERE judul = 'Penuh'").run();
});

test("pokja: notulen oleh ketua atau sekretaris, disahkan ketua, lalu beku", async () => {
  const url = `/api/pokja/${pid}/rapat`, n = { tanggal: "2026-12-01", hadir: "Ketua dan anggota", isi: "Pembahasan uji.", keputusan: "Lanjut." };
  assert.equal((await j(anggota, "POST", url, n)).status, 403);
  assert.equal((await j(luar, "POST", url, n)).status, 404);
  assert.equal((await j(ketua, "POST", url, { ...n, tanggal: "2026-02-30" })).status, 422);
  const r = (await j(ketua, "POST", url, n)).json.id;
  assert.equal((await j(ketua, "POST", `${url}/${r}`, { ...n, isi: "Diperbaiki." })).status, 200);
  assert.equal((await j(anggota, "POST", `${url}/${r}/sahkan`, {})).status, 403);
  assert.equal((await j(ketua, "POST", `${url}/${r}/sahkan`, {})).status, 200);
  assert.equal((await j(ketua, "POST", `${url}/${r}/sahkan`, {})).status, 409);
  assert.equal((await j(ketua, "POST", `${url}/${r}`, n)).status, 409);
  for (const s of ["UPDATE pokja_rapat SET isi = 'ubah paksa'", "DELETE FROM pokja_rapat"]) await assert.rejects(q(s).run(), /tidak boleh/, s);
  assert.equal((await j(P.admin, "GET", "/api/admin/pokja")).json.baris[0].dok90, 1);
});

test("kas: hanya admin, masukan salah 422, bukti palsu 415", async () => {
  assert.equal((await j(null, "GET", "/api/admin/kas")).status, 401);
  for (const r of ["anggota", "pengurus", "kurator", "wilayah"]) assert.equal((await j(P[r], "GET", "/api/admin/kas")).status, 403, r);
  const k = { tanggal: "2026-12-01", arah: "masuk", kategori: "donasi", jumlah: "500000", uraian: "Donasi uji" };
  for (const x of [{ jumlah: "0" }, { jumlah: "1.5" }, { arah: "x" }, { tanggal: "2099-01-01" }]) assert.equal((await unggah(P.admin, "/api/admin/kas", { ...k, ...x })).status, 422, JSON.stringify(x));
  assert.equal((await unggah(P.admin, "/api/admin/kas", k, "<svg/>", "b.pdf")).status, 415);
  const sebelum = R2.size;
  const b = await unggah(P.admin, "/api/admin/kas", k, "%PDF-1.4 x", "b.pdf");
  assert.equal(b.status, 201);
  assert.equal(R2.size, sebelum + 1);
  assert.equal((await j(P.anggota, "GET", `/api/admin/kas/${b.json.id}/bukti`)).status, 403);
  const balik = (id) => j(P.admin, "POST", `/api/admin/kas/${id}/balik`, { alasan: "Salah catat uji" });
  const x = await balik(b.json.id);
  assert.equal(x.status, 201);
  assert.equal((await balik(b.json.id)).status, 409, "dibalik sekali");
  assert.equal((await balik(x.json.id)).status, 409, "baris balik tidak dibalik");
  assert.equal((await balik(9999)).status, 404);
  for (const s of ["UPDATE kas SET jumlah = 1", "DELETE FROM kas"]) await assert.rejects(q(s).run(), /tidak boleh/, s);
});

test("kas: iuran situs tampil berlabel tanpa disalin; kepatuhan dari kartu terbit", async () => {
  await q("INSERT INTO kta (akun_id, anggota_id, nomor_kta, jenis, nama_cetak, status, nonce) VALUES (?, 'ag1', 'METI-0001-001-00001', 'individu', 'A', 'aktif', ?)", ketua.id, "1".repeat(16)).run().catch(async () => { throw new Error("skema kta berubah"); });
  const kta = (await q("SELECT id FROM kta").first()).id;
  await q("INSERT INTO iuran_bayar (akun_id, kta_id, jalur, order_id, jenis, gross, status, diputus_pada) VALUES (?, ?, 'midtrans', 'IU-uji-0001', 'individu', 250000, 'lunas', unixepoch())", ketua.id, kta).run();
  const r = (await j(P.super, "GET", "/api/admin/kas")).json;
  assert.equal(r.total, 3, "dua baris buku dan satu iuran situs");
  assert.equal((await q("SELECT COUNT(*) AS n FROM kas").first()).n, 2);
  assert.ok(r.baris.some((x) => x.sumber === "iuran" && x.jumlah === 250000));
  assert.equal(r.bulan.length, 12);
  assert.equal(r.bulan.at(-1).saldo, 250000);
  assert.deepEqual(r.patuh, { terbit: 1, berlaku: 1 });
});

test("tabel belum ada: 503, situs tidak mati", async () => {
  const k = await buatEnv({ migrasi: false, tambahan: { BERKAS } });
  try {
    const { terapkanMigrasi, pecahSql } = await import("./_bantu.mjs");
    const { readdirSync, readFileSync } = await import("node:fs");
    for (const f of readdirSync("migrations").filter((x) => x.endsWith(".sql") && !/^00(7[01]|77)_/.test(x)/* 0077 memasang trigger pada kas */).sort()) for (const s of pecahSql(readFileSync("migrations/" + f, "utf8"))) await k.env.DB.prepare(s).run();
    const a = await buatAkun(k.env, "admin"), c = await buatSesi(k.env, a);
    for (const u of ["/api/pokja", "/api/pokja/1", "/api/admin/pokja", "/api/admin/kas"]) assert.equal((await panggil(k.env, c, u)).status, 503, u);
  } finally { await k.tutup(); }
});
