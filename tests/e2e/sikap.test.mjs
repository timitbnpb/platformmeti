// G45-704: sikap resmi METI (fitur 85) pada worker.fetch utuh + D1 LOKAL nyata. Tujuh peran, alur draf -> setuju -> ganti -> cabut, dua kunci, riwayat versi,
// naskah ditarik menyembunyikan sikap, jejak.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { buatEnv } from "../_bantu.mjs";
import { semuaPeran, buatNaskahSah, panggil, kunciTerlarang } from "../fixture/gelombang4.mjs";

const ISU = JSON.stringify({ baris: [{ id: "ruu-ebet", judul: "RUU EBET" }, { id: "tkdn-surya", judul: "TKDN surya" }] });
const ASSETS = { fetch: async (req) => (new URL(req.url).pathname === "/data/isu.json" ? new Response(ISU) : new Response("x", { status: 404 })) };
let E, tutup, P, naskah;
const q = (s, ...b) => E.DB.prepare(s).bind(...b);
const j = (peran, m, u, badan) => panggil(E, peran ? P[peran].cookie : null, u, { metode: m, badan });
const PERNYATAAN = "METI mendukung pengaturan yang jelas, terbuka, dan berbasis data untuk pengembangan energi terbarukan.";
const badan = (tambah = {}) => ({ isu: "ruu-ebet", judul: "Sikap METI atas RUU EBET", pernyataan: PERNYATAAN, naskah_ref: naskah.ref, berlaku_dari: "2026-12-01", ...tambah });
const buat = async (peran = "admin", tambah) => { const r = await j(peran, "POST", "/api/admin/sikap", badan(tambah)); assert.equal(r.status, 201, r.teks); return r.json.ref; };
const status = async (ref) => (await q("SELECT status FROM sikap_meti WHERE ref = ?", ref).first())?.status;

before(async () => {
  ({ env: E, tutup } = await buatEnv({ tambahan: { ASSETS } })); P = await semuaPeran(E);
  naskah = await buatNaskahSah(E, P.admin, P.pengurus, { jenis: "keputusan", judul: "Keputusan Pengurus Harian uji" });
});
after(async () => { await tutup?.(); });

test("tanpa sesi: semua rute 401 (D19)", async () => {
  for (const [m, u] of [["GET", "/api/sikap"], ["GET", "/api/sikap/sk-1"], ["POST", "/api/admin/sikap"], ["PATCH", "/api/admin/sikap"], ["POST", "/api/admin/sikap/sk-1/setujui"]]) assert.equal((await j(null, m, u, m === "GET" ? undefined : {})).status, 401, m + u);
});

test("baca: semua peran yang masuk 200 (daftar kosong lebih dulu)", async () => {
  for (const peran of ["anggota", "pengurus", "kurator", "wilayah", "admin", "super"]) { const r = await j(peran, "GET", "/api/sikap"); assert.equal(r.status, 200, peran); assert.deepEqual(r.json.baris, []); }
});

test("memasukkan sikap: hanya admin dan super; pengurus, kurator, wilayah, anggota 403 tanpa baris", async () => {
  for (const peran of ["anggota", "pengurus", "kurator", "wilayah"]) assert.equal((await j(peran, "POST", "/api/admin/sikap", badan())).status, 403, peran);
  assert.equal((await q("SELECT COUNT(*) AS n FROM sikap_meti").first()).n, 0);
  for (const peran of ["admin", "super"]) await buat(peran);
  assert.equal((await q("SELECT COUNT(*) AS n FROM sikap_meti").first()).n, 2);
});

