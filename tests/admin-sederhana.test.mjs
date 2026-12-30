// Penyederhanaan admin (S-4, S-5, S-6, S-11): kartu Persiapan, akun tempelan, KTA sekaligus, tahun iuran, tempelan anggota.
// Rute dijalankan lewat worker.fetch utuh dengan D1 lokal nyata; yang salah harus DITOLAK. Semua data karangan.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { pathToFileURL } from "node:url";
import { buatEnv } from "./_bantu.mjs";
import { buatSesi, panggil, semuaPeran, buatAkun } from "./fixture/gelombang4.mjs";

const PUB = new URL("../public/", import.meta.url).pathname;
// modul grafik menyentuh document saat dimuat; yang diuji di sini hanya fungsi murni
const TIRUAN = { "/analisis.js": "export const batangHtml = () => '', pasangBar = () => {};", "/inti/komponen.js": "export const exHtml = () => '', cariHtml = () => '';" };
registerHooks({ resolve: (s, c, lanjut) => (TIRUAN[s] ? { url: "data:text/javascript," + encodeURIComponent(TIRUAN[s]), shortCircuit: true } : lanjut(s.startsWith("/") && /\.js$/.test(s) ? pathToFileURL(PUB + s.slice(1)).href : s, c)) });

let E, tutup, P;
const api = (siapa, jalur, metode = "GET", badan) => panggil(E, siapa?.cookie, "/api" + jalur, { metode, badan });
const q = (s, ...b) => E.DB.prepare(s).bind(...b);
before(async () => {
  ({ env: E, tutup } = await buatEnv());
  E.BERKAS = { get: async () => null };
  P = await semuaPeran(E);
  for (const p of ["admin", "super"]) await q("INSERT INTO akun_totp (akun_id, rahasia_enc, aktif, aktif_pada) VALUES (?, ?, 1, unixepoch())", P[p].id, "x".repeat(60)).run();
});
after(async () => { await tutup?.(); });

test("GET /api/admin/persiapan: hanya admin dan super; hanya ya atau tidak, tanpa data pribadi", async () => {
  assert.equal((await api(null, "/admin/persiapan")).status, 401);
  for (const p of ["anggota", "pengurus", "kurator", "wilayah"]) assert.equal((await api(P[p], "/admin/persiapan")).status, 403, p);
  const r = await api(P.admin, "/admin/persiapan");
  assert.equal(r.status, 200);
  assert.deepEqual(r.json, { rekening: false, anggota: false, akun: true, kirim: false, kta: false, tagihan: false });
});

