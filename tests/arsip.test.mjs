// Arsip dokumen (0091): hak tiap tingkat akses di daftar, cari, hitungan, pratinjau, unduh, dan tautan tetap; ganda SHA-256; versi berlaku; daftar label (G-8). D1 nyata lokal.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { buatEnv, minta } from "./_bantu.mjs";
import { buatAkun, buatSesi, semuaPeran } from "./fixture/gelombang4.mjs";
import worker from "../src/worker.js";
import { cocokkanLabel, shaBiner } from "../src/arsip.js";

let E, tutup, A, dipilih;
const R2 = new Map();
const BERKAS = { put: async (k, v) => { R2.set(k, new Uint8Array(v)); }, get: async (k) => (R2.has(k) ? { body: new Response(R2.get(k)).body } : null), delete: async (k) => { R2.delete(k); } };
before(async () => {
  ({ env: E, tutup } = await buatEnv({ tambahan: { BERKAS } }));
  A = await semuaPeran(E);
  dipilih = await buatAkun(E, "anggota", { surel: "dipilih@example.org" });
  dipilih.cookie = await buatSesi(E, dipilih);
  A.dipilih = dipilih;
});
after(async () => { await tutup?.(); });

async function panggil(siapa, jalur, { metode = "GET", badan, form } = {}) {
  let req = minta(jalur, { metode, badan, cookie: siapa ? A[siapa].cookie : undefined });
  if (form) req = new Request("https://uji.test" + jalur, { method: metode, body: form, headers: { origin: "https://uji.test", "x-pb": "1", cookie: A[siapa].cookie } });
  const r = await worker.fetch(req, E, { waitUntil() {} });
  return { status: r.status, h: r.headers, j: (r.headers.get("content-type") || "").includes("json") ? await r.json() : await r.text() };
}
const form = (isian, isi = "%PDF-1.4 " + isian.judul, nama = "berkas.pdf") => {
  const f = new FormData();
  for (const [k, v] of Object.entries(isian)) f.set(k, v);
  f.set("berkas", new File([isi], nama));
  return f;
};
const unggah = (isian, ...a) => panggil("admin", "/api/admin/arsip", { metode: "POST", form: form(isian, ...a) });

const PERAN = ["anggota", "pengurus", "kurator", "wilayah", "admin", "super", "dipilih"];
const HAK = {
  semua: PERAN,
  pengurus: ["pengurus", "admin", "super"],
  admin: ["admin", "super"],
  terbatas: ["dipilih", "admin", "super"],
};
const ID = {};

test("unggah oleh admin saja; bawaan akses admin; isi ganda ditolak tanpa objek yatim", async () => {
  for (const siapa of ["anggota", "pengurus", "kurator", "wilayah"])
    assert.equal((await panggil(siapa, "/api/admin/arsip", { metode: "POST", form: form({ judul: "Coba", jenis: "laporan" }) })).status, 403);
  for (const akses of Object.keys(HAK)) {
    const r = await unggah({ judul: `Rahasia ${akses}`, jenis: "profil", acara: `Acara ${akses}`, tanggal: "2026-03-01", resmi: "1", kode_resmi: `profil-${akses}`, ...(akses === "admin" ? {} : { akses }), ...(akses === "terbatas" ? { akun: "dipilih@example.org" } : {}) });
    assert.equal(r.status, 201, JSON.stringify(r.j));
    ID[akses] = r.j.id;
  }
  const n = R2.size;
  const g = await unggah({ judul: "Salinan", jenis: "laporan" }, "%PDF-1.4 Rahasia semua");
  assert.deepEqual([g.status, g.j.kode, g.j.id], [409, "arsip_ganda", ID.semua]);
  assert.equal((await unggah({ judul: "Palsu", jenis: "laporan" }, "MZ", "a.pdf")).status, 415);
  assert.equal((await unggah({ judul: "Scan KTP pengurus", jenis: "lainnya" })).j.kode, "arsip_identitas");
  assert.equal((await unggah({ judul: "Lampiran", jenis: "lainnya" }, "%PDF-1.4 x", "mutasi_bank.pdf")).j.kode, "arsip_identitas");
  assert.equal((await unggah({ judul: "SK tanpa nomor", jenis: "sk", resmi: "1", kode_resmi: "sk-a" })).status, 422);
  assert.equal((await unggah({ judul: "Surel asing", jenis: "laporan", akses: "terbatas", akun: "tidakada@example.org" })).status, 422);
  assert.equal(R2.size, n);
});