test("validasi: naskah belum sah ditolak, isu tak dikenal 422, teks berkontak 422, kunci asing 422, naskah tak ada 422", async () => {
  const draf = (await q("INSERT INTO naskah (ref, jenis, judul, tanggal, oleh) VALUES ('nk-8001', 'keputusan', 'Naskah masih draf', '2026-11-01', ?)", P.admin.id).run()).meta.last_row_id;
  assert.ok(draf);
  const sebelum = (await q("SELECT COUNT(*) AS n FROM sikap_meti").first()).n;
  assert.ok([409, 422].includes((await j("admin", "POST", "/api/admin/sikap", badan({ naskah_ref: "nk-8001" }))).status), "naskah draf ditolak trigger");
  const notul = await buatNaskahSah(E, P.admin, P.pengurus, { jenis: "notulensi" });
  assert.ok([409, 422].includes((await j("admin", "POST", "/api/admin/sikap", badan({ naskah_ref: notul.ref }))).status), "notulensi bukan dasar sikap");
  assert.equal((await j("admin", "POST", "/api/admin/sikap", badan({ naskah_ref: "nk-9999999" }))).status, 422, "naskah tak ada");
  assert.equal((await j("admin", "POST", "/api/admin/sikap", badan({ isu: "isu-karangan" }))).status, 422);
  assert.equal((await j("admin", "POST", "/api/admin/sikap", badan({ isu: "lainnya" }))).status, 201, "isu lainnya selalu sah");
  assert.equal((await j("admin", "POST", "/api/admin/sikap", badan({ judul: "Hubungi saya di a@b.co untuk ini" }))).status, 422);
  assert.equal((await j("admin", "POST", "/api/admin/sikap", { ...badan(), status: "berlaku" })).status, 422, "status tidak diterima dari klien");
  assert.equal((await j("admin", "POST", "/api/admin/sikap", badan({ berlaku_dari: "besok" }))).status, 422);
  assert.equal((await j("admin", "POST", "/api/admin/sikap", badan({ tinjau_ulang: "2020-01-01" }))).status, 422);
  assert.equal((await q("SELECT COUNT(*) AS n FROM sikap_meti").first()).n, sebelum + 1, "hanya isu lainnya yang masuk");
});

test("alur: draf tersembunyi dari anggota, pembuat tak menyetujui sendiri, admin tak menyetujui, pengurus menyetujui, anggota melihat", async () => {
  const ref = await buat("super", { isu: "tkdn-surya", judul: "Sikap METI atas TKDN surya" });
  assert.equal(await status(ref), "draf");
  for (const peran of ["anggota", "kurator", "wilayah"]) {
    assert.ok(!(await j(peran, "GET", "/api/sikap?isu=tkdn-surya")).json.baris.some((x) => x.ref === ref), "draf tak terlihat " + peran);
    assert.equal((await j(peran, "GET", `/api/sikap/${ref}`)).status, 404, "detail draf " + peran);
  }
  assert.ok((await j("pengurus", "GET", "/api/sikap?status=draf")).json.baris.some((x) => x.ref === ref), "pengurus melihat draf untuk menyetujui");
  assert.equal((await j("admin", "GET", `/api/sikap/${ref}`)).status, 200);
  for (const peran of ["anggota", "kurator", "wilayah", "admin"]) assert.equal((await j(peran, "POST", `/api/admin/sikap/${ref}/setujui`, {})).status, 403, peran);
  assert.equal((await j("super", "POST", `/api/admin/sikap/${ref}/setujui`, {})).status, 403, "super pembuat tak mengesahkan buatannya");
  assert.equal(await status(ref), "draf", "ditolak: status tak berubah");
  assert.equal((await j("pengurus", "POST", `/api/admin/sikap/${ref}/setujui`, {})).status, 200);
  assert.equal(await status(ref), "berlaku");
  assert.equal((await j("pengurus", "POST", `/api/admin/sikap/${ref}/setujui`, {})).status, 409, "dua kali setuju");
  const lihat = await j("anggota", "GET", "/api/sikap?isu=tkdn-surya");
  const b = lihat.json.baris.find((x) => x.ref === ref);
  assert.deepEqual([b.status, b.naskah_ref, b.naskah_jenis, b.menggantikan_ref, b.naskah_sah], ["berlaku", naskah.ref, "keputusan", null, true]);
  assert.deepEqual(kunciTerlarang(lihat.json, ["surel", "telepon", "sandi", "garam", "token_hash", "surel_hash", "akun_id", "oleh", "disetujui_oleh"]), [], "tanpa identitas pembuat atau pengesah");
});

