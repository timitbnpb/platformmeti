// G45-1503: catatan rilis dan "apa yang baru" (fitur 100) pada worker.fetch utuh + D1 LOKAL nyata. Tujuh peran, draf hanya admin dan super, tautan luar ditolak, baru_lihat menurunkan hitungan.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { buatEnv } from "../_bantu.mjs";
import { semuaPeran, panggil } from "../fixture/gelombang4.mjs";

let E, tutup, P;
const q = (s, ...b) => E.DB.prepare(s).bind(...b);
const j = (c, m, u, badan) => panggil(E, c, u, { metode: m, badan });
const jp = (peran, m, u, badan) => j(P[peran].cookie, m, u, badan);
const B = (tambah = {}) => ({ jenis: "fitur", judul: "Fitur baru uji", isi: "Isi catatan rilis uji.", terbit: true, ...tambah });

before(async () => { ({ env: E, tutup } = await buatEnv()); P = await semuaPeran(E); });
after(async () => { await tutup?.(); });

test("tanpa sesi: semua rute 401 (D19)", async () => {
  for (const [m, u] of [["GET", "/api/baru"], ["POST", "/api/baru/lihat"], ["GET", "/api/admin/rilis"], ["POST", "/api/admin/rilis"], ["PATCH", "/api/admin/rilis"], ["DELETE", "/api/admin/rilis?id=1"]]) assert.equal((await j(null, m, u, m === "GET" || m === "DELETE" ? undefined : {})).status, 401, m + " " + u);
});

test("tulis: hanya admin dan super; anggota, pengurus, kurator, wilayah 403 tanpa mengubah D1", async () => {
  for (const peran of ["anggota", "pengurus", "kurator", "wilayah"]) {
    assert.equal((await jp(peran, "POST", "/api/admin/rilis", B())).status, 403, peran);
    assert.equal((await jp(peran, "GET", "/api/admin/rilis")).status, 403, peran);
    assert.equal((await jp(peran, "PATCH", "/api/admin/rilis", { id: 1, ...B() })).status, 403, peran);
    assert.equal((await jp(peran, "DELETE", "/api/admin/rilis?id=1")).status, 403, peran);
  }
  assert.equal((await q("SELECT COUNT(*) AS n FROM rilis_catatan").first()).n, 0);
  for (const peran of ["admin", "super"]) assert.equal((await jp(peran, "POST", "/api/admin/rilis", B({ judul: "Dari " + peran }))).status, 201, peran);
});

test("draf tidak terlihat selain admin dan super; status=draf oleh bukan admin 403", async () => {
  const draf = (await jp("admin", "POST", "/api/admin/rilis", B({ judul: "Catatan masih draf", terbit: false }))).json.id;
  for (const peran of ["anggota", "pengurus", "kurator", "wilayah"]) {
    const r = await jp(peran, "GET", "/api/baru");
    assert.equal(r.status, 200, peran);
    assert.ok(!r.json.baris.some((x) => x.id === draf), peran + " tidak melihat draf");
    assert.ok(r.json.baris.every((x) => x.status === "terbit"));
    assert.equal((await jp(peran, "GET", "/api/baru?status=semua")).status, 403, peran);
    assert.equal((await jp(peran, "GET", "/api/baru?status=draf")).status, 403, peran);
  }
  for (const peran of ["admin", "super"]) {
    assert.ok((await jp(peran, "GET", "/api/baru?status=semua")).json.baris.some((x) => x.id === draf), peran);
    assert.ok((await jp(peran, "GET", "/api/admin/rilis")).json.baris.some((x) => x.id === draf), peran);
    assert.ok(!(await jp(peran, "GET", "/api/baru")).json.baris.some((x) => x.id === draf), "bawaan = terbit saja");
  }
  assert.equal((await jp("anggota", "GET", "/api/baru?status=lain")).status, 422);
});

