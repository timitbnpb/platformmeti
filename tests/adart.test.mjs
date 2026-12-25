// AD/ART, catatan pasal, dan kewajiban (0082) lewat worker.fetch utuh, D1 lokal nyata. Naskah dan kewajiban di sini karangan.
// Rute: GET /api/adart, PUT /api/adart/versi/:id, PUT /api/adart/pasal/:id, PUT /api/adart/catatan/:id, DELETE /api/adart/pasal/:id,
// GET /api/adart/kewajiban, PUT /api/adart/kewajiban/:id, GET|POST /api/admin/muat/{adart,catatan,kewajiban}, POST /api/admin/muat/{adart,catatan,kewajiban}/:id/batal
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { buatEnv } from "./_bantu.mjs";
import { panggil, semuaPeran } from "./fixture/gelombang4.mjs";

let E, tutup, P;
before(async () => { ({ env: E, tutup } = await buatEnv()); P = await semuaPeran(E); });
after(async () => { await tutup?.(); });
const k = (siapa, jalur, metode = "GET", badan) => panggil(E, siapa?.cookie, jalur, { metode, badan });
const muat = (jenis, badan, siapa = P.admin) => k(siapa, `/api/admin/muat/${jenis}`, "POST", { nama_berkas: "karangan.json", sha256: "b".repeat(64), pratinjau: false, ...badan });
let versi, muatanAdart, muatanCatatan;

test("muat naskah membuat versi draf; akun biasa baru melihat sesudah berlaku", async () => {
  const badan = { versi: { judul: "Naskah karangan", tahun: 2027 }, baris: [{ bagian: "AD", pasal: 1, isi: "Pasal karangan satu." }, { bagian: "ART", pasal: 1, isi: "Pasal karangan dua." }] };
  assert.equal((await muat("adart", badan, P.pengurus)).status, 403);
  const r = await muat("adart", badan);
  assert.equal(r.status, 201, r.teks); muatanAdart = r.json.muatan_id;
  assert.equal((await k(P.anggota, "/api/adart")).json.pasal.length, 0);
  const a = (await k(P.pengurus, "/api/adart")).json;
  assert.equal(a.pasal.length, 2); versi = a.aktif;
  const c = await muat("catatan", { versi_id: versi, baris: [{ judul: "Catatan karangan", uraian: "Dua pasal berbeda.", pasal: ["AD 1", "ART 1"] }] });
  assert.equal(c.status, 201, c.teks); muatanCatatan = c.json.muatan_id;
  assert.equal((await muat("catatan", { versi_id: versi, baris: [{ judul: "Lain", uraian: "Rujukan tidak ada.", pasal: ["AD 9"] }] })).status, 422);
  assert.equal((await k(P.admin, `/api/adart/versi/${versi}`, "PUT", { status: "berlaku" })).status, 200);
  const umum = (await k(P.anggota, "/api/adart")).json;
  assert.deepEqual([umum.pasal.length, umum.catatan.length], [2, 0]);
  assert.equal((await k(P.pengurus, "/api/adart")).json.catatan[0].pasal.length, 2);
  assert.equal((await k(P.admin, `/api/adart/pasal/${umum.pasal[0].id}`, "DELETE", {})).status, 409);
  const v2 = await k(P.admin, "/api/adart/versi/baru", "PUT", { judul: "Naskah karangan kedua", status: "berlaku" });
  assert.equal(v2.status, 201, v2.teks);
  assert.deepEqual((await k(P.admin, "/api/adart")).json.versi.map((v) => v.status), ["berlaku", "lama"]);
});

test("batal muatan: catatan terhapus, naskah yang sudah dipakai tetap", async () => {
  assert.deepEqual((await k(P.admin, `/api/admin/muat/catatan/${muatanCatatan}/batal`, "POST", {})).json, { dibatalkan: 1, dipertahankan: 0 });
  assert.equal((await k(P.admin, `/api/admin/muat/adart/${muatanAdart}/batal`, "POST", {})).json.dibatalkan, 0);
  assert.equal((await k(P.admin, "/api/admin/muat/adart")).json.baris.length, 1);
});

test("kewajiban: hanya pengurus dan admin membaca, aturan diperiksa, batal muatan", async () => {
  assert.equal((await k(P.anggota, "/api/adart/kewajiban")).status, 403);
  const baris = [{ kode: "laporan-tahunan", judul: "Laporan karangan", aturan: { tiap: "tahun", bulan: 3, hari: 1 } }, { kode: "munas", judul: "Musyawarah karangan", aturan: { batas: "2028-05-01" } }];
  assert.equal((await muat("kewajiban", { baris: [{ kode: "munas", judul: "Salah aturan", aturan: { tiap: "bulan" } }] })).status, 422);
  const r = await muat("kewajiban", { baris });
  assert.equal(r.status, 201, r.teks);
  const d = (await k(P.pengurus, "/api/adart/kewajiban")).json.baris;
  assert.equal(d.length, 2); assert.equal(d.find((x) => x.kode === "munas").aturan.batas, "2028-05-01");
  assert.equal((await k(P.pengurus, `/api/adart/kewajiban/${d[0].id}`, "PUT", { status: "selesai" })).status, 403);
  assert.equal((await k(P.admin, `/api/adart/kewajiban/${d[0].id}`, "PUT", { tanggal: "2027-02-10" })).status, 200);
  assert.deepEqual((await k(P.admin, `/api/admin/muat/kewajiban/${r.json.muatan_id}/batal`, "POST", {})).json, { dibatalkan: 1, dipertahankan: 1 });
});