test("ubah draf (PATCH): admin boleh, yang sudah berlaku 409, pengurus 403", async () => {
  const ref = await buat("admin", { judul: "Sikap yang akan diubah" });
  assert.equal((await j("pengurus", "PATCH", "/api/admin/sikap", { ref, ...badan({ judul: "Diubah pengurus" }) })).status, 403);
  assert.equal((await j("admin", "PATCH", "/api/admin/sikap", { ref, ...badan({ judul: "Judul sesudah diubah admin" }) })).status, 200);
  assert.equal((await q("SELECT judul FROM sikap_meti WHERE ref = ?", ref).first()).judul, "Judul sesudah diubah admin");
  await j("pengurus", "POST", `/api/admin/sikap/${ref}/setujui`, {});
  assert.equal((await j("admin", "PATCH", "/api/admin/sikap", { ref, ...badan({ judul: "Diubah setelah berlaku" }) })).status, 409, "isi beku");
  assert.equal((await q("SELECT judul FROM sikap_meti WHERE ref = ?", ref).first()).judul, "Judul sesudah diubah admin");
});

test("ganti: sikap baru yang berlaku menjadikan yang lama 'diganti'; detail memuat rantai versi; riwayat jejak", async () => {
  const lama = await buat("admin", { isu: "ruu-ebet", judul: "Sikap lama atas RUU EBET", berlaku_dari: "2026-01-01" });
  await j("pengurus", "POST", `/api/admin/sikap/${lama}/setujui`, {});
  const baru = await buat("admin", { isu: "ruu-ebet", judul: "Sikap baru atas RUU EBET", berlaku_dari: "2026-12-01", menggantikan_ref: lama });
  assert.equal(await status(lama), "berlaku", "selama draf, lama tetap berlaku");
  assert.equal((await j("admin", "POST", "/api/admin/sikap", badan({ isu: "ruu-ebet", menggantikan_ref: lama }))).status, 409, "dua penerus untuk satu sikap");
  await j("super", "POST", `/api/admin/sikap/${baru}/setujui`, {});
  assert.deepEqual([await status(lama), await status(baru)], ["diganti", "berlaku"]);
  const d = await j("anggota", "GET", `/api/sikap/${baru}`);
  assert.deepEqual(d.json.versi.map((v) => [v.ref, v.status]), [[lama, "diganti"], [baru, "berlaku"]]);
  assert.equal(d.json.menggantikan_ref, lama);
  const dl = await j("anggota", "GET", `/api/sikap/${lama}`);
  assert.equal(dl.json.versi.length, 2, "rantai dari sisi yang lama juga memuat penggantinya");
  const jejak = (await q("SELECT aksi FROM jejak WHERE tabel = 'sikap_meti' AND baris_id IN (?, ?) ORDER BY id", lama, baru).all()).results.map((x) => x.aksi);
  assert.deepEqual(jejak, ["tambah", "tinjau", "tambah", "tinjau"]);
});