test("tautan luar, protokol, //, huruf besar, kunci asing, status tak sah, surel di isi: 422 tanpa baris", async () => {
  const sebelum = (await q("SELECT COUNT(*) AS n FROM rilis_catatan").first()).n;
  for (const t of ["https://jahat.example/x", "http://a.id", "//jahat.example", "javascript:alert(1)", "/Baru", "baru", "/a b"]) assert.equal((await jp("admin", "POST", "/api/admin/rilis", B({ tautan: t }))).status, 422, t);
  assert.equal((await jp("admin", "POST", "/api/admin/rilis", B({ jenis: "lain" }))).status, 422);
  assert.equal((await jp("admin", "POST", "/api/admin/rilis", B({ judul: "ab" }))).status, 422);
  assert.equal((await jp("admin", "POST", "/api/admin/rilis", B({ isi: "Hubungi kami di a@b.co" }))).status, 422);
  assert.equal((await jp("admin", "POST", "/api/admin/rilis", { ...B(), status: "terbit" })).status, 422, "status dari klien tidak diterima");
  assert.equal((await jp("admin", "POST", "/api/admin/rilis", B({ judul_en: "Only title" }))).status, 422, "pasangan en");
  assert.equal((await q("SELECT COUNT(*) AS n FROM rilis_catatan").first()).n, sebelum);
  assert.equal((await jp("admin", "POST", "/api/admin/rilis", B({ tautan: "/pasar-listrik-hijau#klub", judul_en: "New feature", isi_en: "English body." }))).status, 201);
});

test("baru_lihat menurunkan hitungan; catatan baru menaikkan lagi; milik sendiri", async () => {
  await q("DELETE FROM baru_lihat").run();
  await q("UPDATE rilis_catatan SET terbit_pada = unixepoch() - 100 WHERE status = 'terbit'").run();
  const n0 = (await jp("anggota", "GET", "/api/baru")).json.jumlah_baru;
  assert.ok(n0 >= 3, "ada butir baru: " + n0);
  assert.equal((await jp("anggota", "POST", "/api/baru/lihat", {})).status, 200);
  assert.equal((await jp("anggota", "GET", "/api/baru")).json.jumlah_baru, 0);
  assert.equal((await jp("pengurus", "GET", "/api/baru")).json.jumlah_baru, n0, "penanda anggota tidak menurunkan hitungan pengurus");
  await q("INSERT INTO rilis_catatan (jenis, judul, isi, status, terbit_pada) VALUES ('data', 'Data baru', 'Isi', 'terbit', unixepoch() + 5)").run();
  const r = (await jp("anggota", "GET", "/api/baru")).json;
  assert.equal(r.jumlah_baru, 1);
  assert.deepEqual(r.baris.filter((x) => x.baru).map((x) => x.judul), ["Data baru"]);
  assert.equal((await q("SELECT COUNT(*) AS n FROM baru_lihat").first()).n, 1, "satu baris per akun, tidak berlipat");
});

test("ubah dan hapus: id tak ada 404; terbit pertama mengisi terbit_pada dan tidak bergeser; jejak tercatat", async () => {
  const id = (await jp("admin", "POST", "/api/admin/rilis", B({ judul: "Akan diubah", terbit: false }))).json.id;
  assert.equal((await q("SELECT terbit_pada FROM rilis_catatan WHERE id = ?", id).first()).terbit_pada, null);
  assert.equal((await jp("super", "PATCH", "/api/admin/rilis", { id, ...B({ judul: "Sudah diubah" }) })).status, 200);
  const t1 = (await q("SELECT terbit_pada, status FROM rilis_catatan WHERE id = ?", id).first());
  assert.equal(t1.status, "terbit"); assert.ok(t1.terbit_pada > 0);
  await jp("admin", "PATCH", "/api/admin/rilis", { id, ...B({ judul: "Diubah lagi" }) });
  assert.equal((await q("SELECT terbit_pada FROM rilis_catatan WHERE id = ?", id).first()).terbit_pada, t1.terbit_pada);
  assert.equal((await jp("admin", "PATCH", "/api/admin/rilis", { id: 999999, ...B() })).status, 404);
  assert.equal((await jp("admin", "DELETE", "/api/admin/rilis?id=abc")).status, 422);
  assert.equal((await jp("admin", "DELETE", `/api/admin/rilis?id=${id}`)).status, 200);
  assert.equal((await jp("admin", "DELETE", `/api/admin/rilis?id=${id}`)).status, 404);
  const aksi = (await q("SELECT aksi FROM jejak WHERE tabel = 'rilis_catatan' AND baris_id = ? ORDER BY id", String(id)).all()).results.map((x) => x.aksi);
  assert.deepEqual(aksi, ["tambah", "ubah", "ubah", "hapus"]);
});