test("tiap tingkat akses: daftar, cari, hitungan, rinci, pratinjau, unduh, tautan tetap", async () => {
  for (const siapa of PERAN) {
    const boleh = Object.keys(HAK).filter((a) => HAK[a].includes(siapa)).sort();
    const d = (await panggil(siapa, "/api/arsip")).j;
    assert.deepEqual(d.baris.map((x) => x.akses).sort(), boleh, siapa);
    assert.equal(d.total, boleh.length);
    assert.deepEqual(d.hitung.acara.map((x) => x.k).sort(), boleh.map((a) => `Acara ${a}`).sort(), "hitungan " + siapa);
    assert.deepEqual(d.hitung.jenis, [{ k: "profil", n: boleh.length }]);
    assert.deepEqual((await panggil(siapa, "/api/berkas-resmi")).j.baris.map((x) => x.akses).sort(), boleh);
    for (const akses of Object.keys(HAK)) {
      const ya = HAK[akses].includes(siapa);
      assert.equal((await panggil(siapa, `/api/arsip?q=rahasia+${akses}`)).j.total, ya ? 1 : 0, `cari ${siapa} ${akses}`);
      for (const jalur of [`/api/arsip/${ID[akses]}`, `/api/arsip/${ID[akses]}/unduh`, `/api/arsip/${ID[akses]}/pratinjau`, `/api/berkas-resmi/profil-${akses}`])
        assert.equal((await panggil(siapa, jalur)).status, ya ? 200 : 404, `${siapa} ${jalur}`);
    }
  }
  for (const jalur of ["/api/arsip", `/api/arsip/${ID.semua}/unduh`, "/api/berkas-resmi", "/api/berkas-resmi/profil-semua"]) assert.equal((await panggil(null, jalur)).status, 401);
  const r = await panggil("anggota", `/api/arsip/${ID.semua}`);
  assert.ok(!("riwayat" in r.j) && !("akun" in r.j));
  const u = await panggil("anggota", `/api/arsip/${ID.semua}/unduh`);
  assert.match(u.h.get("content-disposition"), /^attachment; filename=/);
  assert.equal(u.h.get("x-content-type-options"), "nosniff");
  assert.match((await panggil("anggota", `/api/arsip/${ID.semua}/pratinjau`)).h.get("content-disposition"), /^inline/);
});

test("versi berlaku: tautan tetap membuka versi terbaru, versi lama tersimpan, bisa dikembalikan", async () => {
  const v = await panggil("admin", `/api/admin/arsip/${ID.semua}/versi`, { metode: "POST", form: form({ catatan: "revisi" }, "%PDF-1.4 versi dua", "profil-v2.pdf") });
  assert.deepEqual([v.status, v.j.versi], [201, 2]);
  assert.equal((await panggil("anggota", "/api/berkas-resmi/profil-semua")).j, "%PDF-1.4 versi dua");
  assert.equal((await panggil("anggota", `/api/arsip/${ID.semua}/unduh?versi=1`)).j, "%PDF-1.4 versi dua");
  assert.equal((await panggil("admin", `/api/arsip/${ID.semua}/unduh?versi=1`)).j, "%PDF-1.4 Rahasia semua");
  assert.equal((await panggil("admin", `/api/arsip/${ID.semua}`)).j.riwayat.length, 2);
  assert.equal((await panggil("admin", `/api/admin/arsip/${ID.semua}`, { metode: "PATCH", badan: { berlaku: 1 } })).status, 200);
  assert.equal((await panggil("anggota", "/api/berkas-resmi/profil-semua")).j, "%PDF-1.4 Rahasia semua");
});