test("cabut: pengurus atau super, alasan wajib; yang dicabut hilang dari daftar kecuali riwayat; admin tak mencabut", async () => {
  const ref = await buat("admin", { isu: "tkdn-surya", judul: "Sikap yang akan dicabut", pernyataan: PERNYATAAN + " Tambahan." });
  assert.equal((await j("pengurus", "POST", `/api/admin/sikap/${ref}/cabut`, { alasan: "Tidak sesuai" })).status, 409, "draf tak dapat dicabut");
  await j("pengurus", "POST", `/api/admin/sikap/${ref}/setujui`, {});
  assert.equal((await j("admin", "POST", `/api/admin/sikap/${ref}/cabut`, { alasan: "Admin mencoba mencabut" })).status, 403);
  assert.equal((await j("pengurus", "POST", `/api/admin/sikap/${ref}/cabut`, {})).status, 422, "tanpa alasan");
  assert.equal((await j("pengurus", "POST", `/api/admin/sikap/${ref}/cabut`, { alasan: "pdk" })).status, 422);
  assert.equal(await status(ref), "berlaku");
  assert.equal((await j("pengurus", "POST", `/api/admin/sikap/${ref}/cabut`, { alasan: "Keputusan pengurus berubah pada rapat bulan ini" })).status, 200);
  assert.equal(await status(ref), "dicabut");
  assert.ok(!(await j("anggota", "GET", "/api/sikap")).json.baris.some((x) => x.ref === ref));
  assert.equal((await j("anggota", "GET", `/api/sikap/${ref}`)).status, 404);
  const riw = (await j("anggota", "GET", "/api/sikap?riwayat=1")).json.baris.find((x) => x.ref === ref);
  assert.deepEqual([riw.status, riw.alasan_cabut], ["dicabut", "Keputusan pengurus berubah pada rapat bulan ini"]);
  assert.equal((await j("anggota", "GET", `/api/sikap/${ref}?riwayat=1`)).status, 200);
  assert.equal((await j("super", "POST", `/api/admin/sikap/${ref}/cabut`, { alasan: "Sudah dicabut sebelumnya" })).status, 409, "dua kali cabut");
});

test("naskah ditarik: sikap hilang bagi anggota (404, tak di daftar) tetapi tetap terlihat staf dengan penanda", async () => {
  const n2 = await buatNaskahSah(E, P.admin, P.pengurus, { jenis: "kajian", judul: "Kajian yang akan ditarik" });
  const ref = await buat("admin", { naskah_ref: n2.ref, isu: "tkdn-surya", judul: "Sikap atas kajian yang ditarik" });
  await j("pengurus", "POST", `/api/admin/sikap/${ref}/setujui`, {});
  assert.ok((await j("anggota", "GET", "/api/sikap?isu=tkdn-surya")).json.baris.some((x) => x.ref === ref));
  await q("INSERT INTO naskah_catatan (naskah_id, versi, oleh, peran, jenis, isi) VALUES (?, 1, ?, 'admin', 'tarik', 'Ditarik untuk uji sikap')", n2.id, P.admin.id).run();
  await q("UPDATE naskah SET status = 'ditarik' WHERE id = ?", n2.id).run();
  assert.ok(!(await j("anggota", "GET", "/api/sikap?isu=tkdn-surya")).json.baris.some((x) => x.ref === ref), "hilang dari daftar");
  assert.equal((await j("kurator", "GET", `/api/sikap/${ref}`)).status, 404);
  const staf = (await j("pengurus", "GET", "/api/sikap?isu=tkdn-surya")).json.baris.find((x) => x.ref === ref);
  assert.equal(staf.naskah_sah, false);
  assert.equal(await status(ref), "berlaku", "baris tidak dihapus");
});

test("filter isu dan status; status tak dikenal 422; staf melihat semua dengan status=semua", async () => {
  const r = await j("anggota", "GET", "/api/sikap?isu=ruu-ebet");
  assert.ok(r.json.baris.length >= 1 && r.json.baris.every((x) => x.isu === "ruu-ebet"));
  assert.equal((await j("anggota", "GET", "/api/sikap?status=bukan")).status, 422);
  assert.equal((await j("anggota", "GET", "/api/sikap?isu=ISU%20BESAR")).status, 422);
  const semua = (await j("admin", "GET", "/api/sikap?status=semua")).json.baris;
  assert.ok(new Set(semua.map((x) => x.status)).size >= 3, "draf, berlaku, diganti, dicabut tampil bagi staf");
  const anggota = (await j("anggota", "GET", "/api/sikap?status=semua")).json.baris;
  assert.ok(anggota.every((x) => ["berlaku", "diganti"].includes(x.status)), "parameter status diabaikan bagi bukan staf");
});