test("POST /api/admin/akun-massal/pengurus: admin dan super tidak pernah bisa diberikan lewat jalur massal", async () => {
  const butir = [{ nama: "Karangan Satu", surel: "satu@karangan.test" }];
  for (const siapa of [P.super, P.admin]) for (const peran of ["admin", "super", "kurator", "wilayah", "", undefined])
    assert.equal((await api(siapa, "/admin/akun-massal/pengurus", "POST", { peran, butir })).status, 422, `${siapa.peran} ${peran}`);
  assert.equal((await api(null, "/admin/akun-massal/pengurus", "POST", { peran: "pengurus", butir })).status, 401);
  for (const p of ["anggota", "pengurus", "kurator"]) assert.equal((await api(P[p], "/admin/akun-massal/pengurus", "POST", { peran: "pengurus", butir })).status, 403, p);
  assert.equal((await api(P.admin, "/admin/akun-massal/pengurus", "POST", { peran: "pengurus", butir: Array.from({ length: 51 }, (_, i) => ({ nama: "X " + i, surel: `x${i}@karangan.test` })) })).status, 422);
  assert.equal((await q("SELECT COUNT(*) AS n FROM akun WHERE surel LIKE '%@karangan.test'").first()).n, 0);

  E.TOTP_RAHASIA = "rahasia-uji-karangan"; // tanpa rahasia, dua langkah mati dan tidak diwajibkan
  const tanpaDua = await buatAkun(E, "admin");
  assert.equal((await api({ cookie: await buatSesi(E, tanpaDua) }, "/admin/akun-massal/pengurus", "POST", { peran: "pengurus", butir })).json.kode, "totp_wajib");
  delete E.TOTP_RAHASIA;

  const r = await api(P.admin, "/admin/akun-massal/pengurus", "POST", { peran: "pengurus", butir: [
    { nama: "Karangan Satu", surel: "Satu@karangan.test", peran: "super" }, { nama: "Kembar", surel: "satu@karangan.test" },
    { nama: "Tanpa Surel", surel: "salah" }, { nama: "Sudah Ada", surel: P.anggota.surel }, { nama: " ", surel: "tanpanama@karangan.test" }] });
  assert.equal(r.status, 201);
  assert.deepEqual(r.json.hasil.map((x) => x.status), ["dibuat", "surel_ganda", "tanpa_surel", "sudah_punya_akun", "tanpa_nama"]);
  assert.match(r.json.hasil[0].tautan, /\/aktivasi#t=[0-9a-f]{64}$/);
  assert.equal((await q("SELECT peran FROM akun WHERE surel = 'satu@karangan.test'").first()).peran, "pengurus"); // peran per baris diabaikan
  assert.equal((await q("SELECT peran FROM akun WHERE id = ?", P.anggota.id).first()).peran, "anggota"); // akun lama tidak disentuh
});

test("POST /api/admin/kta/banyak: hanya admin, paling banyak 50, yang sudah berkartu dilewati, akun ditautkan dari surel", async () => {
  await q("INSERT INTO anggota_basis (id, nama, jenis, status, surel) VALUES ('b1','Karangan Akun','perusahaan','aktif',?), ('b2','Karangan Polos','individu','aktif','takada@karangan.test'), ('b3','Karangan Berkartu','individu','aktif',NULL), ('b4','Karangan Dicabut','individu','aktif',NULL)", P.anggota.surel).run();
  await q("INSERT INTO kta (anggota_id, jenis, nama_cetak, nonce, status) VALUES ('b3','individu','Lama','aaaaaaaaaaaaaaaa','tertunda'), ('b4','individu','Cabut','bbbbbbbbbbbbbbbb','dicabut')").run();
  const badan = { ids: ["b1", "b2", "b3", "b4", "zz"], berlaku_sampai: "2099-12-31" };
  assert.equal((await api(null, "/admin/kta/banyak", "POST", badan)).status, 401);
  for (const p of ["anggota", "pengurus", "kurator", "wilayah"]) assert.equal((await api(P[p], "/admin/kta/banyak", "POST", badan)).status, 403, p);
  for (const b of [{ ...badan, ids: [] }, { ...badan, ids: Array.from({ length: 51 }, (_, i) => "x" + i) }, { ...badan, ids: [7] }, { ...badan, berlaku_sampai: "besok" }, { ...badan, berlaku_sampai: "2099-13-45" }])
    assert.equal((await api(P.admin, "/admin/kta/banyak", "POST", b)).status, 422, JSON.stringify(b).slice(0, 80));
  assert.equal((await q("SELECT COUNT(*) AS n FROM kta").first()).n, 2);

  const r = await api(P.admin, "/admin/kta/banyak", "POST", badan);
  assert.equal(r.status, 201);
  assert.deepEqual(r.json.hasil.map((x) => [x.id, x.status, !!x.akun]), [["b1", "terbit", true], ["b2", "terbit", false], ["b3", "sudah_punya", false], ["b4", "sudah_punya", false], ["zz", "tidak_ada", false]]);
  assert.match(r.json.hasil[0].nomor_kta, /^METI-\d{4}-BSA-\d{5}$/);
  assert.equal((await q("SELECT status FROM kta WHERE anggota_id = 'b4'").first()).status, "dicabut");
  assert.equal((await api(P.admin, "/admin/persiapan")).json.kta, true);
  await q("INSERT INTO iuran_tagihan (nomor, anggota_id, tahun, kategori, nominal) VALUES ('UJI-1', 'b2', 2027, 'individu', 500000)").run();
  assert.equal((await api(P.admin, "/admin/persiapan")).json.tagihan, true, "sesudah tagihan pertama, langkah terakhir kartu Persiapan selesai");

  // satu orang gagal di tengah: yang lain tetap terbit dan yang gagal disebut namanya
  await q("INSERT INTO anggota_basis (id, nama, jenis, status) VALUES ('b5','Karangan Gagal','individu','aktif'), ('b6','Karangan Sesudahnya','individu','aktif')").run();
  await q("CREATE TRIGGER uji_gagal BEFORE INSERT ON kta WHEN NEW.anggota_id = 'b5' BEGIN SELECT RAISE(ABORT, 'uji'); END").run();
  const g = await api(P.admin, "/admin/kta/banyak", "POST", { ids: ["b5", "b6"], berlaku_sampai: "2099-12-31" });
  await q("DROP TRIGGER uji_gagal").run();
  assert.deepEqual([g.status, g.json.hasil.map((x) => [x.nama, x.status])], [201, [["Karangan Gagal", "gagal"], ["Karangan Sesudahnya", "terbit"]]]);
});

test("GET /api/kabar-langsung: tamu 401; anggota mendapat isinya tanpa keadaan sumber; keadaan sumber hanya untuk pengelola", async () => {
  const lama = E.BERKAS, kabar = { v: 1, diperbarui: "2026-12-30T03:00:00.000Z", sumber: { ebtke: { status: "http 403", cek: 1, ok: 0 } }, resmi: [{ id: "ebtke-1", sumber: "ebtke", judul: "PLTS", tanggal: "2026-12-29", url: "https://ebtke.esdm.go.id/a" }], kurs: { usd_idr: 16500, tanggal: "2026-12-29" } };
  E.BERKAS = { get: async (k) => (k === "langsung/kabar.json" ? { json: async () => structuredClone(kabar) } : null) };
  try {
    assert.equal((await api(null, "/kabar-langsung")).status, 401);
    for (const p of ["anggota", "kurator", "wilayah"]) {
      const r = await api(P[p], "/kabar-langsung");
      assert.equal(r.status, 200, p); assert.equal(r.json.resmi.length, 1); assert.equal(r.json.kurs.usd_idr, 16500); assert.ok(!("sumber" in r.json), `${p} tidak melihat keadaan sumber`);
    }
    for (const p of ["pengurus", "admin", "super"]) assert.equal((await api(P[p], "/kabar-langsung")).json.sumber.find((s) => s.k === "ebtke").status, "http 403", p);
  } finally { E.BERKAS = lama; }
});

test("tahun iuran sampai tahun depan, termasuk tahun berjalan", async () => {
  const { tahunIuran, TH_FORM } = await import("../public/admin_anggota_form.js");
  assert.ok(TH_FORM.includes(String(new Date().getFullYear())), "tahun berjalan harus ada di daftar");
  assert.deepEqual([tahunIuran(2026)[0], tahunIuran(2026).at(-1), tahunIuran(2027).at(-1), tahunIuran(2040).at(-1)], ["2022", "2027", "2028", "2030"]);
});

test("tempelan: anggota cukup berkolom nama; akun pengurus dua kolom urutan bebas", async () => {
  const { kenaliTempelan, rakitAnggota } = await import("../public/inti/xlsx_anggota.js");
  const { uraiTempelan } = await import("../public/inti/tempel_tabel.js");
  const lembar = [{ nama: "Tempelan", baris: uraiTempelan("Nama\tEmail\t2026\nKarangan Satu\tsatu@karangan.test\t1\nKarangan Dua\tdua@karangan.test\t") }];
  const k = kenaliTempelan(lembar[0]);
  assert.equal(k.guna, "anggota");
  assert.equal(k.jumlah, 2);
  assert.deepEqual(rakitAnggota(lembar, [k]).baris.map((b) => [b.nama, b.surel, b.iuran?.["2026"]]), [["Karangan Satu", "satu@karangan.test", true], ["Karangan Dua", "dua@karangan.test", undefined]]);
  assert.equal(kenaliTempelan({ nama: "Tempelan", baris: [["apa", "ini"], ["x", "y"]] }).guna, "lewati");
  const { butirAkun } = await import("../public/admin_akun.js");
  assert.deepEqual(butirAkun("Nama,Surel\nKarangan Satu,satu@karangan.test\ndua@karangan.test,Karangan Dua"), [{ nama: "Karangan Satu", surel: "satu@karangan.test" }, { nama: "Karangan Dua", surel: "dua@karangan.test" }]);
  assert.deepEqual(butirAkun("Karangan Tanpa Surel\t\nKarangan Satu\tsatu@karangan.test").map((x) => x.nama), ["Karangan Tanpa Surel", "Karangan Satu"], "orang pertama tanpa surel bukan baris judul");
  assert.deepEqual(butirAkun("No\tNama\tEmail\tHP\n1\tKarangan Satu\tsatu@karangan.test\t+62 812-0000"), [{ nama: "Karangan Satu", surel: "satu@karangan.test" }], "nomor urut dan telepon bukan nama");
});

test("kartu Persiapan hilang hanya bila ketujuhnya beres", async () => {
  const { siapHtml } = await import("../public/admin_hariini.js");
  const semua = { dua: true, rekening: true, anggota: true, akun: true, kirim: true, kta: true, tagihan: true };
  assert.equal(siapHtml(semua), "");
  assert.match(siapHtml({ ...semua, rekening: false }), /bagian=atur/);
});