test("ditarik hilang bagi selain admin; label massal utuh atau tidak sama sekali; SVG hanya unduhan", async () => {
  assert.equal((await panggil("admin", "/api/admin/arsip/label", { metode: "POST", badan: { ids: [ID.semua, 99999], unit: "Bidang Uji" } })).status, 404);
  assert.equal((await panggil("admin", "/api/admin/arsip/label", { metode: "POST", badan: { ids: [ID.semua, ID.pengurus], unit: "Bidang Uji" } })).j.jumlah, 2);
  assert.equal((await panggil("pengurus", "/api/arsip?unit=Bidang+Uji")).j.total, 2);
  await panggil("admin", `/api/admin/arsip/${ID.semua}`, { metode: "PATCH", badan: { status: "ditarik" } });
  assert.equal((await panggil("anggota", `/api/arsip/${ID.semua}/unduh`)).status, 404);
  assert.equal((await panggil("anggota", "/api/berkas-resmi/profil-semua")).status, 404);
  const s = await unggah({ judul: "Logo uji", jenis: "logo", akses: "semua" }, "<svg xmlns='http://www.w3.org/2000/svg'><script>x()</script></svg>", "logo.svg");
  assert.equal(s.status, 201);
  assert.equal((await panggil("anggota", `/api/arsip/${s.j.id}/pratinjau`)).status, 404);
  const u = await panggil("anggota", `/api/arsip/${s.j.id}/unduh`);
  assert.match(u.h.get("content-disposition"), /^attachment/);
  assert.match(u.h.get("content-security-policy"), /sandbox/);
});

test("permintaan berkas: satu yang menunggu per jenis; admin memutus", async () => {
  const badan = { jenis: "templat", pesan: "templat surat" };
  assert.equal((await panggil("anggota", "/api/berkas-resmi/minta", { metode: "POST", badan })).status, 201);
  assert.equal((await panggil("anggota", "/api/berkas-resmi/minta", { metode: "POST", badan })).status, 409);
  assert.deepEqual((await panggil("anggota", "/api/berkas-resmi")).j.diminta, ["templat"]);
  assert.equal((await panggil("pengurus", "/api/admin/arsip/minta")).status, 403);
  const [m] = (await panggil("admin", "/api/admin/arsip/minta")).j.baris;
  assert.equal((await panggil("admin", `/api/admin/arsip/minta/${m.id}`, { metode: "POST", badan: { status: "dipenuhi" } })).status, 200);
});

test("pencocokan daftar label (G-8)", async () => {
  const s = (c) => c.repeat(64);
  const berkas = [["a.pdf", "a"], ["b.pdf", "b"], ["c.pdf", "c"], ["c2.pdf", "c"], ["d.pdf", "d"], ["ktp.jpg", "e"], ["f.pdf", "f"]].map(([nama, c]) => ({ nama, sha256: s(c) }));
  const daftar = [{ sha256: s("A"), judul: "Sudah" }, { sha256: s("b"), muat: false, alasan: "draf" }, { sha256: s("c"), judul: "Laporan", jenis: "laporan", tanggal: "2025-02-03" }, { sha256: s("f"), jenis: "salah" }, { sha256: s("9"), judul: "Hilang" }];
  const h = cocokkanLabel(berkas, daftar, [{ sha256: s("a"), arsip_id: 7 }]);
  assert.deepEqual(h.hasil.map((x) => x.status), ["sudah_ada", "jangan_dimuat", "siap", "ganda", "tanpa_label", "jangan_dimuat", "label_salah"]);
  assert.equal(h.hasil[1].alasan, "draf");
  assert.equal(h.hasil[2].label.tahun, 2025);
  assert.deepEqual(h.tanpa_berkas, [s("9")]);
  // lewat rute: sidik yang sudah tersimpan dikenali sebelum diunggah
  const sidik = await shaBiner(new TextEncoder().encode("%PDF-1.4 Rahasia pengurus"));
  const r = await panggil("admin", "/api/admin/arsip/cocok", { metode: "POST", badan: { berkas: [{ nama: "x.pdf", sha256: sidik }] } });
  assert.deepEqual([r.j.hasil[0].status, r.j.hasil[0].arsip_id], ["sudah_ada", ID.pengurus]);
  assert.equal((await panggil("pengurus", "/api/admin/arsip/cocok", { metode: "POST", badan: { berkas: [] } })).status, 403);
});
